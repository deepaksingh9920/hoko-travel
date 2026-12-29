import { BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';

jest.mock('./password.util', () => {
  const actual =
    jest.requireActual<typeof import('./password.util')>('./password.util');
  return {
    ...actual,
    generateOpaqueToken: jest.fn(() => ({
      token: 'plain-reset-token',
      tokenHash: 'hashed-reset-token',
    })),
    generateNumericOtp: jest.fn(() => '48291037'),
    hashOpaqueToken: jest.fn((t: string) => `hashed:${t}`),
    hashPassword: jest.fn((p: string) => `pw:${p}`),
  };
});

type AnyFnMock = jest.Mock<unknown, [Record<string, unknown>]>;

interface MockPrisma {
  user: { findUnique: AnyFnMock; findFirst: AnyFnMock; update: AnyFnMock };
  userSession: { findUnique: AnyFnMock; updateMany: AnyFnMock };
  $transaction: jest.Mock;
}

describe('AuthService password reset (review fix)', () => {
  const prisma: MockPrisma = {
    user: {
      findUnique: jest.fn<unknown, [Record<string, unknown>]>(),
      findFirst: jest.fn<unknown, [Record<string, unknown>]>(),
      update: jest.fn<unknown, [Record<string, unknown>]>(),
    },
    userSession: {
      findUnique: jest.fn<unknown, [Record<string, unknown>]>(),
      updateMany: jest.fn<unknown, [Record<string, unknown>]>(),
    },
    $transaction: jest.fn((fn: (tx: MockPrisma) => unknown) =>
      Promise.resolve(fn(prisma)),
    ),
  };
  const mail = {
    sendPasswordResetEmail: jest.fn<unknown, [Record<string, unknown>]>(),
    sendVerificationEmail: jest.fn<unknown, [Record<string, unknown>]>(),
  };
  const config = { isProduction: false };
  const audit = { log: jest.fn() };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      prisma as never,
      config as never,
      audit as never,
      mail as never,
    );
  });

  it('stores reset token hash and sends reset email for a known user', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      name: 'Asha',
      email: 'asha@hoko.in',
    });
    prisma.user.update.mockResolvedValue({});
    mail.sendPasswordResetEmail.mockResolvedValue(true);

    const res = await service.forgotPassword({ email: 'asha@hoko.in' });

    const updateArgs = prisma.user.update.mock.calls[0]?.[0] as {
      where: { id: string };
      data: { passwordResetTokenHash: string; passwordResetExpiresAt: Date };
    };
    expect(updateArgs.where).toEqual({ id: 'u1' });
    expect(updateArgs.data.passwordResetTokenHash).toBe('hashed-reset-token');
    expect(updateArgs.data.passwordResetExpiresAt).toBeInstanceOf(Date);

    const mailArgs = mail.sendPasswordResetEmail.mock.calls[0]?.[0] as {
      to: string;
      name: string;
      token: string;
      expiresAt: Date;
    };
    expect(mailArgs).toMatchObject({
      to: 'asha@hoko.in',
      name: 'Asha',
      token: 'plain-reset-token',
    });
    expect(mailArgs.expiresAt).toBeInstanceOf(Date);
    expect(res).toMatchObject({ sent: true, deliveryMode: 'email' });
    expect((res as { devResetToken?: string }).devResetToken).toBe(
      'plain-reset-token',
    ); // non-prod helper
  });

  it('returns sent=true without leaking existence for unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const res = await service.forgotPassword({ email: 'nobody@hoko.in' });
    expect(res).toEqual({ sent: true });
    expect(mail.sendPasswordResetEmail).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('reports manual_pending_integration when SMTP delivery fails (no silent success)', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      name: 'Asha',
      email: 'asha@hoko.in',
    });
    prisma.user.update.mockResolvedValue({});
    mail.sendPasswordResetEmail.mockResolvedValue(false);

    const res = await service.forgotPassword({ email: 'asha@hoko.in' });
    expect(res).toMatchObject({
      sent: true,
      deliveryMode: 'manual_pending_integration',
    });
  });

  it('resets password, clears token, and revokes active sessions', async () => {
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      passwordResetExpiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.update.mockResolvedValue({});
    prisma.userSession.updateMany.mockResolvedValue({ count: 2 });

    const res = await service.resetPassword({
      token: 'plain-reset-token',
      password: 'newsecret123',
    });

    const findFirstArgs = prisma.user.findFirst.mock.calls[0]?.[0] as {
      where: { passwordResetTokenHash: string };
    };
    expect(findFirstArgs.where).toEqual({
      passwordResetTokenHash: 'hashed:plain-reset-token',
    });

    const resetUpdateArgs = prisma.user.update.mock.calls[0]?.[0] as {
      where: { id: string };
      data: {
        passwordHash: string;
        passwordResetTokenHash: null;
        passwordResetExpiresAt: null;
      };
    };
    expect(resetUpdateArgs.where).toEqual({ id: 'u1' });
    expect(resetUpdateArgs.data).toMatchObject({
      passwordHash: 'pw:newsecret123',
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    });

    const revokeArgs = prisma.userSession.updateMany.mock.calls[0]?.[0] as {
      where: { userId: string; revokedAt: null };
      data: { revokedAt: Date };
    };
    expect(revokeArgs.where).toEqual({ userId: 'u1', revokedAt: null });
    expect(revokeArgs.data.revokedAt).toBeInstanceOf(Date);
    expect(res).toEqual({ reset: true });
  });

  it('rejects invalid or expired reset token', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.resetPassword({
        token: 'bad-token-12345',
        password: 'newsecret123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      passwordResetExpiresAt: new Date(Date.now() - 1000),
    });
    await expect(
      service.resetPassword({
        token: 'expired-token-123',
        password: 'newsecret123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('AuthService email verification (link + 8-digit OTP)', () => {
  const prisma: MockPrisma = {
    user: {
      findUnique: jest.fn<unknown, [Record<string, unknown>]>(),
      findFirst: jest.fn<unknown, [Record<string, unknown>]>(),
      update: jest.fn<unknown, [Record<string, unknown>]>(),
    },
    userSession: {
      findUnique: jest.fn<unknown, [Record<string, unknown>]>(),
      updateMany: jest.fn<unknown, [Record<string, unknown>]>(),
    },
    $transaction: jest.fn((fn: (tx: MockPrisma) => unknown) =>
      Promise.resolve(fn(prisma)),
    ),
  };
  const mail = {
    sendPasswordResetEmail: jest.fn<unknown, [Record<string, unknown>]>(),
    sendVerificationEmail: jest.fn<unknown, [Record<string, unknown>]>(),
  };
  const config = { isProduction: false };
  const audit = { log: jest.fn() };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      prisma as never,
      config as never,
      audit as never,
      mail as never,
    );
  });

  it('requestEmailVerification stores both link token hash and 8-digit OTP hash', async () => {
    prisma.user.update.mockResolvedValue({});
    mail.sendVerificationEmail.mockResolvedValue(true);

    const res = await service.requestEmailVerification({
      id: 'u1',
      name: 'Asha',
      email: 'asha@hoko.in',
      sessionId: 's1',
      activeBusinessId: 'b1',
      emailVerifiedAt: null,
    });

    const updateArgs = prisma.user.update.mock.calls[0]?.[0] as {
      data: {
        emailVerificationTokenHash: string;
        emailVerificationOtpHash: string;
        emailVerificationOtpAttempts: number;
      };
    };
    expect(updateArgs.data.emailVerificationTokenHash).toBe(
      'hashed-reset-token',
    );
    expect(updateArgs.data.emailVerificationOtpHash).toMatch(/^[0-9a-f]{64}$/);
    expect(updateArgs.data.emailVerificationOtpAttempts).toBe(0);
    expect(mail.sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'asha@hoko.in',
        token: 'plain-reset-token',
        otp: '48291037',
      }),
    );
    expect(res).toMatchObject({
      alreadyVerified: false,
      deliveryMode: 'email',
      devVerificationToken: 'plain-reset-token',
      devVerificationOtp: '48291037',
    });
  });

  it('verifies with link token and clears both token and OTP hashes', async () => {
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      emailVerificationExpiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.update.mockResolvedValue({});

    const res = await service.confirmEmailVerification({
      token: 'ht_verify_valid_link_token',
    });

    expect(res.verified).toBe(true);
    const updateArgs = prisma.user.update.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(updateArgs.data).toMatchObject({
      emailVerificationTokenHash: null,
      emailVerificationOtpHash: null,
      emailVerificationOtpAttempts: 0,
      emailVerificationExpiresAt: null,
    });
  });

  it('verifies with 8-digit OTP via email or active Bearer session and locks after 5 wrong attempts', async () => {
    const actualUtil =
      jest.requireActual<typeof import('./password.util')>('./password.util');
    const otpHash = actualUtil.hashEmailOtp('u1', '48291037');

    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'asha@hoko.in',
      emailVerificationOtpHash: otpHash,
      emailVerificationOtpAttempts: 4,
      emailVerificationExpiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.update.mockResolvedValue({});

    await expect(
      service.confirmEmailVerification({
        email: 'asha@hoko.in',
        otp: '00000000',
      }),
    ).rejects.toThrow(/too many invalid attempts/i);

    const lockArgs = prisma.user.update.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(lockArgs.data).toMatchObject({
      emailVerificationOtpAttempts: 5,
      emailVerificationOtpHash: null,
    });

    prisma.userSession.findUnique.mockResolvedValue({
      id: 's1',
      activeBusinessId: 'b1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'u1',
        name: 'Asha',
        email: 'asha@hoko.in',
        emailVerifiedAt: null,
      },
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'asha@hoko.in',
      emailVerificationOtpHash: otpHash,
      emailVerificationOtpAttempts: 0,
      emailVerificationExpiresAt: new Date(Date.now() + 60_000),
    });

    const verified = await service.confirmEmailVerification(
      { token: '4829 1037' },
      'Bearer ht_sess_valid',
    );
    expect(verified.verified).toBe(true);
  });
});
