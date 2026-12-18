import type { BusinessDetails, MembershipRole } from '../types'
import { request, type ApiCallOptions } from './request'

/** Bootstrap only: creating a business during onboarding. Settings reads/writes live in features/settings/api. */
export const businessApi = {
  createBusiness: (body: {
    name: string;
    gstin?: string;
    stateCode?: string;
    address?: string;
    phone?: string;
    email?: string;
  }, options?: ApiCallOptions) =>
    request<BusinessDetails & { role: MembershipRole }>('/businesses', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),
}
