import type { AuthResponse, BusinessSummary, SubscriptionSummary, UserProfile } from '@/lib/types'

/**
 * Frontend-only dev mode (VITE_MOCK_AUTH=true in .env.development):
 * boots a demo session so every page is reachable without the backend.
 * Off in tests and production builds (flag unset there).
 */
export const MOCK_AUTH = (import.meta.env.VITE_MOCK_AUTH as string | undefined) === 'true'

export const MOCK_USER: UserProfile = {
  id: 'demo-user', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null,
}

export const MOCK_BUSINESSES: BusinessSummary[] = [
  { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' },
  { id: 'b2', name: 'Hoko MICE', role: 'STAFF' },
]

export const MOCK_SUBSCRIPTION: SubscriptionSummary = {
  businessId: 'b1', storedStatus: 'TRIALING', effectiveStatus: 'TRIALING', writeAllowed: true,
  trialStartedAt: '2026-12-01T00:00:00.000Z', trialEndsAt: '2026-12-15T00:00:00.000Z',
  trialDaysRemaining: 14, licencePaidAt: null, cloudPlanUntil: null, planCode: null,
  plansCatalog: [],
}

export const MOCK_AUTH_RESPONSE: AuthResponse = {
  token: 'mock-token', expiresAt: '2099-01-01T00:00:00.000Z',
  user: MOCK_USER, activeBusinessId: 'b1', businesses: MOCK_BUSINESSES,
}

export function mockSwitchBusiness(businessId: string) {
  const found = MOCK_BUSINESSES.find((b) => b.id === businessId)
  return {
    activeBusinessId: businessId,
    business: { id: businessId, name: found?.name ?? businessId },
    role: found?.role ?? ('OWNER' as const),
  }
}
