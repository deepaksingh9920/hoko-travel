import type { DashboardView } from './types'

/**
 * PROTOTYPE FIXTURE — mirrors design-v7/dashboard.html values verbatim.
 * This is the ONLY place mock data lives. The wiring delta replaces
 * data.ts (not this file's consumers) with api.getDashboardSummary mapping.
 */
export const mockViewCore: Omit<DashboardView, 'series'> = {
  currency: 'INR',
  monthLabel: 'December',
  kpis: {
    departuresTodayCount: 2,
    nextDepartureLabel: 'Next 04:35 · BOM → SIN',
    outstandingPaise: 48230000,
    openInvoices: 52,
    overduePaise: 27150000,
    overdueCount: 7,
    oldestOverdueDays: 15,
    proformaOverduePaise: 0,
    receivedTodayPaise: 1825000,
    receiptsToday: 3,
    bookingsThisWeek: 11,
    departingThisWeek: 5,
    futureThisWeek: 6,
  },
  departures: [
    { id: 'dep1', bookingId: 'bk-sg', dayLabel: 'TODAY', subLabel: '04:35', routeLabel: 'BOM → SIN', title: 'Singapore Family Trip', clientName: 'Kavita Rao', clientPhone: null, travellers: 3, status: 'due', statusAmountPaise: 5490000 },
    { id: 'dep2', bookingId: 'bk-kr', dayLabel: '28', subLabel: 'DEC', routeLabel: 'COK loop', title: 'Kerala Backwaters', clientName: 'Arjun Nair', clientPhone: null, travellers: 6, status: 'settled', statusAmountPaise: null },
    { id: 'dep3', bookingId: 'bk-mv', dayLabel: '05', subLabel: 'JAN', routeLabel: 'BOM → MLE', title: 'Maldives Honeymoon', clientName: 'Sana Sheikh', clientPhone: null, travellers: 2, status: 'overdue', statusAmountPaise: 6200000 },
    { id: 'dep4', bookingId: 'bk-dxb', dayLabel: '09', subLabel: 'JAN', routeLabel: 'BOM → DXB', title: 'Abu Dhabi Stopover', clientName: 'Kavita Rao', clientPhone: null, travellers: 2, status: 'visa', statusAmountPaise: null },
  ],
  collect: [
    { id: 'col1', clientName: 'Rohan Mehta', docLabel: 'INV/2026/0031', detailLabel: 'Dubai · 15d overdue', amountPaise: 8650000, invoiceId: 'inv-0031', bookingId: 'bk-dxb', status: 'overdue' },
    { id: 'col2', clientName: 'Sana Sheikh', docLabel: 'PI/2026/0018', detailLabel: 'Maldives · 8d overdue', amountPaise: 6200000, invoiceId: 'inv-0018', bookingId: 'bk-mv', status: 'overdue' },
    { id: 'col3', clientName: 'Kavita Rao', docLabel: 'INV/2026/0041', detailLabel: 'Singapore · due before travel', amountPaise: 5490000, invoiceId: 'inv-0041', bookingId: 'bk-sg', status: 'due' },
  ],
  activity: [
    { id: 'act1', timeLabel: '09:41', title: 'Payment received', detail: 'Kavita Rao · UPI · advance for Singapore trip', amountLabel: '+₹20,000', tone: 'success' },
    { id: 'act2', timeLabel: '08:20', title: 'Invoice converted', detail: 'PI/2026/0021 → INV/2026/0044 · Sana Sheikh, Maldives', amountLabel: '₹1,24,000', tone: 'neutral' },
    { id: 'act3', timeLabel: 'YDAY', title: 'Booking created', detail: 'Goa Long Weekend · Arjun Nair · departs 18 Jan', amountLabel: '5 PAX', tone: 'neutral' },
  ],
  aging: [
    { id: 'age1', label: 'CURRENT', amountPaise: 18420000, note: '31 invoices · not yet due', tone: 'current' },
    { id: 'age2', label: '1–30D OVERDUE', amountPaise: 16240000, note: '5 invoices', tone: 'warning' },
    { id: 'age3', label: '31–60 DAYS', amountPaise: 8690000, note: '2 invoices', tone: 'orange' },
    { id: 'age4', label: '60+ DAYS', amountPaise: 4880000, note: '1 invoice · write-off review', tone: 'danger' },
  ],
  receivedMonthPaise: 21575000,
  receivedCount: 43,
  receivedRangeLabel: '30 Nov–13 Dec',
  todayReceivedLabel: 'Today · UPI ₹18,250',
  yesterdayReceivedLabel: 'Yesterday · Bank ₹46,500',
  radar: [
    { id: 'rad1', tone: 'danger', title: 'Passport expires in 45 days', detail: 'Meera Joshi · Singapore trip, 02 Feb — renewal needed before visa', bookingId: 'bk-sg' },
    { id: 'rad2', tone: 'warning', title: 'UAE visa in progress', detail: 'Abu Dhabi Stopover · departs 09 Jan · submitted 11 Dec', bookingId: 'bk-dxb' },
    { id: 'rad3', tone: 'warning', title: 'Balance due before ticketing', detail: 'Singapore Family Trip · ₹54,900 · departs today', bookingId: 'bk-sg' },
    { id: 'rad4', tone: 'primary', title: 'Hotel vouchers to send', detail: 'Kerala Backwaters · check-in 28 Dec · 6 travellers', bookingId: 'bk-kr' },
  ],
}

/** Last-14 received amounts in rupees (v7 bar proportions, today highest). */
const SERIES_RUPEES = [6600, 9900, 4950, 12100, 14300, 7700, 11000, 16500, 8800, 13200, 10450, 15400, 12100, 18250]

export const mockSeriesAmountsPaise: number[] = SERIES_RUPEES.map((r) => r * 100)
