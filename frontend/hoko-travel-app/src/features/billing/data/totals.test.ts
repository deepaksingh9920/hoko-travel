import { describe, expect, it } from 'vitest'
import { calculateInvoiceTotals, multiplyBpsHalfUp } from './totals'

const line = (over: Record<string, unknown>) => ({
  position: 1,
  description: 'Line',
  quantity: 1,
  rate: 100000,
  discount: 0,
  gstTreatment: 'TAXABLE' as const,
  gstRate: 1800,
  ...over,
})

describe('multiplyBpsHalfUp', () => {
  it('rounds half up in integer paise', () => {
    expect(multiplyBpsHalfUp(100010, 500)).toBe(5001) // 5000.5 -> 5001
    expect(multiplyBpsHalfUp(0, 1800)).toBe(0)
    expect(multiplyBpsHalfUp(100000, 0)).toBe(0)
  })
})

describe('calculateInvoiceTotals', () => {
  it('intra-state CGST+SGST with pass-through and discount (backend vector)', () => {
    const result = calculateInvoiceTotals({
      businessStateCode: '27',
      placeOfSupply: '27',
      roundOffEnabled: true,
      lines: [
        line({ description: 'Visa Assistance Service Fee', hsnSac: '998559', quantity: 2, rate: 250000, discount: 50000 }),
        line({ position: 2, description: 'Embassy Visa Fee (Pass-through)', quantity: 2, rate: 650000, gstTreatment: 'PASS_THROUGH' }),
      ],
    })
    expect(result.isInterState).toBe(false)
    expect(result.subtotal).toBe(500000)
    expect(result.discountTotal).toBe(50000)
    expect(result.passThroughTotal).toBe(1300000)
    expect(result.cgst).toBe(40500)
    expect(result.sgst).toBe(40500)
    expect(result.igst).toBe(0)
    expect(result.tcs).toBe(0)
    expect(result.roundOff).toBe(0)
    expect(result.total).toBe(1831000)
    expect(result.lines[0].taxableValue).toBe(450000)
    expect(result.lines[0].taxAmount).toBe(81000)
    expect(result.lines[1].taxAmount).toBe(0)
    expect(result.lines[1].passThroughValue).toBe(1300000)
  })

  it('inter-state IGST + TCS TAXABLE_ONLY + round-off (backend vector)', () => {
    const result = calculateInvoiceTotals({
      businessStateCode: '27',
      placeOfSupply: '07',
      roundOffEnabled: true,
      tcsRateBps: 500,
      tcsBaseMode: 'TAXABLE_ONLY',
      lines: [line({ rate: 100010, gstRate: 500 })],
    })
    expect(result.isInterState).toBe(true)
    expect(result.cgst).toBe(0)
    expect(result.igst).toBe(5001)
    expect(result.tcs).toBe(5001)
    expect(result.roundOff).toBe(-12)
    expect(result.total).toBe(110000)
  })

  it('GROSS_TOTAL TCS base includes pass-through and tax', () => {
    const result = calculateInvoiceTotals({
      businessStateCode: '27',
      placeOfSupply: '27',
      roundOffEnabled: false,
      tcsRateBps: 500,
      tcsBaseMode: 'GROSS_TOTAL',
      lines: [
        line({ rate: 100000 }),
        line({ position: 2, rate: 50000, gstTreatment: 'PASS_THROUGH' }),
      ],
    })
    expect(result.tcs).toBe(8400)
    expect(result.total).toBe(176400)
  })

  it('rejects discounts on pass-through lines', () => {
    expect(() =>
      calculateInvoiceTotals({
        roundOffEnabled: true,
        lines: [line({ gstTreatment: 'PASS_THROUGH', discount: 100 })],
      }),
    ).toThrow(/pass-through/)
  })

  it('rejects discount exceeding the line subtotal', () => {
    expect(() =>
      calculateInvoiceTotals({
        roundOffEnabled: true,
        lines: [line({ rate: 1000, discount: 2000 })],
      }),
    ).toThrow(/discount cannot exceed/i)
  })

  it('rejects an invoice with no lines', () => {
    expect(() => calculateInvoiceTotals({ roundOffEnabled: true, lines: [] }))
      .toThrow(/at least one line/i)
  })
})
