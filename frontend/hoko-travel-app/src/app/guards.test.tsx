import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireBusiness } from './guards'
import { setStoredSession } from '@/lib/api'
import { SessionProvider } from '@/lib/session/session'
import type { BusinessSummary } from '@/lib/types/business'
import type { UserProfile } from '@/lib/types/user'

const mocks = vi.hoisted(() => ({
  me: vi.fn(), getSubscription: vi.fn(), health: vi.fn(), onUnauthorized: vi.fn(),
  toastInfo: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    info: (...args: unknown[]) => mocks.toastInfo(...args),
  },
}))

vi.mock('@/lib/api', () => {
  class ApiError extends Error {
    status = 0
    constructor(message: string) { super(message); this.name = 'ApiError' }
  }
  return {
    ApiError,
    api: {
      me: mocks.me,
      getSubscription: mocks.getSubscription,
      health: mocks.health,
    },
    getStoredToken: () => localStorage.getItem('hoko_travel_token'),
    getStoredBusinessId: () => localStorage.getItem('hoko_travel_business_id'),
    setStoredSession: (token: string | null, businessId: string | null) => {
      if (token) localStorage.setItem('hoko_travel_token', token)
      else localStorage.removeItem('hoko_travel_token')
      if (businessId) localStorage.setItem('hoko_travel_business_id', businessId)
      else localStorage.removeItem('hoko_travel_business_id')
    },
    onUnauthorized: mocks.onUnauthorized,
  }
})

const user: UserProfile = { id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null }
const incomplete: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' }
const complete: BusinessSummary = {
  id: 'b1', name: 'Hoko Holidays', role: 'OWNER',
  gstin: '27AABCX1234F1Z5', stateCode: '27',
  address: '1 Main Street', phone: '9876543210', email: 'hello@hoko.in',
}
const staff: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'STAFF' }

function renderGuarded(business: BusinessSummary, entry = '/clients?new=1') {
  setStoredSession('tok', business.id)
  mocks.me.mockResolvedValue({ user, activeBusinessId: business.id, businesses: [business] })
  mocks.getSubscription.mockResolvedValue({ businessId: business.id, writeAllowed: true, effectiveStatus: 'TRIAL' })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SessionProvider>
        <Routes>
          <Route element={<RequireBusiness />}>
            <Route path="/clients" element={<p>NEW CLIENT FORM</p>} />
          </Route>
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok' })
})

describe('incomplete business profile reminder', () => {
  it('reminds an owner to complete the profile on a create attempt', async () => {
    renderGuarded(incomplete)
    await screen.findByText('NEW CLIENT FORM')
    await waitFor(() => expect(mocks.toastInfo).toHaveBeenCalledWith(
      'Complete your business profile',
      expect.objectContaining({ action: expect.objectContaining({ label: 'Open settings' }) }),
    ))
  })

  it('reminds on an in-page create action too', async () => {
    renderGuarded(incomplete, '/clients')
    await screen.findByText('NEW CLIENT FORM')
    mocks.toastInfo.mockClear()
    await waitFor(() => {
      fireEvent(window, new Event('hoko:new-client'))
      expect(mocks.toastInfo).toHaveBeenCalledTimes(1)
    })
  })

  it('does not repeat the reminder again the same day', async () => {
    renderGuarded(incomplete)
    await screen.findByText('NEW CLIENT FORM')
    await waitFor(() => expect(mocks.toastInfo).toHaveBeenCalledTimes(1))
    await waitFor(() => {
      fireEvent(window, new Event('hoko:new-client'))
      expect(mocks.toastInfo).toHaveBeenCalledTimes(1)
    })
  })

  it('does not remind once the profile has a GSTIN and state', async () => {
    renderGuarded(complete)
    await screen.findByText('NEW CLIENT FORM')
    expect(mocks.toastInfo).not.toHaveBeenCalled()
  })

  it('does not remind staff members', async () => {
    renderGuarded(staff)
    await screen.findByText('NEW CLIENT FORM')
    expect(mocks.toastInfo).not.toHaveBeenCalled()
  })
})
