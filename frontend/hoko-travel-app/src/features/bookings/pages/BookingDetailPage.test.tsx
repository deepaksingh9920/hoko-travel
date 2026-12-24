import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BookingDetailPage } from './BookingDetailPage'
import type { Booking } from '@/features/bookings/types'

const mocks = vi.hoisted(() => ({
  getBooking: vi.fn(), listInvoices: vi.fn(), listClients: vi.fn(),
  addTraveller: vi.fn(), removeTraveller: vi.fn(),
  addBookingService: vi.fn(), deleteBookingService: vi.fn(), updateBooking: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    getBooking: mocks.getBooking, listInvoices: mocks.listInvoices,
    listClients: mocks.listClients, addTraveller: mocks.addTraveller,
    removeTraveller: mocks.removeTraveller, addBookingService: mocks.addBookingService,
    deleteBookingService: mocks.deleteBookingService, updateBooking: mocks.updateBooking,
  },
}))

const client = {
  id: 'c1', businessId: 'b1', name: 'Kavita Rao', phone: '9812345678',
  email: null, gstin: null, stateCode: null, address: null, createdAt: '2026-01-01T00:00:00+05:30',
}

const bookingFixture = {
  id: 'bk1', clientId: 'c1', title: 'Singapore Family Trip', destination: 'Singapore',
  travelStart: '2026-12-14T16:35:00+05:30', travelEnd: '2026-12-18T10:00:00+05:30',
  notes: 'Window seats', createdAt: '2026-12-01T00:00:00+05:30', client,
  travellers: [
    { id: 't1', bookingId: 'bk1', name: 'Kavita Rao', paxType: 'ADULT', dateOfBirth: '1990-05-01',
      passportNo: 'X1234567', passportExpiry: new Date(Date.now() + 20 * 86_400_000).toISOString() },
    { id: 't2', bookingId: 'bk1', name: 'Rohan Rao', paxType: 'CHILD_WITH_BED', dateOfBirth: '2018-01-01', passportNo: null, passportExpiry: null },
  ],
  services: [
    { id: 's1', bookingId: 'bk1', serviceType: 'FLIGHT', scope: 'INTERNATIONAL', position: 1,
      description: 'BOM SIN return', details: { destination: 'SIN', airline: 'Air India' } },
    { id: 's2', bookingId: 'bk1', serviceType: 'HOTEL', scope: 'INTERNATIONAL', description: 'Hotel stay', position: 2,
      details: { hotelName: 'Grand', city: 'Singapore', checkIn: '2026-12-14', checkOut: '2026-12-18' } },
  ],
  invoices: [],
  totalInvoicedPaise: 20000000, totalPaidPaise: 14510000, balanceDuePaise: 5490000,
} as unknown as Booking

const invoiceFixture = {
  items: [
    { id: 'inv1', number: 'INV/2026/0044', docType: 'TAX_INVOICE', dueDate: '2026-12-20',
      total: 20000000, paidAmount: 14510000, outstandingAmount: 5490000, paymentStatus: 'PARTIAL' },
  ],
  meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
}

function InvoiceProbe() {
  const { invoiceId } = useParams()
  return <p>PAGE:invoice:{invoiceId}</p>
}

function renderDetail() {
  const clientQ = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={['/bookings/bk1']}>
      <QueryClientProvider client={clientQ}>
        <Routes>
          <Route path="/bookings/:bookingId" element={<BookingDetailPage />} />
          <Route path="/invoices/:invoiceId" element={<InvoiceProbe />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getBooking.mockResolvedValue(bookingFixture)
  mocks.listInvoices.mockResolvedValue(invoiceFixture)
  mocks.listClients.mockResolvedValue({ items: [client], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } })
})

