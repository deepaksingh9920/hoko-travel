import { formatPaiseWhole } from '@/lib/format'
import type { Invoice } from '@/features/billing/types/invoice'
import type { DerivedPaymentStatus } from '@/features/billing/types/payment'

export type PaymentStatusTone = 'success' | 'warning' | 'danger' | 'neutral'

export function paymentStatusLabel(status: DerivedPaymentStatus | null): string {
  switch (status) {
    case 'PAID':
      return 'Paid'
    case 'PARTIAL':
      return 'Partial'
    case 'UNPAID':
      return 'Unpaid'
    case 'OVERDUE':
      return 'Overdue'
    case 'OVERDUE_PARTIAL':
      return 'Overdue · partial'
    default:
      return '—'
  }
}

/** Register-row status line: `15D OVERDUE`, `₹62,000 DUE`, `PAID`, … */
export function invoiceRowStatusText(invoice: Invoice): string {
  if (invoice.cancelledAt) return 'Cancelled'
  if (invoice.paymentStatus === 'OVERDUE' || invoice.paymentStatus === 'OVERDUE_PARTIAL') {
    if (invoice.nextDueDate) {
      const days = Math.max(
        0,
        Math.floor((Date.now() - new Date(invoice.nextDueDate).getTime()) / 86_400_000),
      )
      return `${days}D OVERDUE`
    }
    return 'OVERDUE'
  }
  if (invoice.paymentStatus === 'PARTIAL') return `${formatPaiseWhole(invoice.outstandingAmount)} DUE`
  return paymentStatusLabel(invoice.paymentStatus).toUpperCase()
}

export function invoiceRowStatusToneClass(invoice: Invoice): string {
  if (invoice.cancelledAt) return 'text-muted-foreground'
  const tone = paymentStatusTone(invoice.paymentStatus)
  if (tone === 'success') return 'text-[var(--success)]'
  if (tone === 'danger') return 'text-destructive'
  if (tone === 'warning') return 'text-amber-700 dark:text-amber-400'
  return 'text-muted-foreground'
}

export function paymentStatusTone(status: DerivedPaymentStatus | null): PaymentStatusTone {
  switch (status) {
    case 'PAID':
      return 'success'
    case 'PARTIAL':
      return 'warning'
    case 'OVERDUE':
    case 'OVERDUE_PARTIAL':
      return 'danger'
    default:
      return 'neutral'
  }
}
