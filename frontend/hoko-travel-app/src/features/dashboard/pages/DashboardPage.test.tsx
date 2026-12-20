import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockSeriesAmountsPaise, mockViewCore } from '@/features/dashboard/data/mock'
import type { DashboardView } from '@/features/dashboard/data/types'
import { DashboardPage } from './DashboardPage'

const mocks = vi.hoisted(() => ({ getDashboardView: vi.fn(), useSession: vi.fn() }))

vi.mock('@/features/dashboard/data/data', () => ({ getDashboardView: mocks.getDashboardView }))
vi.mock('@/lib/session/session', () => ({ useSession: mocks.useSession }))

const fixtureView: DashboardView = {
  ...mockViewCore,
  series: mockSeriesAmountsPaise.map((amountPaise, i) => ({
    label: `Day ${i + 1}`,
    amountPaise,
    ...(i === mockSeriesAmountsPaise.length - 1 ? { isToday: true } : {}),
  })),
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <DashboardPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.useSession.mockReturnValue({ activeBusiness: { id: 'b1', name: 'Hoko Holidays' } })
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('DashboardPage', () => {
  it('does not show create actions or fetch business data before setup', () => {
    mocks.useSession.mockReturnValue({ activeBusiness: null })
    renderDashboard()
    expect(screen.getByText(/travel workspace is ready to set up/i)).toBeVisible()
    expect(screen.queryByRole('link', { name: /new booking/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /new invoice/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /record payment/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /new client/i })).toBeNull()
    expect(mocks.getDashboardView).not.toHaveBeenCalled()
  })

  it('shows a skeleton while pending', async () => {
    mocks.getDashboardView.mockImplementation(() => new Promise(() => undefined))
    const { container } = renderDashboard()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.queryByText('₹4,82,300')).toBeNull()
  })

  it('renders all sections from the view', async () => {
    mocks.getDashboardView.mockResolvedValue(fixtureView)
    renderDashboard()
    expect(await screen.findByText('₹4,82,300')).toBeVisible()
    expect(screen.getByText('₹2,71,500')).toBeVisible()
    expect(screen.getByText('₹18,250')).toBeVisible()
    expect(screen.getByText('2 trips')).toBeVisible()
    expect(screen.getByText(/7 overdue/i)).toBeVisible()
    expect(screen.getByText('Rohan Mehta')).toBeVisible()
    expect(screen.getByText('BOM → SIN')).toBeVisible()
    expect(screen.getAllByText(/₹54,900/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/₹0/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/visa in progress/i)[0]).toBeVisible()
    expect(screen.getByText('₹1,84,200')).toBeVisible()
    expect(screen.getByText('₹2,15,750')).toBeVisible()
    const bars = await screen.findByRole('img', { name: /14 days/i })
    expect(bars.children).toHaveLength(14)
    expect(screen.getByText('Passport expires in 45 days')).toBeVisible()
    expect(screen.getByText('Payment received')).toBeVisible()
    expect(screen.getByRole('link', { name: /new booking/i })).toHaveAttribute('href', '/bookings?new=1')
    expect(screen.getByRole('link', { name: /new invoice/i })).toHaveAttribute('href', '/invoices?new=1')
    expect(screen.getByRole('link', { name: /record payment/i })).toHaveAttribute('href', '/payments?new=1')
    expect(screen.getByRole('link', { name: /new client/i })).toHaveAttribute('href', '/clients?new=1')
  })

  it('renders panels as shadcn cards with badge statuses and a KPI heading', async () => {
    mocks.getDashboardView.mockResolvedValue(fixtureView)
    const { container } = renderDashboard()
    expect(await screen.findByText('₹4,82,300')).toBeVisible()
    expect(screen.getByRole('heading', { name: /today at a glance/i })).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(8)
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull()
  })

  it('puts Collect now before Departures (money-first priority)', async () => {
    mocks.getDashboardView.mockResolvedValue(fixtureView)
    renderDashboard()
    const collect = await screen.findByRole('heading', { name: /collect now/i })
    const departures = screen.getByRole('heading', { name: /departures & readiness/i })
    expect(collect.compareDocumentPosition(departures) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('places Outstanding by age in the left column (between Departures and Activity)', async () => {
    mocks.getDashboardView.mockResolvedValue(fixtureView)
    renderDashboard()
    const aging = await screen.findByRole('heading', { name: /outstanding by age/i })
    const departures = screen.getByRole('heading', { name: /departures & readiness/i })
    const activity = screen.getByRole('heading', { name: /recent activity/i })
    expect(departures.compareDocumentPosition(aging) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(aging.compareDocumentPosition(activity) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows composed empty states', async () => {
    mocks.getDashboardView.mockResolvedValue({
      ...fixtureView,
      kpis: { ...fixtureView.kpis, overdueCount: 0 },
      departures: [],
      collect: [],
      activity: [],
      radar: [fixtureView.radar[2]],
    })
    renderDashboard()
    expect(await screen.findByText(/no upcoming departures/i)).toBeVisible()
    expect(screen.getByText(/no overdue/i)).toBeVisible()
    expect(screen.getByText(/next up:/i)).toBeVisible()
    expect(screen.queryByText(/0 overdue/i)).toBeNull()
    expect(screen.getByText(/no recent activity/i)).toBeVisible()
  })

  it('shows an error and retries to success', async () => {
    mocks.getDashboardView.mockRejectedValueOnce(new Error('boom'))
    renderDashboard()
    expect(await screen.findByText(/couldn’t load the counter/i)).toBeVisible()
    mocks.getDashboardView.mockResolvedValue(fixtureView)
    fireEvent.click(screen.getByRole('button', { name: /retry/i }))
    await waitFor(() => expect(mocks.getDashboardView).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('₹4,82,300')).toBeVisible()
  })
})
