import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setStoredSession } from '@/lib/api'
import { SessionProvider } from '@/lib/session/session'
import { AuthPage } from './AuthPage'
import type { BusinessSummary } from '@/lib/types/business'
import type { UserProfile } from '@/lib/types/user'

const mocks = vi.hoisted(() => ({
  me: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn(),
  switchBusiness: vi.fn(), getSubscription: vi.fn(), health: vi.fn(),
  confirmEmailVerification: vi.fn(), onUnauthorized: vi.fn(),
  forgotPassword: vi.fn(), resetPassword: vi.fn(),
}))

vi.mock('@/lib/api', () => {
  const store = new Map<string, string>()
  class ApiError extends Error {
    status: number
    constructor(status: number, message: string) {
      super(message); this.name = 'ApiError'; this.status = status
    }
  }
  return {
    ApiError,
    api: {
      me: mocks.me, login: mocks.login, register: mocks.register, logout: mocks.logout,
      switchBusiness: mocks.switchBusiness, getSubscription: mocks.getSubscription,
      health: mocks.health, confirmEmailVerification: mocks.confirmEmailVerification,
      forgotPassword: mocks.forgotPassword, resetPassword: mocks.resetPassword,
    },
    getStoredToken: () => store.get('hoko_travel_token') ?? null,
    getStoredBusinessId: () => store.get('hoko_travel_business_id') ?? null,
    setStoredSession: (token: string | null, businessId: string | null) => {
      if (token) store.set('hoko_travel_token', token); else store.delete('hoko_travel_token')
      if (businessId) store.set('hoko_travel_business_id', businessId); else store.delete('hoko_travel_business_id')
    },
    onUnauthorized: mocks.onUnauthorized,
  }
})

const user: UserProfile = { id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null }
const ownerBiz: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' }
const authWithBusiness = { token: 'tok', expiresAt: '2099-01-01', user, activeBusinessId: 'b1', businesses: [ownerBiz] }

function LocationProbe() {
  const { pathname, search } = useLocation()
  return <output>{pathname}{search}</output>
}

function renderAuth(entry = '/login') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SessionProvider>
        <LocationProbe />
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/dashboard" element={<p>DASHBOARD</p>} />
          <Route path="/onboarding" element={<p>ONBOARDING</p>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  setStoredSession(null, null)
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok' })
  mocks.getSubscription.mockResolvedValue({ businessId: 'b1', writeAllowed: true, effectiveStatus: 'TRIAL' })
})

