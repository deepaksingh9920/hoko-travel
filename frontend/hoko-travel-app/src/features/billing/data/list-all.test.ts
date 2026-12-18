import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllInvoices } from './list-all'

const mocks = vi.hoisted(() => ({ listInvoices: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { listInvoices: mocks.listInvoices },
}))

function page(items: string[], pageNum: number, totalPages: number) {
  return {
    items: items.map((id) => ({ id })),
    meta: { page: pageNum, limit: 100, total: items.length, totalPages },
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('fetchAllInvoices', () => {
  it('walks all pages forwarding search/docType params', async () => {
    mocks.listInvoices
      .mockResolvedValueOnce(page(['i1'], 1, 2))
      .mockResolvedValueOnce(page(['i2'], 2, 2))

    const result = await fetchAllInvoices({ search: 'kavita', docType: 'TAX_INVOICE' })
    expect(result.invoices.map((i) => i.id)).toEqual(['i1', 'i2'])
    expect(result.truncated).toBe(false)
    expect(mocks.listInvoices).toHaveBeenCalledTimes(2)
    expect(mocks.listInvoices.mock.calls[0][0]).toMatchObject({
      page: 1, limit: 100, search: 'kavita', docType: 'TAX_INVOICE',
    })
    expect(mocks.listInvoices.mock.calls[1][0]).toMatchObject({ page: 2 })
  })

  it('forwards the abort signal and stops at 10 pages', async () => {
    mocks.listInvoices.mockImplementation((params: { page: number }) =>
      Promise.resolve(page(['ix'], params.page, 12)),
    )
    const controller = new AbortController()
    const result = await fetchAllUpcomingInvoicesSafe(controller.signal)
    expect(mocks.listInvoices).toHaveBeenCalledTimes(10)
    expect(result.truncated).toBe(true)
    expect(mocks.listInvoices.mock.calls[0][1]).toEqual({ signal: controller.signal })
  })
})

async function fetchAllUpcomingInvoicesSafe(signal: AbortSignal) {
  return fetchAllInvoices({}, signal)
}
