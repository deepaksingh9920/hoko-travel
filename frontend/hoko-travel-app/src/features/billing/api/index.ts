import { invoicesApi } from './invoices'
import { paymentsApi } from './payments'
import { receiptsApi } from './receipts'
import { taxRulesApi } from './tax-rules'

export const billingApi = {
  ...invoicesApi,
  ...paymentsApi,
  ...receiptsApi,
  ...taxRulesApi,
}
