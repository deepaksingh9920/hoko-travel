import type { BookingServiceItem, ServiceScope, ServiceType } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const servicesApi = {
  addBookingService: (
    bookingId: string,
    body: {
      serviceType: ServiceType;
      scope: ServiceScope;
      description: string;
      details: Record<string, unknown>;
      position?: number;
    }, options?: ApiCallOptions,
  ) =>
    request<BookingServiceItem>(`/bookings/${bookingId}/services`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBookingService: (
    bookingId: string,
    serviceId: string,
    body: Record<string, unknown>, options?: ApiCallOptions,
  ) =>
    request<BookingServiceItem>(
      `/bookings/${bookingId}/services/${serviceId}`,
      { signal: options?.signal,
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    ),

  deleteBookingService: (bookingId: string, serviceId: string, options?: ApiCallOptions) =>
    request<{ deleted: boolean; id: string }>(
      `/bookings/${bookingId}/services/${serviceId}`,
      { signal: options?.signal, method: 'DELETE' },
    ),
}
