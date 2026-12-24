import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'
import { scheduleStatuses, SCHEDULE_STATUS_LABEL } from '@/features/billing/data/schedule-status'
import type { Invoice } from '@/features/billing/types/invoice'
import type { Payment } from '@/features/billing/types/payment'
import { RecordPaymentForm } from './RecordPaymentForm'

interface InvoicePaymentsSectionProps {
  invoice: Invoice
  onVoid: (payment: Payment) => void
  defaultOpenPayment?: boolean
  /** Voiding money is an owner-only action — staff never see the control. */
  canVoid?: boolean
}

const STATUS_TONE: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  overdue: 'bg-destructive/10 text-destructive',
  due: 'bg-muted text-muted-foreground',
}

export function InvoicePaymentsSection({ invoice, onVoid, defaultOpenPayment = false, canVoid = true }: InvoicePaymentsSectionProps) {
  const [showPayForm, setShowPayForm] = useState(defaultOpenPayment)
  const cancelled = !!invoice.cancelledAt
  const payments = invoice.payments ?? []
  const scheduleStatus = scheduleStatuses(invoice)

  return (
    <div className="no-print grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <section aria-label="Payments" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Collections</p>
              <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Payments</h2>
            </div>
            {!cancelled && invoice.outstandingAmount > 0 && (
              <Button size="sm" className="h-9 rounded-xl" onClick={() => setShowPayForm((v) => !v)}>
                {showPayForm ? 'Close' : 'Record payment'}
              </Button>
            )}
          </div>

          {cancelled ? (
            <p className="py-4 text-sm text-muted-foreground">This invoice was cancelled.</p>
          ) : invoice.outstandingAmount === 0 ? (
            <p className="py-4 text-sm font-medium text-[var(--success)]">Paid in full.</p>
          ) : showPayForm ? (
            <div className="mt-3">
              <RecordPaymentForm
                invoice={invoice}
                bookingId={invoice.bookingId}
                onRecorded={() => setShowPayForm(false)}
                onCancel={() => setShowPayForm(false)}
              />
            </div>
          ) : null}

          {payments.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No payments recorded yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 basis-36">
                    <span className="block font-mono font-bold">{payment.receiptNumber}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(payment.paymentDate)} · {payment.mode}
                      {payment.reference ? ` · ${payment.reference}` : ''}
                      {payment.voidedAt ? ' · Voided' : ''}
                    </span>
                  </span>
                  <span className="font-mono font-semibold">{formatPaiseWhole(payment.amount)}</span>
                  {!payment.voidedAt && !cancelled && canVoid && (
                    <Button
                      type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Void payment ${payment.receiptNumber}`}
                      onClick={() => onVoid(payment)}
                    >
                      Void
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {invoice.paymentSchedules && invoice.paymentSchedules.length > 0 && (
          <section aria-label="Payment schedule" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
            <h2 className="font-display text-[17px] font-bold tracking-tight">Payment schedule</h2>
            <ul className="mt-2 divide-y divide-border">
              {invoice.paymentSchedules.map((schedule, index) => {
                const status = scheduleStatus[index] ?? 'due'
                return (
                  <li key={schedule.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{schedule.label}</span>
                      <span className="block font-mono text-xs text-muted-foreground">
                        Due {formatDate(schedule.dueDate)}
                      </span>
                    </span>
                    <span className={cn('rounded-xl px-2 py-0.5 text-[11px] font-semibold', STATUS_TONE[status])}>
                      {SCHEDULE_STATUS_LABEL[status]}
                    </span>
                    <span className="font-mono font-semibold">{formatPaiseWhole(schedule.amount)}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
  )
}
