import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
} from '../auth/password.util';
import {
  optionalPhone,
  requireEmail,
  requireEnum,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';

const ROLES = [MembershipRole.OWNER, MembershipRole.STAFF] as const;

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly mail: MailService,
  ) {}

  async listMembers(businessId: string) {
    return this.prisma.membership.findMany({
      where: {
        businessId,
        removedAt: null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async inviteMember(
    businessId: string,
    actorUserId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const email = requireEmail(body.email);
    const role =
      body.role !== undefined
        ? requireEnum(body.role, ROLES, 'role')
        : MembershipRole.STAFF;
    const name =
      body.name !== undefined
        ? requireString(body.name, 'name', { minLength: 2, maxLength: 120 })
        : undefined;
    const phone = optionalPhone(body.phone);

    const result = await this.prisma.$transaction(async (tx) => {
      let targetUser = await tx.user.findUnique({
        where: { email },
      });
      let resetToken: string | null = null;
      let resetExpiresAt: Date | null = null;
      let createdNewUser = false;

      if (!targetUser) {
        if (!name) {
          throw new NotFoundException(
            'User does not exist yet. Provide "name" to create an invited user account.',
          );
        }
        const { token: tempSecret } = generateOpaqueToken('invite');
        const reset = generateOpaqueToken('ht_reset');
        resetToken = reset.token;
        resetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
        targetUser = await tx.user.create({
          data: {
            name,
            email,
            phone: phone ?? null,
            passwordHash: hashPassword(tempSecret),
            passwordResetTokenHash: hashOpaqueToken(reset.token),
            passwordResetExpiresAt: resetExpiresAt,
          },
        });
        createdNewUser = true;
      }

      const existingActive = await tx.membership.findFirst({
        where: {
          businessId,
          userId: targetUser.id,
          removedAt: null,
        },
      });

      if (existingActive) {
        throw new ConflictException(
          'User already has an active membership in this business',
        );
      }

      const membership = await tx.membership.create({
        data: {
          businessId,
          userId: targetUser.id,
          role,
          invitedBy: actorUserId,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });

      await this.prisma.setTenantContext(tx, businessId);
      await this.auditLogs.record(tx, {
        businessId,
        userId: actorUserId,
        action: 'STAFF_INVITED',
        entity: 'Membership',
        entityId: membership.id,
        details: {
          invitedUserId: targetUser.id,
          email: targetUser.email,
          role,
        },
      });

      return { membership, createdNewUser, resetToken, resetExpiresAt };
    });

    // New invited users have no password they know — email a set-password link.
    if (result.createdNewUser && result.resetToken && result.resetExpiresAt) {
      await this.mail.sendPasswordResetEmail({
        to: result.membership.user.email,
        name: result.membership.user.name ?? result.membership.user.email,
        token: result.resetToken,
        expiresAt: result.resetExpiresAt,
      });
    }

    return result.membership;
  }

  async updateRole(
    businessId: string,
    actorUserId: string,
    membershipId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const role = requireEnum(body.role, ROLES, 'role');

    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findFirst({
        where: { id: membershipId, businessId, removedAt: null },
      });
      if (!membership) {
        throw new NotFoundException('Membership not found');
      }

      if (
        membership.role === MembershipRole.OWNER &&
        role !== MembershipRole.OWNER
      ) {
        const ownerCount = await tx.membership.count({
          where: {
            businessId,
            role: MembershipRole.OWNER,
            removedAt: null,
          },
        });
        if (ownerCount <= 1) {
          throw new BadRequestException(
            'Cannot demote the last active OWNER of the business',
          );
        }
      }

      const updated = await tx.membership.update({
        where: { id: membership.id },
        data: { role },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });

      await this.prisma.setTenantContext(tx, businessId);
      await this.auditLogs.record(tx, {
        businessId,
        userId: actorUserId,
        action: 'MEMBERSHIP_ROLE_UPDATED',
        entity: 'Membership',
        entityId: updated.id,
        details: {
          targetUserId: updated.userId,
          previousRole: membership.role,
          newRole: role,
        },
      });

      return updated;
    });
  }

  async removeMember(
    businessId: string,
    actorUserId: string,
    membershipId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findFirst({
        where: { id: membershipId, businessId, removedAt: null },
      });
      if (!membership) {
        throw new NotFoundException('Membership not found');
      }

      if (membership.role === MembershipRole.OWNER) {
        const ownerCount = await tx.membership.count({
          where: {
            businessId,
            role: MembershipRole.OWNER,
            removedAt: null,
          },
        });
        if (ownerCount <= 1) {
          throw new BadRequestException(
            'Cannot remove the last active OWNER of the business',
          );
        }
      }

      const now = new Date();
      const updated = await tx.membership.update({
        where: { id: membership.id },
        data: { removedAt: now },
      });

      await tx.userSession.updateMany({
        where: {
          userId: membership.userId,
          activeBusinessId: businessId,
          revokedAt: null,
        },
        data: { activeBusinessId: null },
      });

      await this.prisma.setTenantContext(tx, businessId);
      await this.auditLogs.record(tx, {
        businessId,
        userId: actorUserId,
        action: 'MEMBERSHIP_REMOVED',
        entity: 'Membership',
        entityId: updated.id,
        details: {
          removedUserId: membership.userId,
          role: membership.role,
        },
      });

      return { removed: true, id: updated.id };
    });
  }
}
