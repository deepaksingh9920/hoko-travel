import type { DashboardSummary } from '../types'
import { request, type ApiCallOptions } from './request'

export const operationsApi = {
  getDashboardSummary: (options?: ApiCallOptions) => request<DashboardSummary>('/dashboard/summary', { signal: options?.signal }),
}
