import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MembershipRole, SubscriptionStatus } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthenticatedUser } from '../common/interfaces/auth-context.interface';
import {
  optionalGstin,
  optionalNullableString,
  optionalPhone,
  optionalStateCode,
  optionalUuid,
  requireEmail,
  requireObject,
  requireString,
  requireUuid,
} from '../common/utils/validation.util';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';
import { SUBSCRIPTION_PLANS_CONFIG } from '../subscriptions/subscription-plans.config';
import { AuthTokenVerifier } from './auth-provider.interface';
import {
  generateNumericOtp,
  generateOpaqueToken,
  hashEmailOtp,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
  verifySha256Hash,
} from './password.util';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const MAX_EMAIL_OTP_ATTEMPTS = 5;
const EMAIL_OTP_REGEX = /^[0-9]{8}$/;

@Injectable()
export class AuthService implements AuthTokenVerifier {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly auditLogs: AuditLogsService,
    private readonly mail: MailService,
  ) {}

  async verifyBearerToken(token: string): Promise<AuthenticatedUser | null> {
    const tokenHash = hashOpaqueToken(token);
    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            emailVerifiedAt: true,
          },
        },
      },
    });

    if (!session || session.revokedAt !== null) {
      return null;
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      sessionId: session.id,
      activeBusinessId: session.activeBusinessId,
      emailVerifiedAt: session.user.emailVerifiedAt,
    };
  }

  async register(rawBody: unknown) {
    const body = requireObject(rawBody);
    const name = requireString(body.name, 'name', {
      minLength: 2,
      maxLength: 120,
    });
    const email = requireEmail(body.email);
    const password = requireString(body.password, 'password', {
      minLength: 8,
      maxLength: 128,
    });
    const phone = optionalPhone(body.phone);

    const businessName = requireString(body.businessName, 'businessName', {
      minLength: 2,
      maxLength: 160,
    });
    const businessGstin = optionalGstin(body.businessGstin, 'businessGstin');
    const businessStateCode =
      optionalStateCode(body.businessStateCode, 'businessStateCode') ??
      (businessGstin ? businessGstin.slice(0, 2) : null);
    const businessAddress = optionalNullableString(
      body.businessAddress,
      'businessAddress',
    );
    const businessPhone = optionalPhone(body.businessPhone, 'businessPhone');

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = hashPassword(password);
    const userId = randomUUID();
    const { token: sessionToken, tokenHash: sessionTokenHash } =
      generateOpaqueToken('ht_sess');
    const { token: verifyToken, tokenHash: verifyTokenHash } =
      generateOpaqueToken('ht_verify');
    const verifyOtp = generateNumericOtp(8);
    const verifyOtpHash = hashEmailOtp(userId, verifyOtp);
    const now = new Date();
    const sessionExpiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    const verifyExpiresAt = new Date(now.getTime() + EMAIL_VERIFY_TTL_MS);
    const trialEndsAt = new Date(
      now.getTime() + SUBSCRIPTION_PLANS_CONFIG.trialDays * 24 * 60 * 60 * 1000,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: userId,
          name,
          email,
          phone: phone ?? null,
          passwordHash,
          emailVerificationTokenHash: verifyTokenHash,
          emailVerificationOtpHash: verifyOtpHash,
          emailVerificationOtpAttempts: 0,
          emailVerificationExpiresAt: verifyExpiresAt,
          lastLoginAt: now,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          emailVerifiedAt: true,
          createdAt: true,
        },
      });

      let createdBusiness: {
        id: string;
        name: string;
        role: MembershipRole;
      } | null = null;

      const business = await tx.business.create({
        data: {
          name: businessName,
          gstin: businessGstin ?? null,
          stateCode: businessStateCode,
          address: businessAddress ?? null,
          phone: businessPhone ?? null,
        },
        select: { id: true, name: true },
      });

      await tx.membership.create({
        data: {
          businessId: business.id,
          userId: user.id,
          role: MembershipRole.OWNER,
        },
      });

      await this.prisma.setTenantContext(tx, business.id);

      await tx.subscription.create({
        data: {
          businessId: business.id,
          status: SubscriptionStatus.TRIALING,
          trialStartedAt: now,
          trialEndsAt,
          planCode: SUBSCRIPTION_PLANS_CONFIG.trialPlanCode,
        },
      });

      await this.auditLogs.record(tx, {
        businessId: business.id,
        userId: user.id,
        action: 'BUSINESS_REGISTERED',
        entity: 'Business',
        entityId: business.id,
        details: { businessName: business.name },
      });

      createdBusiness = {
        id: business.id,
        name: business.name,
        role: MembershipRole.OWNER,
      };

      await tx.userSession.create({
        data: {
          userId: user.id,
          tokenHash: sessionTokenHash,
          activeBusinessId: createdBusiness?.id ?? null,
          expiresAt: sessionExpiresAt,
        },
      });

      return { user, createdBusiness };
    });

    const emailSent = await this.mail.sendVerificationEmail({
      to: result.user.email,
      name: result.user.name,
      token: verifyToken,
      otp: verifyOtp,
      expiresAt: verifyExpiresAt,
    });

    return {
      token: sessionToken,
      expiresAt: sessionExpiresAt,
      user: result.user,
      activeBusinessId: result.createdBusiness?.id ?? null,
      businesses: result.createdBusiness ? [result.createdBusiness] : [],
      emailVerification: {
        required: true,
        deliveryMode: emailSent ? 'email' : 'manual_pending_integration',
        note: this.verificationDeliveryNote(emailSent, result.user.email),
        ...(this.config.isProduction
          ? {}
          : {
              devVerificationToken: verifyToken,
              devVerificationOtp: verifyOtp,
            }),
      },
    };
  }

  async login(rawBody: unknown) {
    const body = requireObject(rawBody);
    const email = requireEmail(body.email);
    const password = requireString(body.password, 'password', {
      minLength: 1,
      maxLength: 128,
    });
    const requestedBusinessId = optionalUuid(body.businessId, 'businessId');

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: {
            removedAt: null,
            business: { deletedAt: null },
          },
          include: {
            business: {
              select: { id: true, name: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    let activeBusinessId: string | null = null;
    if (requestedBusinessId) {
      const matched = user.memberships.find(
        (m) => m.businessId === requestedBusinessId,
      );
      if (!matched) {
        throw new ForbiddenException(
          'You do not have an active membership in the requested business',
        );
      }
      activeBusinessId = matched.businessId;
    } else if (user.memberships.length > 0) {
      activeBusinessId = user.memberships[0].businessId;
    }

    const { token: sessionToken, tokenHash: sessionTokenHash } =
      generateOpaqueToken('ht_sess');
    const now = new Date();
    const sessionExpiresAt = new Date(now.getTime() + SESSION_TTL_MS);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { lastLoginAt: now },
      });

      await tx.userSession.create({
        data: {
          userId: user.id,
          tokenHash: sessionTokenHash,
          activeBusinessId,
          expiresAt: sessionExpiresAt,
        },
      });

      if (activeBusinessId) {
        await this.prisma.setTenantContext(tx, activeBusinessId);
        await this.auditLogs.record(tx, {
          businessId: activeBusinessId,
          userId: user.id,
          action: 'USER_LOGIN',
          entity: 'User',
          entityId: user.id,
          details: { email: user.email },
        });
      }
    });

    return {
      token: sessionToken,
      expiresAt: sessionExpiresAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        emailVerifiedAt: user.emailVerifiedAt,
      },
      activeBusinessId,
      businesses: user.memberships.map((m) => ({
        id: m.business.id,
        name: m.business.name,
        role: m.role,
      })),
    };
  }

  async logout(user: AuthenticatedUser): Promise<{ loggedOut: true }> {
    await this.prisma.userSession.updateMany({
      where: {
        id: user.sessionId,
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    return { loggedOut: true };
  }

  async getMe(user: AuthenticatedUser) {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: {
          where: {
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
                country: true,
                qrCodeUrl: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!dbUser) {
      throw new UnauthorizedException('User account no longer exists');
    }

    return {
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone,
        emailVerifiedAt: dbUser.emailVerifiedAt,
        lastLoginAt: dbUser.lastLoginAt,
        createdAt: dbUser.createdAt,
      },
      activeBusinessId: user.activeBusinessId,
      businesses: dbUser.memberships.map((m) => ({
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
      })),
    };
  }

  async switchBusiness(user: AuthenticatedUser, rawBody: unknown) {
    const body = requireObject(rawBody);
    const businessId = requireUuid(body.businessId, 'businessId');

    const membership = await this.prisma.membership.findFirst({
      where: {
        userId: user.id,
        businessId,
        removedAt: null,
        business: { deletedAt: null },
      },
      include: {
        business: {
          select: { id: true, name: true },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have active membership in the selected business',
      );
    }

    await this.prisma.userSession.update({
      where: { id: user.sessionId },
      data: { activeBusinessId: businessId },
    });

    return {
      activeBusinessId: businessId,
      business: membership.business,
      role: membership.role,
    };
  }

  async requestEmailVerification(user: AuthenticatedUser) {
    if (user.emailVerifiedAt) {
      return {
        alreadyVerified: true,
        emailVerifiedAt: user.emailVerifiedAt,
      };
    }

    const { token, tokenHash } = generateOpaqueToken('ht_verify');
    const otp = generateNumericOtp(8);
    const otpHash = hashEmailOtp(user.id, otp);
    const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationOtpHash: otpHash,
        emailVerificationOtpAttempts: 0,
        emailVerificationExpiresAt: expiresAt,
      },
    });

    const emailSent = await this.mail.sendVerificationEmail({
      to: user.email,
      name: user.name,
      token,
      otp,
      expiresAt,
    });

    return {
      alreadyVerified: false,
      expiresAt,
      deliveryMode: emailSent ? 'email' : 'manual_pending_integration',
      note: this.verificationDeliveryNote(emailSent, user.email),
      ...(this.config.isProduction
        ? {}
        : { devVerificationToken: token, devVerificationOtp: otp }),
    };
  }

  private verificationDeliveryNote(sent: boolean, email: string): string {
    if (sent) {
      return `We sent a verification link and 8-digit code to ${email}. Check your inbox and spam folder.`;
    }
    if (this.mail.isConfigured) {
      return 'We could not send the verification email right now. Please try again in a few minutes.';
    }
    return 'Email delivery is not configured. Add SMTP settings to send verification links automatically.';
  }

  async forgotPassword(rawBody: unknown) {
    const body = requireObject(rawBody);
    const email = requireEmail(body.email);

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    // Always return sent:true to avoid account enumeration.
    if (!user) {
      return { sent: true };
    }

    const { token, tokenHash } = generateOpaqueToken('ht_reset');
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: expiresAt,
      },
    });

    const emailSent = await this.mail.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token,
      expiresAt,
    });

    return {
      sent: true,
      deliveryMode: emailSent ? 'email' : 'manual_pending_integration',
      ...(this.config.isProduction ? {} : { devResetToken: token }),
      expiresAt,
    };
  }

  async resetPassword(rawBody: unknown) {
    const body = requireObject(rawBody);
    const token = requireString(body.token, 'token', {
      minLength: 10,
      maxLength: 256,
    });
    const password = requireString(body.password, 'password', {
      minLength: 8,
      maxLength: 128,
    });
    const tokenHash = hashOpaqueToken(token);

    const user = await this.prisma.user.findFirst({
      where: { passwordResetTokenHash: tokenHash },
      select: { id: true, passwordResetExpiresAt: true },
    });

    if (
      !user ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: hashPassword(password),
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      });

      // Revoke all active sessions so a stolen session can't survive a reset.
      await tx.userSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    return { reset: true };
  }

  async confirmEmailVerification(
    rawBody: unknown,
    authorizationHeader?: string,
  ) {
    const body = requireObject(rawBody);
    const otpInput =
      body.otp !== undefined
        ? requireString(body.otp, 'otp', { minLength: 8, maxLength: 16 })
        : null;

    if (otpInput !== null) {
      const otp = otpInput.replace(/[\s-]/g, '');
      if (!EMAIL_OTP_REGEX.test(otp)) {
        throw new BadRequestException('otp must be an 8-digit code');
      }
      return this.confirmEmailWithOtp(otp, body.email, authorizationHeader);
    }

    const rawToken = requireString(body.token, 'token', {
      minLength: 8,
      maxLength: 256,
    });
    const normalizedOtp = rawToken.replace(/[\s-]/g, '');
    if (EMAIL_OTP_REGEX.test(normalizedOtp)) {
      return this.confirmEmailWithOtp(
        normalizedOtp,
        body.email,
        authorizationHeader,
      );
    }

    if (rawToken.length < 10) {
      throw new BadRequestException('token must be at least 10 character(s)');
    }

    const tokenHash = hashOpaqueToken(rawToken);
    const user = await this.prisma.user.findFirst({
      where: {
        emailVerificationTokenHash: tokenHash,
      },
    });

    if (
      !user ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException(
        'Invalid or expired email verification token',
      );
    }

    return this.markUserEmailVerified(user.id);
  }

  private async confirmEmailWithOtp(
    otp: string,
    rawEmail: unknown,
    authorizationHeader?: string,
  ) {
    let user: {
      id: string;
      email: string;
      emailVerificationOtpHash: string | null;
      emailVerificationOtpAttempts: number;
      emailVerificationExpiresAt: Date | null;
    } | null = null;

    if (rawEmail !== undefined && rawEmail !== null && rawEmail !== '') {
      const email = requireEmail(rawEmail);
      user = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          emailVerificationOtpHash: true,
          emailVerificationOtpAttempts: true,
          emailVerificationExpiresAt: true,
        },
      });
    } else if (authorizationHeader?.startsWith('Bearer ')) {
      const bearer = authorizationHeader.slice(7).trim();
      const authUser = bearer ? await this.verifyBearerToken(bearer) : null;
      if (authUser) {
        user = await this.prisma.user.findUnique({
          where: { id: authUser.id },
          select: {
            id: true,
            email: true,
            emailVerificationOtpHash: true,
            emailVerificationOtpAttempts: true,
            emailVerificationExpiresAt: true,
          },
        });
      }
    } else {
      throw new BadRequestException(
        'Email address is required when verifying with an 8-digit code',
      );
    }

    if (
      !user ||
      !user.emailVerificationOtpHash ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException(
        'Invalid or expired email verification code',
      );
    }

    const expectedHash = hashEmailOtp(user.id, otp);
    if (!verifySha256Hash(user.emailVerificationOtpHash, expectedHash)) {
      const nextAttempts = (user.emailVerificationOtpAttempts ?? 0) + 1;
      const exhausted = nextAttempts >= MAX_EMAIL_OTP_ATTEMPTS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerificationOtpAttempts: nextAttempts,
          ...(exhausted ? { emailVerificationOtpHash: null } : {}),
        },
      });
      throw new BadRequestException(
        exhausted
          ? 'Too many invalid attempts. Request a new verification email.'
          : 'Invalid or expired email verification code',
      );
    }

    return this.markUserEmailVerified(user.id);
  }

  private async markUserEmailVerified(userId: string) {
    const now = new Date();
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        emailVerifiedAt: now,
        emailVerificationTokenHash: null,
        emailVerificationOtpHash: null,
        emailVerificationOtpAttempts: 0,
        emailVerificationExpiresAt: null,
      },
    });

    return {
      verified: true,
      emailVerifiedAt: now,
    };
  }
}
