import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocumentSeries, PaymentMode } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  optionalDate,
  optionalNullableString,
  optionalString,
  requireEnum,
  requireInt,
  requireObject,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';
import { DocumentNumberingService } from '../invoices/document-numbering.service';
import { deriveInvoicePaymentStatus } from './payment-status.util';

const PAYMENT_MODES = [
  PaymentMode.CASH,
  PaymentMode.UPI,
  PaymentMode.BANK,
  PaymentMode.CHEQUE,
  PaymentMode.CARD,
  PaymentMode.OTHER,
] as const;

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly numbering: DocumentNumberingService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async recordPayment(
    businessId: string,
    invoiceId: string,
    userId: string,
    rawBody: unknown,
    headerIdempotencyKey?: string,
  ) {
    const body = requireObject(rawBody);
    const amount = requireInt(body.amount, 'amount', {
      min: 1,
      max: 2_000_000_000,
    });
    const mode = requireEnum(body.mode, PAYMENT_MODES, 'mode');
    const paymentDate =
      optionalDate(body.paymentDate, 'paymentDate') ?? new Date();
    const reference = optionalNullableString(body.reference, 'reference', {
      maxLength: 160,
    });
    const note = optionalNullableString(body.note, 'note', { maxLength: 1000 });
    const idempotencyKey =
      optionalString(body.idempotencyKey, 'idempotencyKey', {
        maxLength: 128,
      }) ??
      optionalString(headerIdempotencyKey, 'idempotency-key', {
        maxLength: 128,
      });

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      if (idempotencyKey) {
        const existingIdempotent = await tx.payment.findFirst({
          where: { businessId, idempotencyKey },
        });
        if (existingIdempotent) {
          const summary = await this.getInvoiceSummaryTx(
            tx,
            businessId,
            existingIdempotent.invoiceId,
          );
          return { payment: existingIdempotent, invoiceSummary: summary };
        }
      }

      const business = await tx.business.findFirst({
        where: { id: businessId, deletedAt: null },
      });
      if (!business) {
        throw new NotFoundException('Business not found');
      }

      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId },
        include: {
          payments: { where: { voidedAt: null }, select: { amount: true } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
        },
      });
      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }
      if (invoice.cancelledAt) {
        throw new BadRequestException(
          'Cannot record payment against a cancelled invoice',
        );
      }

      const currentPaid = invoice.payments.reduce((s, p) => s + p.amount, 0);
      const remaining = invoice.total - currentPaid;
      if (amount > remaining) {
        throw new BadRequestException(
          `Overpayment prevented: payment amount (${amount} paise) exceeds outstanding balance (${remaining} paise)`,
        );
      }

      const allocated = await this.numbering.allocateNextNumber(tx, {
        businessId,
        series: DocumentSeries.RCP,
        prefix: business.receiptPrefix,
        documentDate: paymentDate,
        timezone: business.timezone,
        financialYearStartMonth: business.financialYearStartMonth,
      });

      const payment = await tx.payment.create({
        data: {
          businessId,
          invoiceId: invoice.id,
          paymentDate,
          amount,
          mode,
          currency: invoice.currency,
          reference: reference ?? null,
          note: note ?? null,
          receiptNumber: allocated.number,
          idempotencyKey: idempotencyKey ?? null,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'PAYMENT_CREATED',
        entity: 'Payment',
        entityId: payment.id,
        details: {
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
          receiptNumber: payment.receiptNumber,
          amount: payment.amount,
          mode: payment.mode,
        },
      });

      const invoiceSummary = deriveInvoicePaymentStatus({
        total: invoice.total,
        cancelledAt: invoice.cancelledAt,
        invoiceDueDate: invoice.dueDate,
        activePaymentAmounts: [
          ...invoice.payments.map((p) => p.amount),
          payment.amount,
        ],
        paymentSchedules: invoice.paymentSchedules,
      });

      return { payment, invoiceSummary };
    });
  }

  async listInvoicePayments(businessId: string, invoiceId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId },
        include: {
          payments: { orderBy: { paymentDate: 'desc' } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
        },
      });
      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }

      const activeAmounts = invoice.payments
        .filter((p) => p.voidedAt === null)
        .map((p) => p.amount);

      const summary = deriveInvoicePaymentStatus({
        total: invoice.total,
        cancelledAt: invoice.cancelledAt,
        invoiceDueDate: invoice.dueDate,
        activePaymentAmounts: activeAmounts,
        paymentSchedules: invoice.paymentSchedules,
      });

      return {
        invoiceId: invoice.id,
        invoiceNumber: invoice.number,
        invoiceTotal: invoice.total,
        ...summary,
        payments: invoice.payments,
      };
    });
  }

  async voidPayment(
    businessId: string,
    paymentId: string,
    userId: string,
    rawBody?: unknown,
  ) {
    const body =
      rawBody !== undefined && rawBody !== null ? requireObject(rawBody) : {};
    const reason = optionalString(body.reason, 'reason', { maxLength: 500 });

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, businessId },
      });
      if (!payment) {
        throw new NotFoundException('Payment not found');
      }
      if (payment.voidedAt) {
        throw new BadRequestException('Payment is already voided');
      }

      const voidedAt = new Date();
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: {
          voidedAt,
          note: reason
            ? payment.note
              ? `${payment.note} | VOID: ${reason}`
              : `VOID: ${reason}`
            : payment.note,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'PAYMENT_VOIDED',
        entity: 'Payment',
        entityId: updated.id,
        details: {
          invoiceId: updated.invoiceId,
          receiptNumber: updated.receiptNumber,
          amount: updated.amount,
          ...(reason ? { reason } : {}),
        },
      });

      const invoiceSummary = await this.getInvoiceSummaryTx(
        tx,
        businessId,
        updated.invoiceId,
      );

      return { payment: updated, invoiceSummary };
    });
  }

  private async getInvoiceSummaryTx(
    tx: Parameters<Parameters<PrismaService['runInTenantContext']>[1]>[0],
    businessId: string,
    invoiceId: string,
  ) {
    const invoice = await tx.invoice.findFirst({
      where: { id: invoiceId, businessId },
      include: {
        payments: { where: { voidedAt: null }, select: { amount: true } },
        paymentSchedules: { orderBy: { dueDate: 'asc' } },
      },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return deriveInvoicePaymentStatus({
      total: invoice.total,
      cancelledAt: invoice.cancelledAt,
      invoiceDueDate: invoice.dueDate,
      activePaymentAmounts: invoice.payments.map((p) => p.amount),
      paymentSchedules: invoice.paymentSchedules,
    });
  }
}
