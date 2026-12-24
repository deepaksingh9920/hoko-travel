import { describe, expect, it } from 'vitest'
import { groupBookingsByDeparture, moneyStatusOf } from './grouping'
import type { Booking } from '@/features/bookings/types'

const NOW = new Date('2026-12-14T10:00:00+05:30') // Mon 14 Dec 2026, IST

function bk(id: string, travelStart: string | null, money: Record<string, number> = {}): Booking {
  return { id, title: id, travelStart, ...money } as unknown as Booking
}

describe('groupBookingsByDeparture', () => {
  it('groups Past / Today / This week / Later in Asia/Kolkata', () => {
    const groups = groupBookingsByDeparture(
      [
        bk('later-mon', '2026-12-21T09:00:00+05:30'),
        bk('today', '2026-12-14T09:00:00+05:30'),
        bk('this-week-sun', '2026-12-20T09:00:00+05:30'),
        bk('this-week-tue', '2026-12-15T09:00:00+05:30'),
        bk('past', '2026-12-01T09:00:00+05:30'),
        bk('undated', null),
      ],
      NOW,
    )
    expect(groups.map((g) => g.id)).toEqual(['past', 'today', 'thisWeek', 'later'])
    expect(groups[0].bookings.map((b) => b.id)).toEqual(['past'])
    expect(groups[1].bookings.map((b) => b.id)).toEqual(['today'])
    expect(groups[2].bookings.map((b) => b.id)).toEqual(['this-week-tue', 'this-week-sun'])
    expect(groups[3].bookings.map((b) => b.id)).toEqual(['later-mon', 'undated'])
  })

  it('sorts past trips newest first', () => {
    const groups = groupBookingsByDeparture(
      [
        bk('older', '2026-11-02T09:00:00+05:30'),
        bk('newer', '2026-12-05T09:00:00+05:30'),
      ],
      NOW,
    )
    expect(groups[0].bookings.map((b) => b.id)).toEqual(['newer', 'older'])
  })

  it('sorts within groups by travelStart ascending, undated last', () => {
    const groups = groupBookingsByDeparture(
      [
        bk('later', '2026-12-28T09:00:00+05:30'),
        bk('sooner', '2026-12-22T09:00:00+05:30'),
        bk('undated', null),
      ],
      NOW,
    )
    const later = groups.find((g) => g.id === 'later')!
    expect(later.bookings.map((b) => b.id)).toEqual(['sooner', 'later', 'undated'])
  })
})

describe('moneyStatusOf', () => {
  it('balance due wins when present', () => {
    expect(moneyStatusOf(bk('a', null, { balanceDuePaise: 5490000, totalInvoicedPaise: 20000000 })))
      .toEqual({ status: 'due', balanceDuePaise: 5490000 })
  })

  it('settled at zero balance', () => {
    expect(moneyStatusOf(bk('a', null, { balanceDuePaise: 0, totalInvoicedPaise: 5000000 })))
      .toEqual({ status: 'settled', balanceDuePaise: 0 })
  })

  it('derives balance from invoiced minus paid when balance field is absent', () => {
    expect(moneyStatusOf(bk('a', null, { totalInvoicedPaise: 10000, totalPaidPaise: 3000 })))
      .toEqual({ status: 'due', balanceDuePaise: 7000 })
  })

  it('no invoice yet when nothing was ever invoiced or paid', () => {
    expect(moneyStatusOf(bk('a', null))).toEqual({ status: 'none', balanceDuePaise: 0 })
    expect(moneyStatusOf(bk('b', null, { totalInvoicedPaise: 0, totalPaidPaise: 0 })))
      .toEqual({ status: 'none', balanceDuePaise: 0 })
  })

  it('treats a cancelled-only invoice (zero totals) as no invoice yet', () => {
    expect(moneyStatusOf(bk('a', null, { totalInvoicedPaise: 0, totalPaidPaise: 0, balanceDuePaise: 0 })))
      .toEqual({ status: 'none', balanceDuePaise: 0 })
  })
})
