import { Link } from 'react-router-dom'
import { MoneyBadge } from '@/components/shared/MoneyBadge'
import { paymentStatusLabel } from '@/features/billing/data/format-status'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import type { Booking } from '@/features/bookings/types'
import type { Invoice } from '@/features/billing/types/invoice'
import { BookingRow } from '@/features/bookings/components/BookingRow'

const DOC_LABELS: Record<string, string> = {
  TAX_INVOICE: 'Tax invoice',
  PROFORMA: 'Proforma',
}

interface ClientHistoryProps {
  bookings: Booking[]
  invoices: Invoice[]
  bookingsPending: boolean
  invoicesPending: boolean
}

export function ClientHistory({ bookings, invoices, bookingsPending, invoicesPending }: ClientHistoryProps) {
  return (
    <>
<section aria-label="Bookings" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">History</p>
  <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Bookings</h2>
  {bookingsPending ? (
    <p className="py-4 text-sm text-muted-foreground">Loading bookings…</p>
  ) : bookings.length === 0 ? (
    <p className="py-6 text-center text-sm text-muted-foreground">No bookings yet for this client.</p>
  ) : (
    <ul className="mt-2 divide-y divide-border">
      {bookings.map((booking) => (
        <BookingRow key={booking.id} booking={booking} />
      ))}
    </ul>
  )}
</section>

<section aria-label="Invoices" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Billing</p>
  <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Invoices</h2>
  {invoicesPending ? (
    <p className="py-4 text-sm text-muted-foreground">Loading invoices…</p>
  ) : invoices.length === 0 ? (
    <p className="py-6 text-center text-sm text-muted-foreground">No invoices yet for this client.</p>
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
              {DOC_LABELS[invoice.docType] ?? invoice.docType} · Due {formatDate(invoice.dueDate)}
            </span>
          </span>
          <MoneyBadge status={invoice.paymentStatus === 'PAID' ? 'settled' : invoice.paymentStatus === 'OVERDUE' || invoice.paymentStatus === 'OVERDUE_PARTIAL' ? 'overdue' : 'due'}>
            {paymentStatusLabel(invoice.paymentStatus)}
          </MoneyBadge>
          <span className="shrink-0 text-right">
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
    </>
  )
}
