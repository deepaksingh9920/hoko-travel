import { SubscriptionStatus } from '@prisma/client';

export interface SubscriptionPlanDefinition {
  code: string;
  name: string;
  pricePaise: number;
  billingCycleMonths: number;
  features: readonly string[];
}

export const SUBSCRIPTION_PLANS_CONFIG = {
  trialDays: 15,
  trialPlanCode: 'TRIAL_15D',
  graceDays: 7,
  writeAllowedStatuses: new Set<SubscriptionStatus>([
    SubscriptionStatus.TRIALING,
    SubscriptionStatus.ACTIVE,
    SubscriptionStatus.GRACE,
  ]),
  readOnlyStatuses: new Set<SubscriptionStatus>([
    SubscriptionStatus.TRIAL_EXPIRED,
    SubscriptionStatus.READ_ONLY,
  ]),
  plans: [
    {
      code: 'CLOUD_MONTHLY',
      name: 'Cloud Monthly',
      pricePaise: 99900, // INR 999.00 (configurable catalog)
      billingCycleMonths: 1,
      features: ['Unlimited bookings', 'GST invoicing', 'Multi-staff access'],
    },
    {
      code: 'CLOUD_ANNUAL',
      name: 'Cloud Annual',
      pricePaise: 999900, // INR 9,999.00 (configurable catalog)
      billingCycleMonths: 12,
      features: [
        'Unlimited bookings',
        'GST invoicing',
        'Multi-staff access',
        'Priority support',
      ],
    },
  ] as readonly SubscriptionPlanDefinition[],
} as const;

export function resolveEffectiveSubscriptionStatus(subscription: {
  status: SubscriptionStatus;
  trialEndsAt: Date;
  cloudPlanUntil: Date | null;
}): SubscriptionStatus {
  const now = Date.now();
  if (
    subscription.status === SubscriptionStatus.TRIALING &&
    subscription.trialEndsAt.getTime() <= now
  ) {
    return SubscriptionStatus.TRIAL_EXPIRED;
  }

  if (
    subscription.status === SubscriptionStatus.ACTIVE &&
    subscription.cloudPlanUntil &&
    subscription.cloudPlanUntil.getTime() <= now
  ) {
    const graceCutoff =
      subscription.cloudPlanUntil.getTime() +
      SUBSCRIPTION_PLANS_CONFIG.graceDays * 24 * 60 * 60 * 1000;
    return now <= graceCutoff
      ? SubscriptionStatus.GRACE
      : SubscriptionStatus.READ_ONLY;
  }

  return subscription.status;
}
