import { describe, expect, it } from 'vitest'
import { mapDashboardSummary } from './data'
import type { DashboardSummary } from '@/features/dashboard/types'

describe('mapDashboardSummary guards', () => {
  it('does not throw when the summary omits optional series (older backend)', () => {
    const summary = {
      currency: 'INR', totalOutstandingAmount: 0, amountReceivedThisMonth: 0,
      overdueInvoicesCount: 0, overdueInvoices: [], upcomingDepartures: [],
      recentPayments: [], recentBookings: [], openInvoicesCount: 0,
      receiptsThisMonthCount: 0, receivedTodayPaise: 0, receiptsTodayCount: 0,
      bookingsThisWeekCount: 0, departingThisWeekCount: 0, futureThisWeekCount: 0,
      // receivedSeries14, agingBuckets, upcomingDeparturesWithBalanceDue intentionally absent
    } as unknown as DashboardSummary
    const view = mapDashboardSummary(summary, new Date('2026-12-14T10:00:00+05:30'))
    expect(view.series).toEqual([])
    expect(view.aging).toEqual([])
    expect(view.radar).toEqual([])
  })
})
