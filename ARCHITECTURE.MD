# Hoko Travel — Architecture

## Stack
- **Frontend**: React + TypeScript + Vite (`frontend/hoko-travel-app`), React Router, TanStack Query, React Hook Form + Zod, Tailwind CSS v4, shadcn/ui (Radix) components in `src/components/ui` (vendor; file-size rule exempt), Lucide icons, Sonner toasts, Vitest + Testing Library, Playwright (core/chromium) for UI verification.
- **Backend**: NestJS + TypeScript (`backend`), Prisma/Postgres (existing). Frontend consumes REST API (`/api/v1`); backend is shared with another frontend — do not break/change for frontend-only issues.
- **Auth/session**: token + active business stored in localStorage (`hoko_travel_token`, `hoko_travel_business_id`); session context provides user/business/role/subscription.

## Frontend structure (feature-first)
- `src/app/` — shell, router, top/bottom/rail nav, split layout.
- `src/features/<domain>/` — pages, components, data helpers, API/types for a domain (clients, bookings, billing, reports, settings, team, profile, subscription, auth, dashboard).
- `src/components/` — shared UI (`ui/` vendor, `shared/` app-level).
- `src/lib/` — api client, query keys, session, format/date/money helpers, types, utils.
- `src/pages/` — small shared page helpers (fields/form bits).

## Key technical decisions
- **Data fetching**: TanStack Query with query-key factories (`src/lib/query-keys.ts`); mutations invalidate relevant keys. Lists use paginated fetch helpers (e.g. `fetchAllInvoices/fetchAllReceipts` bounded page walk) where full-set client reporting is needed.
- **Forms/validation**: React Hook Form + Zod schemas; server errors surfaced via `ApiError`/`FormError`.
- **Routing/layout**: protected app shell; master-detail uses `SplitLayout` (40/60, `lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`, sticky left pane, detail right). Detail routes (`/clients/:id`, `/bookings/:id`, `/invoices/:id`) render inside split with the list.
- **Create flows**: booking/client create-open via query param (`?new=1`) and popup dialogs (`BookingCreateDialog` stepper, `ClientFormDialog`); dialog close must not undo navigation to newly created detail.
- **Money**: paise integers from API; display via `formatPaiseWhole`/format helpers.
- **CSV export**: client-side CSV generation/download (`features/reports/data/csv.ts`); cells are RFC-4180 escaped and formula-trigger-neutralized (security hardening).
- **Performance**: memoized derived report data (`useMemo`), bounded list fetches, no heavy global state. No Redux/Zustand; session/context + React Query.
- **Security**: no `dangerouslySetInnerHTML`; React escaping by default; tokens handled by API/session layer; backend enforces authz/roles. CSV export neutralizes spreadsheet formula cells.
- **Constraints**: no source file > 200 lines (except `src/components/ui/*`); reuse existing patterns; keep changes smallest complete diff.

## Commands (frontend)
Run from `frontend/hoko-travel-app/`:
- `npm run dev` — dev server
- `npm run build` — typecheck/build
- `npm run test:run` — unit tests
