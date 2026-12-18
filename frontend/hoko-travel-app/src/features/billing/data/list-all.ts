import { api } from '@/lib/api'
import type { Invoice, InvoiceDocType } from '@/features/billing/types/invoice'
import type { Payment } from '@/features/billing/types/payment'

const PAGE_LIMIT = 100
const MAX_PAGES = 10

export interface FetchInvoicesParams {
  search?: string
  docType?: InvoiceDocType
  clientId?: string
}

/**
 * Fetches the full filtered invoice set for the register (status-tab counts
 * need the whole set). Walks pages until meta.totalPages, capped at
 * MAX_PAGES (truncated=true beyond that).
 */
export async function fetchAllInvoices(
  params: FetchInvoicesParams = {},
  signal?: AbortSignal,
): Promise<{ invoices: Invoice[]; truncated: boolean }> {
  const invoices: Invoice[] = []
  let page = 1
  let totalPages = 1
  while (page <= Math.min(totalPages, MAX_PAGES)) {
    const result = await api.listInvoices({ page, limit: PAGE_LIMIT, ...params }, { signal })
    invoices.push(...result.items)
    totalPages = result.meta.totalPages
    page += 1
  }
  return { invoices, truncated: totalPages > MAX_PAGES }
}

/** Same page-walk for the receipts register (reports use the full set). */
export async function fetchAllReceipts(
  params: { search?: string } = {},
  signal?: AbortSignal,
): Promise<{ receipts: Payment[]; truncated: boolean }> {
  const receipts: Payment[] = []
  let page = 1
  let totalPages = 1
  while (page <= Math.min(totalPages, MAX_PAGES)) {
    const result = await api.listReceipts({ page, limit: PAGE_LIMIT, ...params }, { signal })
    receipts.push(...result.items)
    totalPages = result.meta.totalPages
    page += 1
  }
  return { receipts, truncated: totalPages > MAX_PAGES }
}
