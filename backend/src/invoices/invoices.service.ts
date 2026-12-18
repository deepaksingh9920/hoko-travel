import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DocumentSeries,
  GstTreatment,
  InvoiceDocType,
  Prisma,
} from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  optionalDate,
  optionalNullableString,
  optionalStateCode,
  optionalString,
  optionalUuid,
  PaginationParams,
  requireDate,
  requireEnum,
  requireInt,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';
import { deriveInvoicePaymentStatus } from '../payments/payment-status.util';
import { DocumentNumberingService } from './document-numbering.service';
import {
  calculateInvoiceTotals,
  InvoiceLineInput,
  TcsBaseMode,
} from './invoice-calculator';
import { getTaxRulesVersion } from './tax-rules.config';

const DOC_TYPES = [
  InvoiceDocType.PROFORMA,
  InvoiceDocType.TAX_INVOICE,
] as const;

const GST_TREATMENTS = [
  GstTreatment.TAXABLE,
  GstTreatment.PASS_THROUGH,
] as const;

const TCS_BASE_MODES: readonly TcsBaseMode[] = [
  'TAXABLE_PLUS_PASS_THROUGH',
  'TAXABLE_ONLY',
  'GROSS_TOTAL',
];

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly numbering: DocumentNumberingService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  getTaxRules(version?: string) {
    return getTaxRulesVersion(version);
  }

  async createForBooking(
    businessId: string,
    bookingId: string,
    userId: string,
    rawBody: unknown,
    headerIdempotencyKey?: string,
  ) {
    const body = requireObject(rawBody);
    const idempotencyKey =
      optionalString(body.idempotencyKey, 'idempotencyKey', {
        maxLength: 128,
      }) ??
      optionalString(headerIdempotencyKey, 'idempotency-key', {
        maxLength: 128,
      });

    const docType =
      body.docType !== undefined
        ? requireEnum(body.docType, DOC_TYPES, 'docType')
        : InvoiceDocType.PROFORMA;

    const invoiceDate =
      optionalDate(body.invoiceDate, 'invoiceDate') ?? new Date();
    const notes = optionalNullableString(body.notes, 'notes', {
      maxLength: 4000,
    });
    const tcsRateBps =
      body.tcsRateBps !== undefined
        ? requireInt(body.tcsRateBps, 'tcsRateBps', { min: 0, max: 5000 })
        : 0;
    const tcsBaseMode =
      body.tcsBaseMode !== undefined
        ? requireEnum(body.tcsBaseMode, TCS_BASE_MODES, 'tcsBaseMode')
        : 'TAXABLE_PLUS_PASS_THROUGH';

    if (!Array.isArray(body.lines) || body.lines.length === 0) {
      throw new BadRequestException('lines must be a non-empty array');
    }

    const parsedLines: InvoiceLineInput[] = body.lines.map((rawLine, index) => {
      const line = requireObject(rawLine, `lines[${index}]`);
      const serviceId = optionalUuid(
        line.serviceId,
        `lines[${index}].serviceId`,
      );
      const description = requireString(
        line.description,
        `lines[${index}].description`,
        { minLength: 2, maxLength: 300 },
      );
      const hsnSac = optionalNullableString(
        line.hsnSac,
        `lines[${index}].hsnSac`,
        { maxLength: 16 },
      );
      const quantity = requireInt(line.quantity, `lines[${index}].quantity`, {
        min: 1,
        max: 100000,
      });
      const rate = requireInt(line.rate, `lines[${index}].rate`, {
        min: 0,
        max: 2_000_000_000,
      });
      const discount =
        line.discount !== undefined
          ? requireInt(line.discount, `lines[${index}].discount`, {
              min: 0,
              max: 2_000_000_000,
            })
          : 0;
      const gstTreatment =
        line.gstTreatment !== undefined
          ? requireEnum(
              line.gstTreatment,
              GST_TREATMENTS,
              `lines[${index}].gstTreatment`,
            )
          : GstTreatment.TAXABLE;
      const gstRate =
        line.gstRate !== undefined
          ? requireInt(line.gstRate, `lines[${index}].gstRate`, {
              min: 0,
              max: 5000,
            })
          : 0;
      const position =
        line.position !== undefined
          ? requireInt(line.position, `lines[${index}].position`, {
              min: 0,
              max: 1000,
            })
          : index + 1;

      return {
        serviceId: serviceId ?? null,
        position,
        description,
        hsnSac: hsnSac ?? null,
        quantity,
        rate,
        discount,
        gstTreatment,
        gstRate,
      };
    });

    const parsedSchedules: Array<{
      label: string;
      dueDate: Date;
      amount: number;
    }> = [];
    if (body.paymentSchedules !== undefined) {
      if (!Array.isArray(body.paymentSchedules)) {
        throw new BadRequestException('paymentSchedules must be an array');
      }
      for (let i = 0; i < body.paymentSchedules.length; i++) {
        const row = requireObject(
          body.paymentSchedules[i],
          `paymentSchedules[${i}]`,
        );
        parsedSchedules.push({
          label: requireString(row.label, `paymentSchedules[${i}].label`, {
            minLength: 1,
            maxLength: 80,
          }),
          dueDate: requireDate(row.dueDate, `paymentSchedules[${i}].dueDate`),
          amount: requireInt(row.amount, `paymentSchedules[${i}].amount`, {
            min: 1,
            max: 2_000_000_000,
          }),
        });
      }
    }

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      if (idempotencyKey) {
        const existingIdempotent = await tx.invoice.findFirst({
          where: { businessId, idempotencyKey },
          include: {
            lines: { orderBy: { position: 'asc' } },
            paymentSchedules: { orderBy: { dueDate: 'asc' } },
            payments: { where: { voidedAt: null } },
            client: true,
            booking: true,
          },
        });
        if (existingIdempotent) {
          return this.formatInvoiceResponse(existingIdempotent);
        }
      }

      const business = await tx.business.findFirst({
        where: { id: businessId, deletedAt: null },
      });
      if (!business) {
        throw new NotFoundException('Business not found');
      }

      const booking = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
        include: {
          client: true,
          services: { where: { deletedAt: null }, select: { id: true } },
        },
      });
      if (!booking) {
        throw new NotFoundException('Booking not found');
      }

      const validServiceIds = new Set(booking.services.map((s) => s.id));
      for (const line of parsedLines) {
        if (line.serviceId && !validServiceIds.has(line.serviceId)) {
          throw new BadRequestException(
            `serviceId ${line.serviceId} does not belong to booking ${booking.id}`,
          );
        }
      }

      const dueDate =
        optionalDate(body.dueDate, 'dueDate') ??
        new Date(
          invoiceDate.getTime() + business.defaultDueDays * 24 * 60 * 60 * 1000,
        );

      const placeOfSupply =
        optionalStateCode(body.placeOfSupply, 'placeOfSupply') ??
        booking.client.stateCode ??
        business.stateCode ??
        null;

      const calc = calculateInvoiceTotals({
        lines: parsedLines,
        businessStateCode: business.stateCode,
        placeOfSupply,
        roundOffEnabled: business.roundOff,
        tcsRateBps,
        tcsBaseMode,
      });

      if (parsedSchedules.length > 0) {
        const scheduleSum = parsedSchedules.reduce((s, r) => s + r.amount, 0);
        if (scheduleSum > calc.total) {
          throw new BadRequestException(
            'Sum of paymentSchedules amounts cannot exceed calculated invoice total',
          );
        }
      }

      const series =
        docType === InvoiceDocType.PROFORMA
          ? DocumentSeries.PI
          : DocumentSeries.INV;
      const prefix =
        docType === InvoiceDocType.PROFORMA
          ? business.proformaPrefix
          : business.invoicePrefix;

      const allocated = await this.numbering.allocateNextNumber(tx, {
        businessId,
        series,
        prefix,
        documentDate: invoiceDate,
        timezone: business.timezone,
        financialYearStartMonth: business.financialYearStartMonth,
      });

      const created = await tx.invoice.create({
        data: {
          businessId,
          bookingId: booking.id,
          clientId: booking.clientId,
          docType,
          number: allocated.number,
          proformaNumber: null,
          invoiceDate,
          dueDate,
          placeOfSupply,
          currency: business.currency,
          subtotal: calc.subtotal,
          passThroughTotal: calc.passThroughTotal,
          discountTotal: calc.discountTotal,
          cgst: calc.cgst,
          sgst: calc.sgst,
          igst: calc.igst,
          tcs: calc.tcs,
          roundOff: calc.roundOff,
          total: calc.total,
          notes: notes ?? null,
          idempotencyKey: idempotencyKey ?? null,
          lines: {
            create: calc.lines.map((line) => ({
              businessId,
              serviceId: line.serviceId ?? null,
              position: line.position,
              description: line.description,
              hsnSac: line.hsnSac ?? null,
              quantity: line.quantity,
              rate: line.rate,
              discount: line.discount,
              gstTreatment: line.gstTreatment,
              gstRate: line.gstRate,
              taxableValue: line.taxableValue,
              taxAmount: line.taxAmount,
            })),
          },
          ...(parsedSchedules.length > 0
            ? {
                paymentSchedules: {
                  create: parsedSchedules.map((row) => ({
                    businessId,
                    label: row.label,
                    dueDate: row.dueDate,
                    amount: row.amount,
                  })),
                },
              }
            : {}),
        },
        include: {
          lines: { orderBy: { position: 'asc' } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
          payments: { where: { voidedAt: null } },
          client: true,
          booking: true,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'INVOICE_CREATED',
        entity: 'Invoice',
        entityId: created.id,
        details: {
          docType: created.docType,
          number: created.number,
          bookingId: created.bookingId,
          total: created.total,
        },
      });

      return this.formatInvoiceResponse(created);
    });
  }

  async list(
    businessId: string,
    pagination: PaginationParams,
    filters?: {
      docType?: InvoiceDocType;
      bookingId?: string;
      clientId?: string;
    },
  ) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const where: Prisma.InvoiceWhereInput = {
        businessId,
        ...(filters?.docType ? { docType: filters.docType } : {}),
        ...(filters?.bookingId ? { bookingId: filters.bookingId } : {}),
        ...(filters?.clientId ? { clientId: filters.clientId } : {}),
        ...(pagination.search
          ? {
              OR: [
                {
                  number: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  proformaNumber: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  client: {
                    name: {
                      contains: pagination.search,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [items, total] = await Promise.all([
        tx.invoice.findMany({
          where,
          orderBy: { invoiceDate: pagination.sortOrder },
          skip: pagination.skip,
          take: pagination.limit,
          include: {
            client: { select: { id: true, name: true, gstin: true } },
            booking: { select: { id: true, title: true, travelStart: true } },
            paymentSchedules: { orderBy: { dueDate: 'asc' } },
            payments: { where: { voidedAt: null }, select: { amount: true } },
          },
        }),
        tx.invoice.count({ where }),
      ]);

      return {
        items: items.map((inv) => this.formatInvoiceResponse(inv)),
        meta: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
        },
      };
    });
  }

  async getById(businessId: string, invoiceId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId },
        include: {
          client: true,
          booking: true,
          lines: { orderBy: { position: 'asc' } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
          payments: { orderBy: { paymentDate: 'desc' } },
        },
      });

      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }

      return this.formatInvoiceResponse(invoice);
    });
  }

  async convertProformaToTaxInvoice(
    businessId: string,
    invoiceId: string,
    userId: string,
    rawBody?: unknown,
  ) {
    const body =
      rawBody !== undefined && rawBody !== null ? requireObject(rawBody) : {};
    const requestedDate = optionalDate(body.invoiceDate, 'invoiceDate');

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId },
      });
      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }
      if (invoice.cancelledAt) {
        throw new BadRequestException('Cannot convert a cancelled invoice');
      }
      if (invoice.docType === InvoiceDocType.TAX_INVOICE) {
        throw new BadRequestException('Invoice is already a TAX_INVOICE');
      }

      const business = await tx.business.findFirst({
        where: { id: businessId, deletedAt: null },
      });
      if (!business) {
        throw new NotFoundException('Business not found');
      }

      const conversionDate = requestedDate ?? new Date();
      const allocated = await this.numbering.allocateNextNumber(tx, {
        businessId,
        series: DocumentSeries.INV,
        prefix: business.invoicePrefix,
        documentDate: conversionDate,
        timezone: business.timezone,
        financialYearStartMonth: business.financialYearStartMonth,
      });

      const updated = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          docType: InvoiceDocType.TAX_INVOICE,
          proformaNumber: invoice.number,
          number: allocated.number,
          convertedAt: new Date(),
          invoiceDate: conversionDate,
        },
        include: {
          client: true,
          booking: true,
          lines: { orderBy: { position: 'asc' } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
          payments: { orderBy: { paymentDate: 'desc' } },
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'INVOICE_CONVERTED',
        entity: 'Invoice',
        entityId: updated.id,
        details: {
          proformaNumber: updated.proformaNumber,
          taxInvoiceNumber: updated.number,
          total: updated.total,
        },
      });

      return this.formatInvoiceResponse(updated);
    });
  }

  async cancel(businessId: string, invoiceId: string, userId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId },
        include: {
          payments: { where: { voidedAt: null }, select: { id: true } },
        },
      });
      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }
      if (invoice.cancelledAt) {
        throw new BadRequestException('Invoice is already cancelled');
      }
      if (invoice.payments.length > 0) {
        throw new BadRequestException(
          'Cannot cancel an invoice with active payments. Void all payments first.',
        );
      }

      const cancelledAt = new Date();
      const updated = await tx.invoice.update({
        where: { id: invoice.id },
        data: { cancelledAt },
        include: {
          client: true,
          booking: true,
          lines: { orderBy: { position: 'asc' } },
          paymentSchedules: { orderBy: { dueDate: 'asc' } },
          payments: true,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'INVOICE_CANCELLED',
        entity: 'Invoice',
        entityId: updated.id,
        details: {
          number: updated.number,
          docType: updated.docType,
        },
      });

      return this.formatInvoiceResponse(updated);
    });
  }

  private formatInvoiceResponse<
    T extends {
      total: number;
      cancelledAt: Date | null;
      dueDate: Date;
      paymentSchedules: Array<{ amount: number; dueDate: Date }>;
      payments: Array<{ amount: number; voidedAt?: Date | null }>;
    },
  >(invoice: T) {
    const activeAmounts = invoice.payments
      .filter((p) => !p.voidedAt)
      .map((p) => p.amount);

    const status = deriveInvoicePaymentStatus({
      total: invoice.total,
      cancelledAt: invoice.cancelledAt,
      invoiceDueDate: invoice.dueDate,
      activePaymentAmounts: activeAmounts,
      paymentSchedules: invoice.paymentSchedules,
    });

    return {
      ...invoice,
      paidAmount: status.paidAmount,
      outstandingAmount: status.outstandingAmount,
      paymentStatus: status.paymentStatus,
      nextDueDate: status.nextDueDate,
    };
  }
}
