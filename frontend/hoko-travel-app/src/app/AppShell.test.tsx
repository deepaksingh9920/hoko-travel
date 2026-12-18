import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'; import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getStoredToken, setStoredSession } from '@/lib/api'
import { createQueryClient } from '@/lib/session/query-client'
import { SessionProvider, useSession } from '@/lib/session/session'
import { ACCENT_STORAGE_KEY, THEME_STORAGE_KEY } from '@/lib/theme'
import { AppShell } from './AppShell'
import type { BusinessSummary } from '@/lib/types/business'
import type { UserProfile } from '@/lib/types/user'
const mocks = vi.hoisted(() => ({
  me: vi.fn(), getSubscription: vi.fn(), getDashboardSummary: vi.fn(),
  logout: vi.fn(), switchBusiness: vi.fn(), health: vi.fn(), onUnauthorized: vi.fn(),
}))
vi.mock('@/lib/api', () => {
  const store = new Map<string, string>()
  class ApiError extends Error {
    status: number
    constructor(status: number, message: string) { super(message); this.name = 'ApiError'; this.status = status }
  }
  return {
    ApiError,
    api: { me: mocks.me, getSubscription: mocks.getSubscription, getDashboardSummary: mocks.getDashboardSummary, logout: mocks.logout, switchBusiness: mocks.switchBusiness, health: mocks.health },
    getStoredToken: () => store.get('hoko_travel_token') ?? null,
    getStoredBusinessId: () => store.get('hoko_travel_business_id') ?? null,
    setStoredSession: (t: string | null, b: string | null) => { t ? store.set('hoko_travel_token', t) : store.delete('hoko_travel_token'); b ? store.set('hoko_travel_business_id', b) : store.delete('hoko_travel_business_id') },
    onUnauthorized: mocks.onUnauthorized,
  }
})
const user: UserProfile = { id: 'u1', name: 'Asha Rao', email: 'asha@hoko.in', phone: null, emailVerifiedAt: null }
const ownerBiz: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'OWNER' }
const staffBiz: BusinessSummary = { id: 'b1', name: 'Hoko Holidays', role: 'STAFF' }
const summary = { overdueInvoicesCount: 7, upcomingDeparturesWithBalanceDue: [{}, {}, {}] }
function DashboardProbe() {
  const { setNotice } = useSession()
  return (
    <>
      <p>PAGE:dashboard</p>
      <button type="button" onClick={() => setNotice('Heads up from onboarding')}>Trigger notice</button>
    </>
  )
}
function ClientsProbe() {
  const { pathname, search } = useLocation()
  return <output>{pathname}{search}</output>
}
function PageProbe({ name }: { name: string }) {
  return <p>PAGE:{name}</p>
}
interface SeedOptions {
  businesses?: BusinessSummary[]
  summary?: unknown
  writeAllowed?: boolean
  subError?: boolean
}
function renderShell(opts: SeedOptions = {}) {
  const businesses = opts.businesses ?? [ownerBiz]
  setStoredSession('tok', businesses[0]?.id ?? null)
  mocks.me.mockResolvedValue({ user, activeBusinessId: businesses[0]?.id ?? null, businesses })
  if (opts.subError) mocks.getSubscription.mockRejectedValue(new Error('boom'))
  else mocks.getSubscription.mockResolvedValue({ businessId: 'b1', writeAllowed: opts.writeAllowed ?? true, effectiveStatus: 'TRIAL' })
  mocks.getDashboardSummary.mockResolvedValue(opts.summary ?? summary)
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <QueryClientProvider client={createQueryClient()}>
        <SessionProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardProbe />} />
              <Route path="/search" element={<ClientsProbe />} />
              {['bookings', 'invoices', 'payments', 'reports', 'team', 'settings', 'subscription', 'profile'].map((name) => (
                <Route key={name} path={`/${name}`} element={<PageProbe name={name} />} />
              ))}
            </Route>
          </Routes>
        </SessionProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}
