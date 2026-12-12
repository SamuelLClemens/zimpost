# Zimpost large design update (ZP-DESIGN1, 2026-12-10)

Owner, 2026-12-10: "the design for zimpost needs to get updated. it looks outdated. when fixing the design of zimpost and the rest of the sites please ask yourself what are the most widely accepted "best designed" and "most user friendly" sites on the internet? then use those as the models and examples".

This document is a proposal. Nothing under `site/` changes in this PR. No ZP-UI slice is built before the owner picks a look (OWNER DESK, entry ZP-OWN-DESIGN).

Pictures first:
- Proposed Today page, look A at 375 px: `docs/design/mock/img/a-today-375.png`
- First-run flow: `docs/design/mock/img/a-flow.png`
- Before and after pairs: `docs/design/mock/img/pair-*.png` (section 5)

Leaders study, with every source link: `reports/design-leaders-2026-12-10.md` in the workspace folder (the parent of this repository). It sits outside the repository and is shared by all sites. Part 2 of that file covers Zimpost.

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

Measured on 2026-12-10 on the release whose asset manifest version is `4c4fb4e226`, with headless Chrome over CDP, served locally with stubbed `/api/*` replies and sample data only. Script: `docs/design/mock/capture_before.py`; numbers: `docs/design/mock/measure-before.json`; images: `docs/design/mock/img/before/`.

Headless Chrome ran only when the 1-minute load was under 20 (owner rule). Readings before the before capture: 47.36, 22.37, 23.93, 59.61, 20.62, then 16.93 at 04:03 (capture ran 04:03 to 04:06). Before the mock capture: 80.82, 48.93, then 19.82 at 04:12 (ran 04:12 to 04:14).

| Screen | Width | Font sizes (px) | Radii (px) | Shadowed elements | Colours | Lowest text contrast | Targets under 44 px | Words above the fold | Card parts in the first screen | Page height (px) | No sideways scroll |
|---|---|---|---|---|---|---|---|---|---|---|---|
| home-375-light | 375 | 8 (3 5 11 12 13 15 17 22) | 2 3 10 12 20 50% 999 | 12 | 15 | 4.76 (0 under) | 80 of 312 | 51 | 20 | 8948 | yes |
| news-375-light | 375 | 4 (13 15 17 22) | 12 999 | 0 | 7 | 3.54 (1 under) | 0 of 17 | 97 | 0 | 852 | yes |
| settings-375-light | 375 | 3 (13 15 17) | 12 999 | 6 | 9 | 4.76 (0 under) | 25 of 86 | 100 | 2 | 3463 | yes |
| quiz-375-light | 375 | 4 (13 15 17 22) | 3 12 999 | 1 | 6 | 7.27 (0 under) | 0 of 11 | 40 | 1 | 851 | yes |
| checkup-375-light | 375 | 3 (13 15 17) | 12 999 | 2 | 6 | 7.27 (0 under) | 1 of 7 | 113 | 1 | 1038 | yes |
| home-1440-light | 1440 | 8 (3 5 11 12 13 15 17 22) | 2 3 10 12 20 50% 999 | 12 | 15 | 4.76 (0 under) | 80 of 312 | 135 | 43 | 4631 | yes |
| news-1440-light | 1440 | 4 (13 15 17 22) | 12 999 | 0 | 7 | 3.54 (1 under) | 0 of 20 | 113 | 0 | 905 | yes |
| settings-1440-light | 1440 | 3 (13 15 17) | 12 999 | 6 | 9 | 4.76 (0 under) | 25 of 86 | 110 | 2 | 2734 | yes |
| quiz-1440-light | 1440 | 4 (13 15 17 22) | 3 12 999 | 1 | 6 | 7.27 (0 under) | 0 of 11 | 42 | 1 | 900 | yes |
| checkup-1440-light | 1440 | 3 (13 15 17) | 12 999 | 2 | 6 | 7.27 (0 under) | 1 of 7 | 135 | 2 | 911 | yes |
| home-375-dark | 375 | 8 (3 5 11 12 13 15 17 22) | 2 3 10 12 20 50% 999 | 12 | 15 | 5.67 (0 under) | 80 of 312 | 51 | 20 | 8948 | yes |
| news-375-dark | 375 | 4 (13 15 17 22) | 12 999 | 0 | 8 | 9.02 (0 under) | 0 of 17 | 97 | 0 | 852 | yes |
| settings-375-dark | 375 | 3 (13 15 17) | 12 999 | 6 | 9 | 7.09 (0 under) | 25 of 86 | 100 | 2 | 3463 | yes |
| quiz-375-dark | 375 | 4 (13 15 17 22) | 3 12 999 | 1 | 6 | 7.81 (0 under) | 0 of 11 | 40 | 1 | 851 | yes |
| checkup-375-dark | 375 | 3 (13 15 17) | 12 999 | 2 | 6 | 7.81 (0 under) | 1 of 7 | 113 | 1 | 1038 | yes |
| home-1440-dark | 1440 | 8 (3 5 11 12 13 15 17 22) | 2 3 10 12 20 50% 999 | 12 | 15 | 5.67 (0 under) | 80 of 312 | 135 | 43 | 4631 | yes |
| news-1440-dark | 1440 | 4 (13 15 17 22) | 12 999 | 0 | 8 | 9.02 (0 under) | 0 of 20 | 113 | 0 | 905 | yes |
| settings-1440-dark | 1440 | 3 (13 15 17) | 12 999 | 6 | 9 | 7.09 (0 under) | 25 of 86 | 110 | 2 | 2734 | yes |
| quiz-1440-dark | 1440 | 4 (13 15 17 22) | 3 12 999 | 1 | 6 | 7.81 (0 under) | 0 of 11 | 42 | 1 | 900 | yes |
| checkup-1440-dark | 1440 | 3 (13 15 17) | 12 999 | 2 | 6 | 7.81 (0 under) | 1 of 7 | 135 | 2 | 911 | yes |

Notes on these numbers:
- Home has 8 font sizes. Six are text (11, 12, 13, 15, 17, 22 px); 5 px and 3.2 px are two tiny marks inside the month grid. The 34 and 56 px tokens are not used on any captured screen.
- Line heights on Home: 1.40 on 462 text elements, plus 1.00, 1.10, 1.30 and 1.50 on a few. Spacing values in use on Home: 1, 2, 3, 4, 6, 8, 12, 14, 15, 16, 24 px (11 values).
- Radii on Home: 7 values (2, 3, 10, 12, 20 px, 50 percent and pill). 12 elements carry a shadow.
- Targets under 44 px on Home: 80 of 312. Examples: tick boxes 22 x 44 px, hour cells 24 x 25 px. Settings: 25 of 86 (24 x 44 px switches). Checkup: 1 of 7.
- Lowest contrast: 3.54:1 on the News "Top" tab (1 text element under 4.5:1). Everything else passes.
- Home at 375 px is 8948 px tall (about 11 phone screens) with all 12 card types open.
- The weather card shows its empty state in these captures: the sample place did not reach it. Weather is compared by layout only.
- Per-card clips: `docs/design/mock/img/before/before-card-c-<type>-<width>-light.png` (kept for Calendar, To-do and Stocks).

Caveat: the before Home holds all 12 card types expanded; the mock Home holds 6 cards. Words above the fold and cards visible are therefore not like for like. Font sizes, radii, colour count, contrast and targets compare fairly.

## 4. Token proposal

Colour stays inside the logo palette (decision 29). Orange is still the only action colour; red is still danger only. Two new roles are added for money: `--up` and `--down`. Down is a neutral slate, never red.

### 4.1 Type, space, shape, motion (per look)

