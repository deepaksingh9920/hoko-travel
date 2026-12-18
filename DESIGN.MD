# Hoko Travel — Design

## Direction
Calm, operational, trustworthy. The UI should feel like a tidy travel-agency desk: clear records, easy scanning, low noise. Prioritize clarity over decoration.

## Principles
- **Natural hierarchy**: kicker (small label) → title → content. One obvious primary action per screen.
- **Consistency**: same card/panel language across pages (`rounded-[18px]` border card, consistent padding, section dividers).
- **Alignment over decoration**: use shared grids/spacing; avoid nested cards and wrapper boxes that add no meaning.
- **Readable density**: compact but not cramped; 2-col detail grids on desktop, stack on small screens.
- **Action clarity**: primary action uses solid button; secondary uses outline; destructive is explicit.

## Layout patterns
- **App shell**: desktop rail + top bar + content; mobile bottom tabs + More sheet.
- **40/60 split**: list 40% left, detail 60% right on large screens (`lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`). List pane sticky; detail pane scrolls.
- **Cards/panels**: `rounded-[18px] border border-border bg-card px-6 py-6` (smaller padding on mobile).
- **Section header**: kicker `text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground`, title `font-display text-[17px]/2xl font-bold tracking-tight`.

## Components / controls
- Inputs/selects: height `h-11`, full width in forms, labels via shared `Field`.
- Buttons: rounded-full for primary/secondary actions in pages.
- Tables/lists: clear row hover, muted secondary text, right-aligned money where appropriate.
- Tabs: line/underline style for report registers.
- Dialogs: used for create/edit flows; mobile-friendly (full sheet / fixed max height as implemented).

## Content
- Use plain language (e.g. “New booking”, “Save settings”).
- Show money with Indian formatting; dates in consistent display format.
- Empty/loading/error states: clear message + retry where relevant.

## Accessibility
- Visible labels, `aria-label` for icon-only controls, keyboard-focus rings, semantic headings/sections/tables.
- No color-only meaning for status (text labels/badges included).
