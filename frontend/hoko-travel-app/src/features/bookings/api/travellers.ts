import type { PaxType, Traveller } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const travellersApi = {
  addTraveller: (
    bookingId: string,
    body: {
      name: string;
      paxType: PaxType;
      dateOfBirth?: string;
      passportNo?: string;
      passportExpiry?: string;
    }, options?: ApiCallOptions,
  ) =>
    request<Traveller>(`/bookings/${bookingId}/travellers`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateTraveller: (
    bookingId: string,
    travellerId: string,
    body: Record<string, unknown>, options?: ApiCallOptions,
  ) =>
    request<Traveller>(`/bookings/${bookingId}/travellers/${travellerId}`, { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  removeTraveller: (bookingId: string, travellerId: string, options?: ApiCallOptions) =>
    request<{ deleted: boolean; id: string }>(
      `/bookings/${bookingId}/travellers/${travellerId}`,
      { signal: options?.signal, method: 'DELETE' },
    ),
}
