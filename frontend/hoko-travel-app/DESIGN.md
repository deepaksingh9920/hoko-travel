# Hoko Travel — Design System (Counter UI)

Source of truth for UI consistency. Use existing tokens/components; do not invent new visual patterns.

## Tokens
- Defined in `src/index.css` (Lagoon Teal). Use semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `text-primary`, `bg-primary/10`, `text-destructive`, `text-[var(--success)]`.
- No hardcoded brand hex in components (except print/document components that intentionally use paper palette).
- Radius: `rounded-2xl` for cards/sections/dialog-like surfaces; `rounded-xl` for buttons/inputs/chips/rows; `rounded-full` only for true circles (avatars, dots, badges, progress bars, icon knobs).

## Typography
- Display/headings: `font-display` (Cabinet Grotesk).
- Body: default sans (Satoshi).
- Numbers/IDs/dates/codes: `font-mono` (Geist Mono).
- Section kicker: `font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground`.
- Field/meta label: `font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground`.
- Page/section title: `font-display text-xl font-bold tracking-tight` (or `text-2xl` for primary hero title).
- Body helper: `text-sm text-muted-foreground`.

## Layout & Surfaces
- App shell: warm canvas + card surfaces, border-led separation (`border-border`), no heavy shadows.
- Standard card: `rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4`.
- Card header: kicker + title + optional helper, separated by `border-b border-border pb-4`.
- Section/content dividers: `border-t border-border` / `divide-y divide-border`.
- Page spacing: `grid gap-3` between cards/sections.
- Keep layouts calm and scannable; primary content gets the most width.

## Buttons & Actions
- Default action button: `rounded-xl` (size per context, usually `h-9` or `h-11`).
- Primary CTA: `<Button className="h-11 rounded-xl px-6">`.
- Secondary action: `<Button variant="outline" className="h-9 rounded-xl">`.
- Quiet inline action (non-destructive): `<Button variant="ghost" size="sm" className="rounded-xl">`.
- **All destructive actions use the same red outline style** (Cancel, Delete, Remove, Void, Log out/Sign out — including icon-only destructive actions):
  - Standard: `<Button variant="outline" className="h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">`
  - Small/inline: `<Button variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">`
  - Icon-only: `<Button variant="outline" size="icon-lg" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">`
- Do not use muted/ghost styling for destructive actions; keep them visibly red for consistency.

## Tabs & Filters
- Tab/filter controls use the **booking pill style** everywhere (consistent).
- Preferred pattern (matches Bookings, avoids Radix TabsTrigger style conflicts): button group with `role="tablist"` / `role="tab"` + `aria-selected` (or `aria-pressed` for filters), state-driven content.
  - Container: `className="flex flex-wrap gap-2"`.
  - Button: `className={\`inline-flex h-9 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? 'bg-primary/10 font-semibold text-primary' : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'}\`}`.
- If using Radix Tabs (`TabsList`/`TabsTrigger`), do **not** rely on default/line variant styling; it overrides active bg/height/radius. Either avoid Radix for simple tabs or fully override its classes (and verify with Playwright).
- Filter chips (button group, `aria-pressed`): same visual as above; active `bg-primary/10 font-semibold text-primary`, inactive `font-medium text-muted-foreground hover:bg-muted hover:text-foreground`.
- Use real tab semantics for view switching; use `aria-pressed` filter chips for list filtering.

## Feedback / States
- Error alert: `rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive` with outline Retry (`rounded-xl`).
- Loading: skeletons use `rounded-2xl`/`rounded-xl` and preserve layout shape.
- Empty state: short plain-language message, centered or left-aligned to context, no decorative illustration.
- Destructive confirmation: use `ConfirmDialog` (`destructive` prop).

## Data Display
- Money: `font-mono`, whole paise formatted via `formatPaiseWhole`; positive/due uses `text-destructive` only for due/outstanding.
- Dates: `formatDate` + `font-mono` where tabular.
- Lists/tables: border-led rows (`divide-y`/`border-b`), muted header labels, hover `hover:bg-muted/40` or `hover:bg-muted/60`.

## Do / Don't
- Do reuse existing components/patterns (`FormDialog`, `ConfirmDialog`, `DateInput`, `FormSelect`, field helpers).
- Do keep copy plain and factual.
- Don't mix rounded-full buttons with rounded-xl buttons.
- Don't create new tab/filter styles per page.
- Don't use ad-hoc destructive colors/styles; use the destructive patterns above.
- Don't add visual noise (heavy gradients, shadows, decorative icons) that breaks the calm Counter UI.