| Token | Today | Look A "Calm paper" | Look B "Bold bands" | Look C "Glance tiles" |
|---|---|---|---|---|
| Font sizes (px) | 13 15 17 22 34 56 | 13 15 17 20 28 48 | 13 15 17 22 32 64 | 13 15 17 20 26 40 |
| Body line height | 1.40 | 1.45 | 1.45 | 1.45 |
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
- Right to left: the mock CSS uses logical properties for layout (`margin-inline`, `inset-inline`, `padding-block`). In the right-to-left mock, text is pinned right-aligned because its English sample text would otherwise resolve to left to right. Each line takes its direction from its own text (`unicode-bidi: plaintext`), and prices, changes and temperatures are isolated so they always read left to right. Proof: `docs/design/mock/img/a-today-rtl-375.png` (`dir="rtl"`, English sample text, so the layout is tested, not a translation).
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

| Picture | Look A, Calm paper | Look B, Bold bands | Look C, Glance tiles |
|---|---|---|---|
| Today, 375 px | `docs/design/mock/img/a-today-375.png` | `docs/design/mock/img/b-today-375.png` | `docs/design/mock/img/c-today-375.png` |
| Today, 1440 px | `docs/design/mock/img/a-today-1440.png` | `docs/design/mock/img/b-today-1440.png` | `docs/design/mock/img/c-today-1440.png` |
| News, 375 px | `docs/design/mock/img/a-news-375.png` | `docs/design/mock/img/b-news-375.png` | `docs/design/mock/img/c-news-375.png` |
| News, 1440 px | `docs/design/mock/img/a-news-1440.png` | `docs/design/mock/img/b-news-1440.png` | `docs/design/mock/img/c-news-1440.png` |
| Calendar, 375 px | `docs/design/mock/img/a-calendar-375.png` | `docs/design/mock/img/b-calendar-375.png` | `docs/design/mock/img/c-calendar-375.png` |
| Calendar, 1440 px | `docs/design/mock/img/a-calendar-1440.png` | `docs/design/mock/img/b-calendar-1440.png` | `docs/design/mock/img/c-calendar-1440.png` |
| Lists, 375 px | `docs/design/mock/img/a-lists-375.png` | `docs/design/mock/img/b-lists-375.png` | `docs/design/mock/img/c-lists-375.png` |
| Lists, 1440 px | `docs/design/mock/img/a-lists-1440.png` | `docs/design/mock/img/b-lists-1440.png` | `docs/design/mock/img/c-lists-1440.png` |
| Money, 375 px | `docs/design/mock/img/a-money-375.png` | `docs/design/mock/img/b-money-375.png` | `docs/design/mock/img/c-money-375.png` |
| Money, 1440 px | `docs/design/mock/img/a-money-1440.png` | `docs/design/mock/img/b-money-1440.png` | `docs/design/mock/img/c-money-1440.png` |
| Setup, 375 px | `docs/design/mock/img/a-setup-375.png` | `docs/design/mock/img/b-setup-375.png` | `docs/design/mock/img/c-setup-375.png` |
| Setup, 1440 px | `docs/design/mock/img/a-setup-1440.png` | `docs/design/mock/img/b-setup-1440.png` | `docs/design/mock/img/c-setup-1440.png` |
| Today, 375 px, dark | `docs/design/mock/img/a-today-375-dark.png` | | |
| Today, 1440 px, dark | `docs/design/mock/img/a-today-1440-dark.png` | | |
| News, 375 px, dark | `docs/design/mock/img/a-news-375-dark.png` | | |
| News, 1440 px, dark | `docs/design/mock/img/a-news-1440-dark.png` | | |
| Calendar, 375 px, dark | `docs/design/mock/img/a-calendar-375-dark.png` | | |
| Calendar, 1440 px, dark | `docs/design/mock/img/a-calendar-1440-dark.png` | | |
| Lists, 375 px, dark | `docs/design/mock/img/a-lists-375-dark.png` | | |
| Lists, 1440 px, dark | `docs/design/mock/img/a-lists-1440-dark.png` | | |
| Money, 375 px, dark | `docs/design/mock/img/a-money-375-dark.png` | | |
| Money, 1440 px, dark | `docs/design/mock/img/a-money-1440-dark.png` | | |
| Setup, 375 px, dark | `docs/design/mock/img/a-setup-375-dark.png` | | |
| Setup, 1440 px, dark | `docs/design/mock/img/a-setup-1440-dark.png` | | |
| Today, 375 px, right to left | `docs/design/mock/img/a-today-rtl-375.png` | | |
| Tools, 375 px | `docs/design/mock/img/a-tools-375.png` | | |
| Settings, 375 px | `docs/design/mock/img/a-settings-375.png` | | |
| First run, 4 steps | `docs/design/mock/img/a-flow.png` | | |
| Before and after, Today, 375 px | `docs/design/mock/img/pair-a-today-375.png` | `docs/design/mock/img/pair-b-today-375.png` | `docs/design/mock/img/pair-c-today-375.png` |
| Before and after, News, 375 px | `docs/design/mock/img/pair-a-news-375.png` | `docs/design/mock/img/pair-b-news-375.png` | `docs/design/mock/img/pair-c-news-375.png` |
| Before and after, Calendar, 375 px | `docs/design/mock/img/pair-a-calendar-375.png` | `docs/design/mock/img/pair-b-calendar-375.png` | `docs/design/mock/img/pair-c-calendar-375.png` |
| Before and after, Lists, 375 px | `docs/design/mock/img/pair-a-lists-375.png` | `docs/design/mock/img/pair-b-lists-375.png` | `docs/design/mock/img/pair-c-lists-375.png` |
| Before and after, Money, 375 px | `docs/design/mock/img/pair-a-money-375.png` | `docs/design/mock/img/pair-b-money-375.png` | `docs/design/mock/img/pair-c-money-375.png` |
| Before and after, Setup, 375 px | `docs/design/mock/img/pair-a-setup-375.png` | `docs/design/mock/img/pair-b-setup-375.png` | `docs/design/mock/img/pair-c-setup-375.png` |
| Before and after, Today, 1440 px | `docs/design/mock/img/pair-a-today-1440.png` | | |
| Before and after, News, 1440 px | `docs/design/mock/img/pair-a-news-1440.png` | | |
| Before and after, Calendar, 1440 px | `docs/design/mock/img/pair-a-calendar-1440.png` | | |
| Before and after, Lists, 1440 px | `docs/design/mock/img/pair-a-lists-1440.png` | | |
| Before and after, Money, 1440 px | `docs/design/mock/img/pair-a-money-1440.png` | | |
| Before and after, Setup, 1440 px | `docs/design/mock/img/pair-a-setup-1440.png` | | |

