import type { TaxRulesVersion } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const taxRulesApi = {
  getTaxRules: (version?: string, options?: ApiCallOptions) =>
    request<TaxRulesVersion>(
      `/tax-rules${version ? `?version=${encodeURIComponent(version)}` : ''}`, { signal: options?.signal },
    ),
}
