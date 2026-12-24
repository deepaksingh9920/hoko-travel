import type { Invoice } from '@/features/billing/types/invoice'
import { todayIstKey } from '@/lib/format'

export type ScheduleStatus = 'paid' | 'overdue' | 'due'

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  paid: 'Paid',
  overdue: 'Overdue',
  due: 'Due',
}

/**
 * Status per payment schedule, in order: payments collected so far (voided ones
 * excluded) are applied to schedules oldest-first, so a covered row reads Paid.
 */
export function scheduleStatuses(
  invoice: Pick<Invoice, 'payments' | 'paymentSchedules'>,
  today: string = todayIstKey(),
): ScheduleStatus[] {
  const collected = (invoice.payments ?? [])
    .filter((payment) => !payment.voidedAt)
    .reduce((sum, payment) => sum + payment.amount, 0)

  let cumulativeDue = 0
  return (invoice.paymentSchedules ?? []).map((schedule) => {
    cumulativeDue += schedule.amount
    if (collected >= cumulativeDue) return 'paid'
    if (schedule.dueDate && schedule.dueDate < today) return 'overdue'
    return 'due'
  })
}
