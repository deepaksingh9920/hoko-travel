import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoicesPage } from './InvoicesPage'
import type { Invoice } from '@/features/billing/types/invoice'

const mocks = vi.hoisted(() => ({
  listInvoices: vi.fn(), getInvoice: vi.fn(), getTaxRules: vi.fn(),
  getCurrentBusiness: vi.fn(), listBookings: vi.fn(), getBooking: vi.fn(), createInvoice: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listInvoices: mocks.listInvoices, getInvoice: mocks.getInvoice,
    getTaxRules: mocks.getTaxRules, getCurrentBusiness: mocks.getCurrentBusiness,
    listBookings: mocks.listBookings, getBooking: mocks.getBooking,
    createInvoice: mocks.createInvoice,
  },
}))

const clientOf = (name: string) => ({ id: 'c1', name, phone: null })

function inv(id: string, over: Record<string, unknown>): Invoice {
  return {
    id, bookingId: 'bk1', clientId: 'c1', docType: 'TAX_INVOICE', number: id.toUpperCase(),
    proformaNumber: null, convertedAt: null, cancelledAt: null,
    invoiceDate: '2026-12-10', dueDate: '2026-12-24', placeOfSupply: '27', currency: 'INR',
    subtotal: 0, passThroughTotal: 0, discountTotal: 0, cgst: 0, sgst: 0, igst: 0,
    tcs: 0, roundOff: 0, total: 0, notes: null,
    paidAmount: 0, outstandingAmount: 0, paymentStatus: 'UNPAID', nextDueDate: null,
    client: clientOf('Rohan Mehta'),
    ...over,
  } as unknown as Invoice
}

const INVOICES = [
  inv('inv1', { number: 'INV/2026/0042', total: 15464930, paidAmount: 15464930, outstandingAmount: 0, paymentStatus: 'PAID' }),
  inv('inv2', { number: 'PI/2026/0021', docType: 'PROFORMA', client: clientOf('Sana Sheikh'), total: 12400000, paidAmount: 6200000, outstandingAmount: 6200000, paymentStatus: 'PARTIAL' }),
  inv('inv3', { number: 'INV/2026/0031', total: 8650000, paidAmount: 0, outstandingAmount: 8650000, paymentStatus: 'OVERDUE', nextDueDate: '2026-11-29' }),
  inv('inv4', { number: 'INV/2026/0041', client: clientOf('Kavita Rao'), total: 5890000, paidAmount: 0, outstandingAmount: 5890000, paymentStatus: 'UNPAID' }),
]

const DETAIL_INV1 = {
  ...INVOICES[0],
  lines: [
    { id: 'l1', serviceId: null, position: 1, description: 'Tour / travel service fee', hsnSac: '998552', quantity: 1, rate: 12563500, discount: 0, gstTreatment: 'TAXABLE', gstRate: 1800, taxableValue: 12563500, taxAmount: 2261430 },
    { id: 'l2', serviceId: null, position: 2, description: 'Visa charges (pass-through)', hsnSac: null, quantity: 1, rate: 640000, discount: 0, gstTreatment: 'PASS_THROUGH', gstRate: 0, taxableValue: 0, taxAmount: 0 },
  ],
  payments: [], paymentSchedules: [],
  subtotal: 12563500, passThroughTotal: 640000, discountTotal: 0,
  cgst: 1130715, sgst: 1130715, igst: 0, tcs: 0, roundOff: 0,
}

const BUSINESS = {
  id: 'b1', name: 'Mehta Holidays Pvt Ltd', address: 'Bandra West, Mumbai',
  gstin: '27AABCU9603R1ZM', stateCode: '27', currency: 'INR', phone: null, email: null,
  logo: null, upiId: null, bankName: null, bankAccountNo: null, bankIfsc: null,
  invoicePrefix: 'INV', proformaPrefix: 'PI', receiptPrefix: 'RCP',
  terms: 'Payment due as per schedule.', defaultDueDays: 7, roundOff: true,
  country: 'IN', locale: 'en-IN', timezone: 'Asia/Kolkata',
}

function InvoiceProbe() {
  const { invoiceId } = useParams()
  return <p>PAGE:invoice:{invoiceId}</p>
}

