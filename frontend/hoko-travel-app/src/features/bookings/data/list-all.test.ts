import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllBookings } from './list-all'

const mocks = vi.hoisted(() => ({ listBookings: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { listBookings: mocks.listBookings },
}))

function page(items: string[], pageNum: number, totalPages: number) {
  return {
    items: items.map((id) => ({ id })),
    meta: { page: pageNum, limit: 100, total: items.length, totalPages },
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('fetchAllBookings', () => {
  it('walks all pages and concatenates in order', async () => {
    mocks.listBookings
      .mockResolvedValueOnce(page(['b1'], 1, 3))
      .mockResolvedValueOnce(page(['b2'], 2, 3))
      .mockResolvedValueOnce(page(['b3'], 3, 3))

    const result = await fetchAllBookings()
    expect(result.bookings.map((b) => b.id)).toEqual(['b1', 'b2', 'b3'])
    expect(result.truncated).toBe(false)
    expect(mocks.listBookings).toHaveBeenCalledTimes(3)
    expect(mocks.listBookings.mock.calls[0][0]).toMatchObject({ page: 1, limit: 100 })
    expect(mocks.listBookings.mock.calls[2][0]).toMatchObject({ page: 3 })
  })

  it('keeps past, future and undated bookings (the register shows every trip)', async () => {
    mocks.listBookings.mockResolvedValue({
      items: [
        { id: 'future', travelStart: '2999-01-01T00:00:00+05:30' },
        { id: 'undated', travelStart: null },
        { id: 'past', travelStart: '2000-01-01T00:00:00+05:30' },
      ],
      meta: { page: 1, limit: 100, total: 3, totalPages: 1 },
    })
    const result = await fetchAllBookings()
    expect(result.bookings.map((b) => b.id)).toEqual(['future', 'undated', 'past'])
    expect(mocks.listBookings.mock.calls[0][0]).not.toHaveProperty('upcoming')
  })

  it('forwards params and the abort signal', async () => {
    mocks.listBookings.mockResolvedValue(page([], 1, 1))
    const controller = new AbortController()
    await fetchAllBookings({ clientId: 'c1' }, controller.signal)
    expect(mocks.listBookings.mock.calls[0][0]).toMatchObject({ clientId: 'c1' })
    expect(mocks.listBookings.mock.calls[0][1]).toEqual({ signal: controller.signal })
  })

  it('stops at 10 pages and reports truncation', async () => {
    mocks.listBookings.mockImplementation((_params: { page: number }) =>
      Promise.resolve(page(['bx'], _params.page, 12)),
    )
    const result = await fetchAllBookings()
    expect(mocks.listBookings).toHaveBeenCalledTimes(10)
    expect(result.bookings).toHaveLength(10)
    expect(result.truncated).toBe(true)
  })
})
