import { moneyStatusOf } from '@/features/bookings/data/grouping'
import { formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Booking } from '@/features/bookings/types'

const STATUS_LABEL = {
  due: 'Balance due',
  settled: 'Settled',
  none: 'No invoice yet',
} as const

const CHIP_TONES = {
  due: 'bg-destructive/10 text-destructive',
  settled: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  none: 'bg-muted text-muted-foreground',
} as const

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</dt>
      <dd className={cn('mt-1.5 font-mono text-2xl font-bold tracking-tight', tone ?? 'text-foreground')}>{value}</dd>
    </div>
  )
}

/** Money/status card — sits on the right of the booking detail (Salesforce-style split). */
export function BookingMoneyPanel({ booking }: { booking: Booking }) {
  const money = moneyStatusOf(booking)

  return (
    <section aria-label="Money summary" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Money</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Status</h2>
        </div>
        <span className={cn('rounded-xl px-2.5 py-1 text-xs font-semibold', CHIP_TONES[money.status])}>
          {STATUS_LABEL[money.status]}
        </span>
      </div>

      {money.status === 'none' && (
        <p className="mt-4 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed text-muted-foreground">
          No invoice yet for this booking. Raise a proforma or invoice to start tracking what is owed.
        </p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 xl:grid-cols-2">
        <Stat label="Invoiced" value={formatPaiseWhole(booking.totalInvoicedPaise ?? 0)} />
        <Stat label="Paid" value={formatPaiseWhole(booking.totalPaidPaise ?? 0)} tone="text-[var(--success)]" />
        <Stat
          label="Balance due"
          value={formatPaiseWhole(money.balanceDuePaise)}
          tone={money.status === 'due' ? 'text-destructive' : 'text-muted-foreground'}
        />
        {booking.amountChargedPaise != null && (
          <Stat label="Amount charged" value={formatPaiseWhole(booking.amountChargedPaise)} />
        )}
        {(booking.advanceReceivedPaise ?? 0) > 0 && (
          <Stat label="Advance received" value={formatPaiseWhole(booking.advanceReceivedPaise ?? 0)} tone="text-[var(--success)]" />
        )}
      </dl>

      {booking.amountChargedPaise == null && (
        <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          Package cost not recorded yet — use <span className="font-medium text-foreground">Edit booking</span> to add the amount charged.
        </p>
      )}
    </section>
  )
}
