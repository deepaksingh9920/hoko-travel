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

const DAY_MS = 86_400_000;

// Same support limit as getMonthBoundsInTimezone: Asia/Kolkata or UTC.
function tzOffsetMinutes(timezone: string): number {
  return timezone === 'Asia/Kolkata' ? 330 : 0;
}

function dayKeyInTimezone(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function dayStartInTimezone(date: Date, timezone: string, dayOffset = 0): Date {
  const [y, m, d] = dayKeyInTimezone(date, timezone).split('-').map(Number);
  return new Date(
    Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + dayOffset, 0, 0, 0) -
      tzOffsetMinutes(timezone) * 60_000,
  );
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
        monthPaymentCount,
        paymentsLast14,
        bookingsCreatedThisWeek,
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
        tx.payment.count({
          where: {
            businessId,
            voidedAt: null,
            paymentDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
        }),
        tx.payment.findMany({
          where: {
            businessId,
            voidedAt: null,
            paymentDate: {
              gte: dayStartInTimezone(now, business.timezone, -13),
            },
          },
          select: { paymentDate: true, amount: true },
        }),
        tx.booking.findMany({
          where: {
            businessId,
            deletedAt: null,
            createdAt: { gte: new Date(now.getTime() - 7 * DAY_MS) },
          },
          select: { travelStart: true },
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
            _count: { select: { travellers: true } },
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
      let openInvoicesCount = 0;
      const agingBuckets = [
        { label: 'CURRENT', amountPaise: 0, count: 0 },
        { label: '1–30D OVERDUE', amountPaise: 0, count: 0 },
        { label: '31–60 DAYS', amountPaise: 0, count: 0 },
        { label: '60+ DAYS', amountPaise: 0, count: 0 },
      ];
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

        if (status.outstandingAmount > 0) {
          openInvoicesCount++;
          const due = status.nextDueDate;
          const daysOverdue = due
            ? Math.floor((now.getTime() - due.getTime()) / DAY_MS)
            : 0;
          const bucket =
            !due || daysOverdue < 1
              ? agingBuckets[0]
              : daysOverdue <= 30
                ? agingBuckets[1]
                : daysOverdue <= 60
                  ? agingBuckets[2]
                  : agingBuckets[3];
          bucket.amountPaise += status.outstandingAmount;
          bucket.count++;
        }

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
          travellerCount: booking._count.travellers,
          totalInvoiced,
          totalPaid,
          balanceDue,
        };
      });

      const upcomingDeparturesWithBalanceDue = upcomingDepartures.filter(
        (b) => b.balanceDue > 0,
      );

      const tz = business.timezone;
      const paidByDay = new Map<string, number>();
      for (const p of paymentsLast14) {
        const key = dayKeyInTimezone(p.paymentDate, tz);
        paidByDay.set(key, (paidByDay.get(key) ?? 0) + p.amount);
      }
      const receivedSeries14 = Array.from({ length: 14 }, (_, i) => {
        const key = dayKeyInTimezone(dayStartInTimezone(now, tz, i - 13), tz);
        return { date: key, amountPaise: paidByDay.get(key) ?? 0 };
      });
      const todayKey = dayKeyInTimezone(now, tz);
      const todayStart = dayStartInTimezone(now, tz);
      const departingThisWeekCount = bookingsCreatedThisWeek.filter(
        (b) =>
          b.travelStart !== null &&
          b.travelStart.getTime() >= todayStart.getTime() &&
          b.travelStart.getTime() < todayStart.getTime() + 7 * DAY_MS,
      ).length;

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
        openInvoicesCount,
        receiptsThisMonthCount: monthPaymentCount,
        receivedTodayPaise: paidByDay.get(todayKey) ?? 0,
        receiptsTodayCount: paymentsLast14.filter(
          (p) => dayKeyInTimezone(p.paymentDate, tz) === todayKey,
        ).length,
        // Bookings created in the last 7 days; departingThisWeek is the subset
        // travelling in the next 7 days, futureThisWeek is the remainder.
        bookingsThisWeekCount: bookingsCreatedThisWeek.length,
        departingThisWeekCount,
        futureThisWeekCount:
          bookingsCreatedThisWeek.length - departingThisWeekCount,
        receivedSeries14,
        agingBuckets,
      };
    });
  }
}
