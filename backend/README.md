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

## Email Verification Note (V1)

Email delivery is intentionally not wired to an external SMTP/email provider in V1. `/api/v1/auth/register` and `/api/v1/auth/verify-email/request` generate and store hashed verification tokens and document `deliveryMode: "manual_pending_integration"` (returning `devVerificationToken` only outside production).

## Validation & Test Commands

```bash
npm run build
npm run lint
npm test
npm run test:e2e
```
