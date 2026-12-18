import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatPaiseWhole } from '@/lib/format'
import { Field } from '@/pages/fields'
import type { Invoice } from '@/features/billing/types'

interface InvoicePickerProps {
  search: string
  onSearchChange: (value: string) => void
  invoices: Invoice[]
  isPending: boolean
  selected: Invoice | null
  onSelect: (invoice: Invoice) => void
  onClear: () => void
}

/** One-job picker: search filters server-side; click a row to choose; Change reopens. */
export function InvoicePicker({
  search,
  onSearchChange,
  invoices,
  isPending,
  selected,
  onSelect,
  onClear,
}: InvoicePickerProps) {
  if (selected) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
        <p className="min-w-0 text-sm">
          <span className="font-mono font-bold">{selected.number}</span>
          <span className="text-muted-foreground">
            {' '}· {selected.client?.name ?? 'Client'} ·{' '}
            {formatPaiseWhole(selected.outstandingAmount)} due
          </span>
        </p>
        <Button type="button" variant="ghost" size="sm" className="rounded-xl" onClick={onClear}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <Field label="Invoice" htmlFor="pay-invoice-search">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="pay-invoice-search"
            aria-label="Search invoices"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search invoice number or client…"
            className="h-11 w-full pl-10"
          />
        </div>
      </Field>
      <ul
        role="listbox"
        aria-label="Invoices"
        className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-background"
      >
        {isPending ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">Searching invoices…</li>
        ) : invoices.length === 0 ? (
          <li className="px-3 py-3 text-sm text-muted-foreground">No invoices match your search.</li>
        ) : (
          invoices.map((invoice) => (
            <li key={invoice.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => onSelect(invoice)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate font-mono font-semibold">{invoice.number}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {invoice.client?.name ?? 'Client'}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold">
                  {formatPaiseWhole(invoice.outstandingAmount)} due
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
