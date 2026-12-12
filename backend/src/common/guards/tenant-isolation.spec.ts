import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipRole, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { RolesGuard } from './roles.guard';
import { SubscriptionGuard } from './subscription.guard';
import { TenantGuard } from './tenant.guard';

const BUSINESS_A_ID = '11111111-1111-4111-8111-111111111111';
const BUSINESS_B_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';

function createMockContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('Tenant Isolation, Roles, and Subscription Enforcement Guards', () => {
  describe('TenantGuard', () => {
    it('prevents a user in Business A from accessing Business B via x-business-id header', async () => {
      const findFirst = jest
        .fn<
          Promise<unknown>,
          [{ where: { userId: string; businessId: string; removedAt: null } }]
        >()
        .mockResolvedValue(null);
      const prismaMock = {
        membership: { findFirst },
      } as unknown as PrismaService;

      const guard = new TenantGuard(prismaMock);
      const req = {
        user: {
          id: USER_ID,
          name: 'User A',
          email: 'a@example.com',
          sessionId: 'sess-1',
          activeBusinessId: BUSINESS_A_ID,
          emailVerifiedAt: null,
        },
        headers: {
          'x-business-id': BUSINESS_B_ID,
        },
      };

      await expect(guard.canActivate(createMockContext(req))).rejects.toThrow(
        ForbiddenException,
      );
      expect(findFirst).toHaveBeenCalledTimes(1);
      const firstCallArg = findFirst.mock.calls[0]?.[0];
      expect(firstCallArg?.where).toMatchObject({
        userId: USER_ID,
        businessId: BUSINESS_B_ID,
        removedAt: null,
      });
    });

    it('resolves permitted business and marks expired 15-day trial as TRIAL_EXPIRED', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const prismaMock = {
        membership: {
          findFirst: jest.fn().mockResolvedValue({
            businessId: BUSINESS_A_ID,
            role: MembershipRole.OWNER,
          }),
        },
        runInTenantContext: jest.fn(
          (
            _businessId: string,
            fn: (tx: {
              subscription: { findUnique: jest.Mock };
            }) => Promise<unknown>,
          ) =>
            fn({
              subscription: {
                findUnique: jest.fn().mockResolvedValue({
                  status: SubscriptionStatus.TRIALING,
                  trialEndsAt: pastDate,
                  cloudPlanUntil: null,
                }),
              },
            }),
        ),
      } as unknown as PrismaService;

      const guard = new TenantGuard(prismaMock);
      const req: Record<string, unknown> = {
        user: {
          id: USER_ID,
          name: 'User A',
          email: 'a@example.com',
          sessionId: 'sess-1',
          activeBusinessId: BUSINESS_A_ID,
          emailVerifiedAt: null,
        },
        headers: {},
      };

      await expect(guard.canActivate(createMockContext(req))).resolves.toBe(
        true,
      );
      expect(req.tenant).toMatchObject({
        businessId: BUSINESS_A_ID,
        role: MembershipRole.OWNER,
        subscriptionStatus: SubscriptionStatus.TRIAL_EXPIRED,
      });
    });
  });

  describe('RolesGuard', () => {
    it('blocks STAFF from OWNER-only routes', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([MembershipRole.OWNER]),
      } as unknown as Reflector;

      const guard = new RolesGuard(reflector);
      const req = {
        tenant: {
          businessId: BUSINESS_A_ID,
          role: MembershipRole.STAFF,
          subscriptionStatus: SubscriptionStatus.ACTIVE,
          trialEndsAt: new Date(),
          cloudPlanUntil: null,
        },
      };

      expect(() => guard.canActivate(createMockContext(req))).toThrow(
        ForbiddenException,
      );
    });
  });

  describe('SubscriptionGuard', () => {
    it('blocks POST writes when READ_ONLY or TRIAL_EXPIRED, while allowing GET reads', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector;
      const guard = new SubscriptionGuard(reflector);

      const readReq = {
        method: 'GET',
        tenant: {
          businessId: BUSINESS_A_ID,
          role: MembershipRole.OWNER,
          subscriptionStatus: SubscriptionStatus.READ_ONLY,
          trialEndsAt: new Date(),
          cloudPlanUntil: null,
        },
      };
      expect(guard.canActivate(createMockContext(readReq))).toBe(true);

      const writeReq = {
        method: 'POST',
        tenant: {
          businessId: BUSINESS_A_ID,
          role: MembershipRole.OWNER,
          subscriptionStatus: SubscriptionStatus.TRIAL_EXPIRED,
          trialEndsAt: new Date(),
          cloudPlanUntil: null,
        },
      };
      expect(() => guard.canActivate(createMockContext(writeReq))).toThrow(
        ForbiddenException,
      );
    });
  });
});
