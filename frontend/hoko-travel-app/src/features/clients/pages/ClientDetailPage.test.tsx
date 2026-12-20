import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ClientDetailPage } from './ClientDetailPage'

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(), listBookings: vi.fn(), listInvoices: vi.fn(),
  updateClient: vi.fn(), deleteClient: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    getClient: mocks.getClient, listBookings: mocks.listBookings,
    listInvoices: mocks.listInvoices, updateClient: mocks.updateClient,
    deleteClient: mocks.deleteClient,
  },
}))

vi.mock('@/lib/session/session', () => ({
  useSession: () => ({ role: 'OWNER' }),
}))

const CLIENT = {
  id: 'c1', businessId: 'b1', name: 'Kavita Rao', phone: '9812345678',
  email: 'kavita@example.in', gstin: '27AABCX1234F1Z5', stateCode: '27',
  address: 'Bandra, Mumbai', createdAt: '2026-01-01T00:00:00+05:30',
}

function renderDetail() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={['/clients/c1']}>
      <QueryClientProvider client={qc}>
        <Routes>
          <Route path="/clients/:clientId" element={<ClientDetailPage />} />
          <Route path="/clients" element={<p>PAGE:clients</p>} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getClient.mockResolvedValue(CLIENT)
  mocks.listBookings.mockResolvedValue({
    items: [
      {
        id: 'bk1', clientId: 'c1', title: 'Singapore Family Trip', destination: 'Singapore',
        travelStart: '2026-12-20T09:00:00+05:30', travelEnd: null, notes: null,
        createdAt: '2026-12-01T00:00:00+05:30',
        client: { id: 'c1', name: 'Kavita Rao', phone: null },
        _count: { travellers: 3, services: 1, invoices: 1 },
        totalInvoicedPaise: 5890000, totalPaidPaise: 1000000, balanceDuePaise: 4890000,
      },
    ],
    meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
  })
  mocks.listInvoices.mockResolvedValue({
    items: [
      {
        id: 'inv1', number: 'INV/2026/0041', docType: 'TAX_INVOICE', invoiceDate: '2026-12-08',
        total: 5890000, paidAmount: 1000000, outstandingAmount: 4890000, paymentStatus: 'PARTIAL',
      },
    ],
    meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
  })
})

describe('ClientDetailPage', () => {
  it('renders contacts, lifetime totals, history, and invoice link', async () => {
    renderDetail()
    expect(await screen.findByText('Kavita Rao')).toBeVisible()
    expect(screen.getByText('27AABCX1234F1Z5')).toBeVisible()
    const totals = screen.getByRole('region', { name: /client totals/i })
    expect(within(totals).getByText('₹58,900')).toBeVisible() // invoiced total
    expect(within(totals).getByText('₹10,000')).toBeVisible() // paid total
    expect(within(totals).getByText('₹48,900')).toBeVisible() // outstanding total
    expect(screen.getByText(/Singapore Family Trip/)).toBeVisible()
    expect(screen.getByRole('link', { name: /INV\/2026\/0041/ })).toHaveAttribute('href', '/invoices/inv1')
    expect(mocks.listBookings).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'c1' }), expect.anything(),
    )
    expect(mocks.listInvoices).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'c1' }), expect.anything(),
    )
  })

  it('edits the client via the shared form', async () => {
    mocks.updateClient.mockResolvedValue({ id: 'c1' })
    renderDetail()
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('button', { name: /edit client/i }))
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '9111111111' } })
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))
    await waitFor(() => expect(mocks.updateClient).toHaveBeenCalledWith(
      'c1', expect.objectContaining({ phone: '9111111111' }),
    ))
  })

  it('deletes after confirm and returns to the register', async () => {
    mocks.deleteClient.mockResolvedValue({ deleted: true })
    renderDetail()
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('button', { name: /delete client/i }))
    expect(await screen.findByText(/delete Kavita Rao\?/i)).toBeVisible()
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete client' }))
    await waitFor(() => expect(mocks.deleteClient).toHaveBeenCalledWith('c1'))
    expect(await screen.findByText('PAGE:clients')).toBeVisible()
  })
})
