# Zimpost design system (DS-1, 2026-12-26)

One page. Read it before any visual slice. Tokens live in `site/css/tokens.css`; the older record of
Today rounds is the root `DESIGN.md`. The owner has the final say.

Approval (relayed by the CEO chat, 2026-12-26): the owner answered "Yes to all 14 (Recommended)" to
"Approve the new Zimpost look?". Pictures: workspace `reports/zimpost-design-system-2026-12-26/`.

## Why this page exists
Owner, 2026-12-21: the design looked dated and plain, had too much on one screen, and had no clear
personality. Direction chosen: calm and light, like Google Calendar and Apple Home.

## Three rules
1. **One main thing per screen.** Everything else sits behind one tap.
2. **Orange means "do this".** Add, Done, links, the open tab, the now line, today in a month. Red is danger only.
3. **Colour names the group.** Today sun, money navy, world sky, home purple, as a tint with its own mark. Words or a shape always say the same thing.

## Leaders and what was taken
| Leader | Taken | Not taken |
|---|---|---|
| Google Calendar | White ground, one accent, round add button, the time of day as a line, a clear Today | Many colours per calendar on the page chrome |
| Apple Home | Large rounded tiles with one icon, one line of state, a tap opens the thing | Room toggles on the tile (no actions on a tile) |
| Fantastical (earlier, Today) | The day as a timeline | Dense rows |
Sources and status: `docs/redesign-canvas-2026-12-18.md` section 6. Facts about leaders are CONFIRMED there or labelled ESTIMATED.

## Colour (roles, light / night; all pairs measured by `scripts/check_contrast.py`)
- Ground `--bg`, sheet `--surface`, quiet fill `--surface-2`, hairline `--line`. Text `--text`, small grey `--muted`.
- Action `--accent-fill` with `--on-accent`; `--accent` for words and glyphs; `--accent-edge` under a button.
- Group tints `--tint-today|money|world|home`; their marks are `--cal-sun|navy|sky|purple`.
- Sky blends for weather: `--sky-dawn-a`, `--sky-day-a`, `--sky-dusk-a`/`-b`, each ending in `--sky-end`; night is `--night-a` to `--night-b` with `--night-on`. No other blends outside the ring.
- Names on time blocks and month bars: `--on-stripe` on the eight `--cal-*` colours.

## Type: one pair
- System sans (`--font`): `--fs-small` 13 (smallest), `--fs-ui` 15, `--fs-body` 17 (a plan).
- Fraunces (`--font-display`, self-hosted, 600 to 700): `--fs-title` 22 (day and card), `--fs-display` 28 (page), `--fs-hero` 48 (one big figure).
- Numbers use `font-variant-numeric: tabular-nums`; big figures use lining figures.

## Shape and space
- Card corner `--r-card` 24, controls `--r-ctl` 12, pills `--r-pill`. Space only `--sp-1` to `--sp-7` (4, 8, 12, 16, 24, 32, 48).
- Touch targets 44 px.

## The seven parts
CSS for a part lands with the first screen that uses it. Prefix class names (the mock-up's are generic).
1. **Sky card.** Corner 24, sky blend, hairline inside. Kicker, headline (Fraunces 22), one line; the figure at 48 on the right. The unit is its own switch: tap C, it becomes F.
2. **Plan rows on one sheet.** One `--surface` sheet, top corners 24, `--sheet-lift`. Part of day as a tinted pill with a count. Row: 40 px round icon chip in the group tint, title 17, time 13, then a tick or a length. Hairline between rows. A past row is quiet; a done row is struck through.
3. **Tiles.** Group tint, corner 24, icon and name at 13, one figure at 28, or short lines. A count may show as "2 of 5" with five marks.
4. **Button and tick.** 48 px button, corner 16, a `--edge-press` edge it sinks into; quiet button has a border edge. Tick: 28 px ring in a 44 px target; done is `--up` with a white mark and one small burst (420 ms, none with reduced motion).
5. **Time blocks.** Solid layer colour, corner 8, name in `--on-stripe`, hour lines, an `--accent` now line.
6. **Month days.** Plan names as solid bars, "+4" for the rest; today is a full `--accent-fill` circle; the chosen day has a `--surface-2` ground. Names must not be cut at 375 px.
7. **Layer chips.** 44 px, a tick box in the layer colour; on has its tint, off has a border. Never a struck-through name.

## The 14 changes and where they land
| Change | Slice |
|---|---|
| 5 rounder corners | DS-1 tokens |
| 1 sky colours, 2 group colours, 3 round icon, 4 one sheet, 6 sinking buttons, 7 tick burst, 8 small count, 9 larger day name | Today, then each screen that has the part |
| 10 names in the month, 11 full circle, 12 moon and Hebrew dates in More, 13 layer tick box, 14 calendar fills the screen | Calendar |

## Signature: the postmark
The Postmark bar (a stamp and Undo when a task is done) stays. It uses the floating ink card (`.bar-card`, one bar place: `lib/bar-slot.js`). No streaks and no loss words. The only celebration is the small burst on a tick; the only count is a plain "2 of 5" for today.

## Pages and the way home (ZP-RD1)
- Every card has its own page: `#/c/<card id>`. An open tile on Today shows "Open page". The page shows the card alone, always open, under a Home link.
- Home returns to where it was left (the scroll place is kept while another page is open).
- An address that is not a page says so in words ("There is no page at this address") with a Home button; a card id with no card says "This card is not here". Nothing is guessed or sent to Today.
- Typed text is never lost: a page holding unsaved text is kept hidden and shown again as it was (`lib/nav.js`).

## Edge cases checked
Empty (no cards, removed card id), offline (the card code and pages are in the worker cache), long names (`overflow-wrap: anywhere` on the page title), 200 percent text (the Home link and buttons grow, no fixed heights), reduced motion (the rise animation is inside the no-preference query), unsaved input on update (unchanged rule).

## Do and do not
- Do: one action colour, group tints, big tiles, short lines, words from `strings/en.json`.
- Do not: blends other than the sky tokens and the ring, colour with no meaning, shadows heavier than `--shadow-card` (the sheet lift aside), a second serif or web font, red for anything but danger, inline styles, streaks.
- After a CSS edit: `python3 scripts/build-css.py`, then `python3 scripts/build-manifest.py`. The bundle drops comments.

## Score log (fresh critic, pass 85)
- 2026-12-21: first calm pass [score kept private]. Three isolated directions for Today (A quiet list, B hero Now, C tiles first): [score kept private]; A chosen. Then [score kept private]. Not yet at 85; open faults are in `docs/HANDOFF.md`.
- Lesson: the critic rewards ONE orange action, a white card for Now, neutral chrome. B's tinted hero gave the best personality but two orange blocks and pushed Next below the fold at 375 px.
