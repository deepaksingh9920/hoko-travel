---
name: db-migrate
description: Run Prisma generate/migrate/seed safely for the local Hoko backend.
disable-model-invocation: true
---

Run from `backend/` (uses `backend/.env`):

1. Confirm intent (migrate dev vs deploy) and that target DB is local/dev.
2. `npm run prisma:generate`
3. Schema change (dev): `npm run prisma:migrate -- --name <name>`
   Deploy existing migrations: `npm run prisma:migrate:deploy`
4. Optional seed (destructive to seed assumptions): `npm run prisma:seed`
5. Verify: `npm run build && npm test`

Never run migrate/seed against a production DB. Report exact commands run.
