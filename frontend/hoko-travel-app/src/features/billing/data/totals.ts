import type { GstTreatment } from '@/features/billing/types/invoice'

/**
 * Frontend port of backend/src/invoices/invoice-calculator.ts.
 * The server recomputes on submit — this mirror only powers the builder's
 * live preview, so formulas (BigInt half-up bps, CGST floor-half split,
 * TCS bases, nearest-rupee round-off) must match exactly.
 */

export interface InvoiceLineInput {
  serviceId?: string | null
  position: number
  description: string
  hsnSac?: string | null
  quantity: number
  /** Unit rate in integer paise */
  rate: number
  /** Total line discount in integer paise */
  discount: number
  gstTreatment: GstTreatment
  /** GST rate in basis points (100 bps = 1%, e.g. 1800 = 18%) */
  gstRate: number
}

export interface CalculatedInvoiceLine extends InvoiceLineInput {
  lineSubtotal: number
  taxableValue: number
  passThroughValue: number
  taxAmount: number
}

export type TcsBaseMode = 'TAXABLE_PLUS_PASS_THROUGH' | 'TAXABLE_ONLY' | 'GROSS_TOTAL'

export interface InvoiceCalculationInput {
  lines: InvoiceLineInput[]
  businessStateCode?: string | null
  placeOfSupply?: string | null
  roundOffEnabled: boolean
  tcsRateBps?: number
  tcsBaseMode?: TcsBaseMode
}

export interface InvoiceCalculationResult {
  lines: CalculatedInvoiceLine[]
  isInterState: boolean
  subtotal: number
  passThroughTotal: number
  discountTotal: number
  cgst: number
  sgst: number
  igst: number
  tcs: number
  roundOff: number
  total: number
}

function assertSafeNonNegativeInt(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || !Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a non-negative safe integer in paise`)
  }
}

/** Half-up integer percentage via BigInt (100 bps = 1%). */
export function multiplyBpsHalfUp(amountPaise: number, rateBps: number): number {
  assertSafeNonNegativeInt(amountPaise, 'amountPaise')
  assertSafeNonNegativeInt(rateBps, 'rateBps')
  if (amountPaise === 0 || rateBps === 0) return 0
  return Number((BigInt(amountPaise) * BigInt(rateBps) + 5000n) / 10000n)
}

function calculateLineSubtotal(quantity: number, ratePaise: number): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error('quantity must be a positive integer')
  }
  assertSafeNonNegativeInt(ratePaise, 'rate')
  const subtotal = BigInt(quantity) * BigInt(ratePaise)
  if (subtotal > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error('Line subtotal exceeds safe integer limit')
  }
  return Number(subtotal)
}

function calculateLineDiscount(lineSubtotal: number, discountPaise: number): number {
  assertSafeNonNegativeInt(lineSubtotal, 'lineSubtotal')
  assertSafeNonNegativeInt(discountPaise, 'discount')
  if (discountPaise > lineSubtotal) {
    throw new Error('Line discount cannot exceed line subtotal')
  }
  return discountPaise
}

function splitGstComponents(
  totalTaxPaise: number,
  isInterState: boolean,
): { cgst: number; sgst: number; igst: number } {
  assertSafeNonNegativeInt(totalTaxPaise, 'totalTaxPaise')
  if (isInterState) return { cgst: 0, sgst: 0, igst: totalTaxPaise }
  const cgst = Math.floor(totalTaxPaise / 2)
  return { cgst, sgst: totalTaxPaise - cgst, igst: 0 }
}

function calculateRoundOff(
  preRoundTotalPaise: number,
  roundOffEnabled: boolean,
): { roundOff: number; finalTotal: number } {
  assertSafeNonNegativeInt(preRoundTotalPaise, 'preRoundTotalPaise')
  if (!roundOffEnabled) return { roundOff: 0, finalTotal: preRoundTotalPaise }
  const remainder = preRoundTotalPaise % 100
  if (remainder === 0) return { roundOff: 0, finalTotal: preRoundTotalPaise }
  const roundOff = remainder >= 50 ? 100 - remainder : -remainder
  return { roundOff, finalTotal: preRoundTotalPaise + roundOff }
}

export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceCalculationResult {
  if (!input.lines || input.lines.length === 0) {
    throw new Error('Invoice must contain at least one line')
  }

  let subtotal = 0
  let passThroughTotal = 0
  let discountTotal = 0
  let totalTaxAmount = 0

  const lines: CalculatedInvoiceLine[] = input.lines.map((line) => {
    const lineSubtotal = calculateLineSubtotal(line.quantity, line.rate)
    const discount = calculateLineDiscount(lineSubtotal, line.discount)
    if (line.gstTreatment === 'PASS_THROUGH' && discount > 0) {
      throw new Error('Discounts cannot be applied to pass-through government charges')
    }
    const netAmount = lineSubtotal - discount
    const taxableValue = line.gstTreatment === 'TAXABLE' ? netAmount : 0
    const passThroughValue = line.gstTreatment === 'PASS_THROUGH' ? netAmount : 0
    const effectiveGstRate = line.gstTreatment === 'PASS_THROUGH' ? 0 : line.gstRate
    const taxAmount =
      line.gstTreatment === 'PASS_THROUGH' ? 0 : multiplyBpsHalfUp(taxableValue, effectiveGstRate)

    if (line.gstTreatment === 'TAXABLE') subtotal += lineSubtotal
    else passThroughTotal += passThroughValue
    discountTotal += discount
    totalTaxAmount += taxAmount

    return { ...line, gstRate: effectiveGstRate, lineSubtotal, taxableValue, passThroughValue, taxAmount }
  })

  const isInterState =
    !!input.businessStateCode &&
    !!input.placeOfSupply &&
    input.businessStateCode.trim() !== input.placeOfSupply.trim()
  const { cgst, sgst, igst } = splitGstComponents(totalTaxAmount, isInterState)

  const tcsRateBps = input.tcsRateBps ?? 0
  const tcsBaseMode = input.tcsBaseMode ?? 'TAXABLE_PLUS_PASS_THROUGH'
  const tcsBase =
    tcsBaseMode === 'TAXABLE_ONLY'
      ? lines.reduce((s, l) => s + l.taxableValue, 0)
      : tcsBaseMode === 'GROSS_TOTAL'
        ? lines.reduce((s, l) => s + l.taxableValue + l.passThroughValue + l.taxAmount, 0)
        : lines.reduce((s, l) => s + l.taxableValue + l.passThroughValue, 0)
  const tcs = multiplyBpsHalfUp(tcsBase, tcsRateBps)

  const netTaxableSum = lines.reduce((s, l) => s + l.taxableValue, 0)
  const preRoundTotal = netTaxableSum + passThroughTotal + cgst + sgst + igst + tcs
  const { roundOff, finalTotal } = calculateRoundOff(preRoundTotal, input.roundOffEnabled)

  return {
    lines,
    isInterState,
    subtotal,
    passThroughTotal,
    discountTotal,
    cgst,
    sgst,
    igst,
    tcs,
    roundOff,
    total: finalTotal,
  }
}
