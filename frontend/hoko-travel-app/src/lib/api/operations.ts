import type { AuditLogItem, DashboardSummary, PaginatedResult } from '../types'
import { request, type ApiCallOptions } from './request'

export const operationsApi = {
  getDashboardSummary: (options?: ApiCallOptions) => request<DashboardSummary>('/dashboard/summary', { signal: options?.signal }),

  listAuditLogs: (
    params?: { page?: number; limit?: number; entity?: string; action?: string },
    options?: ApiCallOptions,
  ) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 50));
    if (params?.entity) q.set('entity', params.entity);
    if (params?.action) q.set('action', params.action);
    return request<PaginatedResult<AuditLogItem>>(`/audit-logs?${q.toString()}`, { signal: options?.signal });
  },
}
