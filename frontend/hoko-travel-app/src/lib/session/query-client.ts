import { QueryClient } from '@tanstack/react-query'

/** App-wide TanStack Query defaults (spec: identity-session Q1). */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, staleTime: 30_000 },
      mutations: { retry: false },
    },
  })
}
