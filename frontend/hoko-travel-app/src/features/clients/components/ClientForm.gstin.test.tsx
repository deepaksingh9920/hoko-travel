import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { ClientForm } from './ClientForm'

vi.mock('@/lib/api', () => ({
  api: { createClient: vi.fn(), updateClient: vi.fn() },
  ApiError: class ApiError extends Error { status = 400; constructor(status: number, m: string) { super(m); this.status = status } },
}))

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><ClientForm /></QueryClientProvider>)
}

describe('ClientForm GSTIN/state mismatch (review fix)', () => {
  it('warns when GSTIN state code does not match selected state', async () => {
    renderForm()
    fireEvent.change(screen.getByLabelText(/name \*/i), { target: { value: 'Acme' } })
    fireEvent.click(screen.getByLabelText(/gst-registered business/i))
    fireEvent.change(screen.getByLabelText(/gstin/i), { target: { value: '29AABCU9603R1ZV' } })
    // select state 27 (Maharashtra) which mismatches GSTIN starting 29 (Karnataka)
    fireEvent.click(screen.getByRole('combobox', { name: /state/i }))
    fireEvent.click(await screen.findByRole('option', { name: /27/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/GSTIN starts with 29/i)
    expect(screen.getByRole('alert')).toHaveTextContent(/State is 27/i)
  })
})
