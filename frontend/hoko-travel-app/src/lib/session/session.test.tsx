import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireAuth, RequireBusiness, RequireOwner } from '@/app/guards'
import { ApiError, getStoredBusinessId, getStoredToken, setStoredSession } from '@/lib/api'
import { SessionProvider, useSession } from './session'
import type { BusinessSummary, SubscriptionSummary } from '@/lib/types/business'
import type { UserProfile } from '@/lib/types/user'

const mocks = vi.hoisted(() => ({
  me: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn(),
  switchBusiness: vi.fn(), getSubscription: vi.fn(), health: vi.fn(), onUnauthorized: vi.fn(),
}))

vi.mock('@/lib/api', () => {
  class ApiError extends Error {
    status: number
    constructor(status: number, message: string, options?: { cause?: unknown }) {
      super(message, options); this.name = 'ApiError'; this.status = status
    }
  }
  return {
    ApiError,
    api: {
      me: mocks.me, login: mocks.login, register: mocks.register, logout: mocks.logout,
      switchBusiness: mocks.switchBusiness, getSubscription: mocks.getSubscription, health: mocks.health,
    },
    getStoredToken: () => localStorage.getItem('hoko_travel_token'),
    getStoredBusinessId: () => localStorage.getItem('hoko_travel_business_id'),
    setStoredSession: (token: string | null, businessId: string | null) => {
      if (token) localStorage.setItem('hoko_travel_token', token); else localStorage.removeItem('hoko_travel_token')
      if (businessId) localStorage.setItem('hoko_travel_business_id', businessId); else localStorage.removeItem('hoko_travel_business_id')
    },
    onUnauthorized: mocks.onUnauthorized,
  }
})

const user: UserProfile = { id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null }
const ownerBiz: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' }
const staffBiz: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'STAFF' }
const altBiz: BusinessSummary = { id: 'b2', name: 'Hoko MICE', role: 'STAFF' }
const subscription = { businessId: 'b1', writeAllowed: true, effectiveStatus: 'TRIAL' } as unknown as SubscriptionSummary
const authResponse = { token: 'tok', expiresAt: '2099-01-01', user, activeBusinessId: 'b1', businesses: [ownerBiz] }

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok', service: 'api', environment: 'test', database: { status: 'ok', latencyMs: 1 } })
})

function renderSession() {
  return renderHook(() => useSession(), {
    wrapper: ({ children }: { children: ReactNode }) => <SessionProvider>{children}</SessionProvider>,
  })
}

async function bootAs(businesses: BusinessSummary[]) {
  setStoredSession('tok', businesses[0]?.id ?? null)
  mocks.me.mockResolvedValue({ user, activeBusinessId: businesses[0]?.id ?? null, businesses })
  mocks.getSubscription.mockResolvedValue(subscription)
  const hook = renderSession()
  await waitFor(() => expect(hook.result.current.booting).toBe(false))
  return hook
}

