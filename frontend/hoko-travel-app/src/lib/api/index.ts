import { authApi } from '@/features/auth/api'
import { billingApi } from '@/features/billing/api'
import { bookingsDomainApi } from '@/features/bookings/api'
import { clientsApi } from '@/features/clients/api'
import { businessApi } from './business'
import { operationsApi } from './operations'
import { profileApi } from '@/features/profile/api/profile'
import { settingsApi } from '@/features/settings/api/business'
import { teamApi } from '@/features/team/api/members'
import { subscriptionApi } from '@/features/subscription/api/subscription'

export { ApiError, onUnauthorized, type ApiCallOptions } from './request'
export {
  getStoredBusinessId,
  getStoredToken,
  setStoredSession,
} from './session'

export const api = {
  ...authApi,
  ...profileApi,
  ...settingsApi,
  ...teamApi,
  ...subscriptionApi,
  ...businessApi,
  ...operationsApi,
  ...bookingsDomainApi,
  ...clientsApi,
  ...billingApi,
}
