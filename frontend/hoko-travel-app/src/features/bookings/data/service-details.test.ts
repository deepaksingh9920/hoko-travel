import { describe, expect, it } from 'vitest'
import {
  SERVICE_TYPES,
  buildServiceDetails,
  serviceSummaryLine,
} from './service-details'
import type { BookingServiceItem } from '@/features/bookings/types'

function svc(
  serviceType: BookingServiceItem['serviceType'],
  details: Record<string, unknown>,
): BookingServiceItem {
  return {
    id: 'svc1', bookingId: 'bk1', serviceType, scope: 'INTERNATIONAL',
    description: 'Thing', details, position: 0,
  }
}

describe('SERVICE_TYPES', () => {
  it('lists all five service types in display order', () => {
    expect(SERVICE_TYPES).toEqual(['FLIGHT', 'VISA', 'HOTEL', 'PASSPORT', 'PACKAGE'])
  })
})

describe('buildServiceDetails', () => {
  it('trims values and omits blank optionals (FLIGHT)', () => {
    expect(buildServiceDetails('FLIGHT', { destination: ' DXB ', airline: 'Air India' }))
      .toEqual({ destination: 'DXB', airline: 'Air India' })
    expect(buildServiceDetails('FLIGHT', { destination: 'DXB', airline: '  ' }))
      .toEqual({ destination: 'DXB' })
  })

  it('builds VISA and PASSPORT payloads', () => {
    expect(buildServiceDetails('VISA', { country: ' UAE ', visaType: ' Tourist ' }))
      .toEqual({ country: 'UAE', visaType: 'Tourist' })
    expect(buildServiceDetails('PASSPORT', { applicationType: 'Renewal' }))
      .toEqual({ applicationType: 'Renewal' })
  })

  it('builds HOTEL payload, omitting blank city', () => {
    expect(buildServiceDetails('HOTEL', {
      hotelName: 'Grand', city: '', checkIn: '2027-01-05', checkOut: '2027-01-09',
    })).toEqual({ hotelName: 'Grand', checkIn: '2027-01-05', checkOut: '2027-01-09' })
  })

  it('PACKAGE with a blank destination produces empty details', () => {
    expect(buildServiceDetails('PACKAGE', { destination: '   ' })).toEqual({})
  })

  it('builds FLIGHT trip type and segments', () => {
    expect(buildServiceDetails('FLIGHT', {
      tripType: 'ROUND_TRIP', segments: ' BOM–DXB ', airline: 'Emirates',
    })).toEqual({ tripType: 'ROUND_TRIP', segments: 'BOM–DXB', airline: 'Emirates' })
  })

  it('builds backend-valid FLIGHT and PACKAGE payloads (ints converted)', () => {
    expect(buildServiceDetails('FLIGHT', { origin: ' BOM ', destination: 'DXB', airline: 'Emirates' }))
      .toEqual({ origin: 'BOM', destination: 'DXB', airline: 'Emirates' })
    expect(buildServiceDetails('PACKAGE', { packageName: ' Goa Trip ', nights: '4', destination: 'Goa' }))
      .toEqual({ packageName: 'Goa Trip', nights: 4, destination: 'Goa' })
    expect(buildServiceDetails('PACKAGE', { packageName: 'Goa Trip', nights: 'x' }))
      .toEqual({ packageName: 'Goa Trip' })
  })
})

describe('serviceSummaryLine', () => {
  it('FLIGHT joins destination and airline', () => {
    expect(serviceSummaryLine(svc('FLIGHT', { destination: 'DXB', airline: 'Emirates' })))
      .toBe('DXB · Emirates')
    expect(serviceSummaryLine(svc('FLIGHT', { origin: 'BOM', destination: 'DXB', flightNumber: 'EK500' })))
      .toBe('BOM → DXB · EK500')
    expect(serviceSummaryLine(svc('PACKAGE', { packageName: 'Goa Trip', nights: 4, destination: 'Goa' })))
      .toBe('Goa Trip · 4N · Goa')
    expect(serviceSummaryLine(svc('FLIGHT', { destination: 'DXB' }))).toBe('DXB')
  })

  it('FLIGHT shows the PNR alongside the sector', () => {
    expect(
      serviceSummaryLine(
        svc('FLIGHT', { origin: 'BOM', destination: 'SIN', airline: 'Air India', flightNumber: 'AI 865', pnr: 'Q7X2KP' }),
      ),
    ).toBe('BOM → SIN · Air India · AI 865 · PNR Q7X2KP')
    expect(serviceSummaryLine(svc('FLIGHT', { origin: 'BOM', destination: 'SIN' }))).toBe('BOM → SIN')
  })

  it('VISA joins country and visa type', () => {
    expect(serviceSummaryLine(svc('VISA', { country: 'UAE', visaType: 'Tourist' })))
      .toBe('UAE · Tourist')
  })

  it('HOTEL includes name, city and formatted dates', () => {
    const line = serviceSummaryLine(
      svc('HOTEL', { hotelName: 'Grand', city: 'Dubai', checkIn: '2027-01-05', checkOut: '2027-01-09' }),
    )
    expect(line).toContain('Grand')
    expect(line).toContain('Dubai')
    expect(line).toContain('Jan 2027')
  })

  it('falls back to empty string when details are missing', () => {
    expect(serviceSummaryLine(svc('PASSPORT', {}))).toBe('')
  })
})
