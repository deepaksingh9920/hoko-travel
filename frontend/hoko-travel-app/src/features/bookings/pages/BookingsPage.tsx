import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { groupBookingsByDeparture, isDepartingSoon, isPastBooking, moneyStatusOf } from '@/features/bookings/data/grouping'
import { fetchAllBookings } from '@/features/bookings/data/list-all'
import { formatIndianCount, formatPaiseWhole } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Booking } from '@/features/bookings/types'
import { FormDialog } from '@/components/shared/FormDialog'
import { BookingForm } from '../components/BookingForm'
import { BookingRow } from '../components/BookingRow'
type TabId = 'all' | 'past' | 'due' | 'soon' | 'settled'

const TABS: Array<{ id: TabId; label: string; short: string; heading: string }> = [
  { id: 'all', label: 'All', short: 'All', heading: 'All bookings' },
  { id: 'past', label: 'Past', short: 'Past', heading: 'Past trips' },
  { id: 'due', label: 'Balance due', short: 'Due', heading: 'Balance due' },
  { id: 'soon', label: 'Departing soon', short: 'Soon', heading: 'Departing soon' },
  { id: 'settled', label: 'Settled', short: 'Settled', heading: 'Settled' },
]

function tabPredicate(tab: TabId, booking: Booking): boolean {
  if (tab === 'all') return true
  if (tab === 'past') return isPastBooking(booking)
  if (tab === 'due') return moneyStatusOf(booking).status === 'due'
  if (tab === 'settled') return moneyStatusOf(booking).status === 'settled'
  return isDepartingSoon(booking)
}

export function BookingsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [tab, setTab] = useState<TabId>('all')
  const [searchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const [createOpen, setCreateOpen] = useState(() => searchParams.get('new') === '1')
  const [duplicateFrom, setDuplicateFrom] = useState<Booking | null>(null)
  useEffect(() => { if (searchParams.get('new') === '1') setCreateOpen(true) }, [searchParams])
  useEffect(() => {
    const open = () => setCreateOpen(true)
    window.addEventListener('hoko:new-booking', open)
    return () => window.removeEventListener('hoko:new-booking', open)
  }, [])
  useEffect(() => {
    const state = location.state as { openNew?: string; duplicateBooking?: Booking } | null
    if (state?.openNew === 'hoko:new-booking') {
      setCreateOpen(true)
      navigate(location.pathname, { replace: true, state: null })
    }
    if (state?.duplicateBooking) {
      setDuplicateFrom(state.duplicateBooking)
      setCreateOpen(true)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])
  const closeCreate = (open: boolean) => { setCreateOpen(open); if (!open) setDuplicateFrom(null) }

  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.list({ all: true }),
    queryFn: ({ signal }) => fetchAllBookings({}, signal),
  })
  const bookings = data?.bookings ?? []
  const counts = useMemo(() => ({
    all: bookings.length,
    past: bookings.filter((b) => tabPredicate('past', b)).length,
    due: bookings.filter((b) => tabPredicate('due', b)).length,
    soon: bookings.filter(isDepartingSoon).length,
    settled: bookings.filter((b) => tabPredicate('settled', b)).length,
  }), [bookings])

  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0]

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bookings.filter((b) => {
      if (!tabPredicate(tab, b)) return false
      if (!q) return true
      const haystack = `${b.title} ${b.client?.name ?? ''} ${b.destination ?? ''}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [bookings, tab, search])

  const groups = useMemo(() => groupBookingsByDeparture(filtered), [filtered])
  const { bookingId } = useParams()
  // Large screens partition: open the first booking by default.
  useEffect(() => {
    if (!bookingId && filtered.length > 0 && window.matchMedia?.('(min-width: 1024px)').matches) {
      navigate(`/bookings/${filtered[0].id}`, { replace: true })
    }
  }, [bookingId, filtered, navigate])

  if (isPending) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <span className="sr-only">Loading bookings…</span>
        <Skeleton className="h-10 w-72 rounded-xl" />
        <Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-20 rounded-2xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        <span>Couldn’t load bookings. Please try again.</span>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()} className="shrink-0 rounded-xl">Retry</Button>
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      <section aria-label="Bookings register" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Register</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{activeTab.heading}</h2>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Booking filters">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              aria-label={`${t.label} ${formatIndianCount(counts[t.id])}`}
              onClick={() => setTab(t.id)}
              className={`inline-flex h-9 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                tab === t.id ? 'bg-primary/10 font-semibold text-primary' : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <span aria-hidden="true" className="truncate min-[641px]:hidden">{t.short}</span>
              <span aria-hidden="true" className="hidden truncate min-[641px]:inline">{t.label}</span>
              <span aria-hidden="true" className={`max-[640px]:hidden font-mono text-[11px] leading-none ${tab === t.id ? 'text-primary' : 'text-muted-foreground'}`}>
                {formatIndianCount(counts[t.id])}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 pt-1">
          {data.truncated && (
            <p className="mb-4 text-xs text-muted-foreground">Showing the first 1,000 bookings — narrow with search.</p>
          )}

          {bookings.length === 0 ? (
            <div className="grid justify-items-center gap-2 px-4 py-10 text-center">
              <p className="font-display text-lg font-bold">No bookings yet.</p>
              <p className="max-w-sm text-sm text-muted-foreground">Create your first booking and it will appear here grouped by departure.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="grid justify-items-center gap-2 px-4 py-10 text-center">
              <p className="text-sm font-medium">{search ? `No bookings match “${search}”.` : 'No bookings match this view.'}</p>
              <p className="max-w-sm text-sm text-muted-foreground">Try a different tab, or clear the search.</p>
              {search && <Button type="button" variant="outline" size="sm" className="mt-1 rounded-xl" onClick={() => navigate('/bookings')}>Clear search</Button>}
            </div>
          ) : (
            <div className="grid gap-6">
              {groups.filter((g) => g.bookings.length > 0).map((group) => {
                const dueTotal = group.bookings.reduce((sum, b) => { const m = moneyStatusOf(b); return sum + (m.status === 'due' ? m.balanceDuePaise : 0) }, 0)
                return (
                  <div key={group.id} aria-label={group.label}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{group.label}</h3>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {group.bookings.length} {group.id === 'past' ? 'trip' : 'departure'}{group.bookings.length === 1 ? '' : 's'}
                        {dueTotal > 0 && <span className="text-destructive"> · due {formatPaiseWhole(dueTotal)}</span>}
                      </span>
                    </div>
                    <ul className="divide-y divide-border">
                      {group.bookings.map((booking) => (
                        <BookingRow key={booking.id} booking={booking} />
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
      <FormDialog open={createOpen} onOpenChange={closeCreate} title={duplicateFrom ? 'Duplicate booking' : 'New booking'} description={duplicateFrom ? 'Copy travellers and services details into a new booking. Dates are cleared.' : 'Create the booking now, then add travellers and services.'}>
        <BookingForm stepper duplicate={!!duplicateFrom} initial={duplicateFrom ?? undefined} onCancel={() => closeCreate(false)} onSaved={() => closeCreate(false)} />
      </FormDialog>
    </div>
  )
}
