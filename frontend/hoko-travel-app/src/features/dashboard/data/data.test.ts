import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getDashboardView, mapDashboardSummary } from './data'
import type { DashboardSummary } from '@/features/dashboard/types'

const mocks = vi.hoisted(() => ({ getDashboardSummary: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { getDashboardSummary: mocks.getDashboardSummary },
}))

const NOW = new Date('2026-12-14T10:00:00+05:30') // Mon 14 Dec 2026, 10:00 IST

function makeSummary(overrides: Record<string, unknown> = {}): DashboardSummary {
  const sgDeparture = {
    id: 'bk-sg', title: 'Singapore Family Trip', destination: 'Singapore',
    travelStart: '2026-12-14T16:35:00+05:30', travelEnd: null,
    client: { id: 'c2', name: 'Kavita Rao', phone: null },
    travellerCount: 3, totalInvoiced: 20000000, totalPaid: 14510000, balanceDue: 5490000,
  }
  const base = {
    currency: 'INR',
    totalOutstandingAmount: 48230000,
    amountReceivedThisMonth: 21575000,
    overdueInvoicesCount: 1,
    overdueInvoices: [
      {
        id: 'inv1', number: 'INV/2026/0031', docType: 'TAX_INVOICE',
        client: { id: 'c1', name: 'Rohan Mehta', phone: null },
        booking: { id: 'bk-dxb', title: 'Dubai Trip', travelStart: '2026-12-20T09:00:00+05:30' },
        total: 10000000, paidAmount: 1350000, outstandingAmount: 8650000,
        paymentStatus: 'OVERDUE', nextDueDate: '2026-12-06T00:00:00+05:30',
      },
    ],
    upcomingDepartures: [
      sgDeparture,
      {
        id: 'bk-kr', title: 'Kerala Backwaters', destination: null,
        travelStart: '2026-12-28T08:00:00+05:30', travelEnd: null,
        client: { id: 'c3', name: 'Arjun Nair', phone: null },
        travellerCount: 6, totalInvoiced: 5000000, totalPaid: 5000000, balanceDue: 0,
      },
    ],
    upcomingDeparturesWithBalanceDue: [sgDeparture],
    recentPayments: [
      {
        id: 'pay1', paymentDate: '2026-12-14T09:41:00+05:30', amount: 2000000, mode: 'UPI',
        invoice: { id: 'inv1', number: 'INV/2026/0031', client: { id: 'c1', name: 'Kavita Rao' } },
      },
      {
        id: 'pay2', paymentDate: '2026-12-13T15:00:00+05:30', amount: 4650000, mode: 'BANK',
        invoice: { id: 'inv9', number: 'INV/2026/0009', client: { id: 'c9', name: 'Direct Client' } },
      },
    ],
    recentBookings: [
      {
        id: 'bk-new', createdAt: '2026-12-13T12:00:00+05:30', title: 'Goa Long Weekend',
        destination: 'Goa', travelStart: '2027-01-18T09:00:00+05:30',
        client: { id: 'c3', name: 'Arjun Nair' },
      },
    ],
    openInvoicesCount: 39,
    receiptsThisMonthCount: 43,
    receivedTodayPaise: 1825000,
    receiptsTodayCount: 3,
    bookingsThisWeekCount: 11,
    departingThisWeekCount: 5,
    futureThisWeekCount: 6,
    receivedSeries14: [
      ...Array.from({ length: 12 }, (_, i) => ({
        date: `2026-12-${String(i + 1).padStart(2, '0')}`,
        amountPaise: 660000,
      })),
      { date: '2026-12-13', amountPaise: 4650000 },
      { date: '2026-12-14', amountPaise: 1825000 },
    ],
    agingBuckets: [
      { label: 'CURRENT', amountPaise: 18420000, count: 31 },
      { label: '1–30D OVERDUE', amountPaise: 16240000, count: 5 },
      { label: '31–60 DAYS', amountPaise: 8690000, count: 2 },
      { label: '60+ DAYS', amountPaise: 4880000, count: 1 },
    ],
  }
  return { ...base, ...overrides } as unknown as DashboardSummary
}

