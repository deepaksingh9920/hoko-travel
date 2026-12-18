import type { GstSummary } from '@/features/reports/data/reports'
import { formatIndianCount, formatPaiseWhole } from '@/lib/format'
import { KpiCard } from './KpiCard'

export function GstSection({ summary, bare, label = 'GST summary' }: { summary: GstSummary; bare?: boolean; label?: string }) {
  return (
  <section aria-label={label} className={bare ? '' : 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'}>
    {!bare && (
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-display text-xl font-bold tracking-tight">{label}</h2>
        <span className="text-sm text-muted-foreground">{formatIndianCount(summary.invoiceCount)} tax invoices</span>
      </div>
    )}
    <div className={bare ? 'grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4' : 'mt-5 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4'}>
      <KpiCard label="Taxable value" value={formatPaiseWhole(summary.taxableValuePaise)} />
      <KpiCard label="Pass-through" value={formatPaiseWhole(summary.passThroughTotalPaise)} />
      <KpiCard label="CGST" value={formatPaiseWhole(summary.cgstPaise)} />
      <KpiCard label="SGST" value={formatPaiseWhole(summary.sgstPaise)} />
      <KpiCard label="IGST" value={formatPaiseWhole(summary.igstPaise)} />
      <KpiCard label="TCS" value={formatPaiseWhole(summary.tcsPaise)} />
      <KpiCard label="Total tax" value={formatPaiseWhole(summary.totalTaxPaise)} />
      <KpiCard label="Invoiced total" value={formatPaiseWhole(summary.totalPaise)} />
    </div>
    <p className="mt-4 text-xs text-muted-foreground">
      Proforma and cancelled invoices are excluded.
    </p>
  </section>
  )
}
