import { Injectable } from '@nestjs/common';

export type NodeEnv = 'development' | 'test' | 'production';

export interface SmtpConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

const VALID_NODE_ENVS: ReadonlySet<string> = new Set([
  'development',
  'test',
  'production',
]);

const DEFAULT_FRONTEND_URL = 'http://localhost:5173';

/**
 * Central typed configuration provider validated at application startup.
 */
@Injectable()
export class AppConfigService {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly corsOrigins: string[];
  readonly databaseUrl: string;
  readonly frontendUrl: string;
  readonly smtp: SmtpConfig | null;
  readonly smtpMissing: string[];

  constructor() {
    this.nodeEnv = this.parseNodeEnv(process.env.NODE_ENV);
    this.port = this.parsePort(process.env.PORT);
    this.corsOrigins = this.parseCorsOrigins(process.env.CORS_ORIGIN);
    this.databaseUrl = this.parseDatabaseUrl(process.env.DATABASE_URL);
    this.frontendUrl = this.parseFrontendUrl(process.env.FRONTEND_URL);
    const parsed = this.parseSmtpConfig();
    this.smtp = parsed.config;
    this.smtpMissing = parsed.missing;
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  private parseNodeEnv(raw?: string): NodeEnv {
    const value = (raw ?? 'development').trim();
    if (!VALID_NODE_ENVS.has(value)) {
      throw new Error(
        `Invalid NODE_ENV "${value}". Expected one of: development, test, production.`,
      );
    }
    return value as NodeEnv;
  }

  private parsePort(raw?: string): number {
    if (!raw || raw.trim() === '') {
      return 3000;
    }
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      throw new Error(
        `Invalid PORT "${raw}". Expected an integer between 1 and 65535.`,
      );
    }
    return parsed;
  }

  private parseCorsOrigins(raw?: string): string[] {
    const value = raw?.trim() || 'http://localhost:5173';
    return value
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
  }

  private parseDatabaseUrl(raw?: string): string {
    const value = raw?.trim();
    if (!value) {
      throw new Error(
        'Missing required environment variable DATABASE_URL. Copy .env.example to .env and configure your PostgreSQL connection string.',
      );
    }
    if (
      !value.startsWith('postgresql://') &&
      !value.startsWith('postgres://')
    ) {
      throw new Error(
        'Invalid DATABASE_URL. Connection string must start with postgresql:// or postgres://.',
      );
    }
    return value;
  }

  private parseFrontendUrl(raw?: string): string {
    const value = raw?.trim() || this.corsOrigins[0] || DEFAULT_FRONTEND_URL;
    return value.replace(/\/+$/, '');
  }

  private parseSmtpConfig(): { config: SmtpConfig | null; missing: string[] } {
    const host = process.env.SMTP_HOST?.trim();
    const username = process.env.SMTP_USERNAME?.trim();
    const password = process.env.SMTP_PASSWORD;
    const fromEmail =
      process.env.SMTP_FROM_EMAIL?.trim() || username || undefined;

    const missing: string[] = [];
    if (!host) missing.push('SMTP_HOST');
    if (!username) missing.push('SMTP_USERNAME');
    if (!password) missing.push('SMTP_PASSWORD');
    if (!fromEmail) missing.push('SMTP_FROM_EMAIL');

    if (missing.length > 0) {
      return { config: null, missing };
    }

    return {
      config: {
        host: host!,
        port: this.parseSmtpPort(process.env.SMTP_PORT),
        username: username!,
        password: password!,
        fromName: process.env.SMTP_FROM_NAME?.trim() || 'Hoko Travel',
        fromEmail: fromEmail!,
      },
      missing: [],
    };
  }

  private parseSmtpPort(raw?: string): number {
    if (!raw || raw.trim() === '') {
      return 465;
    }
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535
      ? parsed
      : 465;
  }
}
