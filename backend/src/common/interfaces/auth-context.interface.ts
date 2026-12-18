import { MembershipRole, SubscriptionStatus } from '@prisma/client';
import { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  sessionId: string;
  activeBusinessId: string | null;
  emailVerifiedAt: Date | null;
}

export interface TenantContext {
  businessId: string;
  role: MembershipRole;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: Date;
  cloudPlanUntil: Date | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  tenant?: TenantContext;
}
