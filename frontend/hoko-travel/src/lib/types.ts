export type MembershipRole = 'OWNER' | 'STAFF';
export type SubscriptionStatus =
  | 'TRIALING'
  | 'TRIAL_EXPIRED'
  | 'ACTIVE'
  | 'GRACE'
  | 'READ_ONLY';

export type PaxType =
  | 'ADULT'
  | 'CHILD_WITH_BED'
  | 'CHILD_WITHOUT_BED'
  | 'INFANT';

export type ServiceType = 'FLIGHT' | 'VISA' | 'PASSPORT' | 'HOTEL' | 'PACKAGE';
export type ServiceScope = 'DOMESTIC' | 'INTERNATIONAL';
export type InvoiceDocType = 'PROFORMA' | 'TAX_INVOICE';
export type GstTreatment = 'TAXABLE' | 'PASS_THROUGH';
export type PaymentMode = 'CASH' | 'UPI' | 'BANK' | 'CHEQUE' | 'CARD' | 'OTHER';
export type DerivedPaymentStatus =
  | 'PAID'
  | 'PARTIAL'
  | 'OVERDUE_PARTIAL'
  | 'OVERDUE'
  | 'UNPAID';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  emailVerifiedAt: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface BusinessSummary {
  id: string;
  name: string;
  gstin?: string | null;
  stateCode?: string | null;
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

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserProfile;
  activeBusinessId: string | null;
  businesses: BusinessSummary[];
  emailVerification?: {
    required: boolean;
    deliveryMode: string;
    note: string;
    devVerificationToken?: string;
  };
}

export interface Client {
  id: string;
  businessId: string;
  name: string;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  stateCode: string | null;
  address: string | null;
  createdAt: string;
  updatedAt?: string;
  bookings?: Booking[];
}

export interface Traveller {
  id: string;
  businessId?: string;
  bookingId: string;
  name: string;
  paxType: PaxType;
  dateOfBirth: string | null;
  passportNo: string | null;
  passportExpiry: string | null;
  createdAt?: string;
}

export interface BookingServiceItem {
  id: string;
  bookingId: string;
  serviceType: ServiceType;
  scope: ServiceScope;
  description: string;
  details: Record<string, unknown>;
  position: number;
  createdAt?: string;
}

export interface Booking {
  id: string;
  businessId?: string;
  clientId: string;
  title: string;
  destination: string | null;
  travelStart: string | null;
  travelEnd: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt?: string;
  client?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    gstin?: string | null;
    stateCode?: string | null;
    address?: string | null;
  };
  travellers?: Traveller[];
  services?: BookingServiceItem[];
  invoices?: Invoice[];
  _count?: {
    travellers: number;
    services: number;
    invoices: number;
  };
}

export interface InvoiceLine {
  id: string;
  serviceId: string | null;
  position: number;
  description: string;
  hsnSac: string | null;
  quantity: number;
  rate: number;
  discount: number;
  gstTreatment: GstTreatment;
  gstRate: number;
  taxableValue: number;
  taxAmount: number;
}

export interface PaymentScheduleRow {
  id: string;
  invoiceId: string;
  label: string;
  dueDate: string;
  amount: number;
}

export interface Payment {
  id: string;
  businessId?: string;
  invoiceId: string;
  paymentDate: string;
  amount: number;
  mode: PaymentMode;
  currency: string;
  reference: string | null;
  note: string | null;
  receiptNumber: string;
  voidedAt: string | null;
  createdAt?: string;
  invoice?: {
    id: string;
    number: string;
    docType?: InvoiceDocType;
    total?: number;
    client?: { id: string; name: string; phone?: string | null };
  };
}

export interface Invoice {
  id: string;
  bookingId: string;
  clientId: string;
  docType: InvoiceDocType;
  number: string;
  proformaNumber: string | null;
  convertedAt: string | null;
  cancelledAt: string | null;
  invoiceDate: string;
  dueDate: string;
  placeOfSupply: string | null;
  currency: string;
  subtotal: number;
  passThroughTotal: number;
  discountTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcs: number;
  roundOff: number;
  total: number;
  notes: string | null;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: DerivedPaymentStatus | null;
  nextDueDate: string | null;
  client?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    gstin?: string | null;
    stateCode?: string | null;
    address?: string | null;
  };
  booking?: {
    id: string;
    title: string;
    destination?: string | null;
    travelStart?: string | null;
  };
  lines?: InvoiceLine[];
  paymentSchedules?: PaymentScheduleRow[];
  payments?: Payment[];
}

export interface ReceiptDetail {
  receiptNumber: string;
  paymentDate: string;
  amount: number;
  currency: string;
  mode: PaymentMode;
  reference: string | null;
  note: string | null;
  voidedAt: string | null;
  business: {
    id: string;
    name: string;
    gstin: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    upiId: string | null;
  };
  invoice: {
    id: string;
    number: string;
    docType: InvoiceDocType;
    invoiceDate: string;
    total: number;
    currency: string;
    client: {
      id: string;
      name: string;
      phone: string | null;
      email: string | null;
      address: string | null;
      gstin: string | null;
    };
    booking: {
      id: string;
      title: string;
      destination: string | null;
    };
  };
}

export interface PaginatedResult<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardSummary {
  currency: string;
  totalOutstandingAmount: number;
  amountReceivedThisMonth: number;
  overdueInvoicesCount: number;
  overdueInvoices: Array<{
    id: string;
    number: string;
    docType: InvoiceDocType;
    client: { id: string; name: string; phone: string | null };
    booking: { id: string; title: string; travelStart: string | null };
    total: number;
    paidAmount: number;
    outstandingAmount: number;
    paymentStatus: DerivedPaymentStatus;
    nextDueDate: string | null;
  }>;
  upcomingDepartures: Array<{
    id: string;
    title: string;
    destination: string | null;
    travelStart: string | null;
    travelEnd?: string | null;
    client: { id: string; name: string; phone: string | null };
    totalInvoiced: number;
    totalPaid: number;
    balanceDue: number;
  }>;
  upcomingDeparturesWithBalanceDue: Array<{
    id: string;
    title: string;
    destination: string | null;
    travelStart: string | null;
    client: { id: string; name: string; phone: string | null };
    balanceDue: number;
  }>;
  recentPayments: Payment[];
  recentBookings: Booking[];
}

export interface TaxRulesVersion {
  version: string;
  effectiveFrom: string;
  disclaimer: string;
  servicePresets: Record<
    ServiceType,
    {
      serviceType: ServiceType;
      defaultTreatment: GstTreatment;
      suggestedHsnSac: string;
      configurableGstRateBps: number;
      notes: string;
    }
  >;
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

export interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  at: string;
  details: Record<string, unknown>;
  user: { id: string; name: string; email: string } | null;
}

export interface MembershipItem {
  id: string;
  role: MembershipRole;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    emailVerifiedAt?: string | null;
    lastLoginAt?: string | null;
  };
}
