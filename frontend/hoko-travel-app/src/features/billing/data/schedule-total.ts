import { calculateInvoiceTotals } from './totals'
import type { InvoiceFormValues } from './builder-schema'
import { formatPaiseWhole, parseRupeesToPaise } from '@/lib/format'

interface ScheduleCheckOptions {
  businessStateCode?: string | null
  roundOffEnabled: boolean
}

/**
 * Payment schedules must split the invoice total exactly. Returns a user-facing
 * message when they do not, or null when there is nothing to check.
 */
export function scheduleTotalMessage(v: InvoiceFormValues, opts: ScheduleCheckOptions): string | null {
  if (v.schedules.length === 0) return null
  const scheduled = v.schedules.reduce(
    (sum, s) => sum + (Number.isNaN(parseRupeesToPaise(s.amountRupees)) ? 0 : parseRupeesToPaise(s.amountRupees)),
    0,
  )
  try {
    const totals = calculateInvoiceTotals({
      lines: v.lines.map((l, i) => ({
        position: i + 1,
        description: l.description,
        quantity: l.quantity,
        rate: parseRupeesToPaise(l.rateRupees) || 0,
        discount: parseRupeesToPaise(l.discountRupees) || 0,
        gstTreatment: l.gstTreatment,
        gstRate: l.gstTreatment === 'PASS_THROUGH' ? 0 : l.gstRate,
      })),
      businessStateCode: opts.businessStateCode,
      placeOfSupply: v.placeOfSupply || undefined,
      roundOffEnabled: opts.roundOffEnabled,
      tcsRateBps: Math.round((Number(v.tcsPercent) || 0) * 100),
      tcsBaseMode: v.tcsBaseMode,
    })
    if (scheduled === totals.total) return null
    return `Payment schedules must add up to ${formatPaiseWhole(totals.total)} — scheduled ${formatPaiseWhole(scheduled)}`
  } catch {
    return null // line problems surface in the totals preview instead
  }
}
