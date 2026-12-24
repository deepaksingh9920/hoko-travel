import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoiceDetailPage } from './InvoiceDetailPage'
import { queryKeys } from '@/lib/query-keys'
import { BUSINESS, CANCELLED, PAID, PROFORMA } from './invoice-fixtures'

const mocks = vi.hoisted(() => ({
  getInvoice: vi.fn(), getCurrentBusiness: vi.fn(), recordPayment: vi.fn(),
  voidPayment: vi.fn(), convertInvoice: vi.fn(), cancelInvoice: vi.fn(), listAuditLogs: vi.fn(),
}))

const session = vi.hoisted(() => ({ role: 'OWNER' as string }))

vi.mock('@/lib/session/session', () => ({
  useSession: () => ({ role: session.role }),
}))

vi.mock('@/lib/api', () => ({
  api: {
    getInvoice: mocks.getInvoice, getCurrentBusiness: mocks.getCurrentBusiness,
    recordPayment: mocks.recordPayment, voidPayment: mocks.voidPayment,
    convertInvoice: mocks.convertInvoice, cancelInvoice: mocks.cancelInvoice,
    listAuditLogs: mocks.listAuditLogs,
  },
}))

function renderDetail(id = 'inv1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = render(
    <MemoryRouter initialEntries={[`/invoices/${id}`]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path="/invoices/:invoiceId" element={<InvoiceDetailPage />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return { ...view, client }
}

beforeEach(() => {
  vi.resetAllMocks()
  session.role = 'OWNER'
  mocks.getCurrentBusiness.mockResolvedValue(BUSINESS)
  mocks.listAuditLogs.mockResolvedValue({
    items: [],
    meta: { page: 1, limit: 100, total: 0, totalPages: 1 },
  })
})

describe('InvoiceDetailPage actions & trail', () => {
  it('refreshes the invoice register after paying or converting', async () => {
    mocks.getInvoice.mockResolvedValue(PROFORMA)
    mocks.recordPayment.mockResolvedValue({
      payment: { id: 'pay-new', receiptNumber: 'RCP/2026/0009', amount: 5000000, mode: 'UPI', invoiceId: 'inv2' },
    })
    mocks.convertInvoice.mockResolvedValue({ id: 'inv2', number: 'INV/2026/0050' })
    const { client } = renderDetail('inv2')
    const listKey = queryKeys.invoices.list({ limit: 100 })
    client.setQueryData(listKey, ['stale-seed'])
    await screen.findByRole('heading', { name: /pi\/2026\/0021/i })

    fireEvent.click(screen.getByRole('button', { name: /record payment/i }))
    fireEvent.change(screen.getByLabelText(/amount \(₹\) \*/i), { target: { value: '50000' } })
    fireEvent.click(screen.getByRole('button', { name: /save payment/i }))
    await waitFor(() => expect(client.getQueryState(listKey)?.isInvalidated).toBe(true))

    client.setQueryData(listKey, ['stale-seed'])
    fireEvent.click(screen.getByRole('button', { name: /convert to tax invoice/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Convert invoice' }))
    await waitFor(() => expect(client.getQueryState(listKey)?.isInvalidated).toBe(true))
  })

  it('hides void payment from staff and keeps it for owners', async () => {
    mocks.getInvoice.mockResolvedValue(PAID)
    session.role = 'STAFF'
    const staff = renderDetail()
    await screen.findAllByText(/RCP\/2026\/0007/)
    expect(screen.queryByRole('button', { name: /void payment RCP\/2026\/0007/i })).toBeNull()
    staff.unmount()

    session.role = 'OWNER'
    renderDetail()
    await screen.findAllByText(/RCP\/2026\/0007/)
    expect(screen.getByRole('button', { name: /void payment RCP\/2026\/0007/i })).toBeVisible()
  })

  it('lists void and cancel actions in an activity trail', async () => {
    mocks.getInvoice.mockResolvedValue({ ...CANCELLED, payments: PAID.payments })
    mocks.listAuditLogs.mockResolvedValue({
      items: [
        { id: 'a1', action: 'PAYMENT_VOIDED', entity: 'Payment', entityId: 'pay1', at: '2026-12-14T10:00:00+05:30', details: { reason: 'Duplicate entry' }, user: { id: 'u1', name: 'Amit', email: 'amit@example.com' } },
        { id: 'a2', action: 'INVOICE_CANCELLED', entity: 'Invoice', entityId: 'inv3', at: '2026-12-13T10:00:00+05:30', details: {}, user: null },
        { id: 'a3', action: 'INVOICE_CREATED', entity: 'Invoice', entityId: 'someone-else', at: '2026-12-01T10:00:00+05:30', details: {}, user: null },
      ],
      meta: { page: 1, limit: 100, total: 3, totalPages: 1 },
    })
    renderDetail('inv3')

    const activity = await screen.findByRole('region', { name: /activity/i })
    expect(within(activity).getByText(/payment voided/i)).toBeVisible()
    expect(within(activity).getByText(/invoice cancelled/i)).toBeVisible()
    expect(within(activity).queryByText(/invoice created/i)).toBeNull()
  })

  it('marks schedule rows as paid once payments cover them', async () => {
    mocks.getInvoice.mockResolvedValue({
      ...PROFORMA,
      paymentSchedules: [
        { id: 'sch1', invoiceId: 'inv2', label: 'Advance', dueDate: '2026-12-01', amount: 5000000 },
        { id: 'sch2', invoiceId: 'inv2', label: 'Balance', dueDate: '2027-01-10', amount: 6780000 },
      ],
    })
    renderDetail('inv2')

    const region = await screen.findByRole('region', { name: /payment schedule/i })
    expect(within(region).getByText(/^paid$/i)).toBeVisible()
    expect(within(region).getByText(/^due$/i)).toBeVisible()
  })

  it('renders the agency QR code on the document when one is configured', async () => {
    mocks.getCurrentBusiness.mockResolvedValue({ ...BUSINESS, qrCodeUrl: 'https://cdn.example.com/agency-qr.png' })
    mocks.getInvoice.mockResolvedValue(PAID)
    renderDetail()

    const doc = await screen.findByRole('article', { name: /invoice document/i })
    expect(within(doc).getByRole('img', { name: /qr code/i })).toHaveAttribute('src', 'https://cdn.example.com/agency-qr.png')
  })
})
