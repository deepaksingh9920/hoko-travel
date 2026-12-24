import { describe, expect, it } from 'vitest'
import { scheduleStatuses } from './schedule-status'
import type { Invoice } from '@/features/billing/types/invoice'

function invoice(over: Partial<Invoice>): Pick<Invoice, 'payments' | 'paymentSchedules'> {
  return { payments: [], paymentSchedules: [], ...over } as Pick<Invoice, 'payments' | 'paymentSchedules'>
}

const pay = (amount: number, voidedAt: string | null = null) =>
  ({ id: `p${amount}`, amount, voidedAt }) as NonNullable<Invoice['payments']>[number]
const due = (amount: number, dueDate: string) =>
  ({ id: `s${amount}`, label: 'X', dueDate, amount }) as NonNullable<Invoice['paymentSchedules']>[number]

describe('scheduleStatuses', () => {
  it('marks the first schedule paid when payments cover it, rest due', () => {
    expect(
      scheduleStatuses(
        invoice({
          payments: [pay(5_000_000)],
          paymentSchedules: [due(5_000_000, '2026-12-01'), due(6_780_000, '2027-01-10')],
        }),
        '2026-12-23',
      ),
    ).toEqual(['paid', 'due'])
  })

  it('flags a past-due unpaid schedule as overdue', () => {
    expect(
      scheduleStatuses(
        invoice({ payments: [], paymentSchedules: [due(100, '2026-12-01'), due(100, '2026-12-30')] }),
        '2026-12-23',
      ),
    ).toEqual(['overdue', 'due'])
  })

  it('ignores voided payments when covering schedules', () => {
    expect(
      scheduleStatuses(
        invoice({ payments: [pay(5_000_000, '2026-12-10T10:00:00+05:30')], paymentSchedules: [due(5_000_000, '2026-12-01')] }),
        '2026-12-23',
      ),
    ).toEqual(['overdue'])
  })
})
