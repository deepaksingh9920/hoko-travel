import type { UserProfile } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const profileApi = {
  getProfile: (options?: ApiCallOptions) => request<UserProfile>('/users/me', { signal: options?.signal }),

  updateProfile: (body: { name?: string; phone?: string | null }, options?: ApiCallOptions) =>
    request<UserProfile>('/users/me', { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
}
