import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BookingsPage } from './BookingsPage'

const mocks = vi.hoisted(() => ({
  listBookings: vi.fn(), listClients: vi.fn(), createClient: vi.fn(), createBooking: vi.fn(),
  addTraveller: vi.fn(), addBookingService: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listBookings: mocks.listBookings,
    listClients: mocks.listClients, createClient: mocks.createClient, createBooking: mocks.createBooking,
    addTraveller: mocks.addTraveller, addBookingService: mocks.addBookingService,
  },
}))

function BookingProbe() {
  const { bookingId } = useParams()
  return <p>PAGE:booking:{bookingId}</p>
}

function renderPage(entry = '/bookings?new=1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/bookings/:bookingId" element={<BookingProbe />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listBookings.mockResolvedValue({ items: [], meta: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  mocks.listClients.mockResolvedValue({ items: [], meta: { page: 1, limit: 100, total: 0, totalPages: 1 } })
})

describe('BookingCreateDialog (stepper)', () => {
  it('creates a booking with a quick-created client and navigates to detail', async () => {
    mocks.createClient.mockResolvedValue({
      id: 'c-new', businessId: 'b1', name: 'Walk In', phone: '9812345678',
      email: null, gstin: null, stateCode: null, address: null, createdAt: '2026-12-14T00:00:00+05:30',
    })
    mocks.createBooking.mockResolvedValue({ id: 'bk-new' })
    renderPage('/bookings?new=1')
    await screen.findByRole('heading', { name: /new booking/i })
    fireEvent.click(screen.getByRole('button', { name: /new client/i }))
    fireEvent.change(screen.getByLabelText(/client name/i), { target: { value: 'Walk In' } })
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '9812345678' } })
    fireEvent.click(screen.getByRole('button', { name: /create client/i }))
    await waitFor(() => expect(mocks.createClient).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Walk In', phone: '9812345678' }),
    ))

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Goa New Trip' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    fireEvent.click(await screen.findByRole('button', { name: /create booking/i }))
    await waitFor(() => expect(mocks.createBooking).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Goa New Trip', clientId: 'c-new' }),
    ))
    expect(await screen.findByText('PAGE:booking:bk-new')).toBeVisible()
  })

  it('adds the first traveller and service given in the creation form', async () => {
    mocks.createClient.mockResolvedValue({
      id: 'c-new', businessId: 'b1', name: 'Walk In', phone: '9812345678',
      email: null, gstin: null, stateCode: null, address: null, createdAt: '2026-12-14T00:00:00+05:30',
    })
    mocks.createBooking.mockResolvedValue({ id: 'bk-new' })
    mocks.addTraveller.mockResolvedValue({ id: 't-new' })
    mocks.addBookingService.mockResolvedValue({ id: 's-new' })
    renderPage('/bookings?new=1')
    await screen.findByRole('heading', { name: /new booking/i })
    fireEvent.click(screen.getByRole('button', { name: /new client/i }))
    fireEvent.change(screen.getByLabelText(/client name/i), { target: { value: 'Walk In' } })
    fireEvent.click(screen.getByRole('button', { name: /create client/i }))
    await waitFor(() => expect(mocks.createClient).toHaveBeenCalled())

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Goa New Trip' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    fireEvent.click(await screen.findByRole('button', { name: /add traveller/i }))
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Priya Nair' } })
    fireEvent.click(screen.getByRole('button', { name: /add service/i }))
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: 'Goa package' } })
    fireEvent.change(screen.getByLabelText(/^from/i), { target: { value: 'BOM' } })
    fireEvent.change(screen.getByLabelText(/to \*/i), { target: { value: 'GOI' } })
    fireEvent.click(await screen.findByRole('button', { name: /create booking/i }))

    await waitFor(() => expect(mocks.addTraveller).toHaveBeenCalledWith(
      'bk-new', expect.objectContaining({ name: 'Priya Nair', paxType: 'ADULT' }),
    ))
    await waitFor(() => expect(mocks.addBookingService).toHaveBeenCalledWith(
      'bk-new', expect.objectContaining({
        serviceType: 'FLIGHT', description: 'Goa package',
        details: expect.objectContaining({ origin: 'BOM', destination: 'GOI' }),
      }),
    ))
    expect(await screen.findByText('PAGE:booking:bk-new')).toBeVisible()
  })

  it('can add multiple travellers and services and remove one', async () => {
    mocks.createClient.mockResolvedValue({
      id: 'c-new', businessId: 'b1', name: 'Walk In', phone: '9812345678',
      email: null, gstin: null, stateCode: null, address: null, createdAt: '2026-12-14T00:00:00+05:30',
    })
    mocks.createBooking.mockResolvedValue({ id: 'bk-new' })
    mocks.addTraveller.mockResolvedValue({ id: 't-new' })
    mocks.addBookingService.mockResolvedValue({ id: 's-new' })
    renderPage('/bookings?new=1')
    await screen.findByRole('heading', { name: /new booking/i })
    fireEvent.click(screen.getByRole('button', { name: /new client/i }))
    fireEvent.change(screen.getByLabelText(/client name/i), { target: { value: 'Walk In' } })
    fireEvent.click(screen.getByRole('button', { name: /create client/i }))
    await waitFor(() => expect(mocks.createClient).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Goa New Trip' } })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))

    fireEvent.click(await screen.findByRole('button', { name: /add traveller/i }))
    fireEvent.click(screen.getByRole('button', { name: /add traveller/i }))
    const nameInputs = await screen.findAllByLabelText('Name')
    expect(nameInputs).toHaveLength(2)
    fireEvent.change(nameInputs[0], { target: { value: 'First' } })
    fireEvent.change(nameInputs[1], { target: { value: 'Second' } })
    fireEvent.click(screen.getByRole('button', { name: /remove traveller 1/i }))
    expect(screen.getAllByLabelText('Name')).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /add service/i }))
    fireEvent.click(screen.getByRole('button', { name: /add service/i }))
    expect(screen.getAllByLabelText(/description/i)).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: /remove service 2/i }))
    expect(screen.getAllByLabelText(/description/i)).toHaveLength(1)

    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: 'Only service' } })
    fireEvent.click(screen.getByRole('button', { name: /create booking/i }))
    await waitFor(() => expect(mocks.addTraveller).toHaveBeenCalledTimes(1))
    expect(mocks.addTraveller).toHaveBeenCalledWith('bk-new', expect.objectContaining({ name: 'Second' }))
    await waitFor(() => expect(mocks.addBookingService).toHaveBeenCalledTimes(1))
  })
})
