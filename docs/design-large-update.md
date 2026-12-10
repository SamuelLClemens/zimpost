# Zimpost large design update (ZP-DESIGN1, 2026-12-10)

Owner, 2026-12-10: "the design for zimpost needs to get updated. it looks outdated. when fixing the design of zimpost and the rest of the sites please ask yourself what are the most widely accepted "best designed" and "most user friendly" sites on the internet? then use those as the models and examples".

This document is a proposal. Nothing under `site/` changes in this PR. No ZP-UI slice is built before the owner picks a look (OWNER DESK, entry ZP-OWN-DESIGN).

Pictures first:
- Proposed Today page, look A at 375 px: `docs/design/mock/img/a-today-375.png`
- First-run flow: `docs/design/mock/img/a-flow.png`
- Before and after pairs: `docs/design/mock/img/pair-*.png` (section 5)

Leaders study, with every source link: `/Users/zim/Claude Code/reports/design-leaders-2026-12-10.md`. It sits outside the repository and is shared by all sites. Part 2 of that file covers Zimpost.

## 1. Principles, each traced to a leader

A leader counts only when at least 3 independent sources agree. Weaker cases are marked ESTIMATED in the reference file and are not used here. We take patterns only: no brand, logo, artwork, icon or text.

| # | Principle | Leader | What it means in Zimpost |
|---|---|---|---|
| P1 | Do the task, then get out of the way | GOV.UK | One typeface (system font). One action colour (logo orange). Plain words in sentence case. Uppercase headers go. |
| P2 | Large, calm body text | GOV.UK (19/25 px), Apple HIG (17 pt) | Body 17 px with 1.45 line height. At most 6 font sizes. |
| P3 | Everything important on one page, understood at a glance | Apple Reminders, CARROT Weather | Today shows weather, the next events and to-dos above the fold at 375 px. |
| P4 | The glance gives the facts; a tap gives the detail | CARROT Weather | Cards show 3 to 5 rows and a "More" link. Detail opens on its own page. |
| P5 | Small fixed views based on time | Things 3 | Calendar: Today, then a week strip. Lists: open items, finished items folded under "1 done". |
| P6 | Quick capture first | Todoist, Things 3 | A typed line at the top of every list adds an item. |
| P7 | One colour per source, and a week ticker | Fantastical, Google Calendar | A coloured bar per calendar (the existing `cal-*` colours). Dots on the week strip. |
| P8 | A finite edition, not an endless feed | The Guardian | News ends with "That is today's news". Wide screens show key points on the side. |
| P9 | One big number first | Robinhood | A big price, the change with an arrow and a sign, and one range switch. Red for down is NOT taken (Zimpost rule). |
| P10 | Let people try first and ask for little | Duolingo, Headspace, NN/g | 4-step first run, "Add all" as the main button, "Skip for now" on every step. |
| P11 | Navigation by destination | Material 3 (reference system) | A bottom tab bar of 5 on the phone; a side rail at 1024 px and wider. |
| P12 | Accessible by default | WCAG 2.2, Apple HIG | Text contrast 4.5:1, UI contrast 3:1, targets 44 px or more, reduced motion, 200 percent text, right-to-left safe. |

## 2. Which requested screens are routes today

Today's routes (`site/js/app.js`): `#/` (Home), `#/news`, `#/settings`, `#/quiz` (first run). Checkup is its own page at `/checkup/`.

Calendar, Lists, Stocks and Tools are **not routes**. They are cards on Home. So their "before" pictures are clips of the card on Home (`before-card-*`), not full pages. The proposal makes Calendar and Lists tab destinations (slice ZP-UI2) and opens Money and Tools from "More".

## 3. Today's look, measured

Measured on release `{{RELEASE}}` with headless Chrome over CDP, served locally with stubbed `/api/*` replies and sample data only. Script: `docs/design/mock/capture_before.py`; numbers: `docs/design/mock/measure-before.json`; images: `docs/design/mock/img/before/`.

{{BEFORE_TABLE}}

Caveat: the before Home holds all 12 card types expanded; the mock Home holds 6 cards. Words above the fold and cards visible are therefore not like for like. Font sizes, radii, colour count, contrast and targets compare fairly.

## 4. Token proposal