beforeEach(() => {
  vi.resetAllMocks()
})
describe('mapDashboardSummary', () => {
  it('derives KPIs from the summary', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.kpis.departuresTodayCount).toBe(1)
    expect(view.kpis.nextDepartureLabel).toBe('Next 16:35 · Singapore')
    expect(view.kpis.outstandingPaise).toBe(48230000)
    expect(view.kpis.openInvoices).toBe(39)
    expect(view.kpis.overduePaise).toBe(8650000)
    expect(view.kpis.overdueCount).toBe(1)
    expect(view.kpis.oldestOverdueDays).toBe(8)
    expect(view.kpis.receivedTodayPaise).toBe(1825000)
    expect(view.kpis.receiptsToday).toBe(3)
    expect(view.kpis.bookingsThisWeek).toBe(11)
    expect(view.kpis.departingThisWeek).toBe(5)
    expect(view.kpis.futureThisWeek).toBe(6)
  })
  it('maps departures with derived statuses and labels', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.departures[0]).toMatchObject({
      routeLabel: 'Singapore', dayLabel: 'TODAY', subLabel: '16:35',
      status: 'due', statusAmountPaise: 5490000, travellers: 3,
    })
    expect(view.departures[1]).toMatchObject({
      routeLabel: 'Kerala Backwaters', dayLabel: '28', subLabel: 'DEC',
      status: 'settled', statusAmountPaise: null, travellers: 6,
    })
  })
  it('maps collect rows from overdue invoices', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.collect).toHaveLength(1)
    expect(view.collect[0]).toMatchObject({
      clientName: 'Rohan Mehta', docLabel: 'INV/2026/0031',
      detailLabel: 'Dubai Trip · 8d overdue', amountPaise: 8650000,
      status: 'overdue', invoiceId: 'inv1', bookingId: 'bk-dxb',
    })
  })
  it('merges recent payments and bookings into activity, newest first', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.activity.map((a) => a.title)).toEqual([
      'Payment received', 'Payment received', 'Booking created',
    ])
    expect(view.activity[0]).toMatchObject({
      timeLabel: '09:41', amountLabel: '+₹20,000', tone: 'success',
    })
    expect(view.activity[0].detail).toContain('UPI')
    expect(view.activity[0].detail).toContain('INV/2026/0031')
    expect(view.activity[2]).toMatchObject({ timeLabel: 'YDAY', amountLabel: '' })
  })
  it('maps the received series and meta labels without tz shifts', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.series).toHaveLength(14)
    expect(view.series[0]).toMatchObject({ label: '1 Dec', amountPaise: 660000 })
    expect(view.series.at(-1)).toMatchObject({ label: '14 Dec', amountPaise: 1825000, isToday: true })
    expect(view.receivedRangeLabel).toBe('1 Dec–14 Dec')
    expect(view.monthLabel).toBe('December')
    expect(view.todayReceivedLabel).toBe('Today · UPI ₹18,250')
    expect(view.yesterdayReceivedLabel).toBe('Yesterday · BANK ₹46,500')
  })
  it('maps aging buckets to tones and notes', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.aging.map((b) => b.tone)).toEqual(['current', 'warning', 'orange', 'danger'])
    expect(view.aging.map((b) => b.note)).toEqual([
      '31 invoices · not yet due',
      '5 invoices',
      '2 invoices',
      '1 invoice · write-off review',
    ])
    expect(view.aging.reduce((s, b) => s + b.amountPaise, 0)).toBe(view.kpis.outstandingPaise)
  })
  it('builds radar balance-due items (danger today, warning future)', () => {
    const view = mapDashboardSummary(makeSummary(), NOW)
    expect(view.radar).toHaveLength(1)
    expect(view.radar[0]).toMatchObject({
      tone: 'danger', title: 'Balance due before ticketing', bookingId: 'bk-sg',
    })
    expect(view.radar[0].detail).toContain('₹54,900')

    const future = mapDashboardSummary(
      makeSummary({
        upcomingDeparturesWithBalanceDue: [
          {
            id: 'bk-kr', title: 'Kerala Backwaters', destination: null,
            travelStart: '2026-12-28T08:00:00+05:30', travelEnd: null,
            client: { id: 'c3', name: 'Arjun Nair', phone: null },
            travellerCount: 6, totalInvoiced: 5000000, totalPaid: 1000000, balanceDue: 4000000,
          },
        ],
      }),
      NOW,
    )
    expect(future.radar[0]).toMatchObject({ tone: 'warning', title: 'Balance due on upcoming trip' })
  })
  it('handles no overdue invoices (oldest days null)', () => {
    const view = mapDashboardSummary(
      makeSummary({ overdueInvoices: [], overdueInvoicesCount: 0 }),
      NOW,
    )
    expect(view.kpis.oldestOverdueDays).toBeNull()
    expect(view.collect).toEqual([])
  })
})
describe('getDashboardView (live seam)', () => {
  it('fetches the summary with the caller signal and maps it', async () => {
    mocks.getDashboardSummary.mockResolvedValue(makeSummary())
    const controller = new AbortController()
    const view = await getDashboardView(controller.signal)
    expect(mocks.getDashboardSummary).toHaveBeenCalledWith({ signal: controller.signal })
    expect(view.kpis.outstandingPaise).toBe(48230000)
    expect(view.currency).toBe('INR')
  })
})
