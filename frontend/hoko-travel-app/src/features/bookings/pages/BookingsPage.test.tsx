import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookingsPage } from './BookingsPage'
import type { Booking } from '@/features/bookings/types'

const mocks = vi.hoisted(() => ({
  listBookings: vi.fn(), listClients: vi.fn(), createClient: vi.fn(), createBooking: vi.fn(),
  addTraveller: vi.fn(), addBookingService: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    listBookings: mocks.listBookings, listClients: mocks.listClients,
    createClient: mocks.createClient, createBooking: mocks.createBooking,
    addTraveller: mocks.addTraveller, addBookingService: mocks.addBookingService,
  },
}))

function bk(id: string, over: Record<string, unknown>): Booking {
  return {
    id, clientId: 'c1', title: id, destination: null,
    travelStart: null, travelEnd: null, notes: null, createdAt: '2026-12-01T00:00:00+05:30',
    client: { id: 'c1', name: 'Kavita Rao', phone: null },
    _count: { travellers: 2, services: 0, invoices: 1 },
    ...over,
  } as unknown as Booking
}

const FIXTURE = [
  bk('bk-sg', {
    title: 'Singapore Family Trip', destination: 'Singapore',
    travelStart: '2026-12-14T16:35:00+05:30',
    totalInvoicedPaise: 20000000, totalPaidPaise: 14510000, balanceDuePaise: 5490000,
  }),
  bk('bk-mum', {
    title: 'Mumbai Darshan', destination: null,
    travelStart: '2026-12-14T16:00:00+05:30',
    client: { id: 'c2', name: 'Sunita Patil', phone: null },
    totalInvoicedPaise: 5000000, totalPaidPaise: 5000000, balanceDuePaise: 0,
  }),
  bk('bk-kr', {
    title: 'Kerala Backwaters', destination: 'Kochi',
    travelStart: '2026-12-15T09:00:00+05:30',
    client: { id: 'c3', name: 'Arjun Nair', phone: null },
    _count: { travellers: 6, services: 0, invoices: 1 },
    totalInvoicedPaise: 9000000, totalPaidPaise: 5000000, balanceDuePaise: 4000000,
  }),
  bk('bk-goa', {
    title: 'Goa Long Weekend', destination: 'Goa',
    travelStart: '2026-12-19T09:00:00+05:30',
    client: { id: 'c4', name: 'Meera Joshi', phone: null },
    _count: { travellers: 5, services: 0, invoices: 1 },
    totalInvoicedPaise: 7500000, totalPaidPaise: 7500000, balanceDuePaise: 0,
  }),
  bk('bk-mv', {
    title: 'Maldives Honeymoon', destination: 'Malé',
    travelStart: '2027-01-05T09:00:00+05:30',
    client: { id: 'c5', name: 'Sana Sheikh', phone: null },
    totalInvoicedPaise: 18000000, totalPaidPaise: 11800000, balanceDuePaise: 6200000,
  }),
]

function DetailProbe() {
  const { bookingId } = useParams()
  return <p>PAGE:booking:{bookingId}</p>
}

function renderPage(entry = '/bookings') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/bookings/:bookingId" element={<DetailProbe />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function pageOf(items: Booking[]) {
  return { items, meta: { page: 1, limit: 100, total: items.length, totalPages: 1 } }
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-12-14T10:00:00+05:30'))
  vi.resetAllMocks()
  mocks.listBookings.mockResolvedValue(pageOf(FIXTURE))
  mocks.listClients.mockResolvedValue({ items: [], meta: { page: 1, limit: 100, total: 0, totalPages: 1 } })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('BookingsPage', () => {
  it('groups upcoming bookings and labels tabs with counts', async () => {
    renderPage()
    expect(await screen.findByText(/singapore family trip/i)).toBeVisible()
    expect(screen.getByRole('button', { name: /all 5/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /balance due 3/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /settled 2/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /departing soon 3/i })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Today' })).toBeVisible()
    expect(screen.getByText('This week')).toBeVisible()
    expect(screen.getByText('Later')).toBeVisible()
    expect(screen.getAllByText(/₹54,900/).length).toBeGreaterThan(0)
    const openHrefs = screen.getAllByRole('link', { name: /open/i }).map((l) => l.getAttribute('href'))
    expect(openHrefs).toContain('/bookings/bk-sg')
  })

  it('filters by tab', async () => {
    renderPage()
    await screen.findByText(/singapore family trip/i)
    fireEvent.click(screen.getByRole('button', { name: /settled 2/i }))
    expect(screen.getAllByText(/mumbai darshan/i)[0]).toBeVisible()
    expect(screen.queryByText(/singapore family trip/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /balance due 3/i }))
    expect(screen.getByText(/kerala backwaters/i)).toBeVisible()
    expect(screen.queryAllByText(/mumbai darshan/i)).toHaveLength(0)
  })

  it('does not show a backdated booking in Departing soon', async () => {
    const past = bk('bk-old', {
      title: 'Old Goa Trip', destination: 'Goa',
      travelStart: '2026-11-02T09:00:00+05:30',
      client: { id: 'c6', name: 'Rita Sen', phone: null },
      totalInvoicedPaise: 5000000, totalPaidPaise: 5000000, balanceDuePaise: 0,
    })
    mocks.listBookings.mockResolvedValue(pageOf([...FIXTURE, past]))
    renderPage()
    expect(await screen.findByRole('button', { name: /departing soon 3/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /past 1/i })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /departing soon 3/i }))
    expect(screen.queryByText(/old goa trip/i)).toBeNull()
    expect(screen.getByText(/singapore family trip/i)).toBeVisible()
  })

  it('shows a Past tab with past departures while All keeps everything', async () => {
    const past = bk('bk-old', {
      title: 'Old Goa Trip', destination: 'Goa',
      travelStart: '2026-11-02T09:00:00+05:30',
      client: { id: 'c6', name: 'Rita Sen', phone: null },
      totalInvoicedPaise: 5000000, totalPaidPaise: 5000000, balanceDuePaise: 0,
    })
    mocks.listBookings.mockResolvedValue(pageOf([...FIXTURE, past]))
    renderPage()
    expect(await screen.findByRole('button', { name: /all 6/i })).toBeVisible()
    expect(screen.getByRole('button', { name: /past 1/i })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: /past 1/i }))
    expect(screen.getByRole('heading', { name: 'Past trips' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Past' })).toBeVisible()
    expect(screen.getByText(/old goa trip/i)).toBeVisible()
    expect(screen.queryByText(/singapore family trip/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /all 6/i }))
    expect(screen.getByRole('heading', { name: 'All bookings' })).toBeVisible()
    expect(screen.getByText(/singapore family trip/i)).toBeVisible()
    expect(screen.getByText(/old goa trip/i)).toBeVisible()
  })

  it('filters by search text', async () => {
    renderPage('/bookings?search=kerala')
    expect(await screen.findByText(/kerala backwaters/i)).toBeVisible()
    expect(screen.queryByText(/singapore family trip/i)).toBeNull()
  })

  it('shows an empty state when there are no bookings', async () => {
    mocks.listBookings.mockResolvedValue(pageOf([]))
    renderPage()
    expect(await screen.findByText(/no bookings yet/i)).toBeVisible()
  })

  it('shows an error and retries', async () => {
    mocks.listBookings.mockRejectedValueOnce(new Error('boom'))
    renderPage()
    expect(await screen.findByText(/couldn’t load/i)).toBeVisible()
    mocks.listBookings.mockResolvedValue(pageOf(FIXTURE))
    fireEvent.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText(/singapore family trip/i)).toBeVisible()
  })

})
