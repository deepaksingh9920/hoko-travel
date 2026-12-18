import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BusinessSettingsPage } from './BusinessSettingsPage'

const mocks = vi.hoisted(() => ({
  getCurrentBusiness: vi.fn(), updateCurrentBusiness: vi.fn(), refreshMe: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    getCurrentBusiness: mocks.getCurrentBusiness,
    updateCurrentBusiness: mocks.updateCurrentBusiness,
  },
}))

vi.mock('@/lib/session/session', () => ({
  useSession: () => ({ refreshMe: mocks.refreshMe }),
}))

const BUSINESS = {
  id: 'b1', name: 'Mehta Holidays Pvt Ltd', gstin: '27AABCU9603R1ZM', stateCode: '27',
  address: 'Bandra West, Mumbai', phone: '9812345678', email: 'hello@mehta.in',
  logo: null, upiId: 'mehta@okhdfc', bankName: 'HDFC', bankAccountNo: '123456789012',
  invoicePrefix: 'INV', proformaPrefix: 'PI', receiptPrefix: 'RCP',
  terms: 'Payment due as per schedule.', defaultDueDays: 7, roundOff: true,
  country: 'IN', currency: 'INR', locale: 'en-IN', timezone: 'Asia/Kolkata', subscription: null,
}

function renderSettings() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <BusinessSettingsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getCurrentBusiness.mockResolvedValue(BUSINESS)
  mocks.updateCurrentBusiness.mockResolvedValue({ ...BUSINESS })
  mocks.refreshMe.mockResolvedValue({})
})

describe('BusinessSettingsPage', () => {
  it('prefills the form from the current business', async () => {
    renderSettings()
    expect(await screen.findByDisplayValue('Mehta Holidays Pvt Ltd')).toBeVisible()
    expect(screen.getByLabelText(/gstin/i)).toHaveValue('27AABCU9603R1ZM')
    expect(screen.getByLabelText(/invoice prefix/i)).toHaveValue('INV')
  })

  it('saves with GSTIN uppercased and refreshes the session', async () => {
    renderSettings()
    await screen.findByDisplayValue('Mehta Holidays Pvt Ltd')
    fireEvent.change(screen.getByLabelText(/gstin/i), { target: { value: '27aaabc1234f1z5' } })
    fireEvent.click(screen.getByRole('button', { name: /save settings/i }))
    await waitFor(() => expect(mocks.updateCurrentBusiness).toHaveBeenCalled())
    const payload = mocks.updateCurrentBusiness.mock.calls[0][0] as Record<string, unknown>
    expect(payload).toMatchObject({ name: 'Mehta Holidays Pvt Ltd', gstin: '27AAABC1234F1Z5', stateCode: '27' })
    await waitFor(() => expect(mocks.refreshMe).toHaveBeenCalled())
  })

  it('blocks save when the business name is blank', async () => {
    renderSettings()
    await screen.findByDisplayValue('Mehta Holidays Pvt Ltd')
    fireEvent.change(screen.getByLabelText(/business name/i), { target: { value: '  ' } })
    fireEvent.click(screen.getByRole('button', { name: /save settings/i }))
    expect(await screen.findByText(/enter the business name/i)).toBeVisible()
    expect(mocks.updateCurrentBusiness).not.toHaveBeenCalled()
  })
})
