# Hoko Travel Backend

Production-minded REST API backend for **Hoko Travel**, a multi-tenant billing and payment management platform for small and mid-sized Indian travel agencies.

## Technology Stack

- **Language**: TypeScript (`strict: true`)
- **Runtime**: Node.js 22+
- **Framework**: NestJS (`^11.0.1`)
- **ORM**: Prisma (`^6.19.3`)
- **Database**: PostgreSQL with Row-Level Security (RLS)

## Setup & Installation

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env
```

Required:
- `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/hoko_travel?schema=public`

Optional (defaults shown):
- `NODE_ENV=development`
- `PORT=3000`
- `CORS_ORIGIN=http://localhost:5173`

3. Create database (if needed), apply migrations, and generate Prisma Client:

```bash
npm run prisma:generate
npm run prisma:migrate:deploy
```

4. Seed development-only sample data:

```bash
npm run prisma:seed
```

Development seed credentials (non-production only):
- Owner: `owner@hoko-demo.local` / `DemoPass@123`
- Staff: `staff@hoko-demo.local` / `DemoPass@123`

5. Start the API server:

```bash
npm run start:dev
```

API base URL: `http://localhost:3000/api/v1`

## Multi-Tenancy & Security

- Users are global accounts; business access is resolved exclusively from active `Membership` records (`OWNER` / `STAFF`).
- Client-supplied `businessId` in bodies is never trusted; `TenantGuard` verifies `x-business-id` or session `activeBusinessId` against active memberships.
- All business-owned queries run inside `PrismaService.runInTenantContext(businessId, ...)`, which sets transaction-local PostgreSQL `app.current_business_id` for RLS policies defined in `prisma/migrations/202612120002_constraints_and_rls/migration.sql`.

## Financial, GST & Numbering Rules

- All monetary values are stored and calculated in **integer paise** (`BigInt` arithmetic, zero floats).
- Versioned configurable GST/HSN/TCS presets live in `src/invoices/tax-rules.config.ts`.
- Document counters (`PI`, `INV`, `RCP`) are allocated atomically per business, series, and Indian financial year (starting April) inside PostgreSQL transactions.
- Proforma invoices convert into tax invoices on the same `Invoice` record while preserving `proformaNumber`.
- Payment status (`PAID`, `PARTIAL`, `OVERDUE_PARTIAL`, `OVERDUE`, `UNPAID`) is derived dynamically from active payments and payment schedules (cancelled invoices have `null` status).

## Email Verification

Verification emails are delivered over SMTP (Hostinger by default). Configure these variables in `.env`:

- `SMTP_HOST` (e.g. `smtp.hostinger.com`)
- `SMTP_PORT` (default `465`; automatically falls back to `587` STARTTLS on failure)
- `SMTP_USERNAME`
- `SMTP_PASSWORD`
- `SMTP_FROM_NAME` (default `Hoko Travel`)
- `SMTP_FROM_EMAIL`
- `FRONTEND_URL` (public web app URL used in verification links; falls back to the first `CORS_ORIGIN`)

`/api/v1/auth/register` and `/api/v1/auth/verify-email/request` generate and store hashed verification tokens, then send a branded verification email. The response reports `deliveryMode: "email"` when the email is accepted by SMTP, or `"manual_pending_integration"` when SMTP is not configured. `devVerificationToken` is returned only outside production.

When `SMTP_PASSWORD` is blank, outbound email is disabled and the API keeps the manual token flow so local development still works.

### Testing email delivery

Send a one-off test message through the configured SMTP settings:

```bash
npm run test:email -- you@example.com
```

The recipient is optional and defaults to `SMTP_USERNAME`. The script loads `backend/.env`, prints the SMTP host and sender, and exits non-zero if delivery fails. On a deployed server you can run the compiled version instead:

```bash
node dist/mail/send-test-email.js you@example.com
```

For `deploy.py`, add the same `SMTP_*` values (and optionally `FRONTEND_URL`) to `.deploy.env`. The deploy script writes them into the server `.env` on fresh installs and safely appends any missing keys on existing installs without overwriting values you already set.

## Validation & Test Commands

```bash
npm run build
npm run lint
npm test
npm run test:e2e
```
