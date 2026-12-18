import { useMemo, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { DateInput } from '@/components/shared/DateInput'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { downloadCsv, toCsv } from '@/features/reports/data/csv'
import { filterByDateRange, buildReportCsvRows, gstSummary, outstandingStatement, receiptsTotals, searchInvoices } from '@/features/reports/data/reports'
import { fetchAllInvoices, fetchAllReceipts } from '@/features/billing/data/list-all'
import { formatPaiseWhole } from '@/lib/format'
import { GstSection } from '../components/GstSection'
import { OutstandingSection } from '../components/OutstandingSection'
import { ReceiptsSection } from '../components/ReceiptsSection'
import { SalesSection } from '../components/SalesSection'

type TabId = 'sales' | 'gst' | 'receipts' | 'outstanding'
const TABS: Array<{ id: TabId; label: string; short: string }> = [
  { id: 'sales', label: 'Sales', short: 'Sales' },
  { id: 'gst', label: 'GST summary', short: 'GST' },
  { id: 'receipts', label: 'Receipts', short: 'Rcpts' },
  { id: 'outstanding', label: 'Outstanding statement', short: 'Due' },
]
const card = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'danger' }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-bold tracking-tight ${tone === 'danger' ? 'text-destructive' : 'text-foreground'}`}>{value}</p>
    </div>
  )
}

export function ReportsPage() {
  const [searchParams] = useSearchParams()
  const appliedSearch = searchParams.get('search') ?? ''
  const [tab, setTab] = useState<TabId>('sales')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const invoicesQuery = useQuery({ queryKey: ['reports', 'invoices'] as const, queryFn: ({ signal }) => fetchAllInvoices({}, signal) })
  const receiptsQuery = useQuery({ queryKey: ['reports', 'receipts'] as const, queryFn: ({ signal }) => fetchAllReceipts({}, signal) })

  const invoices = useMemo(() => filterByDateRange(invoicesQuery.data?.invoices ?? [], (i) => i.invoiceDate, from, to), [invoicesQuery.data, from, to])
  const receipts = useMemo(() => filterByDateRange(receiptsQuery.data?.receipts ?? [], (r) => r.paymentDate, from, to), [receiptsQuery.data, from, to])
  const filteredInvoices = useMemo(() => searchInvoices(invoices, appliedSearch), [invoices, appliedSearch])
  const gst = useMemo(() => gstSummary(invoices), [invoices])
  const receiptStats = useMemo(() => receiptsTotals(receipts), [receipts])
  const statement = useMemo(() => outstandingStatement(invoices), [invoices])

  const onExport = () => {
    const rows = buildReportCsvRows(tab, { sales: filteredInvoices, gst, receipts, outstanding: statement })
    downloadCsv(`hoko-${tab}-report.csv`, toCsv(rows))
  }

  if (invoicesQuery.isPending || receiptsQuery.isPending) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <span className="sr-only">Loading reports…</span>
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  if (invoicesQuery.error || receiptsQuery.error) {
    return (
      <div role="alert" className={`${card} grid gap-2`}>
        <p className="text-sm font-medium text-destructive">Couldn’t load reports. Please try again.</p>
        <div><Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => { void invoicesQuery.refetch(); void receiptsQuery.refetch() }}>Retry</Button></div>
      </div>
    )
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start [&>*]:min-w-0">
      <div className="grid gap-3 [&>*]:min-w-0">
        <section aria-label="Report filters" className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Reports</p>
              <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Business reports</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose a period, review the numbers, then export the register you need.</p>
            </div>
            <Button type="button" variant="outline" className="h-9 rounded-xl" onClick={onExport}>
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </Button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">From</span>
              <DateInput aria-label="From date" value={from} onChange={setFrom} className="h-11 w-full max-w-full min-w-0" />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">To</span>
              <DateInput aria-label="To date" value={to} onChange={setTo} className="h-11 w-full max-w-full min-w-0" />
            </label>
          </div>

          {(from || to || appliedSearch) && (
            <p className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">
              Showing {filteredInvoices.length} of {invoices.length} invoices{receipts.length > 0 ? ` and ${receipts.length} receipts` : ''}.
              {appliedSearch ? ` Search: “${appliedSearch}”.` : ''}
            </p>
          )}
        </section>

        <section aria-label="Report summary" className={card}>
          <div className="border-b border-border pb-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Summary</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">This period</h2>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
            <Stat label="Sales" value={formatPaiseWhole(gst.totalPaise)} />
            <Stat label="GST collected" value={formatPaiseWhole(gst.totalTaxPaise)} />
            <Stat label="Receipts" value={formatPaiseWhole(receiptStats.totalPaise)} />
            <Stat label="Outstanding" value={formatPaiseWhole(statement.totalPaise)} tone={statement.totalPaise > 0 ? 'danger' : undefined} />
          </div>
        </section>
      </div>

      <section className={card}>
        <div className="border-b border-border pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Register</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Detailed register</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Sales, GST, receipts and outstanding for the selected period.</p>
        </div>

        <div className="mt-4">
          <div role="tablist" aria-label="Report register" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-label={t.label}
                onMouseDown={() => setTab(t.id)}
                onClick={() => setTab(t.id)}
                className={`inline-flex h-9 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  tab === t.id ? 'bg-primary/10 font-semibold text-primary' : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span aria-hidden="true" className="truncate min-[641px]:hidden">{t.short}</span>
                <span aria-hidden="true" className="hidden truncate min-[641px]:inline">{t.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-5 min-w-0">
            {tab === 'sales' && <SalesSection rows={filteredInvoices} bare />}
            {tab === 'gst' && <GstSection summary={gst} bare />}
            {tab === 'receipts' && <ReceiptsSection rows={receipts} bare />}
            {tab === 'outstanding' && <OutstandingSection rows={statement.rows} totalPaise={statement.totalPaise} bare />}
          </div>
        </div>
      </section>
    </div>
  )
}