describe('AuthPage', () => {
  it('trims the login email and lands on the dashboard', async () => {
    mocks.login.mockResolvedValue(authWithBusiness)
    renderAuth()
    fill('Email address *', '  asha@hoko.in  ')
    fill('Password *', 'secret123')
    fireEvent.click(screen.getByRole('button', { name: /sign in to workspace/i }))
    await waitFor(() => expect(mocks.login).toHaveBeenCalledWith({ email: 'asha@hoko.in', password: 'secret123' }))
    expect(await screen.findByText('DASHBOARD')).toBeVisible()
  })

  it('blocks registration when the password is under 8 characters', async () => {
    renderAuth('/login?mode=register')
    fill('Full name *', 'Asha Rao'); fill('Email address *', 'asha@hoko.in')
    fill('Password *', 'short'); fill('Confirm password *', 'short')
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/at least 8/i)).toBeVisible()
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it('blocks registration when passwords do not match', async () => {
    renderAuth('/login?mode=register')
    fill('Full name *', 'Asha Rao'); fill('Email address *', 'asha@hoko.in')
    fill('Password *', 'secret123'); fill('Confirm password *', 'secret124')
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/do not match/i)).toBeVisible()
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it('blocks registration when the business name is empty', async () => {
    renderAuth('/login?mode=register')
    fill('Full name *', 'Asha Rao')
    fill('Email address *', 'asha@hoko.in')
    fill('Password *', 'secret123')
    fill('Confirm password *', 'secret123')
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/enter the business name/i)).toBeVisible()
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it('includes the required business name and omits empty optional fields', async () => {
    mocks.register.mockResolvedValue(authWithBusiness)
    renderAuth('/login?mode=register')
    fill('Full name *', 'Asha Rao'); fill('Email address *', 'asha@hoko.in')
    fill('Password *', 'secret123'); fill('Confirm password *', 'secret123')
    fill('Business name *', 'Hoko Holidays')
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => expect(mocks.register).toHaveBeenCalled())
    const payload = mocks.register.mock.calls[0][0] as Record<string, unknown>
    expect(payload).not.toHaveProperty('phone')
    expect(payload).toHaveProperty('businessName', 'Hoko Holidays')
    expect(payload).not.toHaveProperty('businessGstin')
    expect(await screen.findByText('DASHBOARD')).toBeVisible()
  })

  it('offers only Sign In and the free-trial tab (no Verify tab)', () => {
    renderAuth()
    expect(screen.getByRole('tab', { name: 'Sign In' })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Start with free trial' })).toBeVisible()
    expect(screen.queryByRole('tab', { name: 'Verify' })).toBeNull()
  })

  it('shows the updated brand copy without sample slip data or system status', () => {
    renderAuth()
    expect(screen.getByText('Billing for Travel Agents')).toBeVisible()
    expect(screen.queryByText('Billing console')).toBeNull()
    expect(screen.getByRole('heading', { name: /travel billing, made simple\./i })).toBeVisible()
    expect(screen.queryByText('Every rupee.')).toBeNull()
    expect(screen.queryByText('System ready')).toBeNull()
    expect(screen.queryByText('Counter slip')).toBeNull()
  })

  it('links to privacy and terms instead of an empty footer box', () => {
    renderAuth()
    expect(screen.getByRole('link', { name: /privacy/i })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: /terms and conditions/i })).toHaveAttribute('href', '/terms')
  })

  it('toggles password visibility on the sign-in form', () => {
    renderAuth()
    const input = screen.getByLabelText('Password *') as HTMLInputElement
    expect(input.type).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input.type).toBe('text')
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input.type).toBe('password')
  })

  it('requests a password reset link from the forgot-password form', async () => {
    mocks.forgotPassword.mockResolvedValue({ sent: true })
    renderAuth()
    fireEvent.click(screen.getByRole('button', { name: /forgot password/i }))
    fill('Email address *', 'asha@hoko.in')
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))
    await waitFor(() => expect(mocks.forgotPassword).toHaveBeenCalledWith({ email: 'asha@hoko.in' }))
    expect(await screen.findByText(/we.?ve sent a link/i)).toBeVisible()
    expect(screen.getByRole('button', { name: /back to sign in/i })).toBeVisible()
  })

  it('shows a reset-password form from ?resetToken= and posts the new password', async () => {
    mocks.resetPassword.mockResolvedValue({ reset: true })
    renderAuth('/login?resetToken=ht_reset_x')
    expect(screen.getByRole('heading', { name: /set a new password/i })).toBeVisible()
    fill('New password *', 'newsecret1')
    fill('Confirm new password *', 'newsecret1')
    fireEvent.click(screen.getByRole('button', { name: /save new password/i }))
    await waitFor(() =>
      expect(mocks.resetPassword).toHaveBeenCalledWith({ token: 'ht_reset_x', password: 'newsecret1' }),
    )
    expect(await screen.findByText(/password updated/i)).toBeVisible()
  })

  it('consumes ?verifyToken= once and strips it from the URL', async () => {
    mocks.confirmEmailVerification.mockResolvedValue({ verified: true, emailVerifiedAt: '2026-01-01T00:00:00.000Z' })
    renderAuth('/login?verifyToken=abc123')
    expect(await screen.findByText(/email verified/i)).toBeVisible()
    expect(mocks.confirmEmailVerification).toHaveBeenCalledTimes(1)
    expect(mocks.confirmEmailVerification).toHaveBeenCalledWith('abc123')
    expect(await screen.findByText('/login')).toBeVisible()
  })
})
