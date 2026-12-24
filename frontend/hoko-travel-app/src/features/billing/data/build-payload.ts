import type { InvoiceFormValues } from './builder-schema'
import { parseRupeesToPaise } from '@/lib/format'

export function buildInvoicePayload(v: InvoiceFormValues) {
  const tcsRateBps = Math.round((Number(v.tcsPercent) || 0) * 100)
  return {
    docType: v.docType,
    invoiceDate: v.invoiceDate || undefined,
    ...(v.dueDate ? { dueDate: v.dueDate } : {}),
    ...(v.placeOfSupply ? { placeOfSupply: v.placeOfSupply } : {}),
    ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
    ...(tcsRateBps > 0 ? { tcsRateBps, tcsBaseMode: v.tcsBaseMode } : {}),
    idempotencyKey:
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `hoko-inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    lines: v.lines.map((l, i) => ({
      ...(l.serviceId ? { serviceId: l.serviceId } : {}),
      position: i + 1,
      description: l.description.trim(),
      ...(l.hsnSac.trim() ? { hsnSac: l.hsnSac.trim() } : {}),
      quantity: l.quantity,
      rate: parseRupeesToPaise(l.rateRupees),
      discount: parseRupeesToPaise(l.discountRupees),
      gstTreatment: l.gstTreatment,
      // Pass-through amounts are never taxed by us — the stored rate must read 0.
      gstRate: l.gstTreatment === 'PASS_THROUGH' ? 0 : l.gstRate,
    })),
    ...(v.schedules.length > 0
      ? {
          paymentSchedules: v.schedules.map((s) => ({
            label: s.label.trim(),
            dueDate: s.dueDate,
            amount: parseRupeesToPaise(s.amountRupees),
          })),
        }
      : {}),
  }
}
