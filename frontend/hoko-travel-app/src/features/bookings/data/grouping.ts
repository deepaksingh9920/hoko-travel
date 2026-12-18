import type { Booking } from '@/features/bookings/types'

const TZ = 'Asia/Kolkata'
const DAY_MS = 86_400_000

export type DepartureGroupId = 'today' | 'thisWeek' | 'later'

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

/** Today (incl. earlier), tomorrow→Sunday, then Later. Undated go last in Later. */
export function groupBookingsByDeparture(
  bookings: readonly Booking[],
  now: Date = new Date(),
): BookingGroup[] {
  const todayKey = dateKeyInTz(now)
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now)
  const sinceMonday = WEEKDAY_INDEX[weekday] ?? 0
  const sundayKey = dateKeyInTz(new Date(now.getTime() + (6 - sinceMonday) * DAY_MS))

  const groups: BookingGroup[] = [
    { id: 'today', label: 'Today', bookings: [] },
    { id: 'thisWeek', label: 'This week', bookings: [] },
    { id: 'later', label: 'Later', bookings: [] },
  ]
  for (const booking of bookings) {
    if (!booking.travelStart) {
      groups[2].bookings.push(booking)
      continue
    }
    const key = dateKeyInTz(new Date(booking.travelStart))
    if (key <= todayKey) groups[0].bookings.push(booking)
    else if (key <= sundayKey) groups[1].bookings.push(booking)
    else groups[2].bookings.push(booking)
  }
  for (const group of groups) group.bookings.sort(byTravelStart)
  return groups
}

export function moneyStatusOf(
  booking: Pick<Booking, 'balanceDuePaise' | 'totalInvoicedPaise' | 'totalPaidPaise'>,
): { status: 'due' | 'settled'; balanceDuePaise: number } {
  const balanceDuePaise =
    booking.balanceDuePaise ??
    Math.max(0, (booking.totalInvoicedPaise ?? 0) - (booking.totalPaidPaise ?? 0))
  return { status: balanceDuePaise > 0 ? 'due' : 'settled', balanceDuePaise }
}
