import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoicesPage } from './InvoicesPage'

const mocks = vi.hoisted(() => ({
  listInvoices: vi.fn(), getTaxRules: vi.fn(),
  getCurrentBusiness: vi.fn(), listBookings: vi.fn(), getBooking: vi.fn(), createInvoice: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listInvoices: mocks.listInvoices, getTaxRules: mocks.getTaxRules,
    getCurrentBusiness: mocks.getCurrentBusiness, listBookings: mocks.listBookings,
    getBooking: mocks.getBooking, createInvoice: mocks.createInvoice,
  },
}))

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

function renderBuilder() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={['/invoices?bookingId=bk1&new=1']}>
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
  mocks.listInvoices.mockResolvedValue({ items: [], meta: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  mocks.getCurrentBusiness.mockResolvedValue(BUSINESS)
  mocks.getTaxRules.mockResolvedValue({
    version: '2026-01', effectiveFrom: '2026-01-01', disclaimer: '',
    servicePresets: {
      FLIGHT: { serviceType: 'FLIGHT', defaultTreatment: 'TAXABLE', suggestedHsnSac: '998552', configurableGstRateBps: 1800, notes: '' },
    },
  })
  mocks.listBookings.mockResolvedValue({
    items: [{ id: 'bk1', title: 'Singapore Family Trip', clientId: 'c1' }],
    meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
  })
  mocks.getBooking.mockResolvedValue({
    id: 'bk1', clientId: 'c1', title: 'Singapore Family Trip', destination: 'Singapore',
    travelStart: '2026-12-14T16:35:00+05:30', travelEnd: null, notes: null,
    createdAt: '2026-12-01T00:00:00+05:30',
    client: { id: 'c1', name: 'Kavita Rao', phone: null },
    services: [
      { id: 's1', bookingId: 'bk1', serviceType: 'FLIGHT', scope: 'INTERNATIONAL', description: 'BOM SIN return', details: { origin: 'BOM', destination: 'SIN', airline: 'Air India', flightNumber: 'AI 865', pnr: 'Q7X2KP' }, position: 1 },
    ],
    travellers: [], invoices: [],
  })
})

async function openStep2() {
  renderBuilder()
  const builder = await screen.findByRole('region', { name: /invoice builder/i })
  const user = userEvent.setup()
  await user.click(within(builder).getByRole('button', { name: /continue/i }))
  return { builder, user }
}

describe('Invoice builder validations', () => {
  it('refuses a backdated invoice date', async () => {
    renderBuilder()
    const builder = await screen.findByRole('region', { name: /invoice builder/i })
    const user = userEvent.setup()

    fireEvent.change(within(builder).getByLabelText(/invoice date/i), { target: { value: '01/12/2026' } })
    await user.click(within(builder).getByRole('button', { name: /continue/i }))

    expect(await within(builder).findByText(/backdated/i)).toBeVisible()
    expect(within(builder).queryByRole('button', { name: /generate proforma/i })).toBeNull()
    expect(mocks.createInvoice).not.toHaveBeenCalled()
  })

  it('auto-labels a schedule and blocks when schedules do not add up to the total', async () => {
    mocks.createInvoice.mockResolvedValue({ id: 'inv-new' })
    const { builder, user } = await openStep2()
    fireEvent.change(await within(builder).findByLabelText(/description/i), { target: { value: 'BOM SIN return' } })
    fireEvent.change(within(builder).getByLabelText(/rate \(₹\)/i), { target: { value: '120000' } })

    await user.click(within(builder).getByRole('button', { name: /add schedule/i }))
    expect(within(builder).getByLabelText(/^label/i)).toHaveValue('Installment 1')
    fireEvent.change(within(builder).getByLabelText(/due date/i), { target: { value: '2026-12-31' } })

    fireEvent.change(within(builder).getByLabelText(/^amount \(₹\)/i), { target: { value: '50000' } })
    fireEvent.click(within(builder).getByRole('button', { name: /generate proforma/i }))
    expect(await within(builder).findByText(/add up to ₹1,41,600/i)).toBeVisible()
    expect(mocks.createInvoice).not.toHaveBeenCalled()

    fireEvent.change(within(builder).getByLabelText(/^amount \(₹\)/i), { target: { value: '141600' } })
    fireEvent.click(within(builder).getByRole('button', { name: /generate proforma/i }))
    await waitFor(() => expect(mocks.createInvoice).toHaveBeenCalled())
  })

  it('hides the GST rate on pass-through lines', async () => {
    const { builder, user } = await openStep2()
    await within(builder).findByLabelText(/description/i)
    expect(within(builder).getByRole('combobox', { name: /gst rate/i })).toBeVisible()

    await user.click(within(builder).getByRole('combobox', { name: /gst treatment/i }))
    await user.click(await screen.findByRole('option', { name: /pass-through/i }))

    expect(within(builder).queryByRole('combobox', { name: /gst rate/i })).toBeNull()
    expect(within(builder).getByText(/not taxed by you/i)).toBeVisible()
  })

  it('pulls lines from the booking with the PNR in the description', async () => {
    const { builder, user } = await openStep2()
    await within(builder).findByLabelText(/description/i)

    await user.click(within(builder).getByRole('button', { name: /pull lines from booking/i }))

    const desc = within(builder).getByLabelText(/description/i) as HTMLInputElement
    await waitFor(() => expect(desc.value).toContain('PNR Q7X2KP'))
    expect(desc.value).toContain('BOM → SIN')
  })
})
