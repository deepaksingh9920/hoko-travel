import { AppConfigService } from './app-config.service';

const BASE_ENV = {
  NODE_ENV: 'test',
  PORT: '3000',
  DATABASE_URL:
    'postgresql://postgres:pw@localhost:5432/hoko_travel?schema=public',
  CORS_ORIGIN: 'http://localhost:5173',
  FRONTEND_URL: 'http://localhost:5173',
};

function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
  const prev: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

describe('AppConfigService SMTP config', () => {
  it('returns null smtp when required vars are missing', () => {
    withEnv(
      {
        ...BASE_ENV,
        SMTP_HOST: undefined,
        SMTP_USERNAME: undefined,
        SMTP_PASSWORD: undefined,
        SMTP_FROM_EMAIL: undefined,
        SMTP_PORT: undefined,
      },
      () => {
        const config = new AppConfigService();
        expect(config.smtp).toBeNull();
        expect(config.smtpMissing).toEqual([
          'SMTP_HOST',
          'SMTP_USERNAME',
          'SMTP_PASSWORD',
          'SMTP_FROM_EMAIL',
        ]);
      },
    );
  });

  it('parses full SMTP config from env', () => {
    withEnv(
      {
        ...BASE_ENV,
        SMTP_HOST: 'smtp.hostinger.com',
        SMTP_PORT: '465',
        SMTP_USERNAME: 'noreply@hokoriam.com',
        SMTP_PASSWORD: 'secret',
        SMTP_FROM_NAME: 'Hoko Travel',
        SMTP_FROM_EMAIL: 'noreply@hokoriam.com',
      },
      () => {
        const config = new AppConfigService();
        expect(config.smtp).toEqual({
          host: 'smtp.hostinger.com',
          port: 465,
          username: 'noreply@hokoriam.com',
          password: 'secret',
          fromName: 'Hoko Travel',
          fromEmail: 'noreply@hokoriam.com',
        });
        expect(config.smtpMissing).toEqual([]);
      },
    );
  });

  it('defaults smtp port to 465 and fromName/fromEmail', () => {
    withEnv(
      {
        ...BASE_ENV,
        SMTP_HOST: 'smtp.hostinger.com',
        SMTP_PORT: undefined,
        SMTP_USERNAME: 'noreply@hokoriam.com',
        SMTP_PASSWORD: 'secret',
        SMTP_FROM_NAME: undefined,
        SMTP_FROM_EMAIL: undefined,
      },
      () => {
        const config = new AppConfigService();
        expect(config.smtp).toEqual({
          host: 'smtp.hostinger.com',
          port: 465,
          username: 'noreply@hokoriam.com',
          password: 'secret',
          fromName: 'Hoko Travel',
          fromEmail: 'noreply@hokoriam.com',
        });
      },
    );
  });

  it('treats blank password as not configured', () => {
    withEnv(
      {
        ...BASE_ENV,
        SMTP_HOST: 'smtp.hostinger.com',
        SMTP_USERNAME: 'noreply@hokoriam.com',
        SMTP_PASSWORD: '',
        SMTP_FROM_EMAIL: 'noreply@hokoriam.com',
      },
      () => {
        const config = new AppConfigService();
        expect(config.smtp).toBeNull();
        expect(config.smtpMissing).toContain('SMTP_PASSWORD');
      },
    );
  });
});