describe('boot', () => {
  it('boots anonymous without a token and never calls me', async () => {
    const { result } = renderSession()
    await waitFor(() => expect(result.current.booting).toBe(false))
    expect(mocks.me).not.toHaveBeenCalled()
    expect(result.current.user).toBeNull()
    expect(result.current.writeAllowed).toBe(false)
  })

  it('restores the session and subscription from a stored token', async () => {
    const { result } = await bootAs([ownerBiz])
    expect(result.current.user?.email).toBe(user.email)
    expect(result.current.activeBusiness?.id).toBe('b1')
    expect(result.current.role).toBe('OWNER')
    expect(result.current.writeAllowed).toBe(true)
    expect(getStoredBusinessId()).toBe('b1')
  })

  it('clears an expired session on 401 and sets a notice', async () => {
    setStoredSession('tok', 'b1')
    mocks.me.mockRejectedValue(new ApiError(401, 'Token expired'))
    const { result } = renderSession()
    await waitFor(() => expect(result.current.booting).toBe(false))
    expect(result.current.user).toBeNull()
    expect(getStoredToken()).toBeNull()
    expect(result.current.notice).toBeTruthy()
  })

  it('fails closed when the subscription fetch fails', async () => {
    setStoredSession('tok', 'b1')
    mocks.me.mockResolvedValue({ user, activeBusinessId: 'b1', businesses: [ownerBiz] })
    mocks.getSubscription.mockRejectedValue(new ApiError(500, 'boom'))
    const { result } = renderSession()
    await waitFor(() => expect(result.current.booting).toBe(false))
    expect(result.current.user?.id).toBe('u1')
    expect(result.current.writeAllowed).toBe(false)
    expect(result.current.subscriptionError).toBeTruthy()
  })
})
describe('actions', () => {
  it('login stores the session and loads the subscription', async () => {
    mocks.login.mockResolvedValue(authResponse)
    mocks.getSubscription.mockResolvedValue(subscription)
    const { result } = renderSession()
    await waitFor(() => expect(result.current.booting).toBe(false))
    await act(async () => { await result.current.login({ email: 'asha@hoko.in', password: 'secret123' }) })
    expect(mocks.login).toHaveBeenCalledWith(expect.objectContaining({ email: 'asha@hoko.in' }))
    expect(getStoredToken()).toBe('tok')
    expect(result.current.activeBusinessId).toBe('b1')
    expect(result.current.writeAllowed).toBe(true)
  })

  it('register stores the session like login', async () => {
    mocks.register.mockResolvedValue(authResponse)
    mocks.getSubscription.mockResolvedValue(subscription)
    const { result } = renderSession()
    await waitFor(() => expect(result.current.booting).toBe(false))
    await act(async () => { await result.current.register({ name: 'Asha Rao', email: 'asha@hoko.in', password: 'secret123', businessName: 'Hoko Holidays' }) })
    expect(getStoredToken()).toBe('tok')
    expect(result.current.user?.id).toBe('u1')
  })

  it('logout clears state and storage even when the API call fails', async () => {
    const { result } = await bootAs([ownerBiz])
    mocks.logout.mockRejectedValue(new ApiError(0, 'offline'))
    await act(async () => { await result.current.logout() })
    expect(result.current.user).toBeNull()
    expect(getStoredToken()).toBeNull()
    expect(result.current.writeAllowed).toBe(false)
  })

  it('switchBusiness persists the new id and refetches the subscription', async () => {
    const { result } = await bootAs([ownerBiz, altBiz])
    mocks.switchBusiness.mockResolvedValue({ activeBusinessId: 'b2', business: { id: 'b2', name: 'Hoko MICE' }, role: 'STAFF' })
    await act(async () => { await result.current.switchBusiness('b2') })
    expect(getStoredBusinessId()).toBe('b2')
    expect(result.current.activeBusinessId).toBe('b2')
    expect(result.current.role).toBe('STAFF')
    expect(mocks.getSubscription.mock.calls.length).toBeGreaterThanOrEqual(2)
  })
})
function renderGuarded(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<p>LOGIN</p>} />
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<p>DASHBOARD</p>} />
            <Route element={<RequireBusiness />}>
              <Route path="/clients" element={<p>CLIENTS</p>} />
              <Route element={<RequireOwner />}>
                <Route path="/team" element={<p>TEAM</p>} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}
describe('guards', () => {
  it('redirects anonymous users to login', async () => {
    renderGuarded('/dashboard')
    expect(await screen.findByText('LOGIN')).toBeVisible()
  })

  it('lets users without a business access the dashboard', async () => {
    setStoredSession('tok', null)
    mocks.me.mockResolvedValue({ user, activeBusinessId: null, businesses: [] })
    renderGuarded('/dashboard')
    expect(await screen.findByText('DASHBOARD')).toBeVisible()
  })

  it('redirects STAFF away from owner routes', async () => {
    setStoredSession('tok', 'b1')
    mocks.me.mockResolvedValue({ user, activeBusinessId: 'b1', businesses: [staffBiz] })
    mocks.getSubscription.mockResolvedValue(subscription)
    renderGuarded('/team')
    expect(await screen.findByText('DASHBOARD')).toBeVisible()
    expect(screen.queryByText('TEAM')).toBeNull()
  })

  it('lets OWNER reach owner routes', async () => {
    setStoredSession('tok', 'b1')
    mocks.me.mockResolvedValue({ user, activeBusinessId: 'b1', businesses: [ownerBiz] })
    mocks.getSubscription.mockResolvedValue(subscription)
    renderGuarded('/team')
    expect(await screen.findByText('TEAM')).toBeVisible()
  })
})
