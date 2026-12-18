import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ApiError, api, getStoredToken, onUnauthorized, setStoredSession } from '@/lib/api'
import type { AuthResponse, BusinessSummary, SubscriptionSummary, UserProfile } from '@/lib/types'
import { SessionContext, type HealthResult, type MeResult, type SessionValue } from './session-context'
import { MOCK_AUTH, MOCK_AUTH_RESPONSE, MOCK_BUSINESSES, MOCK_SUBSCRIPTION, MOCK_USER, mockSwitchBusiness } from './mock-auth'

export { useSession, type SessionValue } from './session-context'

const EXPIRED_NOTICE = 'Your session has expired. Please sign in again.'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [booting, setBooting] = useState(() => (MOCK_AUTH ? false : getStoredToken() !== null))
  const [user, setUser] = useState<UserProfile | null>(() => (MOCK_AUTH ? MOCK_USER : null))
  const [businesses, setBusinesses] = useState<BusinessSummary[]>(() => (MOCK_AUTH ? MOCK_BUSINESSES : []))
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(() => (MOCK_AUTH ? 'b1' : null))
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(() => (MOCK_AUTH ? MOCK_SUBSCRIPTION : null))
  const [subscriptionLoading, setSubscriptionLoading] = useState(false)
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null)
  const [health, setHealth] = useState<HealthResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const clearSession = useCallback(() => {
    setUser(null)
    setBusinesses([])
    setActiveBusinessId(null)
    setSubscription(null)
    setSubscriptionError(null)
    setStoredSession(null, null)
  }, [])

  /** Fail-closed: any fetch error leaves writeAllowed false (subscription null). */
  const loadSubscription = useCallback(async () => {
    if (MOCK_AUTH) { setSubscription(MOCK_SUBSCRIPTION); setSubscriptionError(null); return MOCK_SUBSCRIPTION }
    setSubscriptionLoading(true)
    setSubscriptionError(null)
    try {
      const sub = await api.getSubscription()
      setSubscription(sub)
      return sub
    } catch (err) {
      setSubscription(null)
      setSubscriptionError(err instanceof ApiError ? err.message : 'Subscription status unavailable.')
      return null
    } finally {
      setSubscriptionLoading(false)
    }
  }, [])

  const applyMe = useCallback(
    async (me: MeResult) => {
      setUser(me.user)
      setBusinesses(me.businesses)
      setActiveBusinessId(me.activeBusinessId)
      const token = getStoredToken()
      if (token) setStoredSession(token, me.activeBusinessId)
      if (me.activeBusinessId) await loadSubscription()
      else setSubscription(null)
    },
    [loadSubscription],
  )

  const applyAuthResponse = useCallback(
    async (res: AuthResponse) => {
      setStoredSession(res.token, res.activeBusinessId)
      setNotice(null)
      await applyMe({ user: res.user, businesses: res.businesses, activeBusinessId: res.activeBusinessId })
      return res
    },
    [applyMe],
  )

  const login = useCallback(
    async (body: Parameters<typeof api.login>[0]) =>
      applyAuthResponse(MOCK_AUTH ? MOCK_AUTH_RESPONSE : await api.login(body)),
    [applyAuthResponse],
  )

  const register = useCallback(
    async (body: Parameters<typeof api.register>[0]) =>
      applyAuthResponse(MOCK_AUTH ? MOCK_AUTH_RESPONSE : await api.register(body)),
    [applyAuthResponse],
  )

  const logout = useCallback(async () => {
    if (MOCK_AUTH) { clearSession(); setNotice(null); return }
    try {
      await api.logout()
    } catch {
      // Offline logout still clears the local session (spec).
    } finally {
      clearSession()
      setNotice(null)
    }
  }, [clearSession])

  const switchBusiness = useCallback(
    async (businessId: string) => {
      if (MOCK_AUTH) {
        setStoredSession(getStoredToken() ?? 'mock-token', businessId)
        setActiveBusinessId(businessId)
        await loadSubscription()
        return mockSwitchBusiness(businessId)
      }
      const res = await api.switchBusiness(businessId)
      setStoredSession(getStoredToken(), res.activeBusinessId)
      setActiveBusinessId(res.activeBusinessId)
      setBusinesses((prev) =>
        prev.some((b) => b.id === res.business.id)
          ? prev.map((b) => (b.id === res.business.id ? { ...b, role: res.role } : b))
          : [...prev, { id: res.business.id, name: res.business.name, role: res.role }],
      )
      await loadSubscription()
      return res
    },
    [loadSubscription],
  )

  const refreshMe = useCallback(async () => {
    if (MOCK_AUTH) return { user: MOCK_USER, activeBusinessId: activeBusinessId ?? 'b1', businesses: MOCK_BUSINESSES }
    const me = await api.me()
    await applyMe(me)
    return me
  }, [applyMe, activeBusinessId])

  const clearNotice = useCallback(() => setNotice(null), [])

  useEffect(() => {
    if (MOCK_AUTH) return
    let cancelled = false
    onUnauthorized(() => {
      clearSession()
      setNotice(EXPIRED_NOTICE)
    })
    void api.health().then(setHealth).catch(() => undefined)

    const token = getStoredToken()
    if (!token) {
      return () => {
        cancelled = true
        onUnauthorized(null)
      }
    }

    void (async () => {
      try {
        const me = await api.me()
        if (!cancelled) await applyMe(me)
      } catch (err) {
        if (!cancelled) {
          clearSession()
          if (err instanceof ApiError && err.status === 401) setNotice(EXPIRED_NOTICE)
        }
      } finally {
        if (!cancelled) setBooting(false)
      }
    })()

    return () => {
      cancelled = true
      onUnauthorized(null)
    }
  }, [applyMe, clearSession])

  const activeBusiness = businesses.find((b) => b.id === activeBusinessId) ?? null

  const value: SessionValue = {
    booting,
    user,
    businesses,
    activeBusiness,
    activeBusinessId,
    role: activeBusiness?.role ?? null,
    subscription,
    subscriptionLoading,
    subscriptionError,
    writeAllowed: subscription?.writeAllowed ?? false,
    health,
    notice,
    setNotice,
    clearNotice,
    login,
    register,
    logout,
    switchBusiness,
    refreshMe,
    refreshSubscription: loadSubscription,
  }

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
