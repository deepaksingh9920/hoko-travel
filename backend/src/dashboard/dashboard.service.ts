import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { deriveInvoicePaymentStatus } from '../payments/payment-status.util';

function getMonthBoundsInTimezone(
  now: Date,
  timezone: string,
): {
  monthStart: Date;
  nextMonthStart: Date;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const year = Number(
    parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear(),
  );
  const month = Number(
    parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1,
  );

  // Convert local month start in Asia/Kolkata (+05:30) or fallback UTC
  if (timezone === 'Asia/Kolkata') {
    const startUtcMs = Date.UTC(year, month - 1, 1, 0, 0, 0) - 330 * 60 * 1000;
    const nextUtcMs = Date.UTC(year, month, 1, 0, 0, 0) - 330 * 60 * 1000;
    return {
      monthStart: new Date(startUtcMs),
      nextMonthStart: new Date(nextUtcMs),
    };
  }

  return {
    monthStart: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)),
    nextMonthStart: new Date(Date.UTC(year, month, 1, 0, 0, 0)),
  };
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(businessId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const business = await tx.business.findFirst({
        where: { id: businessId, deletedAt: null },
        select: { timezone: true, currency: true },
      });
      if (!business) {
        throw new NotFoundException('Business not found');
      }

      const now = new Date();
      const { monthStart, nextMonthStart } = getMonthBoundsInTimezone(
        now,
        business.timezone,
      );

      const [
        activeInvoices,
        monthPaymentAgg,
        upcomingBookings,
        recentPayments,
        recentBookings,
      ] = await Promise.all([
        tx.invoice.findMany({
          where: { businessId, cancelledAt: null },
          include: {
            client: { select: { id: true, name: true, phone: true } },
            booking: { select: { id: true, title: true, travelStart: true } },
            paymentSchedules: { orderBy: { dueDate: 'asc' } },
            payments: { where: { voidedAt: null }, select: { amount: true } },
          },
          orderBy: { dueDate: 'asc' },
        }),
        tx.payment.aggregate({
          where: {
            businessId,
            voidedAt: null,
            paymentDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          _sum: { amount: true },
        }),
        tx.booking.findMany({
          where: {
            businessId,
            deletedAt: null,
            travelStart: { gte: now },
          },
          orderBy: { travelStart: 'asc' },
          take: 20,
          include: {
            client: { select: { id: true, name: true, phone: true } },
            invoices: {
              where: { businessId, cancelledAt: null },
              include: {
                payments: {
                  where: { voidedAt: null },
                  select: { amount: true },
                },
                paymentSchedules: { orderBy: { dueDate: 'asc' } },
              },
            },
          },
        }),
        tx.payment.findMany({
          where: { businessId, voidedAt: null },
          orderBy: { paymentDate: 'desc' },
          take: 10,
          include: {
            invoice: {
              select: {
                id: true,
                number: true,
                client: { select: { id: true, name: true } },
              },
            },
          },
        }),
        tx.booking.findMany({
          where: { businessId, deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            client: { select: { id: true, name: true } },
          },
        }),
      ]);

      let totalOutstandingAmount = 0;
      const overdueInvoices: Array<{
        id: string;
        number: string;
        docType: string;
        client: { id: string; name: string; phone: string | null };
        booking: { id: string; title: string; travelStart: Date | null };
        total: number;
        paidAmount: number;
        outstandingAmount: number;
        paymentStatus: string;
        nextDueDate: Date | null;
      }> = [];

      for (const inv of activeInvoices) {
        const status = deriveInvoicePaymentStatus({
          total: inv.total,
          cancelledAt: inv.cancelledAt,
          invoiceDueDate: inv.dueDate,
          activePaymentAmounts: inv.payments.map((p) => p.amount),
          paymentSchedules: inv.paymentSchedules,
          asOf: now,
        });

        totalOutstandingAmount += status.outstandingAmount;

        if (
          status.paymentStatus === 'OVERDUE' ||
          status.paymentStatus === 'OVERDUE_PARTIAL'
        ) {
          overdueInvoices.push({
            id: inv.id,
            number: inv.number,
            docType: inv.docType,
            client: inv.client,
            booking: inv.booking,
            total: inv.total,
            paidAmount: status.paidAmount,
            outstandingAmount: status.outstandingAmount,
            paymentStatus: status.paymentStatus,
            nextDueDate: status.nextDueDate,
          });
        }
      }

      const upcomingDepartures = upcomingBookings.map((booking) => {
        let totalInvoiced = 0;
        let totalPaid = 0;
        for (const inv of booking.invoices) {
          totalInvoiced += inv.total;
          totalPaid += inv.payments.reduce((s, p) => s + p.amount, 0);
        }
        const balanceDue = Math.max(0, totalInvoiced - totalPaid);

        return {
          id: booking.id,
          title: booking.title,
          destination: booking.destination,
          travelStart: booking.travelStart,
          travelEnd: booking.travelEnd,
          client: booking.client,
          totalInvoiced,
          totalPaid,
          balanceDue,
        };
      });

      const upcomingDeparturesWithBalanceDue = upcomingDepartures.filter(
        (b) => b.balanceDue > 0,
      );

      return {
        currency: business.currency,
        totalOutstandingAmount,
        amountReceivedThisMonth: monthPaymentAgg._sum.amount ?? 0,
        overdueInvoicesCount: overdueInvoices.length,
        overdueInvoices,
        upcomingDepartures,
        upcomingDeparturesWithBalanceDue,
        recentPayments,
        recentBookings,
      };
    });
  }
}
