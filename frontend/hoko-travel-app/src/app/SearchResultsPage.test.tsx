import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchResultsPage } from './SearchResultsPage'

const mocks = vi.hoisted(() => ({
  listClients: vi.fn(), listBookings: vi.fn(), listInvoices: vi.fn(), listReceipts: vi.fn(),
}))
vi.mock('@/lib/api', () => ({
  api: {
    listClients: mocks.listClients, listBookings: mocks.listBookings,
    listInvoices: mocks.listInvoices, listReceipts: mocks.listReceipts,
  },
}))

const pageOf = (items: unknown[]) => ({ items, meta: { page: 1, limit: 5, total: items.length, totalPages: 1 } })

function renderPage(entry = '/search?q=dubai') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={qc}><SearchResultsPage /></QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listClients.mockResolvedValue(pageOf([
    { id: 'c1', name: 'Dubai Exports', phone: '9812345678', email: null },
  ]))
  mocks.listBookings.mockResolvedValue(pageOf([
    { id: 'b1', title: 'Dubai Family Holiday', destination: 'Dubai, UAE', client: { id: 'c2', name: 'Rohan Mehta' } },
  ]))
  mocks.listInvoices.mockResolvedValue(pageOf([
    { id: 'i1', number: 'INV/2026/0001', total: 2500000, client: { id: 'c2', name: 'Rohan Mehta' } },
  ]))
  mocks.listReceipts.mockResolvedValue(pageOf([
    { id: 'r1', receiptNumber: 'RCP/2026/0001', amount: 2500000, invoice: { id: 'i1', number: 'INV/2026/0001', client: { id: 'c2', name: 'Rohan Mehta' } } },
  ]))
})

describe('SearchResultsPage (universal search)', () => {
  it('searches clients, bookings, invoices and receipts together', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: /dubai exports/i })).toHaveAttribute('href', '/clients/c1')
    expect(screen.getByRole('link', { name: /dubai family holiday/i })).toHaveAttribute('href', '/bookings/b1')
    expect(screen.getByRole('link', { name: /inv\/2026\/0001/i })).toHaveAttribute('href', '/invoices/i1')
    expect(screen.getByRole('link', { name: /rcp\/2026\/0001/i })).toHaveAttribute('href', '/payments?search=RCP%2F2026%2F0001')
    for (const fn of [mocks.listClients, mocks.listBookings, mocks.listInvoices, mocks.listReceipts]) {
      expect(fn).toHaveBeenCalledWith(expect.objectContaining({ search: 'dubai' }))
    }
    expect(screen.getAllByRole('link', { name: /view all/i })).toHaveLength(4)
  })

  it('prompts to search when there is no query', async () => {
    renderPage('/search')
    expect(await screen.findByText(/search clients, bookings, invoices and receipts together/i)).toBeVisible()
    expect(mocks.listClients).not.toHaveBeenCalled()
  })
})
