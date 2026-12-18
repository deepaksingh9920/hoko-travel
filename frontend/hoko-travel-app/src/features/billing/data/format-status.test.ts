import { describe, expect, it } from 'vitest'
import { paymentStatusLabel, paymentStatusTone } from './format-status'

describe('paymentStatusLabel', () => {
  it('labels every derived status', () => {
    expect(paymentStatusLabel('PAID')).toBe('Paid')
    expect(paymentStatusLabel('PARTIAL')).toBe('Partial')
    expect(paymentStatusLabel('UNPAID')).toBe('Unpaid')
    expect(paymentStatusLabel('OVERDUE')).toBe('Overdue')
    expect(paymentStatusLabel('OVERDUE_PARTIAL')).toBe('Overdue · partial')
    expect(paymentStatusLabel(null)).toBe('—')
  })
})

describe('paymentStatusTone', () => {
  it('maps statuses to tones', () => {
    expect(paymentStatusTone('PAID')).toBe('success')
    expect(paymentStatusTone('PARTIAL')).toBe('warning')
    expect(paymentStatusTone('OVERDUE')).toBe('danger')
    expect(paymentStatusTone('OVERDUE_PARTIAL')).toBe('danger')
    expect(paymentStatusTone('UNPAID')).toBe('neutral')
    expect(paymentStatusTone(null)).toBe('neutral')
  })
})
