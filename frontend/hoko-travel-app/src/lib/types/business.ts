import type { MembershipRole, SubscriptionStatus } from './common'

export interface BusinessSummary {
  id: string;
  name: string;
  gstin?: string | null;
  stateCode?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  currency?: string;
  role: MembershipRole;
  subscriptionStatus?: SubscriptionStatus | null;
}

export interface BusinessDetails {
  id: string;
  name: string;
  gstin: string | null;
  stateCode: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo: string | null;
  /** Scan-to-pay QR image shown on invoices (agency configured). */
  qrCodeUrl?: string | null;
  upiId: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  bankIfsc: string | null;
  invoicePrefix: string;
  proformaPrefix: string;
  receiptPrefix: string;
  terms: string | null;
  defaultDueDays: number;
  roundOff: boolean;
  country: string;
  currency: string;
  locale: string;
  timezone: string;
  financialYearStartMonth: number;
  subscription?: SubscriptionRecord | null;
}

export interface SubscriptionRecord {
  businessId: string;
  status: SubscriptionStatus;
  trialStartedAt: string;
  trialEndsAt: string;
  licencePaidAt: string | null;
  cloudPlanUntil: string | null;
  planCode: string | null;
}

export interface SubscriptionSummary {
  businessId: string;
  storedStatus: SubscriptionStatus;
  effectiveStatus: SubscriptionStatus;
  writeAllowed: boolean;
  trialStartedAt: string;
  trialEndsAt: string;
  trialDaysRemaining: number;
  licencePaidAt: string | null;
  cloudPlanUntil: string | null;
  planCode: string | null;
  plansCatalog: Array<{
    code: string;
    name: string;
    pricePaise: number;
    billingCycleMonths: number;
    features: string[];
  }>;
}

export interface PurchaseItem {
  id: string;
  kind: 'LICENCE' | 'CLOUD_PLAN' | 'RENEWAL';
  amount: number;
  gst: number;
  ourInvoiceNumber: string | null;
  paidAt: string | null;
  createdAt: string;
}
