/**
 * Standalone SMTP smoke test.
 *
 * Usage (from the backend directory):
 *   npm run test:email -- you@example.com
 *
 * Or, against a built server:
 *   node dist/mail/send-test-email.js you@example.com
 *
 * When no recipient is passed, the message is sent to SMTP_USERNAME.
 */
import 'reflect-metadata';
import { AppConfigService } from '../config/app-config.service';
import { loadEnvFile } from '../config/env.loader';
import { MailService } from './mail.service';

// The mail test never touches the database, but AppConfigService validates
// DATABASE_URL at startup. Use a harmless placeholder when it is unavailable.
const PLACEHOLDER_DATABASE_URL =
  'postgresql://localhost:5432/hoko_travel_smtp_test';

async function main(): Promise<void> {
  loadEnvFile();
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = PLACEHOLDER_DATABASE_URL;
  }

  const config = new AppConfigService();
  const recipient = (process.argv[2] ?? '').trim() || config.smtp?.username;

  if (!config.smtp) {
    const missing = config.smtpMissing.length
      ? ` Missing: ${config.smtpMissing.join(', ')}`
      : '';
    console.error(
      `SMTP is not configured.${missing} Add SMTP_* values to backend/.env (see .env.example), then try again.`,
    );
    process.exitCode = 1;
    return;
  }

  if (!recipient) {
    console.error(
      'No recipient. Pass one: npm run test:email -- you@example.com',
    );
    process.exitCode = 1;
    return;
  }

  console.log(`SMTP host: ${config.smtp.host}:${config.smtp.port}`);
  console.log(`From:      ${config.smtp.fromName} <${config.smtp.fromEmail}>`);
  console.log(`To:        ${recipient}`);
  console.log('Sending test email...');

  const mail = new MailService(config);
  const sent = await mail.sendTestEmail(recipient);

  if (!sent) {
    console.error(
      'Test email failed. Check SMTP_HOST, SMTP_PORT, SMTP_USERNAME and SMTP_PASSWORD.',
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `Test email accepted by ${config.smtp.host}. Check ${recipient} (and the spam folder).`,
  );
}

void main();
