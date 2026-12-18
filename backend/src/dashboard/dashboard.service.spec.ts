import { DashboardService } from './dashboard.service';

/**
 * Contract test (ADR D2): the summary shape must keep every field the
 * frontend DashboardSummary type requires. Regression guard for the
 * blank-dashboard incident where 9 fields were missing.
 */
describe('DashboardService contract', () => {
  const now = new Date();
  const future = new Date(now.getTime() + 7 * 86_400_000);

  const tx = {
    business: {
      findFirst: async () => ({ timezone: 'Asia/Kolkata', currency: 'INR' }),
    },
    invoice: {
      findMany: async () => [
        {
          id: 'inv1',
          number: 'INV/2026-27/0001',
          docType: 'TAX_INVOICE',
          total: 5900000,
          dueDate: future,
          cancelledAt: null,
          client: { id: 'c1', name: 'Rohan Mehta', phone: null },
          booking: { id: 'b1', title: 'Dubai Family Holiday', travelStart: future },
          paymentSchedules: [],
          payments: [{ amount: 2500000 }],
        },
      ],
    },
    payment: {
      aggregate: async () => ({ _sum: { amount: 2500000 } }),
      count: async () => 1,
      findMany: async () => [{ paymentDate: now, amount: 2500000 }],
    },
    booking: {
      findMany: async (args: { where?: Record<string, unknown> }) =>
        args.where?.travelStart
          ? [
              {
                id: 'b1',
                title: 'Dubai Family Holiday',
                destination: 'Dubai, UAE',
                travelStart: future,
                travelEnd: future,
                client: { id: 'c1', name: 'Rohan Mehta', phone: null },
                _count: { travellers: 2 },
                invoices: [],
              },
            ]
          : [],
    },
  };

  const prisma = {
    runInTenantContext: async (_id: string, fn: (tx: typeof tx) => unknown) => fn(tx),
  };

  it('returns every field the frontend contract requires', async () => {
    const service = new DashboardService(prisma as never);
    const summary = await service.getSummary('biz1');

    expect(Object.keys(summary)).toEqual(
      expect.arrayContaining([
        'currency',
        'totalOutstandingAmount',
        'amountReceivedThisMonth',
        'overdueInvoicesCount',
        'overdueInvoices',
        'upcomingDepartures',
        'upcomingDeparturesWithBalanceDue',
        'recentPayments',
        'recentBookings',
        'openInvoicesCount',
        'receiptsThisMonthCount',
        'receivedTodayPaise',
        'receiptsTodayCount',
        'bookingsThisWeekCount',
        'departingThisWeekCount',
        'futureThisWeekCount',
        'receivedSeries14',
        'agingBuckets',
      ]),
    );
    expect(summary.openInvoicesCount).toBe(1);
    expect(summary.receivedTodayPaise).toBe(2500000);
    expect(summary.receivedSeries14).toHaveLength(14);
    expect(summary.receivedSeries14[13].amountPaise).toBe(2500000);
    expect(summary.agingBuckets[0]).toMatchObject({ label: 'CURRENT', count: 1, amountPaise: 3400000 });
    expect(summary.upcomingDepartures[0]).toMatchObject({ travellerCount: 2 });
  });
});
