export type DerivedPaymentStatus =
  'PAID' | 'PARTIAL' | 'OVERDUE_PARTIAL' | 'OVERDUE' | 'UNPAID';

export interface ScheduleRowForStatus {
  amount: number;
  dueDate: Date;
}

export interface PaymentStatusResult {
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: DerivedPaymentStatus | null;
  nextDueDate: Date | null;
}

export function deriveInvoicePaymentStatus(params: {
  total: number;
  cancelledAt: Date | null;
  invoiceDueDate: Date;
  activePaymentAmounts: number[];
  paymentSchedules?: ScheduleRowForStatus[];
  asOf?: Date;
}): PaymentStatusResult {
  const paidAmount = params.activePaymentAmounts.reduce(
    (sum, amt) => sum + amt,
    0,
  );
  const outstandingAmount = Math.max(0, params.total - paidAmount);

  // Cancelled invoices have no payment status.
  if (params.cancelledAt !== null) {
    return {
      paidAmount,
      outstandingAmount: 0,
      paymentStatus: null,
      nextDueDate: null,
    };
  }

  if (paidAmount >= params.total) {
    return {
      paidAmount,
      outstandingAmount: 0,
      paymentStatus: 'PAID',
      nextDueDate: null,
    };
  }

  const now = params.asOf ?? new Date();
  let applicableDueDate = params.invoiceDueDate;

  if (params.paymentSchedules && params.paymentSchedules.length > 0) {
    const sorted = [...params.paymentSchedules].sort(
      (a, b) => a.dueDate.getTime() - b.dueDate.getTime(),
    );
    let cumulative = 0;
    for (const row of sorted) {
      cumulative += row.amount;
      if (paidAmount < cumulative) {
        applicableDueDate = row.dueDate;
        break;
      }
    }
  }

  const isOverdue = applicableDueDate.getTime() < now.getTime();

  let paymentStatus: DerivedPaymentStatus;
  if (paidAmount > 0) {
    paymentStatus = isOverdue ? 'OVERDUE_PARTIAL' : 'PARTIAL';
  } else {
    paymentStatus = isOverdue ? 'OVERDUE' : 'UNPAID';
  }

  return {
    paidAmount,
    outstandingAmount,
    paymentStatus,
    nextDueDate: applicableDueDate,
  };
}
