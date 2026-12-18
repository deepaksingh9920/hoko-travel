import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { invoiceRowStatusText, invoiceRowStatusToneClass } from '@/features/billing/data/format-status'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import type { Invoice } from '@/features/billing/types/invoice'

interface InvoiceRegisterProps {
  invoices: Invoice[]
  selectedId: string | null
  isPending: boolean
  hasError: boolean
  onRetry: () => void
}

export function InvoiceRegister({
  invoices,
  selectedId,
  isPending,
  hasError,
  onRetry,
}: InvoiceRegisterProps) {
  return (
    <div>
      {isPending ? (
        <div aria-busy="true" className="grid gap-2 py-1">
          <span className="sr-only">Loading invoices…</span>
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
      ) : hasError ? (
        <div role="alert" className="py-2">
          <p className="text-sm font-medium text-destructive">Couldn’t load invoices. Please try again.</p>
          <Button
            type="button" variant="outline" size="sm" className="mt-2 rounded-xl"
            onClick={onRetry}
          >
            Retry
          </Button>
        </div>
      ) : invoices.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No invoices match this view.</p>
      ) : (
        <ul className="divide-y divide-border">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="min-w-0">
              <Link
                to={`/invoices/${invoice.id}`}
                aria-current={selectedId === invoice.id ? 'true' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selectedId === invoice.id ? 'bg-primary/8' : ''
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-mono font-bold">{invoice.number}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {invoice.client?.name ?? 'Client'} · {formatDate(invoice.invoiceDate)} · Due {formatDate(invoice.dueDate)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-mono font-bold">{formatPaiseWhole(invoice.total)}</span>
                  <span className={`block font-mono text-[11px] font-semibold uppercase ${invoiceRowStatusToneClass(invoice)}`}>
                    {invoiceRowStatusText(invoice)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
