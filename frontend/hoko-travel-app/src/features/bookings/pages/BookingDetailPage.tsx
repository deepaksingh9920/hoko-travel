import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { moneyStatusOf } from '@/features/bookings/data/grouping'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { cn } from '@/lib/utils'
import { BookingForm } from '../components/BookingForm'
import { ServicesSection } from '../components/ServicesSection'
import { TravellersSection } from '../components/TravellersSection'

const DOC_LABELS: Record<string, string> = {
  TAX_INVOICE: 'Tax invoice',
  PROFORMA: 'Proforma',
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3">
      <span className="sr-only">Loading booking…</span>
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}

export function BookingDetailPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [editingBooking, setEditingBooking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const bookingQuery = useQuery({
    queryKey: queryKeys.bookings.detail(bookingId ?? ''),
    queryFn: ({ signal }) => api.getBooking(bookingId ?? '', { signal }),
    enabled: !!bookingId,
  })
  const invoicesQuery = useQuery({
    queryKey: queryKeys.invoices.list({ bookingId, limit: 100 }),
    queryFn: ({ signal }) => api.listInvoices({ bookingId, limit: 100 }, { signal }),
    enabled: !!bookingId,
  })

  if (bookingQuery.isPending) return <DetailSkeleton />

  if (bookingQuery.error || !bookingQuery.data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
      >
        <span>Couldn’t load this booking. Please try again.</span>
        <Button
          type="button" variant="outline" size="sm"
          onClick={() => void bookingQuery.refetch()} className="shrink-0 rounded-xl"
        >
          Retry
        </Button>
      </div>
    )
  }

  const booking = bookingQuery.data
  const money = moneyStatusOf(booking)
  const invoices = invoicesQuery.data?.items ?? []
  const travelRange = booking.travelStart
    ? `${formatDate(booking.travelStart)}${booking.travelEnd ? ` → ${formatDate(booking.travelEnd)}` : ''}`
    : 'Dates to be confirmed'

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Booking summary" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Booking</p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{booking.title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              <Link to={`/clients/${booking.clientId}`} className="font-semibold text-primary underline-offset-2 hover:underline">
                {booking.client?.name ?? 'Client'}
              </Link>
              {booking.destination ? <span> · {booking.destination}</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-9 shrink-0 rounded-xl" onClick={() => navigate('/bookings', { state: { duplicateBooking: booking } })}>Duplicate</Button>
            <Button variant="outline" className="h-9 shrink-0 rounded-xl" onClick={() => setEditingBooking((v) => !v)}>{editingBooking ? 'Close' : 'Edit booking'}</Button>
            {(!booking.travelStart || new Date(booking.travelStart).getTime() >= Date.now()) && (
              <Button variant="outline" className="h-9 shrink-0 rounded-xl border-destructive/30 text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>Delete booking</Button>
            )}
          </div>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {[
            { label: 'Travel dates', value: travelRange, mono: true },
            { label: 'Destination', value: booking.destination || '—', mono: false },
            { label: 'Client', value: booking.client?.name ?? '—', mono: false },
            { label: 'Status', value: money.status === 'due' ? 'Balance due' : money.status === 'settled' ? 'Settled' : 'No invoice', mono: false },
          ].map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{item.label}</dt>
              <dd className={cn('mt-1.5 text-sm text-foreground', item.mono && 'font-mono')}>{item.value}</dd>
            </div>
          ))}
        </dl>

        {booking.notes && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Notes</p>
            <p className="mt-1.5 max-w-3xl text-sm text-foreground">{booking.notes}</p>
          </div>
        )}

        {editingBooking && (
          <div className="mt-5 border-t border-border pt-5">
            <BookingForm initial={booking} onSaved={() => setEditingBooking(false)} onCancel={() => setEditingBooking(false)} />
          </div>
        )}

        <div role="region" aria-label="Money summary" className="mt-5 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-border pt-5 sm:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Invoiced</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight">{formatPaiseWhole(booking.totalInvoicedPaise ?? 0)}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Paid</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[var(--success)]">{formatPaiseWhole(booking.totalPaidPaise ?? 0)}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Balance due</p>
            <p className={cn('mt-1.5 font-mono text-2xl font-bold tracking-tight', money.status === 'due' ? 'text-destructive' : 'text-muted-foreground')}>{formatPaiseWhole(money.balanceDuePaise)}</p>
          </div>
        </div>
      </section>

      <section aria-label="Invoices" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Billing</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Invoices</h2>
          </div>
          <Button asChild size="sm" className="h-9 rounded-xl">
            <Link to={`/invoices?bookingId=${booking.id}&new=1`}>New invoice</Link>
          </Button>
        </div>
        {invoicesQuery.isPending ? (
          <p className="py-4 text-sm text-muted-foreground">Loading invoices…</p>
        ) : invoices.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No invoices yet for this booking.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 basis-36">
                  <Link
                    to={`/invoices/${invoice.id}`}
                    className="font-mono font-bold text-primary underline-offset-2 hover:underline"
                  >
                    {invoice.number}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {DOC_LABELS[invoice.docType] ?? invoice.docType} · Due {formatDate(invoice.dueDate)} ·{' '}
                    {invoice.paymentStatus?.replaceAll('_', ' ') ?? ''}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-mono font-bold">{formatPaiseWhole(invoice.total)}</span>
                  {invoice.outstandingAmount > 0 && (
                    <span className="block font-mono text-xs text-destructive">
                      {formatPaiseWhole(invoice.outstandingAmount)} due
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <TravellersSection bookingId={booking.id} travellers={booking.travellers ?? []} />
      <ServicesSection bookingId={booking.id} services={booking.services ?? []} />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this booking?"
        description="This removes the booking from your list. Past travel bookings cannot be deleted."
        confirmLabel="Delete booking"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await api.deleteBooking(booking.id)
            await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all })
            toast.success('Booking deleted')
            navigate('/bookings')
          } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not delete the booking.')
          } finally {
            setConfirmDelete(false)
          }
        }}
      />
    </div>
  )
}
