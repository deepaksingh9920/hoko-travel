import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import {
  AppConfigService,
  type SmtpConfig,
} from '../config/app-config.service';

const FALLBACK_SMTP_PORT = 587;
const DEFAULT_FRONTEND_URL = 'http://localhost:5173';

interface VerificationEmailParams {
  to: string;
  name: string;
  token: string;
  otp?: string;
  expiresAt: Date;
}

interface PasswordResetEmailParams {
  to: string;
  name: string;
  token: string;
  expiresAt: Date;
}

interface OutgoingMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly smtp: SmtpConfig | null;
  private readonly primaryTransport: Transporter | null;
  private fallbackTransport: Transporter | null = null;

  constructor(private readonly config: AppConfigService) {
    this.smtp = this.config.smtp ?? null;
    this.primaryTransport = this.smtp
      ? this.createTransport(this.smtp, this.smtp.port)
      : null;

    if (!this.smtp) {
      const missing = this.config.smtpMissing?.length
        ? ` Missing: ${this.config.smtpMissing.join(', ')}.`
        : '';
      this.logger.warn(
        `SMTP is not configured. Verification/reset/invite emails will not be delivered.${missing} Set SMTP_* in backend/.env (see .env.example) and restart the backend.`,
      );
    }
  }

  get isConfigured(): boolean {
    return this.smtp !== null;
  }

  async sendVerificationEmail(
    params: VerificationEmailParams,
  ): Promise<boolean> {
    if (!this.smtp) {
      this.logger.warn(
        `Skipped verification email to ${params.to}: SMTP is not configured.`,
      );
      return false;
    }

    const frontendUrl = this.config.frontendUrl || DEFAULT_FRONTEND_URL;
    const verifyUrl = `${frontendUrl}/?verifyToken=${encodeURIComponent(
      params.token,
    )}`;
    const safeName = escapeHtml(params.name || 'there');
    const safeUrl = escapeHtml(verifyUrl);
    const safeToken = escapeHtml(params.token);
    const safeOtp = params.otp ? escapeHtml(params.otp) : undefined;
    const expiresIn = formatExpiry(params.expiresAt);

    const textLines = [
      `Hi ${params.name || 'there'},`,
      '',
      'Thanks for creating your Hoko Travel account. Confirm this email address using either the link or the 8-digit code below.',
      '',
      `Verify your email: ${verifyUrl}`,
      '',
      ...(params.otp
        ? [`8-digit verification code (OTP): ${params.otp}`, '']
        : []),
      `Or enter this verification token in the app: ${params.token}`,
      '',
      `This code and link expire in ${expiresIn}.`,
      '',
      "If you didn't create this account, you can safely ignore this email.",
      '',
      'Hoko Travel',
    ];
    const text = textLines.join('\n');

    const html = buildVerificationHtml({
      name: safeName,
      verifyUrl: safeUrl,
      token: safeToken,
      otp: safeOtp,
      expiresIn,
    });

    return this.send({
      to: params.to,
      subject: 'Verify your Hoko Travel email address',
      text,
      html,
    });
  }

  async sendPasswordResetEmail(
    params: PasswordResetEmailParams,
  ): Promise<boolean> {
    if (!this.smtp) {
      this.logger.warn(
        `Skipped password reset email to ${params.to}: SMTP is not configured.`,
      );
      return false;
    }

    const frontendUrl = this.config.frontendUrl || DEFAULT_FRONTEND_URL;
    const resetUrl = `${frontendUrl}/login?resetToken=${encodeURIComponent(params.token)}`;
    const safeName = escapeHtml(params.name || 'there');
    const safeUrl = escapeHtml(resetUrl);
    const safeToken = escapeHtml(params.token);
    const expiresIn = formatExpiry(params.expiresAt);

    const text = [
      `Hi ${params.name || 'there'},`,
      '',
      'We received a request to reset your Hoko Travel password.',
      '',
      `Reset your password: ${resetUrl}`,
      '',
      `Or enter this reset token in the app: ${params.token}`,
      '',
      `This link expires in ${expiresIn}.`,
      '',
      "If you didn't request this, you can safely ignore this email.",
      '',
      'Hoko Travel',
    ].join('\n');

    const html = buildActionEmailHtml({
      title: 'Reset your password',
      preheader: 'Reset your Hoko Travel password.',
      name: safeName,
      intro:
        'We received a request to reset your Hoko Travel password. Use the button below to choose a new password.',
      actionLabel: 'Reset password',
      actionUrl: safeUrl,
      token: safeToken,
      expiresIn,
    });

    return this.send({
      to: params.to,
      subject: 'Reset your Hoko Travel password',
      text,
      html,
    });
  }

  async sendTestEmail(to: string): Promise<boolean> {
    if (!this.smtp) {
      this.logger.warn(`Skipped test email to ${to}: SMTP is not configured.`);
      return false;
    }

    const frontendUrl = this.config.frontendUrl || DEFAULT_FRONTEND_URL;
    const safeUrl = escapeHtml(frontendUrl);

    const text = [
      'This is a test email from Hoko Travel.',
      '',
      'If you received it, SMTP delivery is configured correctly.',
      '',
      `Web app: ${frontendUrl}`,
      '',
      'Hoko Travel',
    ].join('\n');

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Hoko Travel SMTP test</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f3ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#211d19;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ef;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e7e0d8;border-radius:16px;">
            <tr>
              <td style="padding:28px 32px;">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#b84a1a;">Hoko Travel</div>
                <h1 style="margin:18px 0 0;font-size:22px;line-height:1.3;font-weight:700;">SMTP test successful</h1>
                <p style="margin:14px 0 0;font-size:14px;line-height:1.65;color:#5f5751;">This is a test email from Hoko Travel. If you received it, email delivery is configured correctly.</p>
                <p style="margin:14px 0 0;font-size:13px;line-height:1.6;color:#8a7f76;">Web app: <a href="${safeUrl}" style="color:#b84a1a;">${safeUrl}</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    return this.send({
      to,
      subject: 'Hoko Travel SMTP test',
      text,
      html,
    });
  }

  private async send(message: OutgoingMessage): Promise<boolean> {
    if (!this.smtp || !this.primaryTransport) {
      return false;
    }

    const from = `"${this.smtp.fromName}" <${this.smtp.fromEmail}>`;

    try {
      await this.primaryTransport.sendMail({ from, ...message });
      this.logger.log(`Email "${message.subject}" sent to ${message.to}.`);
      return true;
    } catch (error) {
      this.logger.warn(
        `Primary SMTP delivery on port ${this.smtp.port} failed for ${message.to}: ${describeError(
          error,
        )}`,
      );
    }

    if (this.smtp.port === FALLBACK_SMTP_PORT) {
      return false;
    }

    try {
      this.fallbackTransport ??= this.createTransport(
        this.smtp,
        FALLBACK_SMTP_PORT,
      );
      await this.fallbackTransport.sendMail({ from, ...message });
      this.logger.log(
        `Email "${message.subject}" sent to ${message.to} via port ${FALLBACK_SMTP_PORT} fallback.`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `SMTP delivery failed for ${message.to} on ports ${this.smtp.port} and ${FALLBACK_SMTP_PORT}: ${describeError(
          error,
        )}`,
      );
      return false;
    }
  }

  private createTransport(smtp: SmtpConfig, port: number): Transporter {
    return createTransport({
      host: smtp.host,
      port,
      secure: port === 465,
      auth: {
        user: smtp.username,
        pass: smtp.password,
      },
      connectionTimeout: 12_000,
      greetingTimeout: 12_000,
      socketTimeout: 20_000,
    });
  }
}

