import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ClientsPage } from './ClientsPage'

const mocks = vi.hoisted(() => ({
  listClients: vi.fn(), createClient: vi.fn(), updateClient: vi.fn(), deleteClient: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listClients: mocks.listClients, createClient: mocks.createClient,
    updateClient: mocks.updateClient, deleteClient: mocks.deleteClient,
  },
}))

vi.mock('@/lib/session/session', () => ({
  useSession: () => ({ role: 'OWNER' }),
}))

const client = (id: string, name: string) => ({
  id, businessId: 'b1', name, phone: '9812345678', email: 'kavita@example.in',
  gstin: '27AABCX1234F1Z5', stateCode: '27', address: 'Bandra, Mumbai',
  createdAt: '2026-01-01T00:00:00+05:30',
})

const PAGE1 = {
  items: [client('c1', 'Kavita Rao'), client('c2', 'Sana Sheikh')],
  meta: { page: 1, limit: 20, total: 3, totalPages: 2 },
}
const PAGE2 = {
  items: [client('c3', 'Meera Joshi')],
  meta: { page: 2, limit: 20, total: 3, totalPages: 2 },
}

function DetailProbe() {
  const { clientId } = useParams()
  return <p>PAGE:client:{clientId}</p>
}

function renderPage(entry = '/clients') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={qc}>
        <Routes>
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/clients/:clientId" element={<DetailProbe />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listClients.mockImplementation((params?: { page?: number }) =>
    Promise.resolve(params?.page === 2 ? PAGE2 : PAGE1),
  )
})

describe('ClientsPage', () => {
  it('applies the ?search= deep link on load', async () => {
    renderPage('/clients?search=kavita')
    await screen.findByText('Kavita Rao')
    expect(mocks.listClients).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'kavita', page: 1 }), expect.anything(),
    )
  })

  it('pages through clients on the server', async () => {
    renderPage()
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    await waitFor(() => expect(mocks.listClients).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 }), expect.anything(),
    ))
    expect(await screen.findByText('Meera Joshi')).toBeVisible()
  })

  it('creates a client with GSTIN uppercased and blanks omitted', async () => {
    mocks.createClient.mockResolvedValue({ id: 'c-new' })
    renderPage('/clients?new=1')
    await screen.findByText('Kavita Rao')
    fireEvent.change(screen.getByLabelText('Name *'), { target: { value: 'Walk In' } })
    fireEvent.click(screen.getByRole('switch', { name: /gst-registered/i }))
    fireEvent.change(screen.getByLabelText(/gstin/i), { target: { value: '27aabcx1234f1z5' } })
    fireEvent.click(screen.getByRole('button', { name: /save client/i }))
    await waitFor(() => expect(mocks.createClient).toHaveBeenCalled())
    const payload = mocks.createClient.mock.calls[0][0] as Record<string, unknown>
    expect(payload).toMatchObject({ name: 'Walk In', gstin: '27AABCX1234F1Z5' })
    expect(payload).not.toHaveProperty('phone')
  })

  it('warns when the GSTIN state code does not match the selected state', async () => {
    const user = userEvent.setup()
    renderPage('/clients?new=1')
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('switch', { name: /gst-registered/i }))
    fireEvent.change(screen.getByLabelText(/gstin/i), { target: { value: '29AABCU9603R1ZM' } })

    await user.click(screen.getByRole('combobox', { name: /^state/i }))
    await user.click(await screen.findByRole('option', { name: /maharashtra/i }))

    const warning = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(warning).toHaveTextContent(/gstin starts with 29/i)
    expect(warning).toHaveTextContent(/karnataka/i)
    expect(warning).toHaveTextContent(/maharashtra/i)

    await user.click(screen.getByRole('combobox', { name: /^state/i }))
    await user.click(await screen.findByRole('option', { name: /karnataka/i }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('edits a client from its row', async () => {
    mocks.updateClient.mockResolvedValue({ id: 'c1' })
    renderPage()
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('button', { name: /edit client Kavita Rao/i }))
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '9000000000' } })
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))
    await waitFor(() => expect(mocks.updateClient).toHaveBeenCalledWith(
      'c1', expect.objectContaining({ phone: '9000000000' }),
    ))
  })

  it('deletes a client only after confirm', async () => {
    mocks.deleteClient.mockResolvedValue({ deleted: true })
    renderPage()
    await screen.findByText('Kavita Rao')
    fireEvent.click(screen.getByRole('button', { name: /delete client Kavita Rao/i }))
    expect(await screen.findByText(/delete Kavita Rao\?/i)).toBeVisible()
    expect(mocks.deleteClient).not.toHaveBeenCalled()
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete client' }))
    await waitFor(() => expect(mocks.deleteClient).toHaveBeenCalledWith('c1'))
  })

  it('offers to clear an unmatched search', async () => {
    mocks.listClients.mockResolvedValue({ items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } })
    renderPage('/clients?search=zzz')
    expect(await screen.findByText(/no clients match/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /clear search/i }))
    expect(await screen.findByText(/no clients yet/i)).toBeVisible()
  })
})
