import { createContext, useContext } from 'react'
import type { api } from '@/lib/api'
import type {
  AuthResponse,
  BusinessSummary,
  MembershipRole,
  SubscriptionSummary,
  UserProfile,
} from '@/lib/types'

export type MeResult = Awaited<ReturnType<typeof api.me>>
export type SwitchResult = Awaited<ReturnType<typeof api.switchBusiness>>
export type HealthResult = Awaited<ReturnType<typeof api.health>>

export interface SessionValue {
  booting: boolean
  user: UserProfile | null
  businesses: BusinessSummary[]
  activeBusiness: BusinessSummary | null
  activeBusinessId: string | null
  role: MembershipRole | null
  subscription: SubscriptionSummary | null
  subscriptionLoading: boolean
  subscriptionError: string | null
  writeAllowed: boolean
  health: HealthResult | null
  notice: string | null
  setNotice: (notice: string | null) => void
  clearNotice: () => void
  login: (body: Parameters<typeof api.login>[0]) => Promise<AuthResponse>
  register: (body: Parameters<typeof api.register>[0]) => Promise<AuthResponse>
  logout: () => Promise<void>
  switchBusiness: (businessId: string) => Promise<SwitchResult>
  refreshMe: () => Promise<MeResult>
  refreshSubscription: () => Promise<SubscriptionSummary | null>
}

export const SessionContext = createContext<SessionValue | null>(null)

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}
