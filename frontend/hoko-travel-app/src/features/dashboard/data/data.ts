import { api } from '@/lib/api'
import { formatPaiseWhole } from '@/lib/format'
import type { AgingBucketLabel, DashboardSummary } from '@/features/dashboard/types'
import type {
  ActivityItem,
  AgingBucket,
  DashboardView,
  DepartureRow,
  RadarItem,
} from './types'

/**
 * Dashboard data seam — the ONLY entry point the page uses.
 * Live: maps GET /dashboard/summary → DashboardView (see mapDashboardSummary).
 */
export async function getDashboardView(signal?: AbortSignal): Promise<DashboardView> {
  return mapDashboardSummary(await api.getDashboardSummary({ signal }))
}

// Agency-local timezone (Indian travel businesses, GST states) — V1 fixed.
// Business-tz date strings from the backend are parsed by components, never shifted.
const TZ = 'Asia/Kolkata'
const DAY_MS = 86_400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short' })
const dayNumFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: '2-digit' }); const monthFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, month: 'short' })
const timeFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const monthLongFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, month: 'long' })

function dateKeyInTz(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

function labelFromDateKey(key: string): string {
  const [, m, d] = key.split('-').map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]}`
}

function daysOverdue(nextDueDate: string | null, now: Date): number {
  if (!nextDueDate) return 0
  return Math.max(0, Math.floor((now.getTime() - new Date(nextDueDate).getTime()) / DAY_MS))
}

const AGING_TONES: Record<AgingBucketLabel, AgingBucket['tone']> = {
  CURRENT: 'current',
  '1–30D OVERDUE': 'warning',
  '31–60 DAYS': 'orange',
  '60+ DAYS': 'danger',
}

export function mapDashboardSummary(summary: DashboardSummary, now: Date = new Date()): DashboardView {
  const todayKey = dateKeyInTz(now)
  const yesterdayKey = dateKeyInTz(new Date(now.getTime() - DAY_MS))

  const departures: DepartureRow[] = summary.upcomingDepartures.map((d) => {
    const start = d.travelStart ? new Date(d.travelStart) : null
    const isToday = start !== null && dateKeyInTz(start) === todayKey
    return {
      id: d.id,
      bookingId: d.id,
      dayLabel: !start ? '—' : isToday ? 'TODAY' : dayNumFmt.format(start),
      subLabel: !start ? '' : isToday ? timeFmt.format(start) : monthFmt.format(start).toUpperCase(),
      routeLabel: d.destination ?? d.title,
      title: d.title,
      clientName: d.client.name,
      clientPhone: d.client.phone ?? null,
      travellers: d.travellerCount ?? 0,
      status: d.balanceDue === 0 ? 'settled' : 'due',
      statusAmountPaise: d.balanceDue > 0 ? d.balanceDue : null,
    }
  })

  const todays = summary.upcomingDepartures.filter(
    (d) => d.travelStart && dateKeyInTz(new Date(d.travelStart)) === todayKey,
  )
  const firstToday = todays[0]

  const oldest = summary.overdueInvoices.length
    ? Math.max(...summary.overdueInvoices.map((inv) => daysOverdue(inv.nextDueDate, now)))
    : null

  interface RawActivity extends ActivityItem { ts: number }
  const timeLabelFor = (ts: number): string => {
    const key = dateKeyInTz(new Date(ts))
    if (key === todayKey) return timeFmt.format(new Date(ts))
    if (key === yesterdayKey) return 'YDAY'
    return dayFmt.format(new Date(ts))
  }
  const activity = [
    ...summary.recentPayments.map((p): RawActivity => ({
      id: p.id,
      ts: new Date(p.paymentDate).getTime(),
      timeLabel: timeLabelFor(new Date(p.paymentDate).getTime()),
      title: 'Payment received',
      detail: `${p.invoice?.client?.name ?? ''} · ${p.mode} · ${p.invoice?.number ?? ''}`,
      amountLabel: `+${formatPaiseWhole(p.amount)}`,
      tone: 'success',
    })),
    ...summary.recentBookings.map((b): RawActivity => ({
      id: b.id,
      ts: new Date(b.createdAt).getTime(),
      timeLabel: timeLabelFor(new Date(b.createdAt).getTime()),
      title: 'Booking created',
      detail: `${b.title} · ${b.client?.name ?? ''} · departs ${b.travelStart ? dayFmt.format(new Date(b.travelStart)) : '—'}`,
      amountLabel: '',
      tone: 'neutral',
    })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5)
    .map(({ ts: _ts, ...item }) => item)

  const modeOn = (key: string): string => summary.recentPayments.find((p) => dateKeyInTz(new Date(p.paymentDate)) === key)?.mode ?? '—'

  const series = (summary.receivedSeries14 ?? []).map((d, i, arr) => ({
    label: labelFromDateKey(d.date),
    amountPaise: d.amountPaise,
    ...(i === arr.length - 1 ? { isToday: true } : {}),
  }))

  const aging: AgingBucket[] = (summary.agingBuckets ?? []).map((b) => {
    const noun = b.count === 1 ? '1 invoice' : `${b.count} invoices`
    const suffix =
      b.label === 'CURRENT'
        ? ' · not yet due'
        : b.label === '60+ DAYS' && b.count <= 1
          ? ' · write-off review'
          : ''
    return {
      id: `age-${b.label}`,
      label: b.label,
      amountPaise: b.amountPaise,
      note: `${noun}${suffix}`,
      tone: AGING_TONES[b.label] ?? 'current',
    }
  })

  const radar: RadarItem[] = (summary.upcomingDeparturesWithBalanceDue ?? []).slice(0, 2).map((d) => {
    const start = d.travelStart ? new Date(d.travelStart) : null
    const isToday = start !== null && dateKeyInTz(start) === todayKey
    return {
      id: `radar-${d.id}`,
      tone: isToday ? 'danger' : 'warning',
      title: isToday ? 'Balance due before ticketing' : 'Balance due on upcoming trip',
      detail: `${d.title} · ${formatPaiseWhole(d.balanceDue)} · departs ${start ? dayFmt.format(start) : '—'}`,
      bookingId: d.id,
    }
  })

  const proformaOverduePaise = summary.overdueInvoices.filter((inv) => inv.docType === 'PROFORMA').reduce((s, inv) => s + inv.outstandingAmount, 0)
  return {
    currency: summary.currency,
    monthLabel: monthLongFmt.format(now),
    kpis: {
      departuresTodayCount: todays.length,
      nextDepartureLabel: firstToday?.travelStart
        ? `Next ${timeFmt.format(new Date(firstToday.travelStart))} · ${firstToday.destination ?? firstToday.title}`
        : null,
      outstandingPaise: summary.totalOutstandingAmount,
      openInvoices: summary.openInvoicesCount,
      overduePaise: summary.overdueInvoices.reduce((s, inv) => s + inv.outstandingAmount, 0),
      overdueCount: summary.overdueInvoicesCount,
      oldestOverdueDays: oldest,
      proformaOverduePaise,
      receivedTodayPaise: summary.receivedTodayPaise,
      receiptsToday: summary.receiptsTodayCount,
      bookingsThisWeek: summary.bookingsThisWeekCount,
      departingThisWeek: summary.departingThisWeekCount,
      futureThisWeek: summary.futureThisWeekCount,
    },
    departures,
    collect: summary.overdueInvoices.map((inv) => ({
      id: inv.id,
      clientName: inv.client.name,
      docLabel: inv.number,
      detailLabel: inv.nextDueDate
        ? `${inv.booking.title} · ${daysOverdue(inv.nextDueDate, now)}d overdue`
        : inv.booking.title,
      amountPaise: inv.outstandingAmount,
      invoiceId: inv.id,
      bookingId: inv.booking.id,
      status: 'overdue' as const,
    })),
    activity,
    aging,
    receivedMonthPaise: summary.amountReceivedThisMonth,
    receivedCount: summary.receiptsThisMonthCount,
    receivedRangeLabel: series.length ? `${series[0].label}–${series.at(-1)?.label ?? ''}` : '',
    series,
    todayReceivedLabel: `Today · ${modeOn(todayKey)} ${formatPaiseWhole(summary.receivedTodayPaise)}`,
    yesterdayReceivedLabel: `Yesterday · ${modeOn(yesterdayKey)} ${formatPaiseWhole(series.at(-2)?.amountPaise ?? 0)}`,
    radar,
  }
}
