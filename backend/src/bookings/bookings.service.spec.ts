import { BookingsService } from './bookings.service';

/**
 * Contract test (ADR D2): list/detail must carry the money totals the
 * frontend Booking type declares. Regression guard for the ₹0/SETTLED
 * booking-detail bug.
 */
describe('BookingsService money totals', () => {
  const invoiceRow = {
    total: 5900000,
    cancelledAt: null,
    payments: [{ amount: 2500000 }],
  };
  const cancelledRow = {
    total: 100000,
    cancelledAt: new Date('2026-12-01T00:00:00Z'),
    payments: [{ amount: 100000 }],
  };

  const tx = {
    booking: {
      findMany: async () => [
        {
          id: 'b1',
          title: 'Dubai Family Holiday',
          _count: { travellers: 1, services: 1, invoices: 2 },
          invoices: [invoiceRow, cancelledRow],
        },
      ],
      count: async () => 1,
      findFirst: async () => ({
        id: 'b1',
        title: 'Dubai Family Holiday',
        invoices: [invoiceRow, cancelledRow],
      }),
    },
  };
  const prisma = {
    runInTenantContext: async (_id: string, fn: (tx: typeof tx) => unknown) => fn(tx),
  };
  const service = new BookingsService(prisma as never, {} as never);

  it('list: aggregates non-cancelled invoices and strips the money rows', async () => {
    const result = await service.list('biz1', {
      page: 1,
      limit: 20,
      skip: 0,
      sortOrder: 'desc',
    } as never);
    expect(result.items[0]).toMatchObject({
      totalInvoicedPaise: 5900000,
      totalPaidPaise: 2500000,
      balanceDuePaise: 3400000,
    });
    expect(result.items[0]).not.toHaveProperty('invoices');
  });

  it('detail: aggregates excluding cancelled invoices', async () => {
    const booking = await service.getById('biz1', 'b1');
    expect(booking).toMatchObject({
      totalInvoicedPaise: 5900000,
      totalPaidPaise: 2500000,
      balanceDuePaise: 3400000,
    });
  });

  it('create: travel start date is mandatory', async () => {
    const createTx = {
      client: { findFirst: async () => ({ id: 'c1', name: 'Client' }) },
      booking: { create: async () => ({}) },
    };
    const createPrisma = {
      runInTenantContext: async (_id: string, fn: (tx: typeof createTx) => unknown) =>
        fn(createTx),
    };
    const createService = new BookingsService(createPrisma as never, {
      record: async () => undefined,
    } as never);
    await expect(
      createService.create('biz1', 'u1', {
        clientId: '11111111-1111-4111-8111-111111111111',
        title: 'Dubai Trip',
      }),
    ).rejects.toThrow(/travelStart/);
  });
});
