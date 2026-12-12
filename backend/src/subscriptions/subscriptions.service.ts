import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  resolveEffectiveSubscriptionStatus,
  SUBSCRIPTION_PLANS_CONFIG,
} from './subscription-plans.config';

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentSubscription(businessId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const sub = await tx.subscription.findUnique({
        where: { businessId },
      });

      if (!sub) {
        throw new NotFoundException('Subscription record not found');
      }

      const effectiveStatus = resolveEffectiveSubscriptionStatus(sub);
      const nowMs = Date.now();
      const trialDaysRemaining = Math.max(
        0,
        Math.ceil((sub.trialEndsAt.getTime() - nowMs) / (24 * 60 * 60 * 1000)),
      );

      return {
        businessId: sub.businessId,
        storedStatus: sub.status,
        effectiveStatus,
        writeAllowed:
          SUBSCRIPTION_PLANS_CONFIG.writeAllowedStatuses.has(effectiveStatus),
        trialStartedAt: sub.trialStartedAt,
        trialEndsAt: sub.trialEndsAt,
        trialDaysRemaining,
        licencePaidAt: sub.licencePaidAt,
        cloudPlanUntil: sub.cloudPlanUntil,
        planCode: sub.planCode,
        plansCatalog: SUBSCRIPTION_PLANS_CONFIG.plans,
      };
    });
  }

  async listPurchases(businessId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      return tx.purchase.findMany({
        where: { businessId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }
}
