import type {
  AuditLogItem,
  AuthResponse,
  Booking,
  BookingServiceItem,
  BusinessDetails,
  BusinessSummary,
  Client,
  DashboardSummary,
  GstTreatment,
  Invoice,
  InvoiceDocType,
  MembershipItem,
  MembershipRole,
  PaginatedResult,
  PaxType,
  Payment,
  PaymentMode,
  PurchaseItem,
  ReceiptDetail,
  ServiceScope,
  ServiceType,
  SubscriptionSummary,
  TaxRulesVersion,
  Traveller,
  UserProfile,
} from './types';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
    /\/$/,
    '',
  ) || '/api/v1';

const TOKEN_STORAGE_KEY = 'hoko_travel_token';
const BUSINESS_STORAGE_KEY = 'hoko_travel_business_id';

type UnauthorizedListener = (message: string) => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function onUnauthorized(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredBusinessId(): string | null {
  return localStorage.getItem(BUSINESS_STORAGE_KEY);
}

export function setStoredSession(
  token: string | null,
  businessId: string | null,
): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  if (businessId) {
    localStorage.setItem(BUSINESS_STORAGE_KEY, businessId);
  } else {
    localStorage.removeItem(BUSINESS_STORAGE_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { skipUnauthorizedNotify?: boolean } = {},
): Promise<T> {
  const token = getStoredToken();
  const businessId = getStoredBusinessId();

  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (businessId) {
    headers.set('x-business-id', businessId);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'Network error: unable to reach the Hoko Travel API server.',
    );
  }

  const payload = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; message?: string | string[]; error?: string }
    | null;

  if (!res.ok || !payload || !('success' in payload) || !payload.success) {
    const rawMessage =
      payload && 'message' in payload ? payload.message : undefined;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : rawMessage || `Request failed with status ${res.status}`;

    if (res.status === 401 && !options.skipUnauthorizedNotify && token) {
      unauthorizedListener?.(message);
    }

    throw new ApiError(res.status, message);
  }

  return payload.data;
}

