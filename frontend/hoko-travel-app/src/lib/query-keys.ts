/**
 * Query-key factories for the api-client contract.
 * Consumers: `queryKey: queryKeys.clients.list(params)` in useQuery calls;
 * mutations invalidate with `queryKeys.clients.all` (prefix match).
 */
export const queryKeys = {
  me: ['me'] as const,
  profile: ['profile'] as const,
  businesses: {
    all: ['businesses'] as const,
    current: ['businesses', 'current'] as const,
    members: (businessId?: string) =>
      ['businesses', businessId ?? 'current', 'members'] as const,
  },
  subscription: {
    current: (businessId?: string) =>
      ['subscription', businessId ?? 'current', 'current'] as const,
    purchases: (businessId?: string) =>
      ['subscription', businessId ?? 'current', 'purchases'] as const,
  },
  dashboard: ['dashboard', 'summary'] as const,
  dashboardView: ['dashboard', 'view'] as const,
  clients: {
    all: ['clients'] as const,
    list: (params?: object) => ['clients', 'list', params ?? {}] as const,
    detail: (id: string) => ['clients', 'detail', id] as const,
  },
  bookings: {
    all: ['bookings'] as const,
    list: (params?: object) => ['bookings', 'list', params ?? {}] as const,
    detail: (id: string) => ['bookings', 'detail', id] as const,
  },
  invoices: {
    all: ['invoices'] as const,
    list: (params?: object) => ['invoices', 'list', params ?? {}] as const,
    detail: (id: string) => ['invoices', 'detail', id] as const,
    payments: (invoiceId: string) =>
      ['invoices', 'detail', invoiceId, 'payments'] as const,
  },
  receipts: {
    all: ['receipts'] as const,
    list: (params?: object) => ['receipts', 'list', params ?? {}] as const,
    detail: (paymentId: string) => ['receipts', 'detail', paymentId] as const,
  },
  taxRules: (version?: string) => ['tax-rules', version ?? null] as const,
  audit: {
    all: ['audit'] as const,
    list: (params?: object) => ['audit', 'list', params ?? {}] as const,
  },
  search: (q: string) => ['search', q] as const,
} as const
