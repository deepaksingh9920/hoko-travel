import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { resolveEffectiveSubscriptionStatus } from '../../subscriptions/subscription-plans.config';
import { AuthenticatedRequest } from '../interfaces/auth-context.interface';
import { requireUuid } from '../utils/validation.util';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication is required');
    }

    const headerBusinessId = request.headers['x-business-id'];
    let candidateBusinessId: string | null = user.activeBusinessId;

    if (
      typeof headerBusinessId === 'string' &&
      headerBusinessId.trim() !== ''
    ) {
      candidateBusinessId = requireUuid(headerBusinessId, 'x-business-id');
    }

    if (!candidateBusinessId) {
      throw new BadRequestException(
        'No active business selected. Create or switch to a business first.',
      );
    }

    // Never trust client-supplied businessId without verifying active membership.
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId: user.id,
        businessId: candidateBusinessId,
        removedAt: null,
        business: { deletedAt: null },
      },
      select: {
        businessId: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'Access denied: you are not an active member of this business',
      );
    }

    // Read RLS-protected Subscription strictly inside tenant context.
    const sub = await this.prisma.runInTenantContext(
      membership.businessId,
      (tx) =>
        tx.subscription.findUnique({
          where: { businessId: membership.businessId },
          select: {
            status: true,
            trialEndsAt: true,
            cloudPlanUntil: true,
          },
        }),
    );

    const effectiveStatus = sub
      ? resolveEffectiveSubscriptionStatus(sub)
      : SubscriptionStatus.READ_ONLY;

    request.tenant = {
      businessId: membership.businessId,
      role: membership.role,
      subscriptionStatus: effectiveStatus,
      trialEndsAt: sub?.trialEndsAt ?? new Date(0),
      cloudPlanUntil: sub?.cloudPlanUntil ?? null,
    };

    return true;
  }
}