export const api = {
  health: () =>
    request<{
      status: string;
      service: string;
      environment: string;
      database: { status: string; latencyMs: number };
    }>('/health', { skipUnauthorizedNotify: true }),

  register: (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    businessName?: string;
    businessGstin?: string;
    businessStateCode?: string;
    businessAddress?: string;
    businessPhone?: string;
  }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),

  login: (body: { email: string; password: string; businessId?: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),

  logout: () =>
    request<{ loggedOut: true }>('/auth/logout', {
      method: 'POST',
      skipUnauthorizedNotify: true,
    }),

  me: () =>
    request<{
      user: UserProfile;
      activeBusinessId: string | null;
      businesses: BusinessSummary[];
    }>('/auth/me', { skipUnauthorizedNotify: true }),

  switchBusiness: (businessId: string) =>
    request<{
      activeBusinessId: string;
      business: { id: string; name: string };
      role: MembershipRole;
    }>('/auth/switch-business', {
      method: 'POST',
      body: JSON.stringify({ businessId }),
    }),

  requestEmailVerification: () =>
    request<{
      alreadyVerified: boolean;
      emailVerifiedAt?: string;
      expiresAt?: string;
      deliveryMode?: string;
      note?: string;
      devVerificationToken?: string;
    }>('/auth/verify-email/request', { method: 'POST' }),

  confirmEmailVerification: (token: string) =>
    request<{ verified: boolean; emailVerifiedAt: string }>(
      '/auth/verify-email/confirm',
      {
        method: 'POST',
        body: JSON.stringify({ token }),
      },
    ),

  getProfile: () => request<UserProfile>('/users/me'),

  updateProfile: (body: { name?: string; phone?: string | null }) =>
    request<UserProfile>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  listBusinesses: () => request<BusinessSummary[]>('/businesses'),

  createBusiness: (body: {
    name: string;
    gstin?: string;
    stateCode?: string;
    address?: string;
    phone?: string;
    email?: string;
  }) =>
    request<BusinessDetails & { role: MembershipRole }>('/businesses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getCurrentBusiness: () => request<BusinessDetails>('/businesses/current'),

  updateCurrentBusiness: (body: Record<string, unknown>) =>
    request<BusinessDetails>('/businesses/current', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  listMembers: () => request<MembershipItem[]>('/memberships'),

  inviteMember: (body: {
    email: string;
    name?: string;
    phone?: string;
    role?: MembershipRole;
  }) =>
    request<MembershipItem>('/memberships/invite', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateMemberRole: (membershipId: string, role: MembershipRole) =>
    request<MembershipItem>(`/memberships/${membershipId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  removeMember: (membershipId: string) =>
    request<{ removed: boolean; id: string }>(`/memberships/${membershipId}`, {
      method: 'DELETE',
    }),

  getSubscription: () => request<SubscriptionSummary>('/subscriptions/current'),

  listPurchases: () => request<PurchaseItem[]>('/subscriptions/purchases'),

  getDashboardSummary: () => request<DashboardSummary>('/dashboard/summary'),

  listClients: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
    return request<PaginatedResult<Client>>(`/clients?${q.toString()}`);
  },

  getClient: (id: string) => request<Client>(`/clients/${id}`),

  createClient: (body: {
    name: string;
    phone?: string;
    email?: string;
    gstin?: string;
    stateCode?: string;
    address?: string;
  }) =>
    request<Client>('/clients', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateClient: (id: string, body: Record<string, unknown>) =>
    request<Client>(`/clients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteClient: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/clients/${id}`, {
      method: 'DELETE',
    }),

  listBookings: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    clientId?: string;
    upcoming?: boolean;
  }) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.clientId) q.set('clientId', params.clientId);
    if (params?.upcoming) q.set('upcoming', 'true');
    return request<PaginatedResult<Booking>>(`/bookings?${q.toString()}`);
  },

  getBooking: (id: string) => request<Booking>(`/bookings/${id}`),

  createBooking: (body: {
    clientId: string;
    title: string;
    destination?: string;
    travelStart?: string;
    travelEnd?: string;
    notes?: string;
  }) =>
    request<Booking>('/bookings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBooking: (id: string, body: Record<string, unknown>) =>
    request<Booking>(`/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  addTraveller: (
    bookingId: string,
    body: {
      name: string;
      paxType: PaxType;
      dateOfBirth?: string;
      passportNo?: string;
      passportExpiry?: string;
    },
  ) =>
    request<Traveller>(`/bookings/${bookingId}/travellers`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateTraveller: (
    bookingId: string,
    travellerId: string,
    body: Record<string, unknown>,
  ) =>
    request<Traveller>(`/bookings/${bookingId}/travellers/${travellerId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  removeTraveller: (bookingId: string, travellerId: string) =>
    request<{ deleted: boolean; id: string }>(
      `/bookings/${bookingId}/travellers/${travellerId}`,
      { method: 'DELETE' },
    ),

  addBookingService: (
    bookingId: string,
    body: {
      serviceType: ServiceType;
      scope: ServiceScope;
      description: string;
      details: Record<string, unknown>;
      position?: number;
    },
  ) =>
    request<BookingServiceItem>(`/bookings/${bookingId}/services`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBookingService: (
    bookingId: string,
    serviceId: string,
    body: Record<string, unknown>,
  ) =>
    request<BookingServiceItem>(
      `/bookings/${bookingId}/services/${serviceId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    ),

  deleteBookingService: (bookingId: string, serviceId: string) =>
    request<{ deleted: boolean; id: string }>(
      `/bookings/${bookingId}/services/${serviceId}`,
      { method: 'DELETE' },
    ),

  getTaxRules: (version?: string) =>
    request<TaxRulesVersion>(
      `/tax-rules${version ? `?version=${encodeURIComponent(version)}` : ''}`,
    ),

  listInvoices: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    docType?: InvoiceDocType;
    bookingId?: string;
    clientId?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    if (params?.docType) q.set('docType', params.docType);
    if (params?.bookingId) q.set('bookingId', params.bookingId);
    if (params?.clientId) q.set('clientId', params.clientId);
    if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
    return request<PaginatedResult<Invoice>>(`/invoices?${q.toString()}`);
  },

  getInvoice: (id: string) => request<Invoice>(`/invoices/${id}`),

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
    },
  ) =>
    request<Invoice>(`/bookings/${bookingId}/invoices`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  convertInvoice: (id: string, invoiceDate?: string) =>
    request<Invoice>(`/invoices/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify(invoiceDate ? { invoiceDate } : {}),
    }),

  cancelInvoice: (id: string) =>
    request<Invoice>(`/invoices/${id}/cancel`, {
      method: 'POST',
    }),

  listInvoicePayments: (invoiceId: string) =>
    request<{
      invoiceId: string;
      invoiceNumber: string;
      invoiceTotal: number;
      paidAmount: number;
      outstandingAmount: number;
      paymentStatus: string | null;
      nextDueDate: string | null;
      payments: Payment[];
    }>(`/invoices/${invoiceId}/payments`),

  recordPayment: (
    invoiceId: string,
    body: {
      amount: number;
      mode: PaymentMode;
      paymentDate?: string;
      reference?: string;
      note?: string;
      idempotencyKey?: string;
    },
  ) =>
    request<{ payment: Payment }>(`/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  voidPayment: (paymentId: string, reason?: string) =>
    request<{ payment: Payment }>(`/payments/${paymentId}/void`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    }),

  listReceipts: (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 20));
    if (params?.search) q.set('search', params.search);
    return request<PaginatedResult<Payment>>(`/receipts?${q.toString()}`);
  },

  getReceipt: (paymentId: string) =>
    request<ReceiptDetail>(`/receipts/${paymentId}`),

  listAuditLogs: (params?: {
    page?: number;
    limit?: number;
    entity?: string;
    action?: string;
  }) => {
    const q = new URLSearchParams();
    q.set('page', String(params?.page ?? 1));
    q.set('limit', String(params?.limit ?? 30));
    if (params?.entity) q.set('entity', params.entity);
    if (params?.action) q.set('action', params.action);
    return request<PaginatedResult<AuditLogItem>>(`/audit-logs?${q.toString()}`);
  },
};
