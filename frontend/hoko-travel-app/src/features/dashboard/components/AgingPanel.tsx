import type { AgingBucket } from '@/features/dashboard/data/types'
import { Card } from '@/components/ui/card'
import { formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'

const TEXT: Record<AgingBucket['tone'], string> = {
  current: 'text-foreground',
  warning: 'text-[var(--warning)]',
  orange: 'text-orange-600 dark:text-orange-400',
  danger: 'text-destructive',
}

const BAR: Record<AgingBucket['tone'], string> = {
  current: 'bg-primary',
  warning: 'bg-[var(--warning)]',
  orange: 'bg-orange-600',
  danger: 'bg-destructive',
}

export function AgingPanel({ buckets }: { buckets: AgingBucket[] }) {
  const max = Math.max(...buckets.map((b) => b.amountPaise), 1)
  return (
    <Card role="region" aria-label="Outstanding by age" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Collections</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold tracking-tight">Outstanding by age</h2>
        <p className="text-xs text-muted-foreground">Where to chase first - oldest money at right</p>
      </div>
      {buckets.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No outstanding balances.</p>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {buckets.map((bucket) => (
            <div key={bucket.id}>
              <p className="font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground">{bucket.label}</p>
              <p className={cn('mt-2 font-mono text-[21px] font-bold leading-none', TEXT[bucket.tone])}>
                {formatPaiseWhole(bucket.amountPaise)}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn('h-full rounded-full', BAR[bucket.tone])}
                  style={{ width: `${Math.round((bucket.amountPaise / max) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{bucket.note}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
