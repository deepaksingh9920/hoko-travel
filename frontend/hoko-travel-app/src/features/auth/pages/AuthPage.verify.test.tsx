import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setStoredSession } from '@/lib/api'
import { SessionProvider } from '@/lib/session/session'
import { AuthPage } from './AuthPage'

const mocks = vi.hoisted(() => ({
  me: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn(),
  switchBusiness: vi.fn(), getSubscription: vi.fn(), health: vi.fn(),
  confirmEmailVerification: vi.fn(), onUnauthorized: vi.fn(),
}))

vi.mock('@/lib/api', () => {
  const store = new Map<string, string>()
  return {
    ApiError: class ApiError extends Error {
      status: number
      constructor(status: number, m: string) { super(m); this.status = status }
    },
    api: {
      me: mocks.me, login: mocks.login, register: mocks.register, logout: mocks.logout,
      switchBusiness: mocks.switchBusiness, getSubscription: mocks.getSubscription,
      health: mocks.health, confirmEmailVerification: mocks.confirmEmailVerification,
    },
    getStoredToken: () => store.get('hoko_travel_token') ?? null,
    getStoredBusinessId: () => store.get('hoko_travel_business_id') ?? null,
    setStoredSession: (t: string | null, b: string | null) => {
      if (t) store.set('hoko_travel_token', t); else store.delete('hoko_travel_token')
      if (b) store.set('hoko_travel_business_id', b); else store.delete('hoko_travel_business_id')
    },
    onUnauthorized: mocks.onUnauthorized,
  }
})

function LocationProbe() {
  const { pathname, search } = useLocation()
  return <output>{pathname}{search}</output>
}

beforeEach(() => {
  setStoredSession(null, null)
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok' })
})

describe('AuthPage OTP verification', () => {
  it('verifies with an 8-digit OTP and account email in verify mode', async () => {
    mocks.confirmEmailVerification.mockResolvedValue({ verified: true, emailVerifiedAt: '2026-01-01T00:00:00.000Z' })
    render(
      <MemoryRouter initialEntries={['/login?mode=verify']}>
        <SessionProvider>
          <Routes>
            <Route path="/login" element={<><AuthPage /><LocationProbe /></>} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText(/8-digit otp or verification token/i), { target: { value: '4829 1037' } })
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@hoko.in' } })
    fireEvent.click(screen.getByRole('button', { name: /verify email/i }))
    await waitFor(() =>
      expect(mocks.confirmEmailVerification).toHaveBeenCalledWith({ otp: '48291037', email: 'asha@hoko.in' }),
    )
    expect(await screen.findByText(/email verified/i)).toBeVisible()
  })
})
