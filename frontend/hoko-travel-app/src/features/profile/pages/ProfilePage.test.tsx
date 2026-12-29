import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfilePage } from './ProfilePage'

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(), requestEmailVerification: vi.fn(),
  confirmEmailVerification: vi.fn(), session: vi.fn(), refreshMe: vi.fn(),
  switchBusiness: vi.fn(), logout: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    updateProfile: mocks.updateProfile,
    requestEmailVerification: mocks.requestEmailVerification,
    confirmEmailVerification: mocks.confirmEmailVerification,
  },
}))

vi.mock('@/lib/session/session', () => ({
  useSession: () => mocks.session(),
}))

function setSession(over: Record<string, unknown> = {}) {
  mocks.session.mockReturnValue({
    user: {
      id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: '9812345678',
      emailVerifiedAt: null, createdAt: '2026-01-15T00:00:00+05:30',
      lastLoginAt: '2026-12-14T09:00:00+05:30',
    },
    businesses: [
      { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' },
      { id: 'b2', name: 'Hoko MICE', role: 'STAFF' },
    ],
    activeBusinessId: 'b1',
    refreshMe: mocks.refreshMe,
    switchBusiness: mocks.switchBusiness,
    logout: mocks.logout,
    ...over,
  })
}

function renderProfile() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <ProfilePage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  setSession()
  mocks.refreshMe.mockResolvedValue({})
  mocks.switchBusiness.mockResolvedValue({ activeBusinessId: 'b2', business: { id: 'b2', name: 'Hoko MICE' }, role: 'STAFF' })
})

describe('ProfilePage', () => {
  it('saves name/phone and refreshes the session', async () => {
    mocks.updateProfile.mockResolvedValue({ id: 'u1', name: 'Asha R' })
    renderProfile()
    fireEvent.change(screen.getByLabelText(/^name \*$/i), { target: { value: 'Asha R' } })
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }))
    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Asha R', phone: '9812345678' }),
    ))
    await waitFor(() => expect(mocks.refreshMe).toHaveBeenCalled())
  })

  it('requests and confirms email verification', async () => {
    mocks.requestEmailVerification.mockResolvedValue({
      alreadyVerified: false, note: 'Verification email sent.',
    })
    mocks.confirmEmailVerification.mockResolvedValue({
      verified: true, emailVerifiedAt: '2026-12-14T00:00:00+05:30',
    })
    renderProfile()
    fireEvent.click(screen.getByRole('button', { name: /send verification email/i }))
    await waitFor(() => expect(mocks.requestEmailVerification).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText(/verification token/i), { target: { value: 'tok-123' } })
    fireEvent.click(screen.getByRole('button', { name: /confirm email/i }))
    await waitFor(() => expect(mocks.confirmEmailVerification).toHaveBeenCalledWith('tok-123'))
    await waitFor(() => expect(mocks.refreshMe).toHaveBeenCalled())
  })

  it('confirms email verification using an 8-digit OTP code', async () => {
    mocks.confirmEmailVerification.mockResolvedValue({
      verified: true, emailVerifiedAt: '2026-12-14T00:00:00+05:30',
    })
    renderProfile()
    fireEvent.change(screen.getByLabelText(/8-digit otp/i), { target: { value: '4829 1037' } })
    fireEvent.click(screen.getByRole('button', { name: /confirm email/i }))
    await waitFor(() => expect(mocks.confirmEmailVerification).toHaveBeenCalledWith('48291037'))
    await waitFor(() => expect(mocks.refreshMe).toHaveBeenCalled())
  })

  it('hides verification controls when already verified', async () => {
    setSession({
      user: {
        id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: '9812345678',
        emailVerifiedAt: '2026-12-01T00:00:00+05:30', createdAt: '2026-01-15T00:00:00+05:30',
        lastLoginAt: '2026-12-14T09:00:00+05:30',
      },
    })
    renderProfile()
    expect(await screen.findByText(/^verified$/i)).toBeVisible()
    expect(screen.queryByRole('button', { name: /send verification email/i })).toBeNull()
  })

  it('switches workspace from the workspaces list', async () => {
    renderProfile()
    await screen.findByText('Hoko MICE')
    fireEvent.click(screen.getByRole('button', { name: /switch to Hoko MICE/i }))
    await waitFor(() => expect(mocks.switchBusiness).toHaveBeenCalledWith('b2'))
  })
})
