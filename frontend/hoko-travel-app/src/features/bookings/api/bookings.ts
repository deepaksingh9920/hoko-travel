import type { Booking, PaginatedResult } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const bookingsApi = {
  listBookings: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    clientId?: string;
    upcoming?: boolean;
  }, options?: ApiCallOptions) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.clientId) q.set('clientId', params.clientId);
    if (params?.upcoming) q.set('upcoming', 'true');
    return request<PaginatedResult<Booking>>(`/bookings?${q.toString()}`, { signal: options?.signal });
  },

  getBooking: (id: string, options?: ApiCallOptions) => request<Booking>(`/bookings/${id}`, { signal: options?.signal }),

  createBooking: (body: {
    clientId: string;
    title: string;
    destination?: string;
    travelStart?: string;
    travelEnd?: string;
    notes?: string;
    amountChargedPaise?: number | null;
    advanceReceivedPaise?: number | null;
  }, options?: ApiCallOptions) =>
    request<Booking>('/bookings', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBooking: (id: string, body: Record<string, unknown>, options?: ApiCallOptions) =>
    request<Booking>(`/bookings/${id}`, { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteBooking: (id: string, options?: ApiCallOptions) =>
    request<{ deleted: true; id: string }>(`/bookings/${id}`, { signal: options?.signal, method: 'DELETE' }),
}
