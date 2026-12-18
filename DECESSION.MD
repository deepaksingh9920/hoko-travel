# Hoko Travel — Decisions (Product / UX / Style)

> Non-technical or beyond-tech decisions (layout, style, behavior). Tech decisions live in `ARCHITECTURE.MD`.

## Navigation & shell
- No workspace dropdown in the header. Workspace switching is not exposed in the rail.
- One contextual per-page Create action (page’s own New action, not a generic menu).
- One universal search: desktop inline (centered); mobile icon opens popup dialog. List routes submit to their own `?search=`; other routes go to `/search?q=`.
- Mobile nav stays 4 tabs + More sheet.

## Layout
- Large screens use 40/60 split for list-detail pages (clients/bookings/invoices): list left, detail right; first item auto-opens on desktop. Small screens show detail as full page.
- No back button where the split pane already provides context.
- No wide-screen page containerization that fights the split layout.
- Reports page uses 40/60: GST overview (left) + detailed register (right). Profile/Team use 40/60 with secondary left, primary right.

## Forms / flows
- Booking create captures traveller + service in a popup stepper opened by `?new=1` (not inline). Travel start is required, date-only, defaults to today.
- Client create/edit uses popup (not inline).
- Client picker: “New client” toggle next to search; show top 3 frequent clients by default, rest via search.
- Date-related fields kept in the same row (travel start/end, DOB/passport expiry, service departure/return/check-in/out).
- Dropdown/select height matches text input height.

## Detail pages
- Detail pages use one aligned summary card (header + 2-col details grid + divider + totals/money row), matching overall design.
- “Money summary” / “Client totals” kept as labeled regions (tests/clarity).

## Visual/style
- Calm, clean panel style: card surfaces, kicker + title, clear sections, no card-in-card, no imposed extra wrappers.
- Scrollbars hidden app-wide; scrolling still works.
- Keep UI natural (not forced alignment hacks); prefer consistent spacing/structure.

## Data/behavior rules
- Do not update backend for frontend-only issues.
- Do not treat `DESIGN.md` as source of truth for product decisions; follow agreed behavior/flow.
- Upcoming bookings include future-dated or undated; exclude past (client-side view rule).
