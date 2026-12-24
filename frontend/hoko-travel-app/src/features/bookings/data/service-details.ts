import { formatDate } from '@/lib/format'
import type { BookingServiceItem, ServiceType } from '@/features/bookings/types'

export const SERVICE_TYPES: readonly ServiceType[] = [
  'FLIGHT', 'VISA', 'HOTEL', 'PASSPORT', 'PACKAGE',
]

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  FLIGHT: 'Flight',
  VISA: 'Visa',
  HOTEL: 'Hotel',
  PASSPORT: 'Passport',
  PACKAGE: 'Package',
}

export interface ServiceFieldDef {
  key: string
  label: string
  type: 'text' | 'date' | 'int'
  required?: boolean
  options?: readonly string[]
}

/** Per-type `details` fields — ported from the old app's service forms. */
// Field sets mirror the backend service-details validator (required fields per type).
export const SERVICE_FIELDS: Record<ServiceType, readonly ServiceFieldDef[]> = {
  FLIGHT: [
    { key: 'origin', label: 'From', type: 'text', required: true },
    { key: 'destination', label: 'To', type: 'text', required: true },
    { key: 'tripType', label: 'Trip type', type: 'text', options: ['ONE_WAY', 'ROUND_TRIP'] },
    { key: 'airline', label: 'Airline', type: 'text' },
    { key: 'flightNumber', label: 'Flight no.', type: 'text' },
    { key: 'segments', label: 'Segments (e.g. BOM–DXB)', type: 'text' },
    { key: 'pnr', label: 'PNR', type: 'text' },
    { key: 'departureDate', label: 'Departure', type: 'date' },
    { key: 'returnDate', label: 'Return', type: 'date' },
    { key: 'cabinClass', label: 'Cabin class', type: 'text' },
  ],
  VISA: [
    { key: 'country', label: 'Country', type: 'text', required: true },
    { key: 'visaType', label: 'Visa type', type: 'text', required: true },
    { key: 'processingType', label: 'Processing', type: 'text' },
    { key: 'applicantCount', label: 'Applicants', type: 'int' },
  ],
  HOTEL: [
    { key: 'hotelName', label: 'Hotel name', type: 'text', required: true },
    { key: 'city', label: 'City', type: 'text', required: true },
    { key: 'checkIn', label: 'Check-in', type: 'date', required: true },
    { key: 'checkOut', label: 'Check-out', type: 'date', required: true },
    { key: 'rooms', label: 'Rooms', type: 'int' },
    { key: 'mealPlan', label: 'Meal plan', type: 'text' },
  ],
  PASSPORT: [
    { key: 'applicationType', label: 'Application type', type: 'text', required: true, options: ['NEW', 'RENEWAL', 'REISSUE', 'CORRECTION'] },
    { key: 'officeCity', label: 'Office city', type: 'text' },
  ],
  PACKAGE: [
    { key: 'packageName', label: 'Package name', type: 'text', required: true },
    { key: 'nights', label: 'Nights', type: 'int', required: true },
    { key: 'destination', label: 'Destination', type: 'text' },
  ],
}

/** Builds the `details` payload for a service type: trimmed, blanks omitted. */
export function buildServiceDetails(
  serviceType: ServiceType,
  values: Record<string, string>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const field of SERVICE_FIELDS[serviceType]) {
    const raw = (values[field.key] ?? '').trim()
    if (!raw) continue
    if (field.type === 'int') {
      const n = Number(raw)
      if (Number.isInteger(n)) out[field.key] = n
    } else {
      out[field.key] = raw
    }
  }
  return out
}

function detailStr(details: Record<string, unknown>, key: string): string {
  const value = details[key]
  return typeof value === 'string' ? value : ''
}

export function serviceSummaryLine(service: BookingServiceItem): string {
  const d = service.details ?? {}
  switch (service.serviceType) {
    case 'FLIGHT': {
      const origin = detailStr(d, 'origin')
      const dest = detailStr(d, 'destination')
      const route = origin && dest ? `${origin} → ${dest}` : dest || origin
      const pnr = detailStr(d, 'pnr')
      return [
        route,
        detailStr(d, 'airline'),
        detailStr(d, 'flightNumber'),
        pnr ? `PNR ${pnr}` : '',
      ].filter(Boolean).join(' · ')
    }
    case 'VISA':
      return [detailStr(d, 'country'), detailStr(d, 'visaType')].filter(Boolean).join(' · ')
    case 'HOTEL': {
      const parts = [detailStr(d, 'hotelName'), detailStr(d, 'city')].filter(Boolean)
      const checkIn = detailStr(d, 'checkIn')
      const checkOut = detailStr(d, 'checkOut')
      if (checkIn || checkOut) {
        parts.push(`${formatDate(checkIn || null)} → ${formatDate(checkOut || null)}`)
      }
      return parts.join(' · ')
    }
    case 'PASSPORT':
      return detailStr(d, 'applicationType')
    case 'PACKAGE': {
      const nights = typeof d.nights === 'number' ? `${d.nights}N` : ''
      return [detailStr(d, 'packageName'), nights, detailStr(d, 'destination')].filter(Boolean).join(' · ')
    }
  }
}
