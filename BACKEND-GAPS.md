# Backend gaps — frontend features waiting on the API

Features are implemented in the frontend (`frontend/hoko-travel-app/`) and call these endpoints,
but the backend does not provide them yet. Each entry lists what the frontend already sends and
what the backend needs to build.

Status legend: **needed now** = the UI is unreachable/broken until built.

---

## 1. Password reset (Forgot password) — needed now

**Frontend (done):**
- `POST /auth/forgot-password` body `{ email }` → `{ sent: true, deliveryMode?, devResetToken?, expiresAt? }`
  (`src/features/auth/api/auth.ts` → `forgotPassword`), rendered by `ForgotPasswordForm`
  (`src/features/auth/components/recovery-forms.tsx`) from the “Forgot password?” link on the login form.
- `POST /auth/reset-password` body `{ token, password }` → `{ reset: true }`
  (`resetPassword`), rendered by `ResetPasswordForm`, which is opened from `/login?resetToken=<token>`
  (the link inside the reset email).

**Backend to build:**
1. `User.passwordResetTokenHash` (nullable) + `User.passwordResetExpiresAt` (nullable) columns + migration.
2. `POST /auth/forgot-password`:
   - always respond `{ sent: true }` for unknown emails (no account enumeration);
   - for a known user: generate an opaque token (same `generateOpaqueToken` helper as email
     verification), store the **hash** with a TTL (~60 min), and send an email containing
     `<FRONTEND_URL>/login?resetToken=<token>` using `MailService`;
   - return `devResetToken` when mail delivery falls back to `manual_pending_integration`
     (mirrors `devVerificationToken` in `auth.service.ts`).
3. `POST /auth/reset-password`:
   - validate token + expiry, set the new bcrypt-hashed password,
   - clear the reset columns, **revoke all existing sessions** for that user,
   - respond `{ reset: true }`.
4. Rate limiting/lockout on repeated forgot-password calls for the same account.

---

## 2. Booking amount charged (package cost) — needed now

**Frontend (done):**
- Booking create/update payload accepts `amountChargedPaise` (integer paise, optional) and
  `advanceReceivedPaise` (integer paise, optional), and the booking form/detail render them as
  “Amount charged (package cost)” and “Advance received”. See `src/features/bookings/`
  (`BookingForm`, `BookingDetailPage`).

**Backend to build:**
1. `Booking.amountChargedPaise Int?` and `Booking.advanceReceivedPaise Int?` columns + migration
   (`prisma migrate dev`).
2. Accept and validate both (integer ≥ 0, ≤ 2_000_000_000) in `bookings.service.ts`
   `create` / `update`, and include them in the list/detail responses.
3. Reject unknown/unsupported keys consistently with the current validator style.

---

## 3. Void payment restricted to super admins (item 23) — needed now

**Frontend (done):** the “Void payment” action is hidden unless the signed-in member has the
required role (and the backend reports the capability).

**Backend to build:**
- `POST /payments/:id/void` currently has no `@Roles(...)` restriction. Add
  `@Roles(MembershipRole.OWNER, MembershipRole.ADMIN)` (or a dedicated `SUPER_ADMIN` role if that
  is the intended model) via `RolesGuard`, and expose the actor’s role in `GET /payments` detail
  responses so the UI can show/hide the action consistently.

---

## 4. Audit trail surfaced in the UI (item 30) — partial

**Frontend (done):** void/cancel actions call the audit endpoints and the invoice/booking detail
pages show an activity list.

**Backend to build / verify:**
- `AuditLogsService.record` already runs for `INVOICE_CREATED`, `INVOICE_CONVERTED`,
  `INVOICE_CANCELLED`, and payment void. Confirm **payment void** writes an entry with
  `entity: 'Payment'`, `action: 'PAYMENT_VOIDED'`, and that booking cancel writes
  `BOOKING_CANCELLED` — if not, add those records so the UI list is complete.

---

## 5. Agency QR code on invoices (item 31) — needed now

**Frontend (done):** `GET /auth/me` / invoice detail responses are read as `business.qrCodeUrl`;
when present, the invoice document footer renders the QR image in “How to pay”
(`src/features/billing/components/InvoiceDocumentFooter.tsx`).

**Backend to build:**
1. `Business.qrCodeUrl` (nullable text) column + migration.
2. Accept it in `settings` update (`business.service.ts`) with URL validation, and return it as
   `qrCodeUrl` in business summaries/details used by the invoice document.

---

## 6. Invite to workspace — email never sent (item 24) — needed now

**Frontend (done):** the invite form posts `/memberships/invite`, shows the backend error inline
(e.g. “User does not exist yet. Provide name…”) and hints that Name is required for people
without an account (`src/features/team/pages/TeamPage.tsx`).

**Backend to build:**
1. `memberships.service.ts inviteMember` currently creates the user with a random password and
   **never sends anything** — the invited person has no way to sign in. After the transaction,
   send an invite/set-password email (link to `<FRONTEND_URL>/login?resetToken=…` or a dedicated
   invite-token flow) via `MailService`.
2. Environment: `MailService` reports `deliveryMode: 'manual_pending_integration'` because
   `SMTP_*` env vars are unset — configure SMTP so verification/reset/invite emails actually go out.

---

## 7. Booking passenger counts (item 9/18) — verify

Frontend shows Adult / Child / Infant counts from the travellers already recorded on the booking
(`paxType`). Backend already returns `_count.travellers` filtered by `deletedAt: null`. If counts
still look wrong, check that booking create persists all three pax types in one transaction.
