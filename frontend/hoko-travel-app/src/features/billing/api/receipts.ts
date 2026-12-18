import type { PaginatedResult, Payment, ReceiptDetail } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const receiptsApi = {
  listReceipts: (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }, options?: ApiCallOptions) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    return request<PaginatedResult<Payment>>(`/receipts?${q.toString()}`, { signal: options?.signal });
  },

  getReceipt: (paymentId: string, options?: ApiCallOptions) =>
    request<ReceiptDetail>(`/receipts/${paymentId}`, { signal: options?.signal }),
}
