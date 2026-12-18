import type { ActivityItem } from '@/features/dashboard/data/types'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function ActivityPanel({ items }: { items: ActivityItem[] }) {
  return (
    <Card role="region" aria-label="Recent activity" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Activity</p>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold tracking-tight">Recent activity</h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Last 24h</span>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No recent activity in the last 24 hours.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-3 border-b border-border py-4 last:border-b-0">
              <span className="w-[74px] shrink-0 font-mono text-xs text-muted-foreground">{item.timeLabel}</span>
              <span className="min-w-0 flex-1">
                <strong className="font-semibold">{item.title}</strong>{' '}
                <span className="text-sm text-muted-foreground">— {item.detail}</span>
              </span>
              {item.amountLabel && (
                <strong
                  className={cn(
                    'shrink-0 font-mono text-sm',
                    item.tone === 'success' ? 'text-[var(--success)]' : 'text-muted-foreground',
                  )}
                >
                  {item.amountLabel}
                </strong>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
