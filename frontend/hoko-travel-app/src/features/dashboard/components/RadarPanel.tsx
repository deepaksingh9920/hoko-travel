import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import type { RadarItem } from '@/features/dashboard/data/types'
import { cn } from '@/lib/utils'

const DOT: Record<RadarItem['tone'], string> = {
  danger: 'bg-destructive',
  warning: 'bg-[var(--warning)]',
  primary: 'bg-primary',
}

export function RadarPanel({ items }: { items: RadarItem[] }) {
  return (
    <Card role="region" aria-label="Operations radar" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Attention</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Operations radar</h2>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing needs attention right now.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 border-b border-border py-4 last:border-b-0">
              <span aria-hidden="true" className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', DOT[item.tone])} />
              {item.bookingId ? (
                <Link
                  to={`/bookings/${item.bookingId}`}
                  className="group min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="block font-semibold group-hover:underline group-hover:underline-offset-4">{item.title}</span>
                  <span className="block text-xs text-muted-foreground">{item.detail}</span>
                </Link>
              ) : (
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{item.title}</span>
                  <span className="block text-xs text-muted-foreground">{item.detail}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
