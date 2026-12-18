import { describe, expect, it } from 'vitest'
import { queryKeys } from './query-keys'

describe('queryKeys', () => {
  it('produces stable keys for the same params', () => {
    expect(queryKeys.clients.list({ page: 1, search: 'a' })).toEqual(
      queryKeys.clients.list({ page: 1, search: 'a' }),
    )
    expect(queryKeys.invoices.list()).toEqual(['invoices', 'list', {}])
  })

  it('produces different keys for different params and ids', () => {
    expect(queryKeys.clients.list({ page: 1 })).not.toEqual(queryKeys.clients.list({ page: 2 }))
    expect(queryKeys.bookings.detail('b1')).not.toEqual(queryKeys.bookings.detail('b2'))
    expect(queryKeys.taxRules()).not.toEqual(queryKeys.taxRules('2026-01'))
  })

  it('prefixes list/detail keys under the domain all key for invalidation', () => {
    expect(queryKeys.bookings.list().slice(0, 1)).toEqual([...queryKeys.bookings.all])
    expect(queryKeys.invoices.detail('i1').slice(0, 1)).toEqual([...queryKeys.invoices.all])
    expect(queryKeys.receipts.detail('p1').slice(0, 2)).toEqual(['receipts', 'detail'])
  })

  it('defaults business-scoped keys to current when no business id given', () => {
    expect(queryKeys.businesses.members()).toContain('current')
    expect(queryKeys.subscription.current()).toContain('current')
    expect(queryKeys.taxRules()).toEqual(['tax-rules', null])
  })
})
