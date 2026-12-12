import { deriveInvoicePaymentStatus } from './payment-status.util';

describe('deriveInvoicePaymentStatus', () => {
  const futureDue = new Date('2027-01-15T00:00:00Z');
  const pastDue = new Date('2026-01-15T00:00:00Z');
  const now = new Date('2026-12-12T12:00:00Z');

  it('returns null status for cancelled invoices', () => {
    const result = deriveInvoicePaymentStatus({
      total: 100000,
      cancelledAt: new Date('2026-12-01T00:00:00Z'),
      invoiceDueDate: pastDue,
      activePaymentAmounts: [],
      asOf: now,
    });

    expect(result.paymentStatus).toBeNull();
    expect(result.outstandingAmount).toBe(0);
  });

  it('returns PAID when active payments cover invoice total', () => {
    const result = deriveInvoicePaymentStatus({
      total: 100000,
      cancelledAt: null,
      invoiceDueDate: pastDue,
      activePaymentAmounts: [40000, 60000],
      asOf: now,
    });

    expect(result.paymentStatus).toBe('PAID');
    expect(result.paidAmount).toBe(100000);
    expect(result.outstandingAmount).toBe(0);
  });

  it('uses next unpaid payment schedule row for overdue determination', () => {
    const schedules = [
      { amount: 40000, dueDate: pastDue },
      { amount: 60000, dueDate: futureDue },
    ];

    // Advance row (40,000) is paid; next unpaid row (60,000) is due in the future -> PARTIAL
    const partial = deriveInvoicePaymentStatus({
      total: 100000,
      cancelledAt: null,
      invoiceDueDate: pastDue,
      activePaymentAmounts: [40000],
      paymentSchedules: schedules,
      asOf: now,
    });
    expect(partial.paymentStatus).toBe('PARTIAL');
    expect(partial.nextDueDate).toEqual(futureDue);

    // Less than advance row paid -> advance row (pastDue) is unpaid -> OVERDUE_PARTIAL
    const overduePartial = deriveInvoicePaymentStatus({
      total: 100000,
      cancelledAt: null,
      invoiceDueDate: futureDue,
      activePaymentAmounts: [20000],
      paymentSchedules: schedules,
      asOf: now,
    });
    expect(overduePartial.paymentStatus).toBe('OVERDUE_PARTIAL');
    expect(overduePartial.nextDueDate).toEqual(pastDue);
  });

  it('returns OVERDUE or UNPAID when no payments exist', () => {
    expect(
      deriveInvoicePaymentStatus({
        total: 100000,
        cancelledAt: null,
        invoiceDueDate: pastDue,
        activePaymentAmounts: [],
        asOf: now,
      }).paymentStatus,
    ).toBe('OVERDUE');

    expect(
      deriveInvoicePaymentStatus({
        total: 100000,
        cancelledAt: null,
        invoiceDueDate: futureDue,
        activePaymentAmounts: [],
        asOf: now,
      }).paymentStatus,
    ).toBe('UNPAID');
  });
});
