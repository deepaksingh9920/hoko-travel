import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReportsPage } from './ReportsPage'

const mocks = vi.hoisted(() => ({ listInvoices: vi.fn(), listReceipts: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { listInvoices: mocks.listInvoices, listReceipts: mocks.listReceipts },
}))

const inv = (over: Record<string, unknown>) => ({
  id: 'inv', docType: 'TAX_INVOICE', number: 'INV/1', cancelledAt: null,
  invoiceDate: '2026-12-10', dueDate: '2026-12-24', nextDueDate: null,
  subtotal: 0, discountTotal: 0, passThroughTotal: 0, cgst: 0, sgst: 0, igst: 0, tcs: 0,
  total: 0, paidAmount: 0, outstandingAmount: 0, paymentStatus: 'UNPAID',
  client: { id: 'c1', name: 'Rohan Mehta', phone: null },
  ...over,
})

const INVOICES = [
  inv({ id: 'inv1', number: 'INV/2026/0042', subtotal: 12563500, passThroughTotal: 640000, cgst: 1130715, sgst: 1130715, total: 15464930, paidAmount: 15464930, paymentStatus: 'PAID' }),
  inv({ id: 'inv2', number: 'PI/2026/0021', docType: 'PROFORMA', invoiceDate: '2026-12-09', client: { id: 'c2', name: 'Sana Sheikh', phone: null }, total: 12980000, paidAmount: 6200000, outstandingAmount: 6780000, paymentStatus: 'PARTIAL', nextDueDate: '2026-12-07' }),
  inv({ id: 'inv3', number: 'INV/2026/0031', invoiceDate: '2026-12-01', subtotal: 8650000, cgst: 389250, sgst: 389250, total: 9428500, outstandingAmount: 9428500, paymentStatus: 'OVERDUE', nextDueDate: '2026-11-29' }),
  inv({ id: 'inv4', number: 'INV/2026/0041', invoiceDate: '2026-11-20', client: { id: 'c3', name: 'Kavita Rao', phone: null }, subtotal: 5890000, cgst: 265050, sgst: 265050, total: 6420100, outstandingAmount: 6420100 }),
  inv({ id: 'inv5', number: 'INV/2026/0005', invoiceDate: '2026-12-05', cancelledAt: '2026-12-06', total: 9990000, outstandingAmount: 9990000, paymentStatus: null }),
]

const RECEIPTS = [
  { id: 'pay1', receiptNumber: 'RCP/2026/0007', paymentDate: '2026-12-10', amount: 15464930, mode: 'UPI', voidedAt: null, invoice: { id: 'inv1', number: 'INV/2026/0042', client: { id: 'c1', name: 'Rohan Mehta' } } },
  { id: 'pay2', receiptNumber: 'RCP/2026/0005', paymentDate: '2026-12-09', amount: 6200000, mode: 'BANK', voidedAt: '2026-12-11', invoice: { id: 'inv2', number: 'PI/2026/0021', client: { id: 'c2', name: 'Sana Sheikh' } } },
]

function renderReports(entry = '/reports') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={qc}>
        <ReportsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listInvoices.mockResolvedValue({
    items: INVOICES, meta: { page: 1, limit: 100, total: INVOICES.length, totalPages: 1 },
  })
  mocks.listReceipts.mockResolvedValue({
    items: RECEIPTS, meta: { page: 1, limit: 100, total: RECEIPTS.length, totalPages: 1 },
  })
})

describe('ReportsPage', () => {
  it('sales tab lists invoices and filters by date range', async () => {
    renderReports()
    expect(await screen.findByText('INV/2026/0042')).toBeVisible()
    fireEvent.change(screen.getByLabelText(/from/i), { target: { value: '09/12/2026' } })
    fireEvent.change(screen.getByLabelText(/to$/i), { target: { value: '10/12/2026' } })
    await waitFor(() => expect(screen.queryByText('INV/2026/0031')).toBeNull())
    expect(screen.getByText('INV/2026/0042')).toBeVisible()
    expect(screen.getByText('PI/2026/0021')).toBeVisible()
  })

  it('filters by search text', async () => {
    renderReports('/reports?search=kavita')
    await screen.findByText('INV/2026/0041')
    await waitFor(() => expect(screen.queryByText('INV/2026/0042')).toBeNull())
    expect(screen.getByText('INV/2026/0041')).toBeVisible()
  })

  it('GST summary sums only non-cancelled tax invoices in range', async () => {
    renderReports()
    await screen.findByText('INV/2026/0042')
    fireEvent.mouseDown(screen.getByRole('tab', { name: /gst summary/i }))
    const gst = await screen.findByRole('region', { name: /gst summary/i })
    expect(within(gst).getByText('₹2,71,035')).toBeVisible() // taxable value
    expect(within(gst).getAllByText('₹17,850')).toHaveLength(2) // CGST + SGST (rounded whole)
  })

  it('outstanding statement sorts by due date and totals', async () => {
    renderReports()
    await screen.findByText('INV/2026/0042')
    fireEvent.mouseDown(screen.getByRole('tab', { name: /outstanding statement/i }))
    const region = await screen.findByRole('region', { name: /^outstanding statement$/i })
    expect(within(region).getByText('INV/2026/0031')).toBeVisible()
    expect(within(region).getByText('₹2,26,286')).toBeVisible()
    expect(within(region).queryByText('INV/2026/0005')).toBeNull() // cancelled excluded
  })

  it('exports the current tab as CSV', async () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    renderReports()
    await screen.findByText('INV/2026/0042')
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }))
    expect(createObjectURL).toHaveBeenCalled()
    const blob = createObjectURL.mock.calls[0][0] as Blob
    const text = await blob.text()
    expect(text).toContain('Invoice,Date,Client,Type,Total,Status')
    expect(text).toContain('INV/2026/0042')
  })
})
