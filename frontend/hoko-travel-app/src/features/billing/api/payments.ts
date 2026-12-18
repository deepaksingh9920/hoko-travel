import type { Payment, PaymentMode } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const paymentsApi = {
  recordPayment: (
    invoiceId: string,
    body: {
      amount: number;
      mode: PaymentMode;
      paymentDate?: string;
      reference?: string;
      note?: string;
      idempotencyKey?: string;
    }, options?: ApiCallOptions,
  ) =>
    request<{ payment: Payment }>(`/invoices/${invoiceId}/payments`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  voidPayment: (paymentId: string, reason?: string, options?: ApiCallOptions) =>
    request<{ payment: Payment }>(`/payments/${paymentId}/void`, { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    }),
}