Colour stays inside the logo palette (decision 29). Orange is still the only action colour; red is still danger only. Two new roles are added for money: `--up` and `--down`. Down is a neutral slate, never red.

### 4.1 Type, space, shape, motion (per look)

| Token | Today | Look A "Calm paper" | Look B "Bold bands" | Look C "Glance tiles" |
|---|---|---|---|---|
| Font sizes (px) | 13 15 17 22 34 56 | 13 15 17 20 28 48 | 13 15 17 22 32 64 | 13 15 17 20 26 40 |
| Body line height | {{BEFORE_LH}} | 1.45 | 1.45 | 1.45 |
| Spacing (px) | 4 to 32 | 4 8 12 16 24 32 48 | same | same |
| Radii (px): control, card, big | 12, 20 | 10, 16, 24 | 12, 24, 32 | 12, 20, 28 |
| Elevation | two-layer shadow | none (1 px line) | soft shadow | none |
| Card group mark | 6 px stripe band | small coloured dot | 6 px top band, tinted header | small muted title |
| Motion | 150 to 250 ms | 120 ms feedback, 240 ms change; off for reduced motion | same | same |

Token names in the files: `--fs-small/ui/body/title/display/hero`, `--lh-body/snug/tight`, `--sp-1..7`, `--r-ctl/card/big/pill`, `--elev-1`, `--t-fast/slow`. Existing token names stay as aliases so earlier screens keep working (section 7 of `docs/PLAN.md`).

### 4.2 Colour roles

| Role | Light, A | Light, B (today) | Light, C | Dark, A | Dark, B (today) | Dark, C |
|---|---|---|---|---|---|---|
| bg | #FBF6EA | #FFF3D6 | #F7F1E3 | #0F1420 | #0F1420 | #0B0F18 |
| surface | #FFFDF8 | #FFFBF0 | #FFFFFF | #171E2E | #18213A | #1A2133 |
| surface-2 | #F3EAD3 | #F6E7C3 | #EFE5CC | #222B40 | (today) | #232C42 |
| up | #236B28 | #236B28 | #236B28 | #6CCB73 | #6CCB73 | #6CCB73 |
| down | #46506B | #46506B | #46506B | #BDB5A2 | #BDB5A2 | #BDB5A2 |
| accent fill, text | #D45F00, #A34800 | same | same | #F58220, #FF9A4A | same | same |
| stripes | #9C6A00 #1C2F6B #2B6CC4 #6A3FA6 | same | same | #FFC21A #5C7BE0 #6EC1FF #C88AD8 | same | same |

### 4.3 Contrast, measured

`scripts/check_contrast.py` run against each mock token file (`docs/design/mock/tokens-a.css`, `-b`, `-c`): no failures in any look or mode. Extra pairs measured for the new roles (ratio to bg / surface / surface-2):

| Look, mode | up | down | text | muted | accent text |
|---|---|---|---|---|---|
| A light | 6.08 / 6.45 / 5.47 | 7.43 / 7.88 / 6.69 | 17.06 / 18.10 / 15.35 | 7.43 / 7.88 / 6.69 | 5.59 / 5.93 / 5.03 |
| A dark | 9.14 / 8.27 / 7.01 | 9.02 / 8.16 / 6.92 | 16.69 / 15.09 / 12.80 | 9.02 / 8.16 / 6.92 | 8.74 / 7.91 / 6.70 |
| B light | 5.94 / 6.34 / 5.35 | 7.27 / 7.75 / 6.54 | 16.69 / 17.80 / 15.02 | 7.27 / 7.75 / 6.54 | 5.47 / 5.83 / 4.92 |
| B dark | 9.14 / 7.91 / 6.50 | 9.02 / 7.81 / 6.42 | 16.69 / 14.45 / 11.87 | 9.02 / 7.81 / 6.42 | 8.74 / 7.57 / 6.22 |
| C light | 5.82 / 6.55 / 5.23 | 7.12 / 8.01 / 6.39 | 16.34 / 18.40 / 14.68 | 7.12 / 8.01 / 6.39 | 5.35 / 6.03 / 4.81 |
| C dark | 9.52 / 7.96 / 6.90 | 9.40 / 7.86 / 6.82 | 17.38 / 14.54 / 12.61 | 9.40 / 7.86 / 6.82 | 9.10 / 7.62 / 6.60 |