describe('BookingDetailPage', () => {
  it('renders invoices, travellers with expiry warning (no money/status block)', async () => {
    renderDetail()
    expect(screen.queryByRole('region', { name: /money summary/i })).toBeNull()
    const invoices = await screen.findByRole('region', { name: /invoices/i })
    expect(within(invoices).getByRole('link', { name: /INV\/2026\/0044/ })).toHaveAttribute('href', '/invoices/inv1')
    expect(screen.getAllByText('Kavita Rao')[0]).toBeVisible()
    expect(screen.queryByText('X1234567')).toBeNull()
    expect(screen.getByText('••••4567')).toBeVisible()
    expect(screen.getByText(/expires in \d+d/i)).toBeVisible()
    expect(screen.getByText(/SIN · Air India|Air India/)).toBeVisible()
  })

  it('says "No invoice yet" instead of Settled when nothing was invoiced', async () => {
    mocks.getBooking.mockResolvedValue({
      ...bookingFixture, totalInvoicedPaise: 0, totalPaidPaise: 0, balanceDuePaise: 0, invoices: [],
    })
    renderDetail()
    const summary = await screen.findByRole('region', { name: /booking summary/i })
    expect(within(summary).getByText('No invoice yet')).toBeVisible()
    expect(screen.queryByRole('region', { name: /money summary/i })).toBeNull()
  })

  it('hides cancelled proformas from the booking invoice list', async () => {
    mocks.listInvoices.mockResolvedValue({
      items: [
        {
          id: 'inv0', number: 'PI/2026-27/0002', docType: 'PROFORMA', dueDate: '2026-12-20',
          total: 104040, paidAmount: 0, outstandingAmount: 0, paymentStatus: 'CANCELLED',
          cancelledAt: '2026-12-15T10:00:00+05:30',
        },
        invoiceFixture.items[0],
      ],
      meta: { page: 1, limit: 100, total: 2, totalPages: 1 },
    })
    renderDetail()
    const invoices = await screen.findByRole('region', { name: /invoices/i })
    expect(within(invoices).getByRole('link', { name: /INV\/2026\/0044/ })).toBeVisible()
    expect(within(invoices).queryByText(/PI\/2026-27\/0002/)).toBeNull()
  })

  it('adds a traveller with blanks omitted', async () => {
    mocks.addTraveller.mockResolvedValue({ id: 't3' })
    renderDetail()
    await screen.findByText('Rohan Rao')
    fireEvent.click(screen.getByRole('button', { name: /add traveller/i }))
    fireEvent.change(screen.getByLabelText('Name *'), { target: { value: 'New Person' } })
    fireEvent.change(screen.getByLabelText(/passport number/i), { target: { value: 'X7654321' } })
    fireEvent.click(screen.getByRole('button', { name: /save traveller/i }))
    await waitFor(() => expect(mocks.addTraveller).toHaveBeenCalled())
    const [bookingId, payload] = mocks.addTraveller.mock.calls[0] as [string, Record<string, unknown>]
    expect(bookingId).toBe('bk1')
    expect(payload).toMatchObject({ name: 'New Person', paxType: 'ADULT', passportNo: 'X7654321' })
    expect(payload).not.toHaveProperty('dateOfBirth')
    expect(payload).not.toHaveProperty('passportExpiry')
  })

  it('removes a traveller only after confirm', async () => {
    mocks.removeTraveller.mockResolvedValue({ deleted: true, id: 't1' })
    renderDetail()
    await screen.findByText('Rohan Rao')
    fireEvent.click(screen.getByRole('button', { name: /remove Kavita Rao/i }))
    expect(await screen.findByText(/remove Kavita Rao\?/i)).toBeVisible()
    expect(mocks.removeTraveller).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Remove traveller' }))
    await waitFor(() => expect(mocks.removeTraveller).toHaveBeenCalledWith('bk1', 't1'))
  })

  it('adds a FLIGHT service with per-type details', async () => {
    mocks.addBookingService.mockResolvedValue({ id: 's3' })
    renderDetail()
    await screen.findByText('BOM SIN return')
    fireEvent.click(screen.getByRole('button', { name: /add service/i }))
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: 'Sector BOM SIN' } })
    fireEvent.change(screen.getByLabelText(/to \*/i), { target: { value: 'SIN' } })
    fireEvent.change(screen.getByLabelText(/airline/i), { target: { value: 'Air India' } })
    fireEvent.click(screen.getByRole('button', { name: /save service/i }))
    await waitFor(() => expect(mocks.addBookingService).toHaveBeenCalled())
    const [bookingId, payload] = mocks.addBookingService.mock.calls[0] as [string, Record<string, unknown>]
    expect(bookingId).toBe('bk1')
    expect(payload).toMatchObject({ serviceType: 'FLIGHT', scope: 'INTERNATIONAL', description: 'Sector BOM SIN' })
    expect(payload.details).toEqual({ destination: 'SIN', airline: 'Air India' })
  })

  it('deletes a service only after confirm', async () => {
    mocks.deleteBookingService.mockResolvedValue({ deleted: true, id: 's2' })
    renderDetail()
    await screen.findByText('Hotel stay')
    fireEvent.click(screen.getByRole('button', { name: /delete.*hotel stay/i }))
    expect(await screen.findByText(/delete this service/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Delete service' }))
    await waitFor(() => expect(mocks.deleteBookingService).toHaveBeenCalledWith('bk1', 's2'))
  })

  it('edits the booking via the shared form', async () => {
    mocks.updateBooking.mockResolvedValue({ ...bookingFixture, title: 'Singapore Family Trip Updated' })
    renderDetail()
    await screen.findByText('Rohan Rao')
    fireEvent.click(screen.getByRole('button', { name: /edit booking/i }))
    const titleInput = await screen.findByLabelText(/title/i)
    fireEvent.change(titleInput, { target: { value: 'Singapore Family Trip Updated' } })
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))
    await waitFor(() => expect(mocks.updateBooking).toHaveBeenCalledWith(
      'bk1', expect.objectContaining({ title: 'Singapore Family Trip Updated' }),
    ))
  })
})
