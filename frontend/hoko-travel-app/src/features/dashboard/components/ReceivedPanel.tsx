import { Card } from '@/components/ui/card'
import type { ReceivedDay } from '@/features/dashboard/data/types'
import { formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ReceivedPanelProps {
  monthLabel: string
  receivedMonthPaise: number
  receivedCount: number
  receivedRangeLabel: string
  series: ReceivedDay[]
  todayLabel: string
  yesterdayLabel: string
  outstandingPaise: number
}

export function ReceivedPanel({
  monthLabel,
  receivedMonthPaise,
  receivedCount,
  receivedRangeLabel,
  series,
  todayLabel,
  yesterdayLabel,
  outstandingPaise,
}: ReceivedPanelProps) {
  const max = Math.max(...series.map((d) => d.amountPaise), 1)
  const denom = receivedMonthPaise + outstandingPaise
  const fillPct = denom > 0 ? Math.round((receivedMonthPaise / denom) * 100) : 0

  return (
    <Card role="region" aria-label="Received" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Money in</p>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-[var(--success)]" style={{ width: `${fillPct}%` }} />
      </div>
      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Received · {monthLabel}</p>
      <p className="mt-1 font-mono text-[34px] font-bold leading-none tracking-tight max-[640px]:text-[28px]">
        {formatPaiseWhole(receivedMonthPaise)}
      </p>
      <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Last 14 days received</p>
      <div
        role="img"
        aria-label="Bar chart of receipts received over the last 14 days, today highest"
        className="mt-2 flex h-11 items-end gap-1"
      >
        {series.map((day, i) => (
          <span
            key={`${day.label}-${i}`}
            title={`${day.label} · ${formatPaiseWhole(day.amountPaise)}`}
            className={cn(
              'flex-1 rounded-[4px]',
              day.isToday ? 'bg-[var(--amber-400)]' : 'bg-primary/60',
            )}
            style={{ height: `${Math.max(6, Math.round((day.amountPaise / max) * 34))}px` }}
          />
        ))}
      </div>
      <p className="mt-3 font-mono text-xs text-muted-foreground">
        {receivedCount} receipts · {receivedRangeLabel}
      </p>
      <p className="mt-2 font-mono text-xs">
        <span className="font-semibold text-amber-700 dark:text-[var(--amber-400)]">Today</span>
        {todayLabel.replace(/^Today/, '')}
        <span className="text-muted-foreground"> · {yesterdayLabel}</span>
      </p>
    </Card>
  )
}