Lowest value: 4.81 (look C, accent text on surface-2, light). All are at or above 4.5:1. Up and down never rely on colour alone: each change carries an arrow and a sign.

### 4.4 Rules every look keeps
- Targets: rows and buttons at least 48 px tall; ticks, chips and tabs at least 44 x 44 px.
- Focus: a 3 px outline in the accent colour, never removed.
- Reduced motion: every transition is off under `prefers-reduced-motion: reduce`.
- Right to left: the mock CSS uses only logical properties (`margin-inline`, `inset-inline`, `padding-block`). Proof: `docs/design/mock/img/a-today-rtl-375.png` (Hebrew, `dir="rtl"`).
- iPhone: the tab bar pads by `env(safe-area-inset-bottom)`.

## 5. Three look directions

All three share the structure, the tab bar and the logo palette. They differ in ground, card shape and weight.

| Look | One line | Leaders it leans on |
|---|---|---|
| **A, Calm paper** (Recommended) | Quiet paper ground, thin lines, no shadows, a dot per card group, large text, fewest sizes | GOV.UK, Things 3, Apple Reminders |
| **B, Bold bands** | Today's cream, the logo stripe as a thick band on top of each card, soft shadow, heavier type, biggest numbers | CARROT Weather, Robinhood, Google Calendar |
| **C, Glance tiles** | Tiles in a 2-column phone grid (4 on desktop), small titles, the most on one screen | CARROT Weather, Duolingo |

Why A is recommended: it has the calmest page, the fewest font sizes and the clearest reading order, which suits a phone opened every morning for a quick look.

### 5.1 Mock screens

Each look has 6 screens at 375 and 1440 px, light: Today, News, Calendar, Lists, Money, Setup. Look A also has dark, right-to-left, Tools and Settings.

{{IMAGE_TABLE}}

Mock pages: `docs/design/mock/<a|b|c>/<screen>.html`, built by `python3 -I docs/design/mock/build.py`. Pictures: `python3 docs/design/mock/capture.py BEFORE_DIR` (needs Pillow, so not `-I` on the system Python). Sample data only; no external font, script or CDN.

### 5.2 Mocks, measured

{{MOCK_TABLE}}

## 6. First run: "add everything"

Picture: `docs/design/mock/img/a-flow.png`. Today the first run is a quiz (`#/quiz`) that picks a preset. The proposal keeps the quiz idea and adds a way to put everything in at once.

1. **Welcome.** One sentence, one picture, "Start" and "Skip for now".
2. **Pick.** Six tiles: Weather, Calendar, To-dos, Shopping, Stocks, News. All picked by default. Main button "Add all 6"; it reads "Add the 5 picked" when one is off. "Skip for now" stays.
3. **Fill in, one card at a time, each skippable.** Place for weather (typed, stored on the device only). Calendars: "Add a calendar" opens the existing calendar sheet; the link is a secret and goes through the existing secret path, never a query string or a log. Stocks: type tickers (device only). Notes: one typed first note.
4. **Today.** The page with the new cards and a one-line "You can change any card: hold and drag, or tap Edit".

Rules: nothing is asked twice; anything skipped shows an empty state with one direct button ("Add a calendar"); the flow never blocks the app (NN/g onboarding and empty-state guidance, Duolingo and Headspace patterns).

## 7. Build slices ZP-UI1 to ZP-UI7

None starts before the owner picks a look. Every slice: Sonnet, medium (global rule table: build a planned slice), one at a time, stacked, because each changes shipped files and therefore `site/asset-manifest.json`. Every slice runs `python3 scripts/build-manifest.py`, all guards, and proves its done line at 375 and 1440 px, light and dark, on the real screen, then on the owner's iPhone Home Screen for ZP-UI2.

No slice touches `site/tales/`, `site/s/`, share files, crypto files (`private-vault.js`, `secret-db.js`, `secrets.js`, `settings-secrets.js`), or the storage files ZP-B1 and ZP-B2 own (`store.js`, `pieces.js`, `export.js`, `news-persist.js`, `backup.js`). A slice that needs data calls the existing APIs.

