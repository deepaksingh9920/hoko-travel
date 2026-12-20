import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PaymentsPage } from './PaymentsPage'

const mocks = vi.hoisted(() => ({
  listReceipts: vi.fn(), getReceipt: vi.fn(), listInvoices: vi.fn(),
  recordPayment: vi.fn(), voidPayment: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listReceipts: mocks.listReceipts, getReceipt: mocks.getReceipt,
    listInvoices: mocks.listInvoices, recordPayment: mocks.recordPayment,
    voidPayment: mocks.voidPayment,
  },
}))

const pay = (over: Record<string, unknown>) => ({
  id: 'pay1', invoiceId: 'inv1', paymentDate: '2026-12-10', amount: 15464930, mode: 'UPI',
  currency: 'INR', reference: 'UTR123', note: null, receiptNumber: 'RCP/2026/0007', voidedAt: null,
  invoice: { id: 'inv1', number: 'INV/2026/0042', client: { id: 'c1', name: 'Rohan Mehta' } },
  ...over,
})

const PAGE1 = {
  items: [
    pay({}),
    pay({
      id: 'pay2', receiptNumber: 'RCP/2026/0005', paymentDate: '2026-12-09', amount: 6200000,
      mode: 'BANK', reference: null, voidedAt: '2026-12-11T00:00:00+05:30',
      invoice: { id: 'inv2', number: 'PI/2026/0021', client: { id: 'c2', name: 'Sana Sheikh' } },
    }),
  ],
  meta: { page: 1, limit: 20, total: 21, totalPages: 2 },
}
const PAGE2 = {
  items: [pay({ id: 'pay3', receiptNumber: 'RCP/2026/0003', amount: 100000, mode: 'CASH' })],
  meta: { page: 2, limit: 20, total: 21, totalPages: 2 },
}

function receiptDetail(over: Record<string, unknown> = {}) {
  return {
    receiptNumber: 'RCP/2026/0007', paymentDate: '2026-12-10', amount: 15464930,
    currency: 'INR', mode: 'UPI', reference: 'UTR123', note: null, voidedAt: null,
    business: {
      id: 'b1', name: 'Mehta Holidays Pvt Ltd', gstin: '27AABCU9603R1ZM',
      address: 'Bandra West, Mumbai', phone: null, email: null, upiId: null,
    },
    invoice: {
      id: 'inv1', number: 'INV/2026/0042', docType: 'TAX_INVOICE', invoiceDate: '2026-12-10',
      total: 15464930, currency: 'INR',
      client: { id: 'c1', name: 'Rohan Mehta', phone: null, email: null, address: null, gstin: null },
      booking: { id: 'bk1', title: 'Dubai Family Holiday', destination: 'Dubai' },
    },
    ...over,
  }
}

const PICKER_INVOICE = {
  id: 'inv4', number: 'INV/2026/0041', total: 5890000, paidAmount: 0,
  outstandingAmount: 5890000, paymentStatus: 'UNPAID',
  client: { id: 'c3', name: 'Kavita Rao', phone: null },
}

function renderPage(path = '/payments') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={client}>
        <PaymentsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listReceipts.mockImplementation((params?: { page?: number }) =>
    Promise.resolve(params?.page === 2 ? PAGE2 : PAGE1),
  )
  mocks.getReceipt.mockImplementation((id: string) => {
    if (id === 'pay2') {
      return Promise.resolve(receiptDetail({
        receiptNumber: 'RCP/2026/0005', amount: 6200000, mode: 'BANK', reference: null,
        voidedAt: '2026-12-11T00:00:00+05:30',
      }))
    }
    if (id === 'pay-new') {
      return Promise.resolve(receiptDetail({ receiptNumber: 'RCP/2026/0010', amount: 1000000 }))
    }
    return Promise.resolve(receiptDetail())
  })
  mocks.listInvoices.mockResolvedValue({
    items: [PICKER_INVOICE],
    meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
  })
})

describe('PaymentsPage', () => {
  it('opens the payment form when arriving from a create shortcut', async () => {
    renderPage('/payments?new=1')
    expect(await screen.findByRole('dialog', { name: /record payment/i })).toBeVisible()
  })

  it('lists receipts with a working pager and previews the first', async () => {
    renderPage()
    expect(await screen.findByText('RCP/2026/0007')).toBeVisible()
    const preview = await screen.findByRole('region', { name: /receipt preview/i })
    expect(within(preview).getByText(/one lakh fifty-four thousand/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    await waitFor(() => expect(mocks.listReceipts).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 }), expect.anything(),
    ))
    expect(await screen.findByText('RCP/2026/0003')).toBeVisible()
  })

  it('shows the voided stamp and hides the void action for voided receipts', async () => {
    renderPage()
    await screen.findByText('RCP/2026/0007')
    fireEvent.click(screen.getByRole('button', { name: /RCP\/2026\/0005/ }))
    const preview = await screen.findByRole('region', { name: /receipt preview/i })
    expect(await within(preview).findByText(/^voided$/i)).toBeVisible()
    expect(screen.queryByRole('button', { name: /^void payment$/i })).toBeNull()
  })

  it('records a payment via the picker and previews the new receipt', async () => {
    mocks.recordPayment.mockResolvedValue({
      payment: { id: 'pay-new', receiptNumber: 'RCP/2026/0010', amount: 1000000, mode: 'UPI', invoiceId: 'inv4' },
    })
    renderPage()
    await screen.findByText('RCP/2026/0007')

    window.dispatchEvent(new CustomEvent('hoko:record-payment'))
    fireEvent.change(await screen.findByLabelText(/search invoices/i), { target: { value: 'kavita' } })
    fireEvent.click(await screen.findByRole('option', { name: /INV\/2026\/0041/ }))

    fireEvent.change(screen.getByLabelText(/amount \(₹\) \*/i), { target: { value: '10000' } })
    fireEvent.click(screen.getByRole('button', { name: /save payment/i }))
    await waitFor(() => expect(mocks.recordPayment).toHaveBeenCalledWith(
      'inv4', expect.objectContaining({ amount: 1000000, mode: 'UPI' }),
    ))
    const preview = await screen.findByRole('region', { name: /receipt preview/i })
    expect(await within(preview).findByText(/RCP\/2026\/0010/)).toBeVisible()
  })

  it('voids the previewed receipt after confirm', async () => {
    mocks.voidPayment.mockResolvedValue({ payment: { id: 'pay1' } })
    mocks.getReceipt.mockResolvedValueOnce(receiptDetail()).mockResolvedValue(
      receiptDetail({ voidedAt: '2026-12-14T00:00:00+05:30' }),
    )
    renderPage()
    await screen.findByText(/one lakh fifty-four thousand/i)
    fireEvent.click(screen.getByRole('button', { name: /^void payment$/i }))
    expect(await screen.findByText(/void this payment/i)).toBeVisible()
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Void payment' }))
    await waitFor(() => expect(mocks.voidPayment).toHaveBeenCalledWith('pay1', expect.any(String)))
    const preview = await screen.findByRole('region', { name: /receipt preview/i })
    expect(await within(preview).findByText(/^voided$/i)).toBeVisible()
  })

  it('shows an empty state when there are no receipts', async () => {
    mocks.listReceipts.mockResolvedValue({
      items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    })
    renderPage()
    expect(await screen.findByText(/no receipts yet/i)).toBeVisible()
  })
})
