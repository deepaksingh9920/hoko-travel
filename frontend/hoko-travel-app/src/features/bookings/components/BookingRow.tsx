import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { moneyStatusOf } from '@/features/bookings/data/grouping'
import { formatPaiseWhole } from '@/lib/format'
import type { Booking } from '@/features/bookings/types'
import { cn } from '@/lib/utils'

const TZ = 'Asia/Kolkata'
const dayNumFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: '2-digit' })
const monthFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, month: 'short' })
const timeFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

function dateKeyInTz(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function BookingRow({ booking }: { booking: Booking }) {
  const { status, balanceDuePaise } = moneyStatusOf(booking)
  const due = status === 'due'
  const start = booking.travelStart ? new Date(booking.travelStart) : null
  const isToday = start !== null && dateKeyInTz(start) === dateKeyInTz(new Date())
  const travellers = booking._count?.travellers ?? booking.travellers?.length

  return (
    <li className="flex flex-wrap items-center gap-3 py-2 transition-colors hover:bg-muted/30">
      <Link
        to={`/bookings/${booking.id}`}
        aria-label={`Open booking ${booking.title}`}
        className="group flex min-w-0 flex-1 basis-36 items-center gap-3 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl',
            isToday ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary',
          )}
        >
          <span className={cn('font-display font-bold leading-none', isToday ? 'text-[15px]' : 'text-lg')}>
            {!start ? '—' : isToday ? 'Today' : dayNumFmt.format(start)}
          </span>
          <span className="mt-0.5 text-[10px] font-bold uppercase leading-none tracking-wider opacity-80">
            {!start ? 'No date' : isToday ? timeFmt.format(start) : monthFmt.format(start)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[17px] font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">
            {booking.destination ?? booking.title}
          </span>
          <span className="block text-xs text-muted-foreground">
            {booking.title} · {booking.client?.name ?? ''}
            {travellers != null ? ` · ${travellers} traveller${travellers === 1 ? '' : 's'}` : ''}
          </span>
        </span>
      </Link>
      <span className="flex flex-wrap items-center gap-3 @max-[640px]:w-full @max-[640px]:pl-[68px]">
        <span className="min-w-24 text-right @max-[640px]:text-left">
          <span className="block text-[10px] font-medium text-muted-foreground">
            Balance due
          </span>
          <span className={cn('block font-mono text-[15px] font-bold leading-tight', due ? 'text-destructive' : 'text-muted-foreground')}>
            {formatPaiseWhole(balanceDuePaise)}
          </span>
        </span>
        {due && (
          <Button asChild size="sm" className="@max-[640px]:ml-auto h-9 rounded-xl">
            <Link to={`/bookings/${booking.id}`}>Collect</Link>
          </Button>
        )}
      </span>
    </li>
  )
}
