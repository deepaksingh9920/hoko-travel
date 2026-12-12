import { Injectable } from '@nestjs/common';

export type NodeEnv = 'development' | 'test' | 'production';

const VALID_NODE_ENVS: ReadonlySet<string> = new Set([
  'development',
  'test',
  'production',
]);

/**
 * Central typed configuration provider validated at application startup.
 */
@Injectable()
export class AppConfigService {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly corsOrigins: string[];
  readonly databaseUrl: string;

  constructor() {
    this.nodeEnv = this.parseNodeEnv(process.env.NODE_ENV);
    this.port = this.parsePort(process.env.PORT);
    this.corsOrigins = this.parseCorsOrigins(process.env.CORS_ORIGIN);
    this.databaseUrl = this.parseDatabaseUrl(process.env.DATABASE_URL);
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
}