beforeEach(() => {
  setStoredSession(null, null)
  vi.resetAllMocks()
  mocks.onUnauthorized.mockImplementation(() => undefined)
  mocks.health.mockResolvedValue({ status: 'ok' })
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.accent
})
describe('AppShell', () => {
  it('renders the OWNER rail, mobile labels, and business subtitle', async () => {
    renderShell()
    const rail = await screen.findByRole('navigation', { name: 'Main navigation' })
    for (const label of [/dashboard/i, /clients/i, /bookings/i, /invoices/i, /payments/i, /reports/i, /team/i, /settings/i, /subscription/i]) {
      expect(within(rail).getByRole('link', { name: label })).toBeVisible()
    }
    const mobile = within(screen.getByRole('navigation', { name: 'Mobile navigation' }))
    for (const label of ['Dashboard', 'Clients', 'Bookings', 'Invoices', 'More']) {
      expect(mobile.getByText(label)).toBeVisible()
    }
    const subtitle = await screen.findAllByText((_, el) => el?.tagName === 'P' && (el.textContent?.includes('· Hoko Holidays') ?? false))
    expect(subtitle[0]).toBeVisible()
    expect(screen.getByText('PAGE:dashboard')).toBeVisible()
  })
  it('extends the slim rail itself on hover (wordmark, labels, profile)', async () => {
    renderShell(); const rail = await screen.findByRole('navigation', { name: 'Main navigation' })
    expect(rail.className).toContain('w-[74px]'); fireEvent.mouseEnter(rail)
    expect(rail.className).toContain('w-64'); expect(within(rail).getByText('Hoko Travel')).toBeInTheDocument()
    for (const label of ['Dashboard', 'Clients', 'Bookings', 'Invoices', 'Payments & Receipts', 'Reports']) expect(within(rail).getByText(label)).toBeInTheDocument()
    expect(within(rail).getByText(/Asha Rao/)).toBeInTheDocument(); expect(within(rail).getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })
  it('opens every destination from the mobile More sheet', async () => {
    renderShell()
    const mobile = within(await screen.findByRole('navigation', { name: 'Mobile navigation' }))
    fireEvent.click(mobile.getByRole('button', { name: /more/i }))
    expect(await screen.findByRole('link', { name: /payments & receipts/i })).toBeVisible()
    expect(screen.getByRole('link', { name: /profile/i })).toBeVisible(); expect(screen.getByRole('link', { name: /reports/i })).toBeVisible(); expect(screen.getByText('asha@hoko.in')).toBeVisible(); fireEvent.click(screen.getByRole('button', { name: /lagoon teal/i })); expect(screen.getByRole('button', { name: /log out/i })).toBeVisible()
  })
  it('hides owner routes from STAFF in rail and bottom bar', async () => {
    renderShell({ businesses: [staffBiz] })
    await screen.findByText('PAGE:dashboard')
    const rail = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(rail).queryByRole('link', { name: /team/i })).toBeNull()
    expect(within(rail).queryByRole('link', { name: /business settings/i })).toBeNull()
    expect(within(rail).queryByRole('link', { name: /subscription/i })).toBeNull()
    expect(within(rail).getByRole('link', { name: /dashboard/i })).toBeVisible()
    const mobile = screen.getByRole('navigation', { name: 'Mobile navigation' })
    expect(within(mobile).queryByRole('link', { name: /team/i })).toBeNull()
  })
  it('toggles dark mode and accent, persisting both', async () => {
    renderShell()
    fireEvent.click(await screen.findByRole('button', { name: /toggle dark mode/i }))
    await waitFor(() => expect(document.documentElement.classList.contains('dark')).toBe(true))
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'Midnight Indigo' }))
    expect(document.documentElement.dataset.accent).toBe('indigo')
    expect(localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('indigo')
  })
  it('shows queue badges from the dashboard summary', async () => {
    renderShell()
    const rail = await screen.findByRole('navigation', { name: 'Main navigation' })
    await waitFor(() => expect(within(rail).getByRole('link', { name: /invoices \(7\)/i })).toBeVisible())
    expect(within(rail).getByRole('link', { name: /bookings \(3\)/i })).toBeVisible()
  })
  it('hides badges when the queues are empty', async () => {
    renderShell({ summary: { overdueInvoicesCount: 0, upcomingDeparturesWithBalanceDue: [] } })
    await screen.findByText('PAGE:dashboard')
    await waitFor(() => expect(mocks.getDashboardSummary).toHaveBeenCalled())
    const rail = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(rail).queryByRole('link', { name: /invoices \(/i })).toBeNull()
    expect(within(rail).queryByRole('link', { name: /bookings \(/i })).toBeNull()
  })
  it('shows and dismisses the session notice banner', async () => {
    renderShell()
    fireEvent.click(await screen.findByRole('button', { name: /trigger notice/i }))
    expect(await screen.findByText('Heads up from onboarding')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /dismiss notice/i }))
    await waitFor(() => expect(screen.queryByText('Heads up from onboarding')).toBeNull())
  })
  it('shows the read-only banner with a subscription link for OWNER', async () => {
    renderShell({ writeAllowed: false })
    expect(await screen.findByText(/read-only/i)).toBeVisible()
    expect(screen.getByRole('link', { name: /view subscription/i })).toHaveAttribute('href', '/subscription')
  })
  it('shows a subscription-error banner and retries on click', async () => {
    renderShell({ subError: true })
    expect(await screen.findByText(/couldn’t load/i)).toBeVisible()
    const before = mocks.getSubscription.mock.calls.length
    fireEvent.click(screen.getByRole('button', { name: /retry/i }))
    await waitFor(() => expect(mocks.getSubscription.mock.calls.length).toBeGreaterThan(before))
  })
  it('focuses search on ⌘K and submits to universal search', async () => {
    renderShell()
    const input = await screen.findByRole('searchbox', { name: /search/i })
    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    expect(document.activeElement).toBe(input)
    fireEvent.change(input, { target: { value: 'hoko' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByText('/search?q=hoko')).toBeVisible(); expect(screen.queryByRole('search')).not.toBeNull()
  })
  it('logs out and clears the stored session', async () => {
    mocks.logout.mockResolvedValue({ loggedOut: true })
    renderShell()
    fireEvent.click(await screen.findByRole('button', { name: /log out/i }))
    await waitFor(() => expect(mocks.logout).toHaveBeenCalled())
    expect(getStoredToken()).toBeNull()
  })
})