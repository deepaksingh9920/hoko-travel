import type { BusinessDetails } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const settingsApi = {
  getCurrentBusiness: (options?: ApiCallOptions) => request<BusinessDetails>('/businesses/current', { signal: options?.signal }),

  updateCurrentBusiness: (body: Record<string, unknown>, options?: ApiCallOptions) =>
    request<BusinessDetails>('/businesses/current', { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
}
