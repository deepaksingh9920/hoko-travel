---
name: project-conventions
description: Hoko Travel code conventions. Apply when writing or reviewing frontend or backend code in this repo.
user-invocable: false
---

## Hoko Travel conventions

- Frontend app: `frontend/hoko-travel-app/` (React 19/Vite 8/TS/Tailwind 4/shadcn/TanStack Query/RHF/Zod). Backend: `backend/` (NestJS/Prisma/Postgres). Old `frontend/hoko-travel/` is reference only.
- No source file over 200 lines (except `src/components/ui/*`). Logic in `lib/`, not in `app/`. Reuse existing components/helpers/patterns before adding new ones.
- Never edit `src/components/ui/*` (shadcn defaults); style via call-site classes/composition.
- Money is paise integers (integer math). Server is authoritative for invoice totals; frontend preview must match backend calculator.
- TDD for behavior changes: failing test (red) → pass (green) → refactor. Run `npm run test:run` / `npm run build` in `frontend/hoko-travel-app/`; backend `npm test` / `npm run build`.
- `writeAllowed` is fail-closed; subscription fetch failure => read-only + warning. Do not gate reads.
- Keep API/query-key patterns (`src/lib/api/*`, `src/lib/query-keys.ts`). Auth token key: `hoko_travel_token`; business id: `hoko_travel_business_id`.
- Ponytail: smallest complete change, no unnecessary deps/abstraction. Do not touch backend for frontend-only issues.
