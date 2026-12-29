import type { MembershipRole } from './common'
import type { BusinessSummary } from './business'

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  emailVerifiedAt: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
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
    devVerificationOtp?: string;
  };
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
