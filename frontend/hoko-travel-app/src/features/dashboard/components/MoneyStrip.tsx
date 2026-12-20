import { Card } from '@/components/ui/card'
import type { DashboardKpis } from '@/features/dashboard/data/types'
import { formatIndianCount, formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'

function Mini({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'danger' | 'success' }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className={cn('mt-2 font-sans text-2xl font-bold leading-none tracking-tight', tone === 'danger' && 'text-destructive', tone === 'success' && 'text-[var(--success)]')}>
        {value}
      </p>
      {sub && <p className="mt-2 truncate text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

export function MoneyStrip({ kpis }: { kpis: DashboardKpis }) {
  return (
    <Card role="region" aria-label="Today at a glance" className="gap-0 rounded-2xl border-border px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <h2 className="sr-only">Today at a glance</h2>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Counter / Today</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(240px,340px)_2fr]">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Outstanding</p>
          <p className="mt-2 font-sans text-[44px] font-bold leading-none tracking-tight max-[640px]:text-[34px]">
            {formatPaiseWhole(kpis.outstandingPaise)}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {formatIndianCount(kpis.openInvoices)} open invoices (incl. proformas)
            {kpis.proformaOverduePaise > 0 && <> · <span className="font-medium">proforma overdue {formatPaiseWhole(kpis.proformaOverduePaise)}</span></>}
            {kpis.oldestOverdueDays != null && <> · <span className="font-semibold text-destructive">oldest {kpis.oldestOverdueDays}d overdue</span></>}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border pt-5 sm:grid-cols-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <Mini label="Departures today" value={`${kpis.departuresTodayCount} trips`} sub={kpis.nextDepartureLabel ?? undefined} />
          <Mini label="Overdue" value={formatPaiseWhole(kpis.overduePaise)} sub={`${kpis.overdueCount} invoices${kpis.oldestOverdueDays != null ? ` · oldest ${kpis.oldestOverdueDays}d` : ''}`} tone="danger" />
          <Mini label="Received today" value={formatPaiseWhole(kpis.receivedTodayPaise)} sub={`${kpis.receiptsToday} receipts issued`} tone="success" />
          <Mini label="Bookings this week" value={formatIndianCount(kpis.bookingsThisWeek)} sub={`${kpis.departingThisWeek} departing · ${kpis.futureThisWeek} future`} />
        </div>
      </div>
    </Card>
  )
}
