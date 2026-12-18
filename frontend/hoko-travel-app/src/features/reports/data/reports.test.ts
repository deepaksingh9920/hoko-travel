import { describe, expect, it } from 'vitest'
import {
  filterByDateRange,
  gstSummary,
  outstandingStatement,
  receiptsTotals,
  searchInvoices,
} from './reports'
import type { Invoice } from '@/features/billing/types/invoice'
import type { Payment } from '@/features/billing/types/payment'

function inv(over: Record<string, unknown>): Invoice {
  return {
    id: 'inv', docType: 'TAX_INVOICE', cancelledAt: null,
    subtotal: 0, discountTotal: 0, passThroughTotal: 0,
    cgst: 0, sgst: 0, igst: 0, tcs: 0, total: 0, outstandingAmount: 0,
    invoiceDate: '2026-12-10', dueDate: '2026-12-24', nextDueDate: null,
    number: 'INV/1', client: { id: 'c1', name: 'Rohan Mehta', phone: null },
    ...over,
  } as unknown as Invoice
}

describe('filterByDateRange', () => {
  const items = [
    { id: 'a', date: '2026-11-30' },
    { id: 'b', date: '2026-12-01' },
    { id: 'c', date: '2026-12-10' },
    { id: 'd', date: '2026-12-11' },
    { id: 'e', date: null },
  ]
  const dateOf = (i: (typeof items)[number]) => i.date

  it('includes both boundaries', () => {
    const out = filterByDateRange(items, dateOf, '2026-12-01', '2026-12-10')
    expect(out.map((i) => i.id)).toEqual(['b', 'c'])
  })

  it('unbounded range keeps everything incl. undated', () => {
    expect(filterByDateRange(items, dateOf, '', '').map((i) => i.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('single-bound ranges work and drop undated rows', () => {
    expect(filterByDateRange(items, dateOf, '2026-12-10', '').map((i) => i.id)).toEqual(['c', 'd'])
    expect(filterByDateRange(items, dateOf, '', '2026-12-01').map((i) => i.id)).toEqual(['a', 'b'])
  })
})

describe('gstSummary', () => {
  it('sums only non-cancelled tax invoices', () => {
    const summary = gstSummary([
      inv({ subtotal: 12563500, discountTotal: 0, passThroughTotal: 640000, cgst: 1130715, sgst: 1130715, tcs: 0, total: 15464930 }),
      inv({ docType: 'PROFORMA', subtotal: 999000, cgst: 100, sgst: 100, total: 999200 }),
      inv({ cancelledAt: '2026-12-01', subtotal: 500000, cgst: 45000, sgst: 45000, total: 590000 }),
    ])
    expect(summary).toEqual({
      taxableValuePaise: 12563500,
      passThroughTotalPaise: 640000,
      cgstPaise: 1130715,
      sgstPaise: 1130715,
      igstPaise: 0,
      tcsPaise: 0,
      totalTaxPaise: 2261430,
      totalPaise: 15464930,
      invoiceCount: 1,
    })
  })

  it('subtracts discounts from taxable value', () => {
    const summary = gstSummary([inv({ subtotal: 500000, discountTotal: 50000, total: 450000 })])
    expect(summary.taxableValuePaise).toBe(450000)
  })
})

describe('outstandingStatement', () => {
  it('keeps outstanding>0 sorted by next due date, undated last', () => {
    const { rows, totalPaise } = outstandingStatement([
      inv({ id: 'late', outstandingAmount: 300, nextDueDate: '2026-12-20' }),
      inv({ id: 'early', outstandingAmount: 100, nextDueDate: '2026-12-01' }),
      inv({ id: 'undated', outstandingAmount: 200, nextDueDate: null, dueDate: '2026-12-25' }),
      inv({ id: 'paid', outstandingAmount: 0, nextDueDate: '2026-11-01' }),
      inv({ id: 'cancelled', outstandingAmount: 999, cancelledAt: '2026-12-01' }),
    ])
    expect(rows.map((r) => r.id)).toEqual(['early', 'late', 'undated'])
    expect(totalPaise).toBe(600)
  })
})

describe('receiptsTotals', () => {
  it('excludes voided receipts from count and sum', () => {
    const receipts = [
      { amount: 10000, voidedAt: null },
      { amount: 5000, voidedAt: '2026-12-11' },
      { amount: 2500, voidedAt: null },
    ] as unknown as Payment[]
    expect(receiptsTotals(receipts)).toEqual({ count: 2, totalPaise: 12500 })
  })
})

describe('searchInvoices', () => {
  it('matches number and client name case-insensitively', () => {
    const list = [inv({ number: 'INV/2026/0042' }), inv({ id: 'x', number: 'PI/9', client: { id: 'c2', name: 'Sana Sheikh', phone: null } })]
    expect(searchInvoices(list, '0042')).toHaveLength(1)
    expect(searchInvoices(list, 'sana')).toHaveLength(1)
    expect(searchInvoices(list, '')).toHaveLength(2)
  })
})