function formatExpiry(expiresAt: Date): string {
  const hours = Math.max(
    1,
    Math.round((expiresAt.getTime() - Date.now()) / (60 * 60 * 1000)),
  );
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function buildVerificationHtml(params: {
  name: string;
  verifyUrl: string;
  token: string;
  otp?: string;
  expiresIn: string;
}): string {
  return buildActionEmailHtml({
    title: 'Verify your email address',
    preheader: 'Verify your Hoko Travel email address.',
    name: params.name,
    intro:
      'Thanks for creating your Hoko Travel account. Confirm this email address using the button below or enter the 8-digit verification code in the app.',
    actionLabel: 'Verify email address',
    actionUrl: params.verifyUrl,
    otp: params.otp,
    token: params.token,
    expiresIn: params.expiresIn,
  });
}

function buildActionEmailHtml(params: {
  title: string;
  preheader: string;
  name: string;
  intro: string;
  actionLabel: string;
  actionUrl: string;
  otp?: string;
  token: string;
  expiresIn: string;
}): string {
  const otpBlock = params.otp
    ? `
                <p style="margin:22px 0 0;font-size:13px;line-height:1.65;color:#5f5751;">8-digit verification code (OTP):</p>
                <div style="margin-top:8px;padding:14px 16px;border:1px solid #e7e0d8;border-radius:10px;background:#fbf9f6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:26px;font-weight:700;letter-spacing:0.22em;text-align:center;color:#211d19;">${params.otp}</div>`
    : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${params.title}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f3ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#211d19;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ef;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e0d8;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 0;">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#b84a1a;">Hoko Travel</div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 0;">
                <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:700;color:#211d19;">${params.title}</h1>
                <p style="margin:16px 0 0;font-size:14px;line-height:1.65;color:#5f5751;">Hi ${params.name},</p>
                <p style="margin:10px 0 0;font-size:14px;line-height:1.65;color:#5f5751;">${params.intro}</p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;">
                  <tr>
                    <td style="border-radius:10px;background:#b84a1a;">
                      <a href="${params.actionUrl}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">${params.actionLabel}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:18px 0 0;font-size:13px;line-height:1.65;color:#5f5751;">This link expires in ${params.expiresIn}. If the button does not work, copy this link into your browser:</p>
                <p style="margin:8px 0 0;font-size:12px;line-height:1.6;word-break:break-all;color:#b84a1a;">${params.actionUrl}</p>${otpBlock}
                <p style="margin:22px 0 0;font-size:13px;line-height:1.65;color:#5f5751;">Or enter this token in the app:</p>
                <div style="margin-top:8px;padding:14px 16px;border:1px solid #e7e0d8;border-radius:10px;background:#fbf9f6;font-size:14px;font-weight:700;letter-spacing:0.08em;word-break:break-all;color:#211d19;">${params.token}</div>
                <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#8a7f76;">If you did not request this, you can safely ignore this email.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 28px;">
                <div style="border-top:1px solid #efe9e2;padding-top:18px;font-size:11px;line-height:1.6;color:#8a7f76;">Hoko Travel &middot; Billing and operations for travel agencies</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
