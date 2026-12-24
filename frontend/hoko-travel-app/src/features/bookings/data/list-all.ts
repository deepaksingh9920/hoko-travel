import { api } from '@/lib/api'
import type { Booking } from '@/features/bookings/types'

const PAGE_LIMIT = 100
const MAX_PAGES = 10

export interface FetchBookingsParams {
  clientId?: string
}

/**
 * Fetches a full bookings set by walking pages (cap MAX_PAGES).
 * `truncated` is true when the server has more pages beyond the cap.
 */
export async function fetchAllBookings(
  params: FetchBookingsParams = {},
  signal?: AbortSignal,
): Promise<{ bookings: Booking[]; truncated: boolean }> {
  const bookings: Booking[] = []
  let page = 1
  let totalPages = 1
  while (page <= Math.min(totalPages, MAX_PAGES)) {
    const result = await api.listBookings({ page, limit: PAGE_LIMIT, ...params }, { signal })
    bookings.push(...result.items)
    totalPages = result.meta.totalPages
    page += 1
  }
  return { bookings, truncated: totalPages > MAX_PAGES }
}

