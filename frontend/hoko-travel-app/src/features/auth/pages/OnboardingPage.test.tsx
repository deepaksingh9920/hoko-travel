import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setStoredSession } from '@/lib/api'
import { SessionProvider, useSession } from '@/lib/session/session'
import { RequireBusiness } from '@/app/guards'
import { OnboardingPage } from './OnboardingPage'
import type { UserProfile } from '@/lib/types/user'

const mocks = vi.hoisted(() => ({
  me: vi.fn(), logout: vi.fn(), switchBusiness: vi.fn(), getSubscription: vi.fn(),
  health: vi.fn(), createBusiness: vi.fn(), updateCurrentBusiness: vi.fn(), onUnauthorized: vi.fn(),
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
      me: mocks.me, logout: mocks.logout, switchBusiness: mocks.switchBusiness,
      getSubscription: mocks.getSubscription, health: mocks.health,
      createBusiness: mocks.createBusiness, updateCurrentBusiness: mocks.updateCurrentBusiness,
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
const ownerBiz = { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' as const }

function DashboardProbe() {
  const { state } = useLocation()
  const { notice } = useSession()
  const warning = (state as { warning?: string } | null)?.warning ?? notice
  return (
    <>
      <p>DASHBOARD</p>
      {warning && <p>{warning}</p>}
    </>
  )
}

function OnboardingRoute() {
  const navigate = useNavigate()
  return (
    <OnboardingPage
      open
      onOpenChange={() => undefined}
      onComplete={() => navigate('/dashboard')}
    />
  )
}

function renderOnboarding() {
  return render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <SessionProvider>
        <Routes>
          <Route path="/onboarding" element={<OnboardingRoute />} />
          <Route path="/dashboard" element={<DashboardProbe />} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

function renderGatedClient() {
  return renderGatedClientAt('/clients?new=1')
}

function renderGatedClientAt(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SessionProvider>
        <Routes>
          <Route path="/onboarding" element={<OnboardingRoute />} />
          <Route element={<RequireBusiness />}>
            <Route path="/clients" element={<p>NEW CLIENT FORM</p>} />
          </Route>
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function seedSignedIn(businesses: typeof ownerBiz[] = []) {
  setStoredSession('tok', null)
  mocks.me.mockResolvedValue({ user, activeBusinessId: businesses[0]?.id ?? null, businesses })
}

beforeEach(() => {
  setStoredSession(null, null)
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok' })
  mocks.getSubscription.mockResolvedValue({ businessId: 'b1', writeAllowed: true, effectiveStatus: 'TRIAL' })
  mocks.switchBusiness.mockResolvedValue({ activeBusinessId: 'b1', business: { id: 'b1', name: 'Hoko Holidays' }, role: 'OWNER' })
})

describe('OnboardingPage', () => {
  it('opens setup for a create attempt and resumes it after setup succeeds', async () => {
    seedSignedIn()
    mocks.createBusiness.mockResolvedValue({ id: 'b1', name: 'Hoko Holidays' })
    mocks.updateCurrentBusiness.mockResolvedValue({ id: 'b1' })
    renderGatedClient()
    await screen.findByLabelText(/business name/i)
    fill(/business name/i, 'Hoko Holidays')
    fireEvent.click(screen.getByRole('button', { name: /create agency/i }))
    expect(await screen.findByText('NEW CLIENT FORM')).toBeVisible()
  })

  it('opens setup for an in-page create action and resumes it after setup succeeds', async () => {
    seedSignedIn()
    mocks.createBusiness.mockResolvedValue({ id: 'b1', name: 'Hoko Holidays' })
    mocks.updateCurrentBusiness.mockResolvedValue({ id: 'b1' })
    renderGatedClientAt('/clients')
    window.dispatchEvent(new CustomEvent('hoko:new-client'))
    await screen.findByLabelText(/business name/i)
    fill(/business name/i, 'Hoko Holidays')
    fireEvent.click(screen.getByRole('button', { name: /create agency/i }))
    expect(await screen.findByText('NEW CLIENT FORM')).toBeVisible()
  })

  it('blocks submit when default due days is out of range', async () => {
    seedSignedIn()
    renderOnboarding()
    await screen.findByLabelText(/business name/i)
    fill(/business name/i, 'Hoko Holidays')
    fill(/default due days/i, '400')
    fireEvent.click(screen.getByRole('button', { name: /create agency/i }))
    expect(await screen.findByText(/between 0 and 365/i)).toBeVisible()
    expect(mocks.createBusiness).not.toHaveBeenCalled()
  })

  it('creates the business, switches to it, applies defaults, and lands on the dashboard', async () => {
    seedSignedIn()
    mocks.createBusiness.mockResolvedValue({ id: 'b1', name: 'Hoko Holidays' })
    mocks.updateCurrentBusiness.mockResolvedValue({ id: 'b1' })
    renderOnboarding()
    await screen.findByLabelText(/business name/i)
    fill(/business name/i, 'Hoko Holidays')
    fill(/gstin/i, '27aabcx1234f1z5')
    fireEvent.click(screen.getByRole('button', { name: /create agency/i }))
    expect(await screen.findByText('DASHBOARD')).toBeVisible()

    const createPayload = mocks.createBusiness.mock.calls[0][0] as Record<string, unknown>
    expect(createPayload).toEqual(expect.objectContaining({ name: 'Hoko Holidays', gstin: '27AABCX1234F1Z5' }))
    expect(createPayload).not.toHaveProperty('address')
    expect(createPayload).not.toHaveProperty('phone')
    const updatePayload = mocks.updateCurrentBusiness.mock.calls[0][0] as Record<string, unknown>
    expect(updatePayload).toEqual(expect.objectContaining({ invoicePrefix: 'INV', defaultDueDays: 7 }))
    expect(updatePayload).not.toHaveProperty('upiId')
    expect(mocks.switchBusiness.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.updateCurrentBusiness.mock.invocationCallOrder[0],
    )
  })

  it('still lands on the dashboard with a warning when defaults fail to save', async () => {
    seedSignedIn()
    mocks.createBusiness.mockResolvedValue({ id: 'b1', name: 'Hoko Holidays' })
    mocks.updateCurrentBusiness.mockRejectedValue(new Error('boom'))
    renderOnboarding()
    await screen.findByLabelText(/business name/i)
    fill(/business name/i, 'Hoko Holidays')
    fireEvent.click(screen.getByRole('button', { name: /create agency/i }))
    expect(await screen.findByText('DASHBOARD')).toBeVisible()
    expect(await screen.findByText(/finish in Settings/i)).toBeVisible()
  })

  it('does not open setup when the user already has a business', async () => {
    seedSignedIn([ownerBiz])
    renderGatedClient()
    expect(await screen.findByText('NEW CLIENT FORM')).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mocks.createBusiness).not.toHaveBeenCalled()
  })
})
