import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SubscriptionPage } from './SubscriptionPage'

const mocks = vi.hoisted(() => ({ getSubscription: vi.fn(), listPurchases: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { getSubscription: mocks.getSubscription, listPurchases: mocks.listPurchases },
}))

function renderSubscription() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <SubscriptionPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSubscription.mockResolvedValue({
    businessId: 'b1', storedStatus: 'TRIALING', effectiveStatus: 'TRIALING',
    writeAllowed: true, trialStartedAt: '2026-12-01T00:00:00+05:30',
    trialEndsAt: '2026-12-15T00:00:00+05:30', trialDaysRemaining: 9,
    licencePaidAt: null, cloudPlanUntil: null, planCode: null,
    plansCatalog: [
      { code: 'STARTER', pricePaise: 499900, billingCycleMonths: 12, features: ['Up to 3 seats', 'Unlimited invoices'] },
      { code: 'PRO', pricePaise: 999900, billingCycleMonths: 12, features: ['Unlimited seats', 'Reports & exports'] },
    ],
  })
  mocks.listPurchases.mockResolvedValue([
    {
      id: 'p1', kind: 'LICENCE', amount: 499900, gst: 89982,
      ourInvoiceNumber: 'HOKO/2026/001', paidAt: '2026-12-01',
    },
  ])
})

describe('SubscriptionPage', () => {
  it('renders trial status, plan catalog, and purchase history', async () => {
    renderSubscription()
    expect((await screen.findAllByText(/trial/i)).length).toBeGreaterThan(0)
    expect(screen.getByText(/9 days remaining/i)).toBeVisible()
    expect(screen.getByText('Starter')).toBeVisible()
    expect(screen.getByText('₹4,999')).toBeVisible()
    expect(screen.getByText('Pro')).toBeVisible()
    expect(screen.getByText('HOKO/2026/001')).toBeVisible()
    expect(screen.getByText('₹5,899')).toBeVisible()
    expect(screen.getByText(/renewals are activated by hoko/i)).toBeVisible()
  })

  it('shows an empty purchase history', async () => {
    mocks.listPurchases.mockResolvedValue([])
    renderSubscription()
    expect(await screen.findByText(/no purchases yet/i)).toBeVisible()
  })
})
