import type { GstTreatment, Invoice, InvoiceDocType, PaginatedResult } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const invoicesApi = {
  listInvoices: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    docType?: InvoiceDocType;
    bookingId?: string;
    clientId?: string;
    sortOrder?: 'asc' | 'desc';
  }, options?: ApiCallOptions) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.docType) q.set('docType', params.docType);
    if (params?.bookingId) q.set('bookingId', params.bookingId);
    if (params?.clientId) q.set('clientId', params.clientId);
    if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
    return request<PaginatedResult<Invoice>>(`/invoices?${q.toString()}`, { signal: options?.signal });
  },

  getInvoice: (id: string, options?: ApiCallOptions) => request<Invoice>(`/invoices/${id}`, { signal: options?.signal }),

  createInvoice: (
    bookingId: string,
    body: {
      docType: InvoiceDocType;
      invoiceDate?: string;
      dueDate?: string;
      placeOfSupply?: string;
      notes?: string;
      tcsRateBps?: number;
      tcsBaseMode?: 'TAXABLE_PLUS_PASS_THROUGH' | 'TAXABLE_ONLY' | 'GROSS_TOTAL';
      idempotencyKey?: string;
      lines: Array<{
        serviceId?: string;
        position?: number;
        description: string;
        hsnSac?: string;
        quantity: number;
        rate: number;
        discount?: number;
        gstTreatment: GstTreatment;
        gstRate: number;
      }>;
      paymentSchedules?: Array<{
        label: string;
        dueDate: string;
        amount: number;
      }>;
    }, options?: ApiCallOptions,
  ) =>
    request<Invoice>(`/bookings/${bookingId}/invoices`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  convertInvoice: (id: string, invoiceDate?: string, options?: ApiCallOptions) =>
    request<Invoice>(`/invoices/${id}/convert`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(invoiceDate ? { invoiceDate } : {}),
    }),

  cancelInvoice: (id: string, options?: ApiCallOptions) =>
    request<Invoice>(`/invoices/${id}/cancel`, { signal: options?.signal,
      method: 'POST',
    }),

}
