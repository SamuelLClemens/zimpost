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
