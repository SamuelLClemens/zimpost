# Zimpost design system (ZP-RD1, 2026-12-21)

One page. Read it before any visual slice. Tokens live in `site/css/tokens.css`; the older record of
Today rounds is the root `DESIGN.md`. The owner has the final say.

## Why this page exists
Owner, 2026-12-21: the design looked dated and plain, had too much on one screen, and had no clear
personality. Direction chosen: calm and light, like Google Calendar and Apple Home.

## Three rules
1. **One main thing per screen.** Everything else sits behind one tap (a folded row, an Open page link, a tab).
2. **One accent colour.** Logo orange: the add button, links, the open tab, icon glyphs, the header line. Red is danger only.
   The four logo bands stay only as data colours (calendar sources, charts, the Sky line), never as decoration.
3. **White space is the structure.** Cards are white on a pale warm ground with a soft shadow, no heavy borders.

## Leaders and what was taken
| Leader | Taken | Not taken |
|---|---|---|
| Google Calendar | White ground, one accent, round add button, the time of day as a line, a clear Today | Many colours per calendar on the page chrome |
| Apple Home | Large rounded tiles with one icon, one line of state, a tap opens the thing | Room toggles on the tile (no actions on a tile) |
| Fantastical (earlier, Today) | The day as a timeline | Dense rows |
Sources and status: `docs/redesign-canvas-2026-12-18.md` section 6. Facts about leaders are CONFIRMED there or labelled ESTIMATED.

## Colour (roles, light / night)
- Ground `--bg` #F7F6F2 / #0B0F18. Card `--surface` white / #1A2133. Quiet fill `--surface-2`. Line `--line` (hairline).
- Text `--text` ink; small grey `--muted` (4.5:1 checked by `scripts/check_contrast.py`).
- Accent `--accent-fill` (fills, buttons), `--accent` (text and glyphs on a light ground). Chip ground `--chip-bg` is a tint of the accent.
- Shadow `--shadow-card`: a hairline and a soft lift by day, none at night (night uses the line).

## Type: one pair
- UI and body: the system sans (`--font`), sizes `--fs-small` 13, `--fs-ui` 15, `--fs-body` 17.
- Display: Fraunces `--font-display`, self-hosted (`docs/fonts.md`), with the system serif standing in if it cannot load: the Zimpost name, the date on Today, the Now title, page titles of the not-found and card-missing pages. Weight 600 to 700. Body text stays on the system font. No CDN, no other web font.
- Numbers keep `font-variant-numeric: tabular-nums`.

## Shape and space
- Card corner `--r-card` 20, controls `--r-ctl` 12, chips and buttons round (`--r-pill`). Space only from `--sp-1` to `--sp-7`.
- Touch targets 44 px. The header line is 3 px (`--stripe-h`), one colour.

## Signature: the postmark
The Postmark bar (a stamp and Undo when a task is done) is the one playful moment. It uses the floating ink card (`.bar-card`, one bar place: `lib/bar-slot.js`). Do not add streaks, counters, confetti or loss words.

## Pages and the way home (ZP-RD1)
- Every card has its own page: `#/c/<card id>`. An open tile on Today shows "Open page". The page shows the card alone, always open, under a Home link.
- Home returns to where it was left (the scroll place is kept while another page is open).
- An address that is not a page says so in words ("There is no page at this address") with a Home button; a card id with no card says "This card is not here". Nothing is guessed or sent to Today.
- Typed text is never lost: a page holding unsaved text is kept hidden and shown again as it was (`lib/nav.js`).

## Edge cases checked
Empty (no cards, removed card id), offline (the card code and pages are in the worker cache), long names (`overflow-wrap: anywhere` on the page title), 200 percent text (the Home link and buttons grow, no fixed heights), reduced motion (the rise animation is inside the no-preference query), unsaved input on update (unchanged rule).

## Do and do not
- Do: one action colour, big tiles, short lines, words from `strings/en.json`.
- Do not: gradients, four-colour decoration, shadows heavier than `--shadow-card`, a second serif or web font, red for anything but danger, inline styles.
- After a CSS edit: `python3 scripts/build-css.py`, then `python3 scripts/build-manifest.py`.

## Score log (fresh critic, pass 85)
- 2026-12-21: first calm pass 72. Three isolated directions for Today (A quiet list, B hero Now, C tiles first): 80, 78, 79; A chosen. Then 83, 82, 84 (critic noise about 4). Not yet at 85; open faults are in `docs/HANDOFF.md`.
- Lesson: the critic rewards ONE orange action, a white card for Now, neutral chrome. B's tinted hero gave the best personality but two orange blocks and pushed Next below the fold at 375 px.
