import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  api,
  getStoredBusinessId,
  getStoredToken,
  onUnauthorized,
  setStoredSession,
} from './index'

function mockResponse(ok: boolean, status: number, payload: unknown) {
  return {
    ok,
    status,
    json: async () => payload,
  } as Response
}

function mockOk(data: unknown) {
  return mockResponse(true, 200, { success: true, data })
}

function mockError(status: number, message: unknown) {
  return mockResponse(false, status, { success: false, message })
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  localStorage.clear()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  onUnauthorized(null)
  vi.unstubAllGlobals()
})

describe('request headers + envelope', () => {
  it('sends Authorization and x-business-id when a session is stored', async () => {
    setStoredSession('tok123', 'biz1')
    fetchMock.mockResolvedValue(mockOk({ id: 'biz1' }))

    await api.getCurrentBusiness()

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const headers = init.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer tok123')
    expect(headers.get('x-business-id')).toBe('biz1')
  })

  it('omits auth headers when no session is stored', async () => {
    fetchMock.mockResolvedValue(mockOk({ status: 'ok' }))

    await api.health()

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const headers = init.headers as Headers
    expect(headers.get('Authorization')).toBeNull()
    expect(headers.get('x-business-id')).toBeNull()
  })

  it('unwraps the success envelope data', async () => {
    const page = { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }
    fetchMock.mockResolvedValue(mockOk(page))

    await expect(api.listClients()).resolves.toEqual(page)
  })

  it('maps HTTP errors to ApiError with status and joined message', async () => {
    fetchMock.mockResolvedValue(mockError(422, ['Email taken', 'Try again']))

    await expect(api.login({ email: 'a@b.in', password: 'x' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Email taken, Try again',
    })
  })

  it('preserves the original error as cause on network failure', async () => {
    const boom = new Error('socket reset')
    fetchMock.mockRejectedValue(boom)

    const err = await api.health().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(0)
    expect((err as { cause?: unknown }).cause).toBe(boom)
  })
})

describe('cancellation', () => {
  it('forwards the caller AbortSignal to fetch', async () => {
    const controller = new AbortController()
    fetchMock.mockImplementation((_url: string, init: RequestInit) =>
      init.signal?.aborted
        ? Promise.reject(new DOMException('aborted', 'AbortError'))
        : Promise.resolve(mockOk({ items: [], meta: {} })),
    )
    controller.abort()

    await expect(
      (api.listBookings as (p: object, o?: { signal?: AbortSignal }) => Promise<unknown>)(
        { page: 1 },
        { signal: controller.signal },
      ),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('401 handling', () => {
  it('notifies the unauthorized listener once on 401 with a token', async () => {
    setStoredSession('tok', 'biz')
    const listener = vi.fn()
    onUnauthorized(listener)
    fetchMock.mockResolvedValue(mockError(401, 'expired'))

    await expect(api.getClient('c1')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith('expired')
  })

  it('suppresses the listener for skip-Unauthorized calls (me)', async () => {
    setStoredSession('tok', 'biz')
    const listener = vi.fn()
    onUnauthorized(listener)
    fetchMock.mockResolvedValue(mockError(401, 'expired'))

    await expect(api.me()).rejects.toMatchObject({ status: 401 })
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('session storage', () => {
  it('round-trips token and business id, and clears on null', () => {
    setStoredSession('t1', 'b1')
    expect(getStoredToken()).toBe('t1')
    expect(getStoredBusinessId()).toBe('b1')

    setStoredSession(null, null)
    expect(getStoredToken()).toBeNull()
    expect(getStoredBusinessId()).toBeNull()
  })
})

describe('domain URL/method spot-checks', () => {
  it('login POSTs credentials to /auth/login', async () => {
    fetchMock.mockResolvedValue(mockOk({ token: 't' }))

    await api.login({ email: 'a@b.in', password: 'secret123' })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/auth/login')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ email: 'a@b.in', password: 'secret123' })
  })

  it('createInvoice POSTs to the nested booking path', async () => {
    fetchMock.mockResolvedValue(mockOk({ id: 'inv1' }))

    await api.createInvoice('bk1', {
      docType: 'PROFORMA',
      lines: [{ description: 'Tour fee', quantity: 1, rate: 100, gstTreatment: 'TAXABLE', gstRate: 1800 }],
    })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/bookings/bk1/invoices')
    expect(init.method).toBe('POST')
  })

  it('voidPayment POSTs to /payments/:id/void', async () => {
    fetchMock.mockResolvedValue(mockOk({ payment: { id: 'p1' } }))

    await api.voidPayment('p1', 'duplicate')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/payments/p1/void')
    expect(init.method).toBe('POST')
  })
})
