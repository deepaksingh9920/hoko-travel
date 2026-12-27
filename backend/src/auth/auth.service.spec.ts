import { BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';

jest.mock('./password.util', () => {
  const actual = jest.requireActual('./password.util');
  return {
    ...actual,
    generateOpaqueToken: jest.fn(() => ({ token: 'plain-reset-token', tokenHash: 'hashed-reset-token' })),
    hashOpaqueToken: jest.fn((t: string) => `hashed:${t}`),
    hashPassword: jest.fn((p: string) => `pw:${p}`),
  };
});

describe('AuthService password reset (review fix)', () => {
  const prisma = {
    user: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    userSession: { updateMany: jest.fn() },
    $transaction: jest.fn(async (fn: any) => fn(prisma)),
  };
  const mail = { sendPasswordResetEmail: jest.fn() };
  const config = { isProduction: false };
  const audit = { log: jest.fn() };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma as any, config as any, audit as any, mail as any);
  });

  it('stores reset token hash and sends reset email for a known user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', name: 'Asha', email: 'asha@hoko.in' });
    prisma.user.update.mockResolvedValue({});
    mail.sendPasswordResetEmail.mockResolvedValue(true);

    const res = await service.forgotPassword({ email: 'asha@hoko.in' });

    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'u1' },
      data: expect.objectContaining({
        passwordResetTokenHash: 'hashed-reset-token',
        passwordResetExpiresAt: expect.any(Date),
      }),
    }));
    expect(mail.sendPasswordResetEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'asha@hoko.in',
      name: 'Asha',
      token: 'plain-reset-token',
      expiresAt: expect.any(Date),
    }));
    expect(res).toEqual(expect.objectContaining({ sent: true, deliveryMode: 'email' }));
    expect((res as any).devResetToken).toBe('plain-reset-token'); // non-prod helper
  });

  it('returns sent=true without leaking existence for unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const res = await service.forgotPassword({ email: 'nobody@hoko.in' });
    expect(res).toEqual({ sent: true });
    expect(mail.sendPasswordResetEmail).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('reports manual_pending_integration when SMTP delivery fails (no silent success)', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', name: 'Asha', email: 'asha@hoko.in' });
    prisma.user.update.mockResolvedValue({});
    mail.sendPasswordResetEmail.mockResolvedValue(false);

    const res = await service.forgotPassword({ email: 'asha@hoko.in' });
    expect(res).toEqual(expect.objectContaining({ sent: true, deliveryMode: 'manual_pending_integration' }));
  });

  it('resets password, clears token, and revokes active sessions', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'u1', passwordResetExpiresAt: new Date(Date.now() + 60_000) });
    prisma.user.update.mockResolvedValue({});
    prisma.userSession.updateMany.mockResolvedValue({ count: 2 });

    const res = await service.resetPassword({ token: 'plain-reset-token', password: 'newsecret123' });

    expect(prisma.user.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { passwordResetTokenHash: 'hashed:plain-reset-token' },
    }));
    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'u1' },
      data: expect.objectContaining({
        passwordHash: 'pw:newsecret123',
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      }),
    }));
    expect(prisma.userSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'u1', revokedAt: null },
      data: expect.objectContaining({ revokedAt: expect.any(Date) }),
    }));
    expect(res).toEqual({ reset: true });
  });

  it('rejects invalid or expired reset token', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(service.resetPassword({ token: 'bad-token-12345', password: 'newsecret123' }))
      .rejects.toBeInstanceOf(BadRequestException);

    prisma.user.findFirst.mockResolvedValue({ id: 'u1', passwordResetExpiresAt: new Date(Date.now() - 1000) });
    await expect(service.resetPassword({ token: 'expired-token-123', password: 'newsecret123' }))
      .rejects.toBeInstanceOf(BadRequestException);
  });
});
