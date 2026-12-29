import { Injectable, NotFoundException } from '@nestjs/common';
import { MembershipRole, Prisma, SubscriptionStatus } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthenticatedUser } from '../common/interfaces/auth-context.interface';
import {
  optionalBoolean,
  optionalEmail,
  optionalGstin,
  optionalIfsc,
  optionalNullableString,
  optionalPhone,
  optionalStateCode,
  requireInt,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';
import { SUBSCRIPTION_PLANS_CONFIG } from '../subscriptions/subscription-plans.config';

@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async listMyBusinesses(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: {
        userId,
        removedAt: null,
        business: { deletedAt: null },
      },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            gstin: true,
            stateCode: true,
            address: true,
            phone: true,
            email: true,
            currency: true,
            qrCodeUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return Promise.all(
      memberships.map(async (m) => {
        const sub = await this.prisma.runInTenantContext(m.businessId, (tx) =>
          tx.subscription.findUnique({
            where: { businessId: m.businessId },
            select: { status: true },
          }),
        );
        return {
          id: m.business.id,
          name: m.business.name,
          gstin: m.business.gstin,
          stateCode: m.business.stateCode,
          address: m.business.address,
          phone: m.business.phone,
          email: m.business.email,
          currency: m.business.currency,
          qrCodeUrl: m.business.qrCodeUrl,
          role: m.role,
          subscriptionStatus: sub?.status ?? null,
        };
      }),
    );
  }

  async createBusiness(user: AuthenticatedUser, rawBody: unknown) {
    const body = requireObject(rawBody);
    const name = requireString(body.name, 'name', {
      minLength: 2,
      maxLength: 160,
    });
    const gstin = optionalGstin(body.gstin);
    const stateCode =
      optionalStateCode(body.stateCode) ?? (gstin ? gstin.slice(0, 2) : null);
    const address = optionalNullableString(body.address, 'address');
    const phone = optionalPhone(body.phone);
    const email = optionalEmail(body.email);

    const now = new Date();
    const trialEndsAt = new Date(
      now.getTime() + SUBSCRIPTION_PLANS_CONFIG.trialDays * 24 * 60 * 60 * 1000,
    );

    return this.prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          name,
          gstin: gstin ?? null,
          stateCode,
          address: address ?? null,
          phone: phone ?? null,
          email: email ?? null,
        },
      });

      await tx.membership.create({
        data: {
          businessId: business.id,
          userId: user.id,
          role: MembershipRole.OWNER,
        },
      });

      await this.prisma.setTenantContext(tx, business.id);

      const subscription = await tx.subscription.create({
        data: {
          businessId: business.id,
          status: SubscriptionStatus.TRIALING,
          trialStartedAt: now,
          trialEndsAt,
          planCode: SUBSCRIPTION_PLANS_CONFIG.trialPlanCode,
        },
      });

      await tx.userSession.update({
        where: { id: user.sessionId },
        data: { activeBusinessId: business.id },
      });

      await this.auditLogs.record(tx, {
        businessId: business.id,
        userId: user.id,
        action: 'BUSINESS_CREATED',
        entity: 'Business',
        entityId: business.id,
        details: { name: business.name },
      });

      return {
        ...business,
        role: MembershipRole.OWNER,
        subscription,
      };
    });
  }

  async getCurrentBusiness(businessId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const business = await tx.business.findFirst({
        where: { id: businessId, deletedAt: null },
        include: {
          subscription: true,
        },
      });
      if (!business) {
        throw new NotFoundException('Business not found');
      }
      return business;
    });
  }

  async updateCurrentBusiness(
    businessId: string,
    userId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const data: Prisma.BusinessUpdateInput = {};
    const changedFields: string[] = [];

    if (body.name !== undefined) {
      data.name = requireString(body.name, 'name', {
        minLength: 2,
        maxLength: 160,
      });
      changedFields.push('name');
    }
    if (body.gstin !== undefined) {
      const gstin = optionalGstin(body.gstin);
      data.gstin = gstin ?? null;
      if (gstin && body.stateCode === undefined) {
        data.stateCode = gstin.slice(0, 2);
      }
      changedFields.push('gstin');
    }
    if (body.stateCode !== undefined) {
      data.stateCode = optionalStateCode(body.stateCode) ?? null;
      changedFields.push('stateCode');
    }
    if (body.address !== undefined) {
      data.address = optionalNullableString(body.address, 'address') ?? null;
      changedFields.push('address');
    }
    if (body.phone !== undefined) {
      data.phone = optionalPhone(body.phone) ?? null;
      changedFields.push('phone');
    }
    if (body.email !== undefined) {
      data.email = optionalEmail(body.email) ?? null;
      changedFields.push('email');
    }
    if (body.logo !== undefined) {
      data.logo =
        optionalNullableString(body.logo, 'logo', { maxLength: 500000 }) ??
        null;
      changedFields.push('logo');
    }
    if (body.qrCodeUrl !== undefined) {
      data.qrCodeUrl =
        optionalNullableString(body.qrCodeUrl, 'qrCodeUrl', {
          maxLength: 2000,
        }) ?? null;
      changedFields.push('qrCodeUrl');
    }
    if (body.upiId !== undefined) {
      data.upiId = optionalNullableString(body.upiId, 'upiId') ?? null;
      changedFields.push('upiId');
    }
    if (body.bankName !== undefined) {
      data.bankName = optionalNullableString(body.bankName, 'bankName') ?? null;
      changedFields.push('bankName');
    }
    if (body.bankAccountNo !== undefined) {
      data.bankAccountNo =
        optionalNullableString(body.bankAccountNo, 'bankAccountNo') ?? null;
      changedFields.push('bankAccountNo');
    }
    if (body.bankIfsc !== undefined) {
      data.bankIfsc = optionalIfsc(body.bankIfsc) ?? null;
      changedFields.push('bankIfsc');
    }
    if (body.invoicePrefix !== undefined) {
      data.invoicePrefix = requireString(body.invoicePrefix, 'invoicePrefix', {
        minLength: 1,
        maxLength: 16,
      }).toUpperCase();
      changedFields.push('invoicePrefix');
    }
    if (body.proformaPrefix !== undefined) {
      data.proformaPrefix = requireString(
        body.proformaPrefix,
        'proformaPrefix',
        { minLength: 1, maxLength: 16 },
      ).toUpperCase();
      changedFields.push('proformaPrefix');
    }
    if (body.receiptPrefix !== undefined) {
      data.receiptPrefix = requireString(body.receiptPrefix, 'receiptPrefix', {
        minLength: 1,
        maxLength: 16,
      }).toUpperCase();
      changedFields.push('receiptPrefix');
    }
    if (body.terms !== undefined) {
      data.terms =
        optionalNullableString(body.terms, 'terms', { maxLength: 4000 }) ??
        null;
      changedFields.push('terms');
    }
    if (body.defaultDueDays !== undefined) {
      data.defaultDueDays = requireInt(body.defaultDueDays, 'defaultDueDays', {
        min: 0,
        max: 365,
      });
      changedFields.push('defaultDueDays');
    }
    if (body.roundOff !== undefined) {
      data.roundOff = optionalBoolean(body.roundOff, 'roundOff');
      changedFields.push('roundOff');
    }

    return this.prisma.$transaction(async (tx) => {
      await this.prisma.setTenantContext(tx, businessId);
      const updated = await tx.business.update({
        where: { id: businessId },
        data,
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BUSINESS_UPDATED',
        entity: 'Business',
        entityId: businessId,
        details: { changedFields },
      });

      return updated;
    });
  }
}
