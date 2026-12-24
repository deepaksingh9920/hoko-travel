# Backend gaps — frontend features waiting on the API

Features are implemented in the frontend (rontend/hoko-travel-app/). This file tracks what the
backend needed to build and what remains.

Status legend: **done (code)** = implemented in backend code + migration file added (apply migration + regenerate Prisma client). **env** = configuration only.

---

## 1. Password reset (Forgot password) — done (code)

**Frontend:** POST /auth/forgot-password { email } and POST /auth/reset-password { token, password }.

**Backend (implemented):**
- User.passwordResetTokenHash + User.passwordResetExpiresAt added (migration 202612250001_auth_booking_business_gaps).
- POST /auth/forgot-password: returns { sent: true } for unknown emails (no enumeration); for known users stores hashed token (60 min) and emails reset link (/login?resetToken=...), returns devResetToken in non-prod.
- POST /auth/reset-password: validates token+expiry, updates password hash, clears reset fields, revokes all active sessions, returns { reset: true }.
- Email delivery uses MailService.sendPasswordResetEmail (falls back to manual when SMTP not configured).

---

## 2. Booking amount charged / advance received — done (code)

**Frontend:** booking create/update sends mountChargedPaise / dvanceReceivedPaise (integer paise).

**Backend (implemented):**
- Booking.amountChargedPaise Int? + Booking.advanceReceivedPaise Int? (same migration).
- ookings.service.ts create/update validate (int, 0..2_000_000_000, nullable) and persist both; values are returned by existing booking responses.

---

## 3. Void payment restricted to owner — done (code)

**Frontend:** void action hidden for non-OWNER.

**Backend (implemented):** POST /payments/:id/void now requires @Roles(MembershipRole.OWNER). (No ADMIN role exists in schema; frontend gates on OWNER.)

---

## 4. Audit trail surfaced in the UI — verified

- PAYMENT_VOIDED is recorded (entity Payment) — confirmed.
- Invoice created/converted/cancelled are recorded — confirmed.
- Booking deletion records BOOKING_DELETED (existing behavior). If the UI needs a BOOKING_CANCELLED action name, align the action string.

---

## 5. Agency QR code on invoices — done (code)

**Frontend:** renders usiness.qrCodeUrl on the invoice document.

**Backend (implemented):**
- Business.qrCodeUrl added (same migration).
- Accepted in business settings update (qrCodeUrl, nullable, max 2000 chars) and returned by business/me responses.

---

## 6. Invite to workspace email delivery — done (code) / env

**Backend (implemented):** inviting a brand-new user now generates a password-reset token and sends a set-password link via MailService (reuses reset flow).

**Environment:** MailService stays manual_pending_integration until SMTP_* env vars are configured (real delivery requires SMTP).

---

## 7. Booking passenger counts — verify

Backend returns travellers and _count.travellers (deletedAt filtered). If counts still look wrong, verify booking create persists all pax types in one transaction.

---

## Apply notes (local/dev)
- Run cd backend && npm run prisma:generate (restart dev server if the Windows DLL is locked).
- Apply migration: cd backend && npm run prisma:migrate:deploy (or prisma migrate dev on a local dev DB) — never against production without intent.
- Then 
pm run build && npm test.
