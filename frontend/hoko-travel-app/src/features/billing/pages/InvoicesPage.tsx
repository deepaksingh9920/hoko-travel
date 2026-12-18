import { useEffect, useMemo, useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchAllInvoices } from '@/features/billing/data/list-all'
import { formatIndianCount } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { InvoiceDocType } from '@/features/billing/types/invoice'
import type { DerivedPaymentStatus } from '@/features/billing/types/payment'
import { FormDialog } from '@/components/shared/FormDialog'
import { InvoiceBuilder } from '../components/InvoiceBuilder'
import { InvoiceRegister } from '../components/InvoiceRegister'
type TabId = 'all' | DerivedPaymentStatus

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'OVERDUE', label: 'Overdue' },
  { id: 'PARTIAL', label: 'Partial' },
  { id: 'UNPAID', label: 'Unpaid' },
  { id: 'PAID', label: 'Paid' },
]
export function InvoicesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const deepLinkBookingId = searchParams.get('bookingId') ?? undefined
  const appliedSearch = searchParams.get('search') ?? ''
  const [docType, setDocType] = useState<'' | InvoiceDocType>('')
  const [tab, setTab] = useState<TabId>('all')
  const { invoiceId } = useParams()
  const [showBuilder, setShowBuilder] = useState(() => searchParams.get('new') === '1')
  useEffect(() => { if (searchParams.get('new') === '1') setShowBuilder(true) }, [searchParams])
  useEffect(() => {
    const open = () => setShowBuilder(true)
    window.addEventListener('hoko:new-invoice', open)
    return () => window.removeEventListener('hoko:new-invoice', open)
  }, [])
  useEffect(() => {
    const state = location.state as { openNew?: string } | null
    if (state?.openNew === 'hoko:new-invoice') {
      setShowBuilder(true)
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location, navigate])

  const listQuery = useQuery({
    queryKey: queryKeys.invoices.list({
      search: appliedSearch || undefined,
      docType: docType || undefined,
      limit: 100,
    }),
    queryFn: ({ signal }) =>
      fetchAllInvoices(
        { search: appliedSearch || undefined, docType: docType || undefined },
        signal,
      ),
  })

  const invoices = listQuery.data?.invoices ?? []
  const counts: Record<TabId, number> = useMemo(() => ({
    all: invoices.length,
    OVERDUE_PARTIAL: invoices.filter((i) => i.paymentStatus === 'OVERDUE_PARTIAL').length,
    OVERDUE: invoices.filter((i) => i.paymentStatus === 'OVERDUE' || i.paymentStatus === 'OVERDUE_PARTIAL').length,
    PARTIAL: invoices.filter((i) => i.paymentStatus === 'PARTIAL').length,
    UNPAID: invoices.filter((i) => i.paymentStatus === 'UNPAID').length,
    PAID: invoices.filter((i) => i.paymentStatus === 'PAID').length,
  }), [invoices])

  const filtered = tab === 'all'
    ? invoices
    : invoices.filter((i) =>
        tab === 'OVERDUE'
          ? i.paymentStatus === 'OVERDUE' || i.paymentStatus === 'OVERDUE_PARTIAL'
          : i.paymentStatus === tab,
      )
  // Large screens partition: open the first invoice by default.
  useEffect(() => {
    if (!invoiceId && filtered.length > 0 && window.matchMedia?.('(min-width: 1024px)').matches) {
      navigate(`/invoices/${filtered[0].id}`, { replace: true })
    }
  }, [invoiceId, filtered, navigate])

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <FormDialog
        open={showBuilder}
        onOpenChange={setShowBuilder}
        size="lg"
        title="New invoice"
        description="Select a booking, add lines, and create the invoice."
      >
        <InvoiceBuilder
          initialBookingId={deepLinkBookingId}
          onCreated={() => setShowBuilder(false)}
          onCancel={() => setShowBuilder(false)}
        />
      </FormDialog>

      <section aria-label="Invoice register" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="border-b border-border pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Billing</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Invoice register</h2>
        </div>

        <div className="mt-4 flex w-full flex-col gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Invoice filters">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                aria-label={`${t.label} ${formatIndianCount(counts[t.id])}`}
                onClick={() => setTab(t.id)}
                className={`inline-flex h-9 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  tab === t.id
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="truncate">{t.label}</span>
                <span aria-hidden="true" className={`${invoiceId ? 'hidden min-[1280px]:inline-block' : 'max-[640px]:hidden'} font-mono text-[11px] font-semibold leading-none ${tab === t.id ? 'text-primary' : 'text-muted-foreground'}`}>
                  {formatIndianCount(counts[t.id])}
                </span>
              </button>
            ))}
          </div>
          <Select value={docType || '__all__'} onValueChange={(v) => setDocType((v === '__all__' ? '' : v) as '' | InvoiceDocType)}>
            <SelectTrigger aria-label="Document type" className="h-11 w-full shrink-0"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All documents</SelectItem>
              <SelectItem value="PROFORMA">Proforma</SelectItem>
              <SelectItem value="TAX_INVOICE">Tax invoice</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mt-5 border-t border-border pt-5">
          {listQuery.data?.truncated && (
            <p className="mb-4 text-xs text-muted-foreground">Showing the first 1,000 invoices — narrow with search.</p>
          )}
          <InvoiceRegister
            invoices={filtered}
            selectedId={invoiceId ?? null}
            isPending={listQuery.isPending}
            hasError={!!listQuery.error}
            onRetry={() => void listQuery.refetch()}
          />
        </div>
      </section>
    </div>

  )
}