Before pictures used in the pairs: `docs/design/mock/img/before/` (today's app, release in section 3). Pairs put today's screen on the left and the proposal on the right. Today's Calendar, Lists and Money are clips of the Home cards, since they are not routes.

Mock pages: `docs/design/mock/<a|b|c>/<screen>.html`, built by `python3 -I docs/design/mock/build.py`. Pictures: `python3 docs/design/mock/capture.py BEFORE_DIR` (needs Pillow, so not `-I` on the system Python). Sample data only; no external font, script or CDN.

### 5.2 Mocks, measured

| Mock | Font sizes (px) | Radii | Shadowed elements | Colours | Lowest text contrast | Targets under 44 px | Words above the fold | Card parts in the first screen | Page height (px) | No sideways scroll |
|---|---|---|---|---|---|---|---|---|---|---|
| a-today-375-light | 5 (13 17 20 28 48) | 5 | 0 | 12 | 5.93 (0 under) | 0 of 17 | 60 | 9 | 2118 | yes |
| a-news-375-light | 4 (13 17 20 28) | 3 | 0 | 8 | 4.76 (0 under) | 0 of 17 | 118 | 2 | 1437 | yes |
| a-calendar-375-light | 4 (13 17 20 28) | 5 | 0 | 12 | 4.76 (0 under) | 0 of 14 | 56 | 4 | 812 | yes |
| a-lists-375-light | 4 (13 17 20 28) | 4 | 0 | 11 | 4.76 (0 under) | 0 of 12 | 43 | 8 | 1222 | yes |
| a-money-375-light | 5 (13 17 20 28 48) | 3 | 0 | 9 | 6.45 (0 under) | 0 of 10 | 70 | 3 | 1200 | yes |
| a-setup-375-light | 4 (13 17 20 28) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 4 | 59 | 0 | 973 | yes |
| b-today-375-light | 5 (13 17 22 32 64) | 4 | 7 | 12 | 5.83 (0 under) | 0 of 17 | 60 | 8 | 2222 | yes |
| b-news-375-light | 4 (13 17 22 32) | 2 | 4 | 8 | 4.76 (0 under) | 0 of 17 | 118 | 2 | 1460 | yes |
| b-calendar-375-light | 4 (13 17 22 32) | 5 | 2 | 12 | 4.76 (0 under) | 0 of 14 | 56 | 4 | 812 | yes |
| b-lists-375-light | 4 (13 17 22 32) | 3 | 5 | 11 | 4.76 (0 under) | 0 of 12 | 43 | 8 | 1254 | yes |
| b-money-375-light | 5 (13 17 22 32 64) | 2 | 4 | 9 | 6.34 (0 under) | 0 of 10 | 70 | 2 | 1235 | yes |
| b-setup-375-light | 4 (13 17 22 32) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 4 | 55 | 0 | 1015 | yes |
| c-today-375-light | 6 (13 15 17 20 26 40) | 5 | 0 | 12 | 6.03 (0 under) | 0 of 15 | 64 | 15 | 1775 | yes |
| c-news-375-light | 5 (13 15 17 20 26) | 3 | 0 | 8 | 4.76 (0 under) | 0 of 17 | 118 | 2 | 1431 | yes |
| c-calendar-375-light | 5 (13 15 17 20 26) | 6 | 0 | 12 | 4.76 (0 under) | 0 of 14 | 56 | 4 | 812 | yes |
| c-lists-375-light | 5 (13 15 17 20 26) | 4 | 0 | 11 | 4.76 (0 under) | 0 of 12 | 43 | 8 | 1213 | yes |
| c-money-375-light | 6 (13 15 17 20 26 40) | 3 | 0 | 9 | 6.39 (0 under) | 0 of 10 | 72 | 5 | 1186 | yes |
| c-setup-375-light | 4 (13 17 20 26) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 4 | 59 | 0 | 971 | yes |
| a-today-rtl-375-light | 5 (13 17 20 28 48) | 5 | 0 | 12 | 5.93 (0 under) | 0 of 17 | 60 | 9 | 2118 | yes |
| a-tools-375-light | 5 (13 17 20 28 48) | 4 | 0 | 9 | 4.76 (0 under) | 0 of 10 | 39 | 10 | 1003 | yes |
| a-settings-375-light | 4 (13 17 20 28) | 2 | 0 | 5 | 7.88 (0 under) | 0 of 12 | 41 | 2 | 812 | yes |
| a-today-375-dark | 5 (13 17 20 28 48) | 5 | 0 | 13 | 6.92 (0 under) | 0 of 17 | 60 | 9 | 2118 | yes |
| a-news-375-dark | 4 (13 17 20 28) | 3 | 0 | 9 | 6.92 (0 under) | 0 of 17 | 118 | 2 | 1437 | yes |
| a-calendar-375-dark | 4 (13 17 20 28) | 5 | 0 | 12 | 7.09 (0 under) | 0 of 14 | 56 | 4 | 812 | yes |
| a-lists-375-dark | 4 (13 17 20 28) | 4 | 0 | 11 | 6.92 (0 under) | 0 of 12 | 43 | 8 | 1222 | yes |
| a-money-375-dark | 5 (13 17 20 28 48) | 3 | 0 | 9 | 6.92 (0 under) | 0 of 10 | 70 | 3 | 1200 | yes |
| a-setup-375-dark | 4 (13 17 20 28) | 3 | 0 | 7 | 7.09 (0 under) | 0 of 4 | 59 | 0 | 973 | yes |
| a-today-1440-light | 5 (13 17 20 28 48) | 5 | 0 | 12 | 5.93 (0 under) | 0 of 18 | 122 | 22 | 1219 | yes |
| a-news-1440-light | 4 (13 17 20 28) | 4 | 0 | 8 | 4.76 (0 under) | 0 of 18 | 188 | 6 | 900 | yes |
| a-calendar-1440-light | 4 (13 17 20 28) | 6 | 0 | 13 | 4.76 (0 under) | 0 of 15 | 111 | 8 | 900 | yes |
| a-lists-1440-light | 4 (13 17 20 28) | 4 | 0 | 11 | 4.76 (0 under) | 0 of 13 | 67 | 12 | 900 | yes |
| a-money-1440-light | 5 (13 17 20 28 48) | 4 | 0 | 9 | 6.45 (0 under) | 0 of 11 | 111 | 6 | 900 | yes |
| a-setup-1440-light | 4 (13 17 20 28) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 3 | 65 | 0 | 900 | yes |
| b-today-1440-light | 5 (13 17 22 32 64) | 4 | 6 | 12 | 5.83 (0 under) | 0 of 18 | 118 | 20 | 1281 | yes |
| b-news-1440-light | 4 (13 17 22 32) | 3 | 3 | 8 | 4.76 (0 under) | 0 of 18 | 188 | 6 | 900 | yes |
| b-calendar-1440-light | 4 (13 17 22 32) | 6 | 2 | 13 | 4.76 (0 under) | 0 of 15 | 111 | 8 | 900 | yes |
| b-lists-1440-light | 4 (13 17 22 32) | 3 | 4 | 11 | 4.76 (0 under) | 0 of 13 | 67 | 12 | 900 | yes |
| b-money-1440-light | 5 (13 17 22 32 64) | 3 | 3 | 9 | 6.34 (0 under) | 0 of 11 | 111 | 6 | 900 | yes |
| b-setup-1440-light | 4 (13 17 22 32) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 3 | 65 | 0 | 900 | yes |
| c-today-1440-light | 6 (13 15 17 20 26 40) | 5 | 0 | 12 | 6.03 (0 under) | 0 of 16 | 159 | 24 | 982 | yes |
| c-news-1440-light | 5 (13 15 17 20 26) | 4 | 0 | 8 | 4.76 (0 under) | 0 of 18 | 188 | 6 | 900 | yes |
| c-calendar-1440-light | 5 (13 15 17 20 26) | 7 | 0 | 13 | 4.76 (0 under) | 0 of 15 | 111 | 8 | 900 | yes |
| c-lists-1440-light | 5 (13 15 17 20 26) | 4 | 0 | 11 | 4.76 (0 under) | 0 of 13 | 67 | 12 | 900 | yes |
| c-money-1440-light | 6 (13 15 17 20 26 40) | 4 | 0 | 9 | 6.39 (0 under) | 0 of 11 | 111 | 6 | 900 | yes |
| c-setup-1440-light | 4 (13 17 20 26) | 3 | 0 | 6 | 4.76 (0 under) | 0 of 3 | 65 | 0 | 900 | yes |
| a-today-1440-dark | 5 (13 17 20 28 48) | 5 | 0 | 13 | 6.92 (0 under) | 0 of 18 | 122 | 22 | 1219 | yes |
| a-news-1440-dark | 4 (13 17 20 28) | 4 | 0 | 9 | 6.92 (0 under) | 0 of 18 | 188 | 6 | 900 | yes |
| a-calendar-1440-dark | 4 (13 17 20 28) | 6 | 0 | 13 | 7.09 (0 under) | 0 of 15 | 111 | 8 | 900 | yes |
| a-lists-1440-dark | 4 (13 17 20 28) | 4 | 0 | 11 | 6.92 (0 under) | 0 of 13 | 67 | 12 | 900 | yes |
| a-money-1440-dark | 5 (13 17 20 28 48) | 4 | 0 | 9 | 6.92 (0 under) | 0 of 11 | 111 | 6 | 900 | yes |
| a-setup-1440-dark | 4 (13 17 20 28) | 3 | 0 | 7 | 7.09 (0 under) | 0 of 3 | 65 | 0 | 900 | yes |

All 51 mock captures: 0 targets under 44 px, 0 text elements under 4.5:1 (lowest 4.76:1), 0 with sideways scroll.

Today against the proposal, Home at 375 px light:

| Measure | Today | A | B | C |
|---|---|---|---|---|
| Font sizes | 8 | 5 | 5 | 6 |
| Corner radii | 7 | 5 | 4 | 5 |
| Shadowed elements | 12 | 0 | 7 | 0 |
| Targets under 44 px | 80 of 312 | 0 of 17 | 0 of 17 | 0 of 15 |
| Lowest text contrast | 4.76 | 5.93 | 5.83 | 6.03 |
| Page height (px) | 8948 | 2118 | 2222 | 1775 |

Page height is not a fair race: today's Home has all 12 card types open with their settings rows; the mock Today has 6 cards. The fair gains are the font sizes, the radii, the shadows and the small targets.

"Card parts in the first screen" counts visible elements whose class contains `card` (cards and their heads and bodies), not whole cards. Compare it only between rows of the same table.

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

## 9. Merged look D (ZP-DESIGN2)

Owner, 2026-12-11: "can we do better on the design by taking a merged look and design and fuctionality from all the most successful and popular and profitable sites out there as a model".

Look D is look C (the owner's pick on 2026-12-11) with the best pattern from each leader added. Nothing under `site/` changes. Pictures first:
- C and D side by side at 375 px: `docs/design/mock/img/pair-cd-today-375.png`, `-news-`, `-calendar-`, `-lists-`, `-money-`, `-setup-` (same name pattern)
- The first phone screen (375 x 667) of both: `docs/design/mock/img/pair-cd-today-fold-375.png`
- Every D screen at 375 and 1440 px, light and dark: `docs/design/mock/img/d-<screen>-<width>[-dark].png`; Hebrew: `d-today-rtl-375.png`
- Mock pages: `docs/design/mock/d/*.html` (built by `build_d.py`, tokens `tokens-d.css`, look `look-d.css`)

Every source link: `docs/design-leaders-zimpost.md`.

### 9.1 Leaders: what D takes and what it leaves

A leader needs 3 independent agreeing sources (section 1 of the source file). Size and profit were searched; where only one source was read the figure is ESTIMATED and decides nothing.

| Leader | Area | Sources (3 or more, links in `design-leaders-zimpost.md`) | D takes | D does not take, and why |
|---|---|---|---|---|
| GOV.UK | Plain pages | Dezeen, Wallpaper, Gizmodo | Plain words, sentence case, one filled orange button per screen at most (measured: 0 or 1) | Its typeface and crown look (brand) |
| Things 3 | Lists | Apple Design Awards 2017, TechRadar, The Sweet Setup, MacRumors, Zapier | Round 44 px ticks, finished items folded under "1 done", calm space between rows | The drag-down "magic plus" gesture (no button fallback) |
| Todoist | Lists | Zapier, The Sweet Setup, TechRadar, MacRumors | A typed add line with one orange "Add" at the top of every list, also on Today; "Undo" after a remove | Karma points and streaks (engagement trick) |
| Apple Reminders | Simple lists | TechRadar, The Sweet Setup, Zapier | A coloured 32 px icon chip per list; a visible "..." button on every row that holds the swipe actions | Actions reachable only by swipe (WCAG 2.5.7) |
| Fantastical | Calendar | Zapier, The Sweet Setup, TechRadar | Agenda first under a week strip; a "now" line between events; the next event counted down ("In 2 h 55 min") | Paid tiers; a dense month grid as the first view |
| Google Calendar | Calendar | TechRadar, Zapier, The Sweet Setup | One colour bar per calendar, dots on the week strip, search from the top bar | The floating round add button (D keeps the add action in place, one per screen) |
| The Guardian | News | Webby 2016, SND award, Creative Boom 2025 | A finite list that ends with "That is today's news"; a bigger lead headline (22 px); a small section label above each headline | Endless feed, support banners, trackers |
| Robinhood | Stock page | TechRadar, Apple Design Awards 2015, Pratt IxD | One big price (48 px), change with arrow and sign, one line chart, one range switch | Red for losses, buy and sell buttons, confetti, price alerts (Zimpost stocks rules) |
| CARROT Weather | Weather | The Sweet Setup, MacStories, Apple Design Awards 2021, Macworld | Big temperature (48 px), an hourly strip with "Now" marked, the place as a small note in the card head | The joking voice, ads, achievements |
| Duolingo | First run | Apple Design Awards 2023, GoodUX, Screens Design | One question per step, a 4-part progress bar, "Add all" as the main button | Streak pressure, guilt reminders, the mascot |
| Headspace | First run | Apple Design Awards 2023, GoodUX, Irrational Labs | Calm wording, "Skip for now" on every step, "You can change it any time" | The paywall at the end of setup |

### 9.2 The ten function patterns

| Pattern | Decision | Leader or rule, and why | Where in the mocks |
|---|---|---|---|
| Quick add | KEEP | Todoist, Things 3: capture first, sort later | To-do card on Today, every list on Lists |
| One primary action | KEEP (Zimpost rule) | GOV.UK plain pages; no study found, so it is a house rule. At most one filled orange button per screen (measured: 0 or 1) | "Add" on Today and Lists, "Add event", "Add all 6", "Read the full story" |
| Search | KEEP | Google Calendar, NN/g (ESTIMATED: one study): a box where people search a lot, an icon elsewhere | Icon in every top bar; a box on News, Settings and the wide rail. Searches only what is on the phone |
| Undo | KEEP | Gmail Undo Send, Material snackbar, NN/g, WCAG 2.2.1 | Bar above the tabs after a remove, 10 seconds, longer while touched; the 30-day bin stays |
| Pull to refresh | REJECT | NN/g: a hidden gesture; WCAG 2.5.7. No leader evidence that it helps | A "Refresh" button with "Updated 10:05" at the end of News |
| Loading placeholders | KEEP, limited | NN/g (ESTIMATED: one study): only for whole-screen loads over 1 second | States page |
| Empty states | KEEP | NN/g (ESTIMATED: one study): say what goes here, one button that starts it | States page: "No tasks yet" with "Add your first task" |
| Swipe, with a button | KEEP | WCAG 2.5.7 (AA) and Apple Reminders: every swipe action also sits behind a visible "..." button | Every task row; States page shows the swiped row |
| Today summary sentence | KEEP (Zimpost choice) | No study found. Written by code from counts, never by AI, so it cannot be wrong | "Next: Lunch break at 13:00. 3 tasks, light rain at 14:00." |
| Large numbers | KEEP | Robinhood, CARROT Weather: one big number first | 48 px temperature and price, 28 px tile numbers |

### 9.3 Per screen: what D keeps from C and what it adds

| Screen | Kept from C | Added in D | From |
|---|---|---|---|
| Today | Date, summary line, weather, tile grid (2 columns, 4 from 1024 px) | Icon chips, To-do with quick add right after weather, Next up tile with a countdown, Stocks tile, short labels on 1 line, place in the weather card head | Todoist, Fantastical, CARROT Weather, Robinhood |
| News | Tabs, finite list, end line, key points beside the list on wide screens | Search box, 22 px lead headline, one-line summary under each headline, Refresh button with time, fewer tabs (Top, World, My places, Saved) | The Guardian, NN/g |
| Calendar | Week strip with dots, agenda, colour bars, "Add event" | A "Now 10:05" line between events, icon chip in the card head | Fantastical, Google Calendar |
| Lists | Tabs, round ticks, typed add line, "1 done" fold | "..." button on every row, Undo bar after a remove, icon chip per list | Things 3, Todoist, Apple Reminders |
| Money | Big price, arrow and sign, one range switch, provider and date, "Indicator" tag, "Information only" line | Icon chip, the "Information only" line inside each card | Robinhood (pattern), Zimpost stocks rules |
| First run | 4 steps, "Add all 6", "Skip for now" | Coloured chips per choice, a 4-part progress bar | Duolingo, Headspace |
| Settings | Plain groups | Search box, grouped rows that show the current value, chevrons | NN/g settings, Apple Settings (ESTIMATED) |
| Tools | Timer, calculator, converter | Icon chips, one orange "Start" | GOV.UK (one primary action) |

### 9.4 One system

- Type: 6 sizes, 13, 15, 17, 22, 28 and 48 px. Labels 15, body 17, page titles 28, big numbers 28 (tiles) and 48 (temperature, price).
- Space: 4, 8, 12, 16, 24, 32, 48 px. Radius: 12 (controls), 20 (cards), 28 (sheets), pill (buttons, search, tab pill), 9 (icon chips).
- One card: cream or ink surface, 1 px hairline border, no shadow, a 32 px icon chip in the group's logo colour, a 15 px title, optional "More" link on the right.
- One navigation: bottom tabs (Today, News, Calendar, Lists, More) with a pill behind the open tab on the phone; a side rail from 1024 px. Search sits in the top bar on every screen, as a box on News and Settings.
- The 2-line rule: at 375 px no tile title or list row label runs past 2 lines; a longer label is cut at 2 lines only where the full text is reachable (the row opens its page, and the link carries the full text as its name). Short labels (task, event, setting) stay on 1 line inside tiles, because tiles are only used for one number and one short line.

### 9.5 Measured, C against D

All numbers come from `docs/design/mock/measure.js` in headless Chrome (rows `d-*` and `c-*-design2`, `*-fold667` in `measure-mocks.json`, 2026-12-11). Light mode at 375 px unless a column says otherwise. "Short labels wrapped" counts task, event and setting names that break onto a second line; it is the number that shows C's weakness. Headlines may use 2 lines and are counted only when they pass 2.

| Screen, 375 px | Look | Targets under 44 px | Font sizes | Lowest text contrast, light / dark | Lowest UI contrast, light / dark | Labels over 2 lines | Short labels wrapped | Sideways scroll | Filled orange buttons |
|---|---|---|---|---|---|---|---|---|---|
| Today | C | 0 of 15 | 6 | 6.03 / 6.82 | 4.69 / 4.10 | 0 | **5** | none | 0 |
| Today | D | 0 of 21 | 6 | 4.76 / 6.82 | 4.69 / 4.10 | 0 | **0** | none | 1 |
| News | C | 0 of 17 | 5 | 4.76 / 6.82 | 5.19 / 7.62 | 0 | 0 | none | 1 |
| News | D | 0 of 18 | 5 | 6.39 / 6.82 | 4.16 / 4.61 | 0 | 0 | none | 0 |
| Calendar | C | 0 of 14 | 5 | 4.76 / 7.09 | 4.16 / 4.10 | 0 | 0 | none | 1 |
| Calendar | D | 0 of 15 | 5 | 4.76 / 7.09 | 4.16 / 4.10 | 0 | 0 | none | 1 |
| Lists | C | 0 of 12 | 5 | 4.76 / 6.82 | 3.86 / 4.61 | 0 | 0 | none | 1 |
| Lists | D | 0 of 17 | 5 | 4.76 / 5.47 | 3.86 / 4.61 | 0 | 0 | none | 1 |
| Money | C | 0 of 10 | 6 | 6.39 / 6.82 | 6.03 / 4.10 | 0 | 0 | none | 0 |
| Money | D | 0 of 11 | 6 | 6.39 / 6.82 | 4.81 / 4.10 | 0 | 0 | none | 0 |
| First run | C | 0 of 4 | 4 | 4.76 / 7.09 | 3.43 / 4.61 | 0 | 0 | none | 1 |
| First run | D | 0 of 5 | 4 | 4.76 / 7.09 | 3.43 / 4.10 | 0 | 0 | none | 1 |
| Settings | D | 0 of 15 | 4 | 7.12 / 7.86 | 4.16 / 4.10 | 0 | 0 | none | 0 |
| Tools | D | 0 of 11 | 6 | 4.76 / 7.09 | 4.81 / 6.60 | 0 | 0 | none | 1 |
| States | D | 0 of 13 | 5 | 4.76 / 5.47 | 4.69 / 4.61 | 0 | 0 | none | 1 |
| Today, Hebrew | D | 0 of 21 | 6 | 4.76 | 4.69 | 0 | 0 | none | 1 |

- Every row: 0 text under 4.5:1 and 0 UI parts under 3:1, in both modes. At 1440 px all 18 D pictures have 0 targets under 44 px, no sideways scroll and no contrast fail.
- Font sizes on Today: C 13, 15, 17, 20, 26, 40; D 13, 15, 17, 22, 28, 48 (6 each).
- Text overlapping other text: 0 on every D picture, Hebrew included (fixed bars and screen-reader labels are left out of the count).
- Labels cut: 0 on all 38 D pictures (`labelsClipped`, `labelsClippedUnreachable` in `measure-mocks.json`). D clamps labels at 2 lines in CSS, but no sample label reaches the clamp.
- Token contrast (from `tokens-d.css`, the guard's own formula): text at least 4.76 light and 5.47 dark; the white or ink glyph on each group colour chip at least 4.69. The loading shapes (`--skel`, 1.41) are decoration and carry no meaning.
- C's weakness, measured: in C's half-width tiles 5 task and event names break onto 2 lines ("Team / call", "Call the / dentist"). D shows them in full-width cards on 1 line; its tiles hold one big number and one short line.

What the first phone screen shows (375 x 667, the bottom bar covers the rest):

| Look | Whole | Partly |
|---|---|---|
| C | Date and summary, Weather | Next up and To-do tiles, 42 percent |
| D | Date and summary (it names the next event), Weather | To-do card, 39 percent: its head and the add line |

Look D names the next event in the summary sentence, so the next event is above the fold at 375 x 667. The 375 x 812 size (the ZP-UI3 done line) was not measured here.

### 9.6 Conflicts with the brand and safety rules (owner decisions)

The brand and safety rules win; where a leader pattern met one, D follows the rule. Open points for the owner are marked **Owner**.

| Point | Leader pattern | Zimpost rule | D does |
|---|---|---|---|
| Stock colours | Robinhood shows losses in red | Red is for danger only; stocks never red for down | Down is slate grey with a down arrow and a minus sign; up is green with an up arrow and a plus |
| Stock call to action | Robinhood puts "Buy" on the stock page | No own buy or sell call, "Information only, may be delayed" always shown | No buy button; the line sits in every stock card and tile |
| Streaks and reminders | Duolingo streaks, Todoist karma | No engagement tricks | Left out |
| Floating add button | Google Calendar, Todoist | Logo orange is the only primary colour, one per screen | The add action sits where the list is; at most 1 filled orange button per screen (measured) |
| Delete in a swiped row | Apple Reminders red delete | Red for danger only | Delete is red: it is the danger case |
| Icon chips | Apple Reminders coloured list icons | Logo bands mark card groups | **Owner**: D turns C's small group square into a 32 px chip in the same band colour, with a white or ink glyph (contrast at least 4.69). Keep the chips, or keep C's square |
| Search everywhere | Google Calendar, NN/g | No new data collection | Searches only what is on the phone; nothing is sent. **Owner**: search across the whole app now, or later (idea in `docs/IDEAS.md`) |
| Undo bar colours | Material snackbar (dark bar) | Cream day, ink night | **Owner**: the bar uses the opposite ground (ink by day, cream by night) so it stands out, Undo in orange text. Keep it, or use the card surface with a border |

No point needs Omer Hanegbi or Omri Siri: nothing here touches consent, children or contracts.

### 9.7 If the owner picks D

Section 7 stays as written; with D, each slice changes as below. The forbidden areas of section 7 stay (no `site/tales/`, `site/s/`, share, crypto or ZP-B1 and ZP-B2 storage files). Since ZP-PRF1 the page loads one bundle, `site/css/zimpost.css`: every slice edits the source CSS files in `site/css/`, then runs `python3 scripts/build-css.py`, then `python3 scripts/build-manifest.py`.

| Slice | Change with D | Extra files | Extra done line (measured with `measure.js`) |
|---|---|---|---|
| ZP-UI1 Tokens | Take `docs/design/mock/tokens-d.css`: sizes 13, 15, 17, 22, 28, 48; new roles `--on-stripe`, `--inv-bg`, `--inv-text`, `--inv-accent`, `--skel`, `--r-chip` | `site/css/tokens.css`, `scripts/check_contrast.py` (add chip glyph and undo bar pairs; `--skel` is decoration) | Chip glyph on every group colour at least 4.5:1 and undo text at least 4.5:1, both modes |
| ZP-UI2 Shell and tabs | Pill behind the open tab; tabs 64 px tall. The search icon and the rail search box ship only if the owner approves search (decision below) | `site/css/app.css` | Open tab has `aria-current` and a pill; tab bar clears a 34 px inset |
| ZP-UI3 Cards and Today | Card head with a 32 px icon chip and a 15 px title; hairline border, no shadow; tiles hold one number and one short line; labels cut at 2 lines only when the full text is reachable. Today order: weather, To-do with quick add, Next up and Stocks tiles, Later today, News, Tools. Summary sentence built from counts | `cards.css`, `grid.css`, `weather.css`, `glance.css`, `site/js/screens/today.js`, `site/js/lib/cards.js` | 0 labels over 2 lines and 0 short labels wrapped at 375 px; weather, the next event and the first to-do above the fold at 375 x 812 |
| ZP-UI4 Calendar and Lists | "Now" line in the agenda; a "..." button on every row holding Done and Delete; a 10-second Undo bar after a remove (the 30-day bin stays) | `calendar.css`, `lists.css`, `cal-list.js`, `todo.js`, `shopping.js`, new `site/js/lib/snack.js` | Every row action works by keyboard without a swipe; Undo restores the item (test) |
| ZP-UI5 News and Money | Lead headline 22 px, a summary line under each headline, a "Refresh" button with the time, no pull gesture; News search filters today's loaded stories on the phone | `news.css`, `news.js`, `news-ui.js`, `news-screen-ui.js`, `stocks.css` | Refresh is a button of at least 44 px; no story text leaves the phone for search |
| ZP-UI6 First run | Icon chip per choice, 4-part progress bar | `quiz.css`, `quiz.js` | Unchanged |
| ZP-UI7 Settings, Tools, Checkup, right to left | Grouped settings rows that show the current value, a settings search box (filters the rows), icon chips on Tools | `settings.js`, `tools.css`, `checkup.css` | Hebrew screenshot: every "More" link at least 44 px wide |

Not in any ZP-UI slice: search across the whole app (idea in `docs/IDEAS.md`, needs the owner's yes).

**Shipped, ZP-UI1 (2026-12-11).** Decision ZP-OWN-DESIGN2 closed: the owner chose D. `site/css/tokens.css` carries the D ground, the six sizes and the new roles; old names are aliases (`--fs-2xl` 34 to 28 and `--fs-hero` 56 to 48 are the only size changes; no Home rule uses them at those sizes). `--r-card` stays 12 px: D's 20 px collides with 59 existing uses, so cards take it in ZP-UI3 (today `--r-hero` is 20). `check_contrast.py` now measures the chip glyph on each group colour (lowest 4.69 light, 4.70 dark), the Undo bar text (16.69) and its orange word (7.09 / 5.47), and `--up` / `--down`; no mock value needed a fix. Layout proof: 20 screens, 375 and 1440 px, light and dark, 0 elements moved by more than 1 px except the version text and the calendar week grid's own scroll offset (time of day). Home still shows 8 font sizes: 11 and 12 px are hardcoded in `calendar.css` and `weather.css` (plus 5 and 3.2 px SVG units in `budget.css`); ZP-UI3 and ZP-UI4 own them.

**Shipped, ZP-UI2 (2026-12-11).** Top bar (name, Settings), one labelled `nav` of five tabs (Today, News, Calendar, Lists, More) that is a 64 px bottom bar on phones and a 232 px side rail from 1024 px (start side, so on the right in Hebrew). The open tab has `aria-current="page"` and a `--surface-2` pill (behind the icon on the bar, behind the row on the rail); Settings keeps More marked. No search icon or rail search box. `#/calendar` and `#/lists` draw the Calendar and My days cards and the To-do, Shopping and Notes cards through the same card code and storage; `#/more` draws every other type (Budget, Stocks, Calm, Tools and unknown ones) with links to Settings and Phone Checkup. Choice for item 7: Today still shows every card as before, so Today's layout does not change before ZP-UI3. `js/lib/nav.js` checks the hash (a short `/word` that is a known route, else Today), keeps one host per route and keeps a page that holds typed text hidden, so a tab switch loses nothing and the update check counts it as unsaved. The quiz redirect now also covers the three new routes; the tab bar is hidden during the quiz. Measured with `scripts/browser/test_shell.py` (insets 47 and 34): tabs 75 x 64 px at 375, 207 x 48 px in the rail at 1440; bar bottom 812, tabs end at 778 (34 px clear); scroll width 375 of 375 on all five tabs, light, dark and Hebrew; tab label contrast 8.0 inactive and 18.4 open (light), 7.9 and 14.5 (dark). Not verified: iPhone Home Screen (owner desk), VoiceOver, a real Hebrew string file (only `en` ships).

**Shipped, ZP-UI3 (2026-12-11).** Cards: hairline border, no shadow, `--r-card` 20 px (every inner use (inputs, rows, pictures) moved to `--r-ctl` 12 so nothing else changed shape), a 32 px chip in the group colour with the glyph in `--on-stripe`, a 15 px title; the "me" chip uses `--text` (new guard pair `on-stripe` on `text`). Today (`screens/today.js`, `lib/today-sum.js`): date, one summary sentence from counts ("Next: ... at 6:56 PM. 2 tasks open."), then weather, To-do with a one-line quick add (the due date opens under it when the field has focus), the Next up tile (a link to Calendar; the full text is its title and label), Calendar, News, Tools, the rest. The order applies only until the person moves a card (`layout.ordered`, additive, never reset). Weather on Today shows the temperature, sky, high and low; the owner's ring is under "Next 24 hours" (owner desk question). The fold-all bar moved below the cards. Month-cell sub labels (12 px) became `--fs-small`; the week grid keeps its 11 px (`.cw-*`, ZP-UI4): at 13 px its hour labels wrap and the Hebrew overlap guard fails, and a wider hour column fails it too. Today shows 6 font sizes of HTML text outside the week grid and 7 with it (was 8). Not built: the Stocks tile (needs the stocks card's data). Measured with `scripts/browser/test_today.py` (stand-in weather and diary, two to-dos typed through the form, insets 47 and 34): see the figures in the PR and `docs/HANDOFF.md`. Not verified: iPhone Home Screen (owner desk), VoiceOver, Hebrew with a real string file.

**Shipped, ZP-UI4 (2026-12-11).** Calendar: Week and Day get a strip of seven day buttons (a dot per calendar, 45 x 64 px at 375 px, 44 x 44 or more everywhere) with the agenda right under it and the hour grid below; a card of 440 px or more hides the strip (its grid heads are the days). The agenda has a "Now 11:29 PM" line between events (accent colour, 6.03 light, 7.62 dark; none when the day has no timed event). Week grid fonts: the hour labels are now two digits ("09", not "09:00"), which fit the 40 px column at 13 px in English and Hebrew (23 labels, 0 wrapped, 0 outside the column, 0 overlapping, `test_lists.py` at 375 px light, dark, Hebrew and 1440 px), so the grid's 11 and 10 px became `--fs-small` 13 px; Today now shows 6 font sizes with the grid included (13, 15, 16, 17, 28, 48; the 16 px is the iPhone input zoom guard, not a token). `test_rtl.py` passes on this change (tap-area overlap 143 in Hebrew vs 144 in English; on main it is 167 vs 166 on the same Mac). Lists: To-do and Shopping rows are a round tick (44 x 44 px box, 24 px ring), the text and a "..." button (44 x 44 px) that opens Done and Delete on the row (keyboard: Enter opens it and moves focus to Done, Escape closes it); finished items fold under "N done" (a native `details`, Space or Enter opens it, it stays open across a repaint). Delete, Clear done and Calendar Delete (the "Tap to delete" step is gone) show an Undo bar (`js/lib/snack.js`): 10 seconds, held while a finger or the keyboard is on it, above the tabs, placed right after its card in the Tab order (the focus goes to the next row or the add line, and Tab reaches Undo in a few steps; switching tab hides the bar), Undo 64 x 44 px, text 16.69 and the Undo word 7.09 (light) and 5.47 (dark). There is no in-app bin for list items or events (only cards have the 30-day bin, unchanged). A delete only appends a record to the stored log, so the removed item stays in the stored log and Backup holds it, but no screen lists it and a missed Undo cannot be recovered in the app; a "Recently removed" screen is not built. Undo adds the item back by its id, at the end of an undated list. Storage is unchanged (same log operations, no new field). Owner choices, each the design's recommendation: icon chips kept (ZP-UI3 shipped them), the Undo bar uses the opposite ground with orange Undo, search across the whole app stays later. Tests: `scripts/browser/test_lists.py` (50 checks per run) and a fourth run of `test_update_delivery.py` with the Shopping add line on the Lists tab. Not verified: iPhone Home Screen (owner desk), VoiceOver, a real Hebrew string file.

**Shipped, ZP-UI5 (2026-12-12).** News (`screens/news.js`, `lib/news-screen-ui.js`, `news.css`): the first story of Top is the lead at 22 px (`--fs-title`), the others stay 17 px; every story shows its summary under the headline (two lines at most, the full text in its title attribute); the end of the list holds the end line, "Updated 10:05" and a Refresh button (120 x 44 px, `btn-quiet`; no pull gesture exists); Refresh is also shown when nothing matches and when the first load failed (a retry). A search box (44 px, 16 px text) filters the stories already loaded (`lib/news-search.js`, pure): no request is made while typing (every fetch and every loaded resource is recorded in `test_news_screen.py`, none new, no search word in any). While a search is on, no tab shows as open and the list is flat; choosing a tab clears the search. The text counts as unsaved input (`data-dirty`), so an update waits and a tab switch keeps it (`test_update_delivery.py`, fifth run). The open tab was the blue ground with dark text (3.54:1); it is now the inverse ground, 16.34:1 light and 17.38:1 dark (the other tabs 18.40 and 14.54). Refresh overflow, reproduced on main (46d6586) at 375 px: the News card bar was 309 px wide and Refresh ended at 350 px (41 px outside; 96 px at 320 px); the bar now wraps and Refresh ends at 309. Money (`widgets/stocks.js`, `lib/stocks-data.js`, `stocks.css`): a stock page at the top of the Stocks card with the symbol, a 48 px price, the change with an arrow (up, down or a bar for unchanged; hidden from a screen reader, which gets the word Up, Down or Unchanged) and the sign in the text, and a range switch (Day, Week, Month, All). Day draws today's low to high from the provider's quote; the others draw this phone's own closing readings (7 and 30 calendar days, all), so the switch makes no request and stores nothing. Tapping a symbol in the list picks the stock shown. "Information only, may be delayed" shows on the page and in the card footer. Up is `--up`, down and unchanged are the slate `--down`; 1,398 computed colours (colour, ground, border, outline, fill, stroke) of the stock view were read in each of three states and in the problem note, none red-dominant; the old `.hint` note was replaced by a neutral `.stk-note`. Measured on the page (`.stk-dir`): up line 6.55 light and 7.96 dark, down and unchanged lines 8.01 light and 7.86 dark. Today: a Stocks tile (`lib/today-stocks.js`, `tile-money` in `grid.css`) after the Next up tile, built only when a Stocks card exists, hidden until the card holds a reading; it shows one pick's price at 28 px, the arrow, symbol and signed change, and the standing line; it reads the card's own stored readings, makes no request, and links to More. Storage: no new field (the range and the picked stock live in memory only); `test_update_delivery.py` stores saved stories and an older-shaped watch list (no names, no indicator) before an update and finds them exactly as before after it, with News Saved and More listing them. `budget.css`: its one off-token corner (10 px) now uses `--r-ctl`; its two SVG text sizes (5 and 3.2 px units inside the donut) are drawing units, not text sizes, and stay. Tests: `test_stocks_page.py` (new, in CI), `test_news_screen.py` and `test_update_delivery.py` extended, `scripts/test_stocks_range.js`. Not verified: iPhone Home Screen (owner desk), VoiceOver, live market data (the stand-in prices are invented), a real Hebrew string file (the words stay English).

**Shipped, ZP-UI6 (2026-12-12).** The first run (`screens/first-run.js`, shown by `screens/quiz.js` only while the stored quiz record says `pending`, that is on a brand new install; every other visit to `#/quiz`, and Settings "Run the quiz", still gets the older seven-question quiz). Four steps with a four-part bar (`role="progressbar"`, `aria-valuetext` "Step 2 of 4" and the same words on screen): 1 Welcome (Start), 2 Pick (six tiles with an icon chip in the card's group colour, all picked, main button "Add all 6" or "Add the 5 picked"), 3 a few optional details (city, up to five tickers, a calendar link), 4 All set (the cards listed, "You can change it any time"). The heading takes the focus on every step; there is no `<form>` (a native submit could put a typed value in an address), Enter is handled in the page; Escape leaves the flow only when nothing is typed. "Skip for now" is on every step and leaves for Today, keeping what was already added (the record becomes `skipped`, or `done` once Add all ran). From clean storage Today shows all six cards after 4 taps: Start, Add all, Done, Show me Today. Additive (`quiz-plan.js addAll`, pure, unit-tested in `scripts/test_quiz.js`): a type that has a visible card is left as the same object; a binned card comes back with its id and data; a missing type gets a new card at the end; nothing is removed, folded, resized or reordered, so a second run adds nothing. A tile that is switched off is simply not added: a card that already exists for it stays as it is (a fresh install already holds all of them, so the first run mostly confirms them; Stocks stays folded). The details go through the existing paths: the city to `/api/weather` as a POST body and `places.add`; tickers into the Stocks card's own piece; the calendar link through `secrets.setLink` and `cal-list` exactly as Settings does it (allowed hosts only, https only, the link is never named in a message). A problem is shown once with the text kept, and the next press moves on without the lines that did not work. A fresh phone has no app key yet, so the city lookup answers "could not be looked up right now" until the key is typed in Settings (owner desk). Words are in `strings/en.json` under `firstrun.*`. Measured with `scripts/browser/test_first_run.py` (4 variants, 227 checks, among them a step 3 problem: a link on a host that is not allowed keeps the text, stores and sends nothing, and the next press moves on) at 375 x 812 with insets 47 and 34, light and dark, at 1440, and with `dir=rtl`: no sideways scroll, every control 44 x 44 or more (tiles 48 px high), the lowest text 4.76 (light, the main button), 6.82 (dark), the main button fully in view and clear of the bottom inset on every step (step 2: bottom 732 of 812), the bar's first part on the right in rtl. The first-run fields' placeholder was 3.67:1 (the browser default) and now uses `--muted`; the older quiz and other inputs keep the default placeholder colour. Proof that a typed calendar link never leaves the page: no address, no history entry, no console line, no plain stored value and no request body up to the last step holds it (every fetch is recorded); afterwards only the existing Today calendar call carries it, a POST body to our own server. Data safety, `test_update_delivery.py` (two new scenarios, 102 checks; in CI both releases are built from the PR tree, and run once with `OLD_SITE=` set to the `site/` folder of main f23a7bb as the old release it passed too, 13 of 13 for the existing user): a city typed in step 3 survives a tab switch and blocks the update ("Update ready"), and an install holding cards, a place, lists, events, saved stories and a watch list gets the new release with every stored value byte-identical (all local keys and every piece) and opens Today; an older store with no quiz record becomes `none` and is never sent to the first run. `scripts/browser/test_targets.py` now walks the four steps. Not verified: iPhone Home Screen (owner desk), VoiceOver, a real Hebrew string file (the words stay English), a city lookup against the live server.

**Shipped, ZP-UI7 (2026-12-12).** Settings (`screens/settings-index.js`, `settings.css`): a search box and eight grouped rows (Home: Weather places, What shows on Home, Set up Home again; Calendar: Calendars, Calendar links; Your data: Back up everything, Saved stories storage; Access: App key), each with a group-colour chip, its label, its current value ("1 place", "3 of 3 shown", "Skipped", "Not guaranteed") and a chevron that mirrors in rtl. A row scrolls to its section and puts the focus on its heading; the sections below are the old cards, restyled by the existing look D rules only. Values are drawn again when a section changes (a place added, a card hidden, a key saved). Secret rows (App key, Calendar links) show only "Set" or "Not set". The search matches the label text only (a stored place name, a calendar host, the app key and a link token all find nothing, tested), filters rows and the sections they open, says "No setting matches" and clears by the Clear button (44 px) or Escape; it sends no request, writes no storage, and the typed text is in no console line, page error, address, history entry or stored value. It marks the page as holding unsaved text (`data-dirty`), so an update waits and a tab switch keeps it. No file of the secret layer, backup, export or store was changed. Tools: each tab holds a 24 px icon chip (new glyphs in `lib/icons.js`), the open tab keeps the orange fill, the panel and its result sit on `--surface-2` and `--surface`. Phone Checkup: numbered chips on the steps, plan items on `--surface-2`; its Content-Security-Policy line is byte-identical (`connect-src 'self'`, tested). One shared rule: a placeholder uses `--muted` (the browser default measured 3.67 light and 3.02 dark). Measured with `scripts/browser/test_settings.py` (148 checks in 4 runs: 375 light with insets 47 and 34, 375 dark, 1440, and 375 with `dir=rtl`): no sideways scroll, no overlapping text (0 pairs), 0 controls under 44 x 44 on Settings, Tools (all five tabs) and Checkup, every More link at least 44 px wide (narrowest: Settings 96 px, Phone Checkup 149 px, the More tab 75 px; 1440 px rail 207 px), lowest text 4.76 light (the main button) and 6.82 dark on Settings, 4.76 and 7.09 on Tools, 6.39 and 6.82 on Checkup. Hebrew `dir=rtl` at 375 px looked at: rows, chips and chevrons mirror, nothing overlaps; the English value text reordered ("place 1") until the value got `dir="auto"`. Data safety: `test_update_delivery.py` gained a scenario (text in the search box survives a tab switch and holds the reload back, 16 checks) and, for the existing user, that Settings shows the stored place and quiz state after the update and that opening and searching Settings leaves every stored value byte-identical (16 checks; also run with `OLD_SITE` set to the `site/` folder of main 9884af3). Owner choices taken (desk): one overview of rows above the old sections rather than rebuilding every section as a row; no value for Back up everything ("Save or restore") because the app keeps no last-backup time. Today date line (found by the CI run for this PR): the heading "Saturday, December 12" is 301 of 343 px wide at 375 px in this Mac's system font but wrapped to two lines (+32 px, which pushed the first to-do under the fold) in the wider Linux fonts of CI; it is now one line on every font: `.today-date` does not wrap, and `screens/today.js` falls back from the long form to a short weekday and then a short month when the text does not fit, checked when drawn, after the fonts load and on resize (`test_today.py`: one line, and with 12 px letter spacing still one line, a shorter text and the first to-do above the fold). Not verified: iPhone Home Screen (owner desk), VoiceOver, a real Hebrew string file (words stay English), the other Settings sections' own text (still English literals, ZP-I18N2).

**Shipped, ZP-UI4b (2026-12-12).** Bin (`#/bin`, `screens/bin.js`, link on More; leaders: Google Keep and Gmail trash with Restore and "Delete forever" behind a confirm, Apple Notes "Recently Deleted"): one list of deleted To-do, Shopping and Calendar items, newest first, each with Restore and Delete for good, plus Empty the bin. Delete for good and Empty ask first inline ("This cannot be undone", focus on Keep); nothing leaves the bin by itself (retention is an owner question on the desk). Data: no new store. The bin is the stored log: an item whose last operation is a delete (`lib/cal-log.js` `binned`); `restore` is a new operation that brings the item back at its first position; `purge` erases every operation of an id in one atomic update. Logs written by every earlier release fold exactly as before (tested with a delete followed by an add: still lands at the end), and the existing-user update scenario holds a removed task and a removed event stored the old way: after the update the Bin lists both, the live items are unchanged and opening the Bin writes nothing. Backup and restore carry the bin because they carry the pieces whole (no new field); a restore from a file replaces the bin with the file's. Undo now restores in place. Measured (`test_lists.py`, 375 px, same test on main and on this change): delete item 2 of 4 then Undo: before it came back last (3rd of 3 remaining), after it is 2nd of 4; delete, switch to Today: before the bar was gone (null), after it is still shown (64 x 44 Undo, above the tabs) and Undo works from the other tab. Bin screen: 5 buttons, 0 under 44 x 44, no sideways scroll, lowest text 5.22:1 (375 px; also run at 1440 px and dark Hebrew rtl, 93 of 93 checks each). Not verified: iPhone Home Screen, VoiceOver, a real Hebrew string file. Bin text is in `strings/en.json`; the list rows still carry their own English literals (ZP-I18N2).
