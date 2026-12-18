import { buildServiceDetails, SERVICE_TYPES } from '@/features/bookings/data/service-details'
import type { PaxType, ServiceScope, ServiceType } from '@/features/bookings/types'

export interface TravellerDraft {
  name: string
  paxType: PaxType
  dateOfBirth: string
  passportNo: string
  passportExpiry: string
}

export interface ServiceDraft {
  serviceType: ServiceType
  scope: ServiceScope
  description: string
  details: Record<string, string>
}

export interface BookingExtrasValues {
  travellers: TravellerDraft[]
  services: ServiceDraft[]
}

export const emptyTraveller = (): TravellerDraft => ({
  name: '', paxType: 'ADULT', dateOfBirth: '', passportNo: '', passportExpiry: '',
})

export const emptyService = (): ServiceDraft => ({
  serviceType: 'FLIGHT', scope: 'INTERNATIONAL', description: '', details: {},
})

export const EMPTY_BOOKING_EXTRAS: BookingExtrasValues = { travellers: [], services: [] }

export async function submitBookingExtras(
  bookingId: string,
  extras: BookingExtrasValues,
  api: {
    addTraveller: (bookingId: string, body: never) => Promise<unknown>
    addBookingService: (bookingId: string, body: never) => Promise<unknown>
  },
): Promise<string[]> {
  const failed: string[] = []
  for (const t of extras.travellers) {
    if (!t.name.trim()) continue
    try {
      await api.addTraveller(bookingId, {
        name: t.name.trim(),
        paxType: t.paxType,
        ...(t.dateOfBirth ? { dateOfBirth: t.dateOfBirth } : {}),
        ...(t.passportNo.trim() ? { passportNo: t.passportNo.trim() } : {}),
        ...(t.passportExpiry ? { passportExpiry: t.passportExpiry } : {}),
      } as never)
    } catch { failed.push(`traveller (${t.name.trim() || 'unnamed'})`) }
  }
  for (const s of extras.services) {
    if (!s.description.trim()) continue
    try {
      await api.addBookingService(bookingId, {
        serviceType: s.serviceType,
        scope: s.scope,
        description: s.description.trim(),
        details: buildServiceDetails(s.serviceType, s.details),
      } as never)
    } catch { failed.push(`service (${s.description.trim() || SERVICE_TYPES.includes(s.serviceType) ? s.description.trim() : 'unnamed'})`) }
  }
  return failed
}
