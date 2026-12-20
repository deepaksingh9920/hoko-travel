import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoiceDetailPage } from './InvoiceDetailPage'

const mocks = vi.hoisted(() => ({
  getInvoice: vi.fn(), getCurrentBusiness: vi.fn(), recordPayment: vi.fn(),
  voidPayment: vi.fn(), convertInvoice: vi.fn(), cancelInvoice: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    getInvoice: mocks.getInvoice, getCurrentBusiness: mocks.getCurrentBusiness,
    recordPayment: mocks.recordPayment, voidPayment: mocks.voidPayment,
    convertInvoice: mocks.convertInvoice, cancelInvoice: mocks.cancelInvoice,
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

const PAID = {
  id: 'inv1', bookingId: 'bk-mv', clientId: 'c5', docType: 'TAX_INVOICE', number: 'INV/2026/0042',
  proformaNumber: null, convertedAt: null, cancelledAt: null,
  invoiceDate: '2026-12-10', dueDate: '2026-12-24', placeOfSupply: '27', currency: 'INR',
  subtotal: 12563500, passThroughTotal: 640000, discountTotal: 0,
  cgst: 1130715, sgst: 1130715, igst: 0, tcs: 0, roundOff: 0, total: 15464930,
  notes: null, paidAmount: 15464930, outstandingAmount: 0, paymentStatus: 'PAID', nextDueDate: null,
  client: { id: 'c5', name: 'Rohan Mehta', phone: null, gstin: null },
  booking: { id: 'bk-mv', title: 'Dubai Family Holiday', destination: 'Dubai' },
  lines: [
    { id: 'l1', serviceId: null, position: 1, description: 'Tour / travel service fee', hsnSac: '998552', quantity: 1, rate: 12563500, discount: 0, gstTreatment: 'TAXABLE', gstRate: 1800, taxableValue: 12563500, taxAmount: 2261430 },
    { id: 'l2', serviceId: null, position: 2, description: 'Visa charges (pass-through)', hsnSac: null, quantity: 1, rate: 640000, discount: 0, gstTreatment: 'PASS_THROUGH', gstRate: 0, taxableValue: 0, taxAmount: 0 },
  ],
  payments: [
    { id: 'pay1', invoiceId: 'inv1', paymentDate: '2026-12-10', amount: 15464930, mode: 'UPI', currency: 'INR', reference: 'UTR1', note: null, receiptNumber: 'RCP/2026/0007', voidedAt: null },
  ],
  paymentSchedules: [
    { id: 'sch1', invoiceId: 'inv1', label: 'Advance', dueDate: '2026-12-01', amount: 5000000 },
  ],
}

const PROFORMA = {
  ...PAID,
  id: 'inv2', docType: 'PROFORMA', number: 'PI/2026/0021',
  client: { id: 'c6', name: 'Sana Sheikh', phone: null, gstin: null },
  paidAmount: 6200000, outstandingAmount: 6780000, paymentStatus: 'PARTIAL',
  payments: [
    { id: 'pay2', invoiceId: 'inv2', paymentDate: '2026-12-09', amount: 6200000, mode: 'BANK', currency: 'INR', reference: null, note: null, receiptNumber: 'RCP/2026/0005', voidedAt: null },
  ],
}

const CANCELLED = {
  ...PAID,
  id: 'inv3', number: 'INV/2026/0031', cancelledAt: '2026-12-13T00:00:00+05:30',
  paidAmount: 0, outstandingAmount: 15464930, paymentStatus: null, payments: [],
}
const PARTIAL = {
  ...PAID,
  paidAmount: 6200000, outstandingAmount: 9264930, paymentStatus: 'PARTIAL',
  payments: [{ ...PAID.payments[0], amount: 6200000 }],
}
const UNPAID = {
  ...PAID, paidAmount: 0, outstandingAmount: PAID.total, paymentStatus: 'UNPAID', payments: [],
}

function renderDetail(id = 'inv1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[`/invoices/${id}`]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path="/invoices/:invoiceId" element={<InvoiceDetailPage />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getCurrentBusiness.mockResolvedValue(BUSINESS)
})

describe('InvoiceDetailPage', () => {
  it('renders the document with GST splits and the paid stamp', async () => {
    mocks.getInvoice.mockResolvedValue(PAID)
    renderDetail()
    const doc = await screen.findByRole('article', { name: /invoice document/i })
    expect(within(doc).getByText(/tour \/ travel service fee/i)).toBeVisible()
    expect(within(doc).getByText('CGST')).toBeVisible()
    expect(within(doc).getAllByText('₹11,307.15')).toHaveLength(2)
    expect(within(doc).getAllByText(/^paid$/i).length).toBeGreaterThan(0)
    expect(within(screen.getByRole('region', { name: /payment schedule/i })).getByText(/advance/i)).toBeVisible()
  })

  it('uses the client invoice headings and omits quantity and rate columns', async () => {
    mocks.getInvoice.mockResolvedValue({ ...PAID, proformaNumber: 'PI/2026/0021' })
    renderDetail()
    const doc = await screen.findByRole('article', { name: /invoice document/i })
    for (const name of ['#', 'Particulars', 'Details', 'GST', 'Amount (₹)']) expect(within(doc).getByRole('columnheader', { name })).toBeVisible()
    expect(within(doc).getByRole('heading', { name: /tax invoice/i })).toHaveClass('text-[var(--document-primary)]')
    expect(within(doc).queryByRole('columnheader', { name: /quantity|rate|hsn/i })).toBeNull()
    expect(within(doc).getByText(/against proforma/i)).toBeVisible()
  })

  it('shows the remaining balance with its due date in the payment history', async () => {
    mocks.getInvoice.mockResolvedValue(PARTIAL)
    renderDetail()
    const doc = await screen.findByRole('article', { name: /invoice document/i })
    expect(within(doc).getAllByText(/balance due by/i)).toHaveLength(2)
    expect(within(doc).getByText(/balance due by 24\/12\/2026/i)).toBeVisible()
    expect(within(doc).getByText('₹92,649.30')).toBeVisible()
    expect(within(doc).queryByText(/^balance due$/i)).toBeNull()
  })

  it('shows the balance due when no payment has been received', async () => {
    mocks.getInvoice.mockResolvedValue(UNPAID)
    renderDetail()
    const doc = await screen.findByRole('article', { name: /invoice document/i })
    expect(within(doc).getByText(/no payments received/i)).toBeVisible()
    expect(within(doc).getAllByText('₹1,54,649.30')).toHaveLength(2)
  })

  it('shows proforma validity wording and payment schedule in the document', async () => {
    mocks.getInvoice.mockResolvedValue({ ...PROFORMA, dueDate: '2026-12-20' })
    renderDetail('inv2')
    const doc = await screen.findByRole('article', { name: /invoice document/i })
    expect(within(doc).getByText(/not a tax invoice/i)).toBeVisible()
    expect(within(doc).getByText('Valid until')).toBeVisible()
    expect(within(doc).getByRole('heading', { name: /payment schedule/i })).toBeVisible()
  })

  it('records a payment and refreshes the payments list', async () => {
    const updated = {
      ...PROFORMA,
      paidAmount: 16200000,
      outstandingAmount: 2980000,
      payments: [
        ...PROFORMA.payments,
        { id: 'pay-new', invoiceId: 'inv2', paymentDate: '2026-12-14', amount: 5000000, mode: 'UPI', currency: 'INR', reference: null, note: null, receiptNumber: 'RCP/2026/0009', voidedAt: null },
      ],
    }
    mocks.getInvoice.mockResolvedValueOnce(PROFORMA).mockResolvedValue(updated)
    mocks.recordPayment.mockResolvedValue({
      payment: { id: 'pay-new', receiptNumber: 'RCP/2026/0009', amount: 5000000, mode: 'UPI', invoiceId: 'inv2' },
    })
    renderDetail('inv2')
    await screen.findByRole('heading', { name: /pi\/2026\/0021/i })

    fireEvent.click(screen.getByRole('button', { name: /record payment/i }))
    fireEvent.change(screen.getByLabelText(/amount \(₹\) \*/i), { target: { value: '50000' } })
    fireEvent.click(screen.getByRole('button', { name: /save payment/i }))
    await waitFor(() => expect(mocks.recordPayment).toHaveBeenCalledWith(
      'inv2', expect.objectContaining({ amount: 5000000, mode: 'UPI' }),
    ))
    expect(await screen.findByText(/RCP\/2026\/0009/)).toBeVisible()
  })

  it('blocks overpayment with an inline error', async () => {
    mocks.getInvoice.mockResolvedValue(PROFORMA)
    renderDetail('inv2')
    await screen.findByRole('heading', { name: /pi\/2026\/0021/i })
    fireEvent.click(screen.getByRole('button', { name: /record payment/i }))
    fireEvent.change(screen.getByLabelText(/amount \(₹\) \*/i), { target: { value: '100000' } })
    fireEvent.click(screen.getByRole('button', { name: /save payment/i }))
    expect(await screen.findByText(/exceeds outstanding/i)).toBeVisible()
    expect(mocks.recordPayment).not.toHaveBeenCalled()
  })

  it('voids a payment only after confirm', async () => {
    mocks.getInvoice.mockResolvedValue(PAID)
    mocks.voidPayment.mockResolvedValue({ payment: { id: 'pay1' } })
    renderDetail()
    await screen.findAllByText(/RCP\/2026\/0007/)
    fireEvent.click(screen.getByRole('button', { name: /void payment RCP\/2026\/0007/i }))
    expect(await screen.findByText(/void this payment/i)).toBeVisible()
    expect(mocks.voidPayment).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Void payment' }))
    await waitFor(() => expect(mocks.voidPayment).toHaveBeenCalledWith('pay1', expect.any(String)))
  })

  it('converts a proforma after confirm, and hides convert on tax invoices', async () => {
    mocks.getInvoice.mockResolvedValue(PROFORMA)
    mocks.convertInvoice.mockResolvedValue({ id: 'inv2', number: 'INV/2026/0050' })
    const first = renderDetail('inv2')
    await screen.findByRole('heading', { name: /pi\/2026\/0021/i })
    fireEvent.click(screen.getByRole('button', { name: /convert to tax invoice/i }))
    expect(await screen.findByText(/convert to tax invoice\?/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Convert invoice' }))
    await waitFor(() => expect(mocks.convertInvoice).toHaveBeenCalledWith('inv2'))
    first.unmount()

    mocks.getInvoice.mockResolvedValue(PAID)
    renderDetail()
    await screen.findByText(/tour \/ travel service fee/i)
    expect(screen.queryByRole('button', { name: /convert to tax invoice/i })).toBeNull()
  })

  it('cancels an unpaid invoice after confirm', async () => {
    mocks.getInvoice.mockResolvedValue({ ...PROFORMA, paidAmount: 0, payments: [] })
    mocks.cancelInvoice.mockResolvedValue({ id: 'inv2' })
    renderDetail('inv2')
    await screen.findByRole('heading', { name: /pi\/2026\/0021/i })
    fireEvent.click(screen.getByRole('button', { name: /cancel invoice/i }))
    expect(await screen.findByText(/cancel this invoice/i)).toBeVisible()
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel invoice' }))
    await waitFor(() => expect(mocks.cancelInvoice).toHaveBeenCalledWith('inv2'))
  })

  it('shows the cancelled stamp and hides money actions', async () => {
    mocks.getInvoice.mockResolvedValue(CANCELLED)
    renderDetail('inv3')
    const cancelled = await screen.findAllByText(/^cancelled$/i)
    expect(cancelled.length).toBeGreaterThan(0)
    const doc = screen.getByRole('article', { name: /invoice document/i })
    expect(within(doc).queryByText(/balance due/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /record payment/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /cancel invoice/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /convert/i })).toBeNull()
  })
})
