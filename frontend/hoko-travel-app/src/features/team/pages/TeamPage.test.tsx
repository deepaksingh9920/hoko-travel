import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamPage } from './TeamPage'
import { ApiError } from '@/lib/api'

const mocks = vi.hoisted(() => ({
  listMembers: vi.fn(), inviteMember: vi.fn(), updateMemberRole: vi.fn(), removeMember: vi.fn(),
}))

vi.mock('@/lib/api', () => {
  class ApiError extends Error {
    status = 400
    constructor(status: number, message: string) { super(message); this.name = 'ApiError'; this.status = status }
  }
  return {
    ApiError,
    api: {
      listMembers: mocks.listMembers, inviteMember: mocks.inviteMember,
      updateMemberRole: mocks.updateMemberRole, removeMember: mocks.removeMember,
    },
  }
})

vi.mock('@/lib/session/session', () => ({
  useSession: () => ({
    user: { id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null },
  }),
}))

const member = (id: string, userId: string, name: string, role: string) => ({
  id,
  role,
  createdAt: '2026-01-15T00:00:00+05:30',
  user: {
    id: userId, name, email: `${userId}@example.in`, phone: '9812345678', emailVerifiedAt: null,
  },
})

const MEMBERS = [
  member('m1', 'u1', 'Asha Rao', 'OWNER'),
  member('m2', 'u2', 'Sana Sheikh', 'STAFF'),
]

function renderTeam() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <TeamPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.listMembers.mockResolvedValue(MEMBERS)
})

describe('TeamPage', () => {
  it('renders members, marks self, and protects the self row', async () => {
    renderTeam()
    expect(await screen.findByText('Sana Sheikh')).toBeVisible()
    expect(screen.getByText(/you/i)).toBeVisible()
    expect(screen.getByLabelText(/role for Asha Rao/i)).toBeDisabled()
    expect(screen.queryByRole('button', { name: /remove Asha Rao/i })).toBeNull()
    expect(screen.getByLabelText(/role for Sana Sheikh/i)).not.toBeDisabled()
  })

  it('invites a member with STAFF as default role', async () => {
    mocks.inviteMember.mockResolvedValue({ id: 'm3' })
    renderTeam()
    await screen.findByText('Sana Sheikh')
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'new@example.in' } })
    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'New Person' } })
    fireEvent.click(screen.getByRole('button', { name: /send invite/i }))
    await waitFor(() => expect(mocks.inviteMember).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.in', name: 'New Person', role: 'STAFF' }),
    ))
  })

  it('shows why an invite failed and when a name is required', async () => {
    mocks.inviteMember.mockRejectedValue(
      new ApiError(400, 'User does not exist yet. Provide "name" to create an invited user account.'),
    )
    renderTeam()
    await screen.findByText('Sana Sheikh')
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'chirag@wixem.in' } })
    fireEvent.click(screen.getByRole('button', { name: /send invite/i }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/does not exist yet/i)
    expect(screen.getByText(/don’t have a Hoko account yet/i)).toBeVisible()
  })

  it('changes another member role', async () => {
    mocks.updateMemberRole.mockResolvedValue({ id: 'm2' })
    renderTeam()
    await screen.findByText('Sana Sheikh')
    const user = userEvent.setup()
    await user.click(screen.getByRole('combobox', { name: /role for Sana Sheikh/i }))
    await user.click(await screen.findByRole('option', { name: /owner/i }))
    await waitFor(() => expect(mocks.updateMemberRole).toHaveBeenCalledWith('m2', 'OWNER'))
  })

  it('removes a member only after confirm', async () => {
    mocks.removeMember.mockResolvedValue({ deleted: true, id: 'm2' })
    renderTeam()
    await screen.findByText('Sana Sheikh')
    fireEvent.click(screen.getByRole('button', { name: /remove Sana Sheikh/i }))
    expect(await screen.findByText(/remove Sana Sheikh\?/i)).toBeVisible()
    expect(mocks.removeMember).not.toHaveBeenCalled()
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove member' }))
    await waitFor(() => expect(mocks.removeMember).toHaveBeenCalledWith('m2'))
  })
})