function renderPage(entry = '/invoices') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/invoices/:invoiceId" element={<InvoiceProbe />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listInvoices.mockImplementation((params: { search?: string; docType?: string }) => {
    let items = INVOICES
    if (params?.docType) items = items.filter((i) => i.docType === params.docType)
    if (params?.search) {
      const q = params.search.toLowerCase()
      items = items.filter((i) => i.number.toLowerCase().includes(q) || (i.client?.name ?? '').toLowerCase().includes(q))
    }
    return Promise.resolve({ items, meta: { page: 1, limit: 100, total: items.length, totalPages: 1 } })
  })
  mocks.getInvoice.mockImplementation((id: string) =>
    Promise.resolve(id === 'inv1' ? DETAIL_INV1 : INVOICES.find((i) => i.id === id)),
  )
  mocks.getCurrentBusiness.mockResolvedValue(BUSINESS)
  mocks.getTaxRules.mockResolvedValue({
    version: '2026-01', effectiveFrom: '2026-01-01', disclaimer: '',
    servicePresets: {
      FLIGHT: { serviceType: 'FLIGHT', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998552', configurableGstRateBps: 1800, notes: '' },
      VISA: { serviceType: 'VISA', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998559', configurableGstRateBps: 1800, notes: '' },
      HOTEL: { serviceType: 'HOTEL', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998553', configurableGstRateBps: 1800, notes: '' },
      PASSPORT: { serviceType: 'PASSPORT', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998554', configurableGstRateBps: 1800, notes: '' },
      PACKAGE: { serviceType: 'PACKAGE', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998552', configurableGstRateBps: 1800, notes: '' },
    },
  })
  mocks.listBookings.mockResolvedValue({
    items: [{ id: 'bk1', title: 'Singapore Family Trip', clientId: 'c1' }],
    meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
  })
  mocks.getBooking.mockResolvedValue({
    id: 'bk1', clientId: 'c1', title: 'Singapore Family Trip', destination: 'Singapore',
    travelStart: '2026-12-14T16:35:00+05:30', travelEnd: null, notes: null,
    createdAt: '2026-12-01T00:00:00+05:30', client: clientOf('Kavita Rao'),
    services: [
      { id: 's1', bookingId: 'bk1', serviceType: 'FLIGHT', scope: 'INTERNATIONAL', description: 'BOM SIN return', details: { origin: 'BOM', destination: 'SIN', airline: 'Air India', flightNumber: 'AI 865', pnr: 'Q7X2KP' }, position: 1 },
    ],
    travellers: [], invoices: [],
  })
})

describe('InvoicesPage register', () => {
  it('shows status tabs with counts and lists invoices as links', async () => {
    renderPage()
    expect(await screen.findByRole('button', { name: /all 4/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /overdue 1/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /partial 1/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /unpaid 1/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /^paid 1$/i })).toBeVisible()
    const first = await screen.findByRole('link', { name: /INV\/2026\/0042/ })
    expect(first).toHaveAttribute('href', '/invoices/inv1')
    expect(within(first).getByText(/^paid$/i)).toBeVisible()
  })

  it('opens the invoice on row click and filters by status tab', async () => {
    renderPage()
    await screen.findByRole('button', { name: /all 4/i })
    fireEvent.click(await screen.findByRole('link', { name: /INV\/2026\/0041/ }))
    expect(await screen.findByText('PAGE:invoice:inv4')).toBeVisible()
  })

  it('filters rows by status tab', async () => {
    renderPage()
    await screen.findByRole('button', { name: /all 4/i })
    fireEvent.click(screen.getByRole('button', { name: /overdue 1/i }))
    expect(await screen.findByRole('link', { name: /INV\/2026\/0031/ })).toBeVisible()
    expect(screen.queryByRole('link', { name: /INV\/2026\/0042/ })).toBeNull()
  })

  it('applies server search and docType filters', async () => {
    const user = userEvent.setup()
    renderPage('/invoices?search=kavita')
    await screen.findByRole('button', { name: /all 1/i })
    await waitFor(() => expect(mocks.listInvoices).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'kavita' }), expect.anything(),
    ))
    await user.click(screen.getByRole('combobox', { name: /document type/i }))
    await user.click(await screen.findByRole('option', { name: /proforma/i }))
    await waitFor(() => expect(mocks.listInvoices).toHaveBeenCalledWith(
      expect.objectContaining({ docType: 'PROFORMA' }), expect.anything(),
    ))
  })

  it('opens the builder from the booking deep link and submits with preset defaults', async () => {
    mocks.createInvoice.mockResolvedValue({ id: 'inv-new' })
    renderPage('/invoices?bookingId=bk1&new=1')
    const builder = await screen.findByRole('region', { name: /invoice builder/i })

    const user = userEvent.setup()
    await user.click(within(builder).getByRole('button', { name: /continue/i }))
    fireEvent.change(await within(builder).findByLabelText(/description/i), { target: { value: 'BOM SIN return' } })
    fireEvent.change(within(builder).getByLabelText(/hsn\/sac/i), { target: { value: '998552' } })
    fireEvent.change(within(builder).getByLabelText(/rate \(₹\)/i), { target: { value: '120000' } })
    expect(within(builder).getByText(/₹1,41,600/)).toBeVisible()

    fireEvent.click(within(builder).getByRole('button', { name: /generate proforma/i }))
    await waitFor(() => expect(mocks.createInvoice).toHaveBeenCalled())
    const [bookingId, payload] = mocks.createInvoice.mock.calls[0] as [string, Record<string, unknown>]
    expect(bookingId).toBe('bk1')
    expect(payload).toMatchObject({ docType: 'PROFORMA', idempotencyKey: expect.any(String) })
    expect(payload.lines).toEqual([
      expect.objectContaining({
        description: 'BOM SIN return', hsnSac: '998552',
        gstTreatment: 'TAXABLE', gstRate: 1800, rate: 12000000, quantity: 1, discount: 0,
      }),
    ])
    expect(await screen.findByText('PAGE:invoice:inv-new')).toBeVisible()
  })
})
