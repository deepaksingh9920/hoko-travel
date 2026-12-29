import { MailService } from './mail.service';
import { AppConfigService } from '../config/app-config.service';
import { createTransport } from 'nodemailer';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

const createTransportMock = createTransport as jest.Mock;

function makeConfig(
  overrides: Partial<AppConfigService> = {},
): AppConfigService {
  return {
    nodeEnv: 'test',
    isProduction: false,
    frontendUrl: 'https://app.hoko.test',
    smtp: {
      host: 'smtp.hostinger.com',
      port: 465,
      username: 'noreply@hokoriam.com',
      password: 'secret',
      fromName: 'Hoko Travel',
      fromEmail: 'noreply@hokoriam.com',
    },
    ...overrides,
  } as unknown as AppConfigService;
}

interface SentMessage {
  from?: string;
  to?: string;
  subject?: string;
  text?: string;
  html?: string;
}
describe('MailService', () => {
  let sendMailMock: jest.Mock<Promise<{ messageId: string }>, [SentMessage]>;

  beforeEach(() => {
    jest.clearAllMocks();
    sendMailMock = jest
      .fn<Promise<{ messageId: string }>, [SentMessage]>()
      .mockResolvedValue({ messageId: '1' });
    createTransportMock.mockReturnValue({ sendMail: sendMailMock });
  });

  it('reports not configured when smtp is missing', async () => {
    const service = new MailService(makeConfig({ smtp: null }));
    expect(service.isConfigured).toBe(false);
    await expect(
      service.sendVerificationEmail({
        to: 'a@b.com',
        name: 'A',
        token: 'tok',
        expiresAt: new Date(Date.now() + 3600_000),
      }),
    ).resolves.toBe(false);
    expect(createTransportMock).not.toHaveBeenCalled();
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('sends verification email with verify link and token', async () => {
    const service = new MailService(makeConfig());
    const expiresAt = new Date(Date.now() + 2 * 3600_000);

    const sent = await service.sendVerificationEmail({
      to: 'user@example.com',
      name: 'Amit',
      token: 'verify-token-123',
      otp: '48291037',
      expiresAt,
    });

    expect(sent).toBe(true);
    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        auth: { user: 'noreply@hokoriam.com', pass: 'secret' },
      }),
    );
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const msg = sendMailMock.mock.calls[0]?.[0];
    expect(msg.from).toBe('"Hoko Travel" <noreply@hokoriam.com>');
    expect(msg.to).toBe('user@example.com');
    expect(msg.subject).toMatch(/verify/i);
    expect(msg.text).toContain(
      'https://app.hoko.test/?verifyToken=verify-token-123',
    );
    expect(msg.text).toContain('48291037');
    expect(msg.text).toContain('verify-token-123');
    expect(msg.html).toContain(
      'https://app.hoko.test/?verifyToken=verify-token-123',
    );
    expect(msg.html).toContain('48291037');
    expect(msg.html).toContain('verify-token-123');
  });

  it('sends password reset email with reset link and token', async () => {
    const service = new MailService(makeConfig());
    const expiresAt = new Date(Date.now() + 3600_000);

    const sent = await service.sendPasswordResetEmail({
      to: 'user@example.com',
      name: 'Amit',
      token: 'reset-token-abc',
      expiresAt,
    });

    expect(sent).toBe(true);
    const msg = sendMailMock.mock.calls[0]?.[0];
    expect(msg.to).toBe('user@example.com');
    expect(msg.subject).toMatch(/reset/i);
    expect(msg.text).toContain(
      'https://app.hoko.test/login?resetToken=reset-token-abc',
    );
    expect(msg.text).toContain('reset-token-abc');
    expect(msg.html).toContain(
      'https://app.hoko.test/login?resetToken=reset-token-abc',
    );
  });

  it('sends test email to recipient', async () => {
    const service = new MailService(makeConfig());
    const sent = await service.sendTestEmail('me@example.com');
    expect(sent).toBe(true);
    const msg = sendMailMock.mock.calls[0]?.[0];
    expect(msg.to).toBe('me@example.com');
    expect(msg.subject).toMatch(/smtp test/i);
  });

  it('falls back to port 587 when primary port fails', async () => {
    const primary = {
      sendMail: jest.fn().mockRejectedValue(new Error('timeout')),
    };
    const fallback = {
      sendMail: jest.fn().mockResolvedValue({ messageId: '2' }),
    };
    createTransportMock.mockImplementation((opts: { port: number }) =>
      opts.port === 465 ? primary : fallback,
    );

    const service = new MailService(makeConfig());
    const sent = await service.sendTestEmail('me@example.com');

    expect(sent).toBe(true);
    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ port: 465, secure: true }),
    );
    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ port: 587, secure: false }),
    );
    expect(primary.sendMail).toHaveBeenCalledTimes(1);
    expect(fallback.sendMail).toHaveBeenCalledTimes(1);
  });

  it('does not fallback when configured port is already 587', async () => {
    const transport = {
      sendMail: jest.fn().mockRejectedValue(new Error('auth failed')),
    };
    createTransportMock.mockReturnValue(transport);
    const service = new MailService(
      makeConfig({ smtp: { ...makeConfig().smtp!, port: 587 } }),
    );

    const sent = await service.sendTestEmail('me@example.com');

    expect(sent).toBe(false);
    expect(createTransportMock).toHaveBeenCalledTimes(1);
    expect(transport.sendMail).toHaveBeenCalledTimes(1);
  });

  it('returns false when both primary and fallback fail', async () => {
    const primary = { sendMail: jest.fn().mockRejectedValue(new Error('p')) };
    const fallback = { sendMail: jest.fn().mockRejectedValue(new Error('f')) };
    createTransportMock.mockImplementation((opts: { port: number }) =>
      opts.port === 465 ? primary : fallback,
    );
    const service = new MailService(makeConfig());
    await expect(service.sendTestEmail('me@example.com')).resolves.toBe(false);
  });
});
