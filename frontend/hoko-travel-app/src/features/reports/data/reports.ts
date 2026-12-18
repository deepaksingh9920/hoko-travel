import { paymentStatusLabel } from '@/features/billing/data/format-status'
import type { Invoice } from '@/features/billing/types/invoice'
import type { Payment } from '@/features/billing/types/payment'

/** Inclusive yyyy-mm-dd range filter; empty bounds are unbounded. Undated rows drop out when any bound is set. */
export function filterByDateRange<T>(
  items: readonly T[],
  dateOf: (item: T) => string | null,
  from: string,
  to: string,
): T[] {
  if (!from && !to) return [...items]
  return items.filter((item) => {
    const key = dateOf(item)?.slice(0, 10)
    if (!key) return false
    if (from && key < from) return false
    if (to && key > to) return false
    return true
  })
}

export interface GstSummary {
  taxableValuePaise: number
  passThroughTotalPaise: number
  cgstPaise: number
  sgstPaise: number
  igstPaise: number
  tcsPaise: number
  totalTaxPaise: number
  totalPaise: number
  invoiceCount: number
}

/** GST aggregates over non-cancelled tax invoices only (proformas excluded). */
export function gstSummary(invoices: readonly Invoice[]): GstSummary {
  const summary: GstSummary = {
    taxableValuePaise: 0,
    passThroughTotalPaise: 0,
    cgstPaise: 0,
    sgstPaise: 0,
    igstPaise: 0,
    tcsPaise: 0,
    totalTaxPaise: 0,
    totalPaise: 0,
    invoiceCount: 0,
  }
  for (const invoice of invoices) {
    if (invoice.docType !== 'TAX_INVOICE' || invoice.cancelledAt) continue
    summary.taxableValuePaise += invoice.subtotal - invoice.discountTotal
    summary.passThroughTotalPaise += invoice.passThroughTotal
    summary.cgstPaise += invoice.cgst
    summary.sgstPaise += invoice.sgst
    summary.igstPaise += invoice.igst
    summary.tcsPaise += invoice.tcs
    summary.totalPaise += invoice.total
    summary.invoiceCount += 1
  }
  summary.totalTaxPaise = summary.cgstPaise + summary.sgstPaise + summary.igstPaise
  return summary
}

function dueTime(invoice: Invoice): number {
  const due = invoice.nextDueDate ?? invoice.dueDate
  if (!due) return Number.POSITIVE_INFINITY
  const ts = new Date(due).getTime()
  return Number.isNaN(ts) ? Number.POSITIVE_INFINITY : ts
}

/** Non-cancelled invoices with money outstanding, oldest due first. */
export function outstandingStatement(invoices: readonly Invoice[]): {
  rows: Invoice[]
  totalPaise: number
} {
  const rows = invoices
    .filter((i) => !i.cancelledAt && i.outstandingAmount > 0)
    .sort((a, b) => dueTime(a) - dueTime(b))
  return { rows, totalPaise: rows.reduce((s, i) => s + i.outstandingAmount, 0) }
}

/** Receipt totals excluding voided payments. */
export function receiptsTotals(receipts: readonly Payment[]): { count: number; totalPaise: number } {
  const active = receipts.filter((r) => !r.voidedAt)
  return { count: active.length, totalPaise: active.reduce((s, r) => s + r.amount, 0) }
}

/** Case-insensitive match over invoice number and client name. */
export function searchInvoices(invoices: readonly Invoice[], query: string): Invoice[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...invoices]
  return invoices.filter(
    (i) =>
      i.number.toLowerCase().includes(q) ||
      (i.client?.name ?? '').toLowerCase().includes(q),
  )
}

export type ReportTab = 'sales' | 'gst' | 'receipts' | 'outstanding'

export interface ReportCsvData {
  sales: Invoice[]
  gst: GstSummary
  receipts: Payment[]
  outstanding: { rows: Invoice[] }
}

/** CSV rows (header + data) for the given report tab. Amounts in rupees. */
export function buildReportCsvRows(tab: ReportTab, data: ReportCsvData): string[][] {
  const rupees = (paise: number) => (paise / 100).toFixed(2)
  if (tab === 'gst') {
    const g = data.gst
    return [
      ['Taxable value', 'Pass-through', 'CGST', 'SGST', 'IGST', 'TCS', 'Total tax', 'Total', 'Invoices'],
      [rupees(g.taxableValuePaise), rupees(g.passThroughTotalPaise), rupees(g.cgstPaise), rupees(g.sgstPaise), rupees(g.igstPaise), rupees(g.tcsPaise), rupees(g.totalTaxPaise), rupees(g.totalPaise), String(g.invoiceCount)],
    ]
  }
  if (tab === 'receipts') {
    return [
      ['Receipt', 'Date', 'Invoice', 'Client', 'Mode', 'Amount', 'Status'],
      ...data.receipts.map((r) => [
        r.receiptNumber, r.paymentDate, r.invoice?.number ?? '', r.invoice?.client?.name ?? '',
        r.mode, rupees(r.amount), r.voidedAt ? 'VOIDED' : 'ACTIVE',
      ]),
    ]
  }
  if (tab === 'outstanding') {
    return [
      ['Invoice', 'Client', 'Due date', 'Outstanding', 'Status'],
      ...data.outstanding.rows.map((i) => [
        i.number, i.client?.name ?? '', i.nextDueDate ?? i.dueDate,
        rupees(i.outstandingAmount), paymentStatusLabel(i.paymentStatus),
      ]),
    ]
  }
  return [
    ['Invoice', 'Date', 'Client', 'Type', 'Total', 'Status'],
    ...data.sales.map((i) => [
      i.number, i.invoiceDate, i.client?.name ?? '', i.docType,
      rupees(i.total), paymentStatusLabel(i.paymentStatus),
    ]),
  ]
}