| Order | Slice | What | Files | Done when (measured) |
|---|---|---|---|---|
| 1 | ZP-UI1 Tokens | The picked look's tokens; old names kept as aliases; `--up`/`--down`; contrast guard covers them | `site/css/tokens.css`, `scripts/check_contrast.py` | Contrast guard green in both modes; distinct font sizes on Home at most 6 (`measure.js`); no screen changes layout |
| 2 | ZP-UI2 Shell and tabs | Top bar, bottom tab bar (Today, News, Calendar, Lists, More), side rail at 1024 px and wider; `#/calendar`, `#/lists`, `#/more` routes render the existing widgets in a page host | `site/index.html`, `site/js/app.js` (stays under 300 lines), new `site/js/lib/nav.js`, shell CSS | 5 tabs each at least 44 px; `aria-current` on the open tab; tab bar clears a 34 px bottom inset; scroll width equals viewport at 375 px; works on the iPhone Home Screen |
| 3 | ZP-UI3 Cards and Today | New card look per the picked direction; Today order: weather, next events, to-dos, then the rest | `cards.css`, `grid.css`, `weather.css`, `glance.css`, `calm.css`, `site/js/screens/today.js`, `site/js/lib/cards.js` | At 375 px weather, the next event and the first to-do are above the fold; 0 targets under 44 px on Home |
| 4 | ZP-UI4 Calendar and Lists | Week strip with dots, agenda first; round ticks, typed add line, finished items folded | `calendar.css`, `mycal.css`, `lists.css`, view code in `calendar.js`, `todo.js`, `shopping.js`, `cal-list.js`, `cal-week.js` | Ticks 44 x 44 px; "1 done" fold works by keyboard; calendar colour bars keep 3:1 |
| 5 | ZP-UI5 News and Money | Finite news list with end line; stock page with big price, arrow and sign, range switch | `news.css`, `site/js/screens/news.js`, `news-ui.js`, `news-screen-ui.js`, `stocks.css`, `stocks.js`, `budget.css` | `check_advice.py` green; "Information only, may be delayed" visible; no red in the stock view (computed colours) |
| 6 | ZP-UI6 First run | The 4-step "add everything" flow on top of the quiz | `site/js/screens/quiz.js`, `site/css/quiz.css`, `site/js/lib/presets.js`, `quiz-plan.js` | From clean storage: Today with all 6 cards in at most 4 taps of "Add all" plus skips; "Skip for now" on every step; calendar link never in a URL or log (test) |
| 7 | ZP-UI7 Settings, Tools, Checkup, right to left | Restyle the rest; right-to-left proof | `settings.js`, `settings-calendars.js`, `tools.css`, `checkup.css`, `site/checkup/` | Hebrew `dir=rtl` screenshot at 375 px shows no overlap; 0 targets under 44 px on Settings, Tools, Checkup |

### 7.1 Stacking with the other open slices

- **ZP-PRF1 (merge 13 CSS files into at most 2):** goes first. Every ZP-UI slice edits CSS, so building them on the merged files avoids a rewrite. If the owner wants the look sooner, ZP-UI1 (tokens only) can go before PRF1, because `tokens.css` stays its own file either way.
- **ZP-A11Y1 (screen pass, target test):** goes after ZP-UI7, so it audits the new look once. Its target-size browser test can be pulled into ZP-UI2 if useful. ZP-UI slices already carry its 44 px and contrast numbers.
- **ZP-B1 (back up everything) and ZP-B2 (storage robustness):** own `store.js`, `pieces.js`, `export.js`, `news-persist.js`, `secrets.js` and the new `backup.js`. No ZP-UI slice edits them. ZP-UI7 edits the Settings screen, where ZP-B1 adds a menu entry, so ZP-UI7 stacks after ZP-B1.
- **All of them** change `site/asset-manifest.json`: one shipping Zimpost slice at a time.

Suggested order: ZP-B1, ZP-B2, ZP-PRF1, ZP-UI1 to ZP-UI7, ZP-A11Y1.

## 8. Not decided here
- Which look (owner, OWNER DESK entry ZP-OWN-DESIGN).
- A self-hosted web font (section 12 of `docs/PLAN.md`); the mocks use the system font.
- Whether Calendar and Lists become tabs (ZP-UI2 assumes yes; the owner can keep them as cards).
