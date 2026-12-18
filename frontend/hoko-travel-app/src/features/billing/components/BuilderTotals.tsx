import { calculateInvoiceTotals, type InvoiceCalculationResult } from '@/features/billing/data/totals'
import { formatPaiseWhole, parseRupeesToPaise } from '@/lib/format'

interface BuilderTotalsValues {
  lines?: Array<{
    description?: string; quantity?: unknown; rateRupees?: string
    discountRupees?: string; gstTreatment?: string; gstRate?: unknown
  }>
  placeOfSupply?: string
  tcsPercent?: string
  tcsBaseMode?: 'TAXABLE_PLUS_PASS_THROUGH' | 'TAXABLE_ONLY' | 'GROSS_TOTAL'
}

interface BuilderTotalsProps {
  values: BuilderTotalsValues
  businessStateCode?: string | null
  roundOffEnabled: boolean
}

export function BuilderTotals({ values, businessStateCode, roundOffEnabled }: BuilderTotalsProps) {
  let preview: InvoiceCalculationResult | null = null
  let previewError: string | null = null
  try {
    preview = calculateInvoiceTotals({
      lines: (values.lines ?? []).map((l, i) => ({
        position: i + 1,
        description: l.description ?? '',
        quantity: Number(l.quantity) || 0,
        rate: parseRupeesToPaise(l.rateRupees ?? '') || 0,
        discount: parseRupeesToPaise(l.discountRupees ?? '') || 0,
        gstTreatment: l.gstTreatment === 'PASS_THROUGH' ? 'PASS_THROUGH' : 'TAXABLE',
        gstRate: Number(l.gstRate) || 0,
      })),
      businessStateCode,
      placeOfSupply: values.placeOfSupply || undefined,
      roundOffEnabled,
      tcsRateBps: Math.round((Number(values.tcsPercent) || 0) * 100),
      tcsBaseMode: values.tcsBaseMode,
    })
  } catch (err) {
    previewError = err instanceof Error ? err.message : null
  }

  return (
    <div aria-label="Totals preview" className="rounded-2xl border border-border bg-muted/40 p-3 text-sm">
      {previewError ? (
        <p className="font-medium text-destructive">{previewError}</p>
      ) : preview ? (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-muted-foreground">
            CGST {formatPaiseWhole(preview.cgst)} · SGST {formatPaiseWhole(preview.sgst)}
            {preview.igst > 0 ? ` · IGST ${formatPaiseWhole(preview.igst)}` : ''}
            {preview.tcs > 0 ? ` · TCS ${formatPaiseWhole(preview.tcs)}` : ''}
          </p>
          <p className="font-mono text-lg font-bold">Total {formatPaiseWhole(preview.total)}</p>
        </div>
      ) : null}
    </div>
  )
}
