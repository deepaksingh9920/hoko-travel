import type { AuthResponse, BusinessSummary, MembershipRole, UserProfile } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const authApi = {
  health: (options?: ApiCallOptions) =>
    request<{
      status: string;
      service: string;
      environment: string;
      database: { status: string; latencyMs: number };
    }>('/health', { signal: options?.signal, skipUnauthorizedNotify: true }),

  register: (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    businessName: string;
    businessGstin?: string;
    businessStateCode?: string;
    businessAddress?: string;
    businessPhone?: string;
  }, options?: ApiCallOptions) =>
    request<AuthResponse>('/auth/register', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),

  login: (body: { email: string; password: string; businessId?: string }, options?: ApiCallOptions) =>
    request<AuthResponse>('/auth/login', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),

  logout: (options?: ApiCallOptions) =>
    request<{ loggedOut: true }>('/auth/logout', { signal: options?.signal,
      method: 'POST',
      skipUnauthorizedNotify: true,
    }),

  me: (options?: ApiCallOptions) =>
    request<{
      user: UserProfile;
      activeBusinessId: string | null;
      businesses: BusinessSummary[];
    }>('/auth/me', { signal: options?.signal, skipUnauthorizedNotify: true }),

  switchBusiness: (businessId: string, options?: ApiCallOptions) =>
    request<{
      activeBusinessId: string;
      business: { id: string; name: string };
      role: MembershipRole;
    }>('/auth/switch-business', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify({ businessId }),
    }),

  requestEmailVerification: (options?: ApiCallOptions) =>
    request<{
      alreadyVerified: boolean;
      emailVerifiedAt?: string;
      expiresAt?: string;
      deliveryMode?: string;
      note?: string;
      devVerificationToken?: string;
      devVerificationOtp?: string;
    }>('/auth/verify-email/request', { signal: options?.signal, method: 'POST' }),

  confirmEmailVerification: (
    input: string | { token?: string; otp?: string; email?: string },
    options?: ApiCallOptions,
  ) =>
    request<{ verified: boolean; emailVerifiedAt: string }>(
      '/auth/verify-email/confirm',
      { signal: options?.signal,
        method: 'POST',
        body: JSON.stringify(typeof input === 'string' ? { token: input } : input),
      },
    ),

  /** Requires backend endpoints: see BACKEND-GAPS.md (password reset is not built yet). */
  forgotPassword: (body: { email: string }, options?: ApiCallOptions) =>
    request<{
      sent: true;
      deliveryMode?: string;
      devResetToken?: string;
      expiresAt?: string;
    }>('/auth/forgot-password', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),

  resetPassword: (body: { token: string; password: string }, options?: ApiCallOptions) =>
    request<{ reset: true }>('/auth/reset-password', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
      skipUnauthorizedNotify: true,
    }),
}
