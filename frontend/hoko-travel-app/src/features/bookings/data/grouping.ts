import type { Booking } from '@/features/bookings/types'
import { todayIstKey } from '@/lib/format'

const TZ = 'Asia/Kolkata'
const DAY_MS = 86_400_000

export type DepartureGroupId = 'past' | 'today' | 'thisWeek' | 'later'

export interface BookingGroup {
  id: DepartureGroupId
  label: string
  bookings: Booking[]
}

function dateKeyInTz(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
}

function byTravelStart(a: Booking, b: Booking): number {
  const ta = a.travelStart ? new Date(a.travelStart).getTime() : Number.POSITIVE_INFINITY
  const tb = b.travelStart ? new Date(b.travelStart).getTime() : Number.POSITIVE_INFINITY
  return ta - tb
}

/** Past (before today), Today (incl. earlier today), then tomorrow→Sunday, then Later. */
export function groupBookingsByDeparture(
  bookings: readonly Booking[],
  now: Date = new Date(),
): BookingGroup[] {
  const todayKey = dateKeyInTz(now)
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now)
  const sinceMonday = WEEKDAY_INDEX[weekday] ?? 0
  const sundayKey = dateKeyInTz(new Date(now.getTime() + (6 - sinceMonday) * DAY_MS))

  const groups: BookingGroup[] = [
    { id: 'past', label: 'Past', bookings: [] },
    { id: 'today', label: 'Today', bookings: [] },
    { id: 'thisWeek', label: 'This week', bookings: [] },
    { id: 'later', label: 'Later', bookings: [] },
  ]
  for (const booking of bookings) {
    if (!booking.travelStart) {
      groups[3].bookings.push(booking)
      continue
    }
    const key = dateKeyInTz(new Date(booking.travelStart))
    if (key < todayKey) groups[0].bookings.push(booking)
    else if (key === todayKey) groups[1].bookings.push(booking)
    else if (key <= sundayKey) groups[2].bookings.push(booking)
    else groups[3].bookings.push(booking)
  }
  groups[0].bookings.sort((a, b) => byTravelStart(b, a)) // most recent trip first
  for (const group of groups.slice(1)) group.bookings.sort(byTravelStart)
  return groups
}

/** IST calendar-day compare (matches grouping) — earlier-today is not "past"; past never "soon". */
export function isPastBooking(booking: Pick<Booking, 'travelStart'>): boolean {
  return !!booking.travelStart && todayIstKey(new Date(booking.travelStart)) < todayIstKey(new Date())
}

export function isDepartingSoon(booking: Pick<Booking, 'travelStart'>): boolean {
  if (!booking.travelStart) return false
  const now = new Date()
  const key = todayIstKey(new Date(booking.travelStart))
  return key >= todayIstKey(now) && key <= todayIstKey(new Date(now.getTime() + DAY_MS * 3))
}

/**
 * Balance due wins; "none" means nothing was ever invoiced or paid, so the booking has no
 * invoice yet (it must not read as "Settled").
 */
export function moneyStatusOf(
  booking: Pick<Booking, 'balanceDuePaise' | 'totalInvoicedPaise' | 'totalPaidPaise'>,
): { status: 'due' | 'settled' | 'none'; balanceDuePaise: number } {
  const balanceDuePaise =
    booking.balanceDuePaise ??
    Math.max(0, (booking.totalInvoicedPaise ?? 0) - (booking.totalPaidPaise ?? 0))
  if (balanceDuePaise > 0) return { status: 'due', balanceDuePaise }
  if ((booking.totalInvoicedPaise ?? 0) === 0 && (booking.totalPaidPaise ?? 0) === 0) {
    return { status: 'none', balanceDuePaise: 0 }
  }
  return { status: 'settled', balanceDuePaise: 0 }
}
