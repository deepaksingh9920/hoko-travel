import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MoneyBadge } from '@/components/shared/MoneyBadge'
import type { CollectRow } from '@/features/dashboard/data/types'
import { formatPaiseWhole } from '@/lib/format'

export function CollectPanel({
  rows,
  overdueCount,
  nextDue,
}: {
  rows: CollectRow[]
  overdueCount: number
  nextDue?: { detailLabel: string; bookingId?: string } | null
}) {
  return (
    <Card role="region" aria-label="Collect now" className="gap-0 rounded-2xl border-white/10 bg-[var(--surface-dark)] px-6 py-6 text-[var(--ice)] max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted-dark)]">Priority</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h2 className="font-display text-xl font-bold tracking-tight text-[var(--ice)]">Collect now</h2>
        {overdueCount > 0 && <MoneyBadge status="overdue">{overdueCount} overdue</MoneyBadge>}
      </div>
      {rows.length === 0 ? (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-[var(--success-400)]" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[var(--ice)]">Nothing overdue — all clear.</p>
            {nextDue && <p className="text-sm text-[var(--muted-dark)]">Next up: {nextDue.detailLabel}</p>}
          </div>
          {nextDue?.bookingId && (
            <Button asChild size="sm" className="h-9 rounded-xl bg-[var(--ice)] text-[var(--ink)] hover:bg-[var(--ice)]/90">
              <Link to={`/bookings/${nextDue.bookingId}`}>Collect</Link>
            </Button>
          )}
        </div>
      ) : (
        <ul className="mt-4 border-t border-white/10">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-3 border-b border-white/10 py-4 last:border-b-0">
              <span className="min-w-0 flex-1 basis-36">
                <span className="block font-semibold text-[var(--ice)]">{row.clientName}</span>
                <span className="mt-0.5 block font-mono text-xs text-[var(--muted-dark)] min-[641px]:truncate">
                  {row.docLabel} · {row.detailLabel}
                </span>
              </span>
              <strong className="font-mono text-lg text-[var(--ice)]">{formatPaiseWhole(row.amountPaise)}</strong>
              <span className="flex flex-wrap items-center gap-2 max-[640px]:w-full">
                <Button asChild size="sm" className="h-9 rounded-xl bg-[var(--ice)] text-[var(--ink)] hover:bg-[var(--ice)]/90">
                  <Link to={`/bookings/${row.bookingId}`}>Collect</Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-9 rounded-xl border-white/20 bg-transparent text-[var(--ice)] hover:bg-white/10 hover:text-[var(--ice)]">
                  <Link to={`/invoices/${row.invoiceId}`}>Remind</Link>
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
