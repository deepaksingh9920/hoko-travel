import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import type { Invoice } from '@/features/billing/types'

const DOC_LABELS: Record<string, string> = {
  TAX_INVOICE: 'Tax invoice',
  PROFORMA: 'Proforma',
}

interface BookingInvoicesCardProps {
  bookingId: string
  invoices: Invoice[]
  isPending: boolean
}

/** Invoices raised for this booking (cancelled documents are filtered out by the caller). */
export function BookingInvoicesCard({ bookingId, invoices, isPending }: BookingInvoicesCardProps) {
  return (
    <section aria-label="Invoices" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Billing</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Invoices</h2>
        </div>
        <Button asChild size="sm" className="h-9 rounded-xl">
          <Link to={`/invoices?bookingId=${bookingId}&new=1`}>New invoice</Link>
        </Button>
      </div>
      {isPending ? (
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
  )
}
