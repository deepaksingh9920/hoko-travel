# Local Claude Code automations (Hoko Travel)

Installed locally in this repo:
- `.mcp.json` — MCP servers: `context7`, `playwright` (runs via `npx`).
- `.claude/settings.json` — denies reading env secrets; PreToolUse blocks `.env*`/lockfile edits; PostToolUse runs `oxlint` for edited frontend TS/TSX.
- `.claude/skills/project-conventions/` — Claude-only Hoko conventions.
- `.claude/skills/db-migrate/` — user-only Prisma migrate/seed workflow.
- `.claude/agents/security-reviewer.md` — auth/money/security review.
- `.claude/agents/ui-flow-reviewer.md` — UI flow/parity review.

Plugins (install in Claude Code, per user): `typescript-lsp`, `commit-commands`.
