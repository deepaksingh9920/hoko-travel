# Agent Instructions (Hoko Travel)

## Default rule (always)
For every task, even with a detailed user prompt, first check relevant skills and follow them before implementing.

1. **Check local/project skills first**: `frontend/hoko-travel-app/.agents/skills/` (especially `using-agent-skills`, then task-relevant: `frontend-ui-engineering`, `modern-web-guidance` mandatory for UI/CSS/JS, `test-driven-development`, `code-review-and-quality`, `security-and-hardening`, `performance-optimization`, `browser-testing-with-devtools`, `debugging-and-error-recovery`, `planning-and-task-breakdown`, `spec-driven-development`, etc.).
2. **Check available runtime/global skills** and load matching ones (design/UI: `frontend-design`, `impeccable`, `design-taste-frontend`, `ui-ux-pro-max`, etc.; use `ponytail`/`ponytail-*` for small/safe changes, review, audit as relevant).
3. **If no installed skill fits**: use the `find-skills` skill (Vercel skills discovery) to find an appropriate skill, install/use it if available. If still no luck, proceed on your own with best judgment.
4. Briefly state which skills you applied.

## How to work
- **Ponytail/default**: smallest complete change that fully solves the task. Reuse existing patterns/components/helpers; no unnecessary abstraction/deps.
- **Reuse code first**: before creating new code, check for existing components, helpers, hooks, types, and patterns in the codebase and reuse them. Do not duplicate logic/UI.
- **TDD for behavior changes/bug fixes**: write failing test (red), make it pass (green), refactor. For UI, also verify with Playwright when relevant.
- **UI work**: follow project design patterns and `modern-web-guidance`; check accessibility, responsive behavior, and visual alignment.
- **Safety**: do not break existing flows; do not touch backend for frontend-only issues; do not overwrite user work.

## Project constraints
- Frontend in `frontend/hoko-travel-app/`.
- No source file over 200 lines (except `src/components/ui/*`).
- Logic in `lib/`; keep components small.
- No Redux unless genuinely needed.
- Prefer existing components/patterns; keep copy plain and clear.

## Useful commands (from `frontend/hoko-travel-app/`)
- `npm run build`
- `npm run test:run`
