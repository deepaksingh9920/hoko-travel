import type { PurchaseItem, SubscriptionSummary } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const subscriptionApi = {
  getSubscription: (options?: ApiCallOptions) => request<SubscriptionSummary>('/subscriptions/current', { signal: options?.signal }),

  listPurchases: (options?: ApiCallOptions) => request<PurchaseItem[]>('/subscriptions/purchases', { signal: options?.signal }),
}
