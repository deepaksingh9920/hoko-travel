import type { PaginatedResult } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'
import type { Client } from '@/features/clients/types'

export const clientsApi = {
  listClients: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    sortOrder?: 'asc' | 'desc';
  }, options?: ApiCallOptions) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
    return request<PaginatedResult<Client>>(`/clients?${q.toString()}`, { signal: options?.signal });
  },

  getClient: (id: string, options?: ApiCallOptions) => request<Client>(`/clients/${id}`, { signal: options?.signal }),

  createClient: (body: {
    name: string;
    phone?: string;
    email?: string;
    gstin?: string;
    stateCode?: string;
    address?: string;
  }, options?: ApiCallOptions) =>
    request<Client>('/clients', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateClient: (id: string, body: Record<string, unknown>, options?: ApiCallOptions) =>
    request<Client>(`/clients/${id}`, { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteClient: (id: string, options?: ApiCallOptions) =>
    request<{ deleted: boolean; id: string }>(`/clients/${id}`, { signal: options?.signal,
      method: 'DELETE',
    }),
}
