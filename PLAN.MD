# Hoko Travel — Plan

## What the product is
Hoko Travel is a travel-agency operations app for a small team (owner/staff) to run day-to-day work in one place:
- **Clients**: create/manage client records (contact/GST/travel docs), see a client’s bookings and invoices.
- **Bookings**: create bookings for a client with trip details, travellers, and services (flight/hotel/cab/etc.), track money status (due/partial/paid).
- **Invoices**: generate invoices from bookings (proforma/tax invoice), track payment status (unpaid/partial/paid/overdue).
- **Payments/Receipts**: record payments against invoices and see receipt history.
- **Reports**: sales/GST/receipts/outstanding views with date filter and CSV export.
- **Team**: owner invites/manages members and roles.
- **Settings**: business profile, payment/bank details, document/numbering defaults.
- **Subscription/Profile**: workspace subscription state and user profile.

## How we execute
- Work page-by-page/flow-by-flow; verify in browser (Playwright) and with tests.
- Follow TDD for logic/bug fixes: red → green → refactor at the agreed seam.
- Before implementing, check local/global skills and apply relevant ones (UI: `frontend-ui-engineering`, `modern-web-guidance` mandatory; design/quality/review/testing/security skills as relevant). Use `ponytail` discipline for smallest complete change.
- Keep changes consistent with existing patterns; logic in `lib/`, no source file over 200 lines (vendor `components/ui` exempt).
- No backend changes for frontend-only issues (backend is shared). Do not treat old `DESIGN.md` as source of truth.

## Current status (done)
- Auth/session shell, dashboard, nav (desktop rail + mobile 4 tabs + More sheet).
- Header: no workspace dropdown in header; contextual per-page Create action; universal search (desktop inline, mobile dialog). Workspace switcher removed from rail (no workspace/profile change control there).
- Clients/Bookings/Invoices: 40/60 master-detail split on large screens (list left, detail right), full-page detail on small screens; first item auto-opens on desktop.
- Booking create is a popup stepper (`?new=1`) with traveller + service capture; travel start required (date, defaults today). Client picker supports search + “New client” toggle and top-3 frequent clients.
- Client create/edit is a popup; invoice create is a popup.
- Detail pages restyled into aligned summary cards (2-col grids, totals/money rows).
- Reports redesigned to 40/60: filters + GST overview (left) and detailed register with tabs (right). CSV formula-injection neutralized (tests added).
- Profile/Team/Settings/Subscription redesigned to consistent 40/60 panel layouts.
- Scrollbars hidden app-wide (scroll still works).

## Pending / next
- Visual QA pass on real browser (desktop + mobile) for all redesigned pages (reports/profile/team/settings/subscription/detail split alignment) and fix any spacing/alignment issues found.
- Confirm booking “new booking” flow end-to-end with real create (traveller/service saved) and no accidental submit.
- Confirm report numbers match business expectation (search currently filters Sales rows; KPI/GST/Outstanding totals are date-filtered).
- Clean remaining dead/unused UI (e.g. unused switcher leftovers only if any) and keep docs in sync.
- Any new feature: define smallest scope, add/adjust test first, implement, then Playwright verify.
