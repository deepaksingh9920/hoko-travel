import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { DepartureRow } from '@/features/dashboard/data/types'
import { formatPaiseWhole } from '@/lib/format'
import { cn } from '@/lib/utils'

function remind(row: DepartureRow) {
  const text = encodeURIComponent(`Hi ${row.clientName}, a gentle reminder: balance of ${formatPaiseWhole(row.statusAmountPaise ?? 0)} for ${row.title} is due. Please share the payment confirmation.`)
  const phone = (row.clientPhone ?? '').replace(/\D/g, '')
  window.open(phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
}

export function DeparturesPanel({ departures }: { departures: DepartureRow[] }) {
  return (
    <Card role="region" aria-label="Departures and readiness" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Travel</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Departures &amp; readiness</h2>
      {departures.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No upcoming departures.</p>
      ) : (
        <ul className="mt-2 grid gap-1">
          {departures.map((row) => {
            const isToday = row.dayLabel === 'TODAY'
            const isVisa = row.status === 'visa'
            const amount = row.statusAmountPaise ?? 0
            const hasDue = amount > 0 && !isVisa
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted">
                <Link to={`/bookings/${row.bookingId}`} aria-label={`Open booking ${row.title}`} className="group flex min-w-0 flex-1 basis-36 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span aria-hidden="true" className={cn('flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl', isToday ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary')}>
                    <span className={cn('font-display font-bold leading-none', isToday ? 'text-[15px]' : 'text-lg')}>{isToday ? 'Today' : row.dayLabel}</span>
                    <span className="mt-0.5 text-[10px] font-bold uppercase leading-none tracking-wider opacity-80">{row.subLabel}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[17px] font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">{row.routeLabel}</span>
                    <span className="block text-xs text-muted-foreground min-[641px]:truncate">{row.title} · {row.clientName}{row.travellers != null ? ` · ${row.travellers} traveller${row.travellers === 1 ? '' : 's'}` : ''}</span>
                  </span>
                </Link>
                <span className="flex flex-wrap items-center gap-2 max-[640px]:w-full max-[640px]:pl-[68px]">
                  <span className="min-w-24 text-right max-[640px]:text-left">
                    <span className="block text-[10px] font-medium text-muted-foreground">{isVisa ? 'Visa in progress' : 'Balance due'}</span>
                    <span className={cn('block font-mono text-[15px] font-bold leading-tight', hasDue ? 'text-destructive' : 'text-muted-foreground')}>{isVisa ? 'In progress' : formatPaiseWhole(amount)}</span>
                  </span>
                  {hasDue && <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => remind(row)}>Send reminder</Button>}
                  {hasDue && <Button asChild size="sm" className="h-9 rounded-xl max-[640px]:ml-auto"><Link to={`/bookings/${row.bookingId}`}>Collect</Link></Button>}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
