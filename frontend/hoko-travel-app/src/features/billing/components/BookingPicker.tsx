import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import { Field } from '@/pages/fields'

interface BookingPickerProps {
  value: string
  onChange: (bookingId: string) => void
}

export function BookingPicker({ value, onChange }: BookingPickerProps) {
  const [search, setSearch] = useState('')
  const [picking, setPicking] = useState(!value)
  const bookingsQuery = useQuery({
    queryKey: queryKeys.bookings.list({ search: search || undefined, limit: 10 }),
    queryFn: ({ signal }) =>
      api.listBookings({ search: search || undefined, page: 1, limit: 10 }, { signal }),
  })

  const bookings = (bookingsQuery.data?.items ?? []).slice(0, 10)
  const selected = bookings.find((b) => b.id === value)
  const maybeMore = (bookingsQuery.data?.items?.length ?? 0) >= 10

  if (!picking && value) {
    return (
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-foreground">Booking *</span>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
          <p className="min-w-0 truncate text-sm font-medium">
            {selected ? selected.title : 'Selected booking'}
            {selected?.client?.name ? <span className="text-muted-foreground"> · {selected.client.name}</span> : null}
          </p>
          <Button
            type="button" variant="ghost" size="sm" className="shrink-0 rounded-xl"
            onClick={() => setPicking(true)}
          >
            Change
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <Field label="Booking *" htmlFor="inv-booking-search">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="inv-booking-search"
            aria-label="Search bookings"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bookings…"
            className="h-11 w-full pl-10"
          />
        </div>
      </Field>
      <ul
        role="listbox"
        aria-label="Bookings"
        className="max-h-[220px] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-background"
      >
        {bookingsQuery.isPending ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">Searching bookings…</li>
        ) : bookings.length === 0 ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">No bookings match your search.</li>
        ) : (
          bookings.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                role="option"
                aria-selected={b.id === value}
                onClick={() => { onChange(b.id); setPicking(false) }}
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 truncate font-medium">{b.title}</span>
                {b.client?.name && <span className="shrink-0 text-xs text-muted-foreground">{b.client.name}</span>}
              </button>
            </li>
          ))
        )}
      </ul>
      {maybeMore && !bookingsQuery.isPending && (
        <p className="text-xs text-muted-foreground">Showing first 10 results. Search to narrow down.</p>
      )}
    </div>
  )
}
