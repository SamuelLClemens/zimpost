# Zimpost design and UX audit, 2026-12-16 (slice ZP-DESIGN-AUDIT-1)

Read-only. No app code changed. Method: the checklist `DESIGN-CHECKLIST.md` of the Nomadic Almanac repo (read by path), five dimensions scored 0 to 4, findings tagged P0 to P3 with a measured value.
Release measured: `c95aed27ab` (main at `256bda7`, ZP-E5). Local static server and headless Chrome over CDP (the repo's own `scripts/browser/harness.py`, `test_a11y.py` audit code reused, plus a driver for screenshots, touch targets, layout shift and console). Sample data only: twelve cards, a fake app key, a place, two fake stock symbols (`SAMPLEA`, `SAMPLEB`), news and weather stubbed. No live URL touched, so no analytics visit counted.
Screens: first run, Today, News, Calendar, Lists, More, Settings, Bin, Phone Checkup. Widths 375 and 1440, light and dark, plus 375 with iPhone insets (top 47, bottom 34). 36 measured combinations.

## Settled findings not repeated
`docs/AUDIT-2026-12-09.md`, `SCORE-2026-12-14.md`, `MEASURE-2026-12-14.md` and the ZP-A11Y1 guard already cover names, labels, landmarks, focus ring, 320 px reflow and reduced motion; this run re-measured them and they still hold (below). Not re-argued: Lighthouse and VoiceOver (owner desk), iPhone Home Screen proof, English-only.

## Scores (0 to 4)
| Dimension | Score | One-line reason |
|---|---|---|
| Accessibility | 3 | 0 contrast, name, label, heading, landmark or alt failures in 36 combinations; focus guard green. Held back by touch-target width (P2) and no screen reader run (UNKNOWN). |
| Performance | 2 | Layout shift 0.196 on every route, 0.49 to 0.92 on Today, 0.77 on Calendar (P1). Load speed not measured here (UNKNOWN). |
| Theming and tokens | 3 | Colours, spacing, type and accent per card come from `tokens.css` (light and dark). 1 hard-coded hex outside it (`#b3261e` fallback). Held back by emoji glyphs and native form controls that ignore the theme. |
| Responsive | 3 | 0 sideways scroll at 375 and 1440; safe-area insets honoured (tab bar bottom padding 34 px). Held back by a 10,500 px long Today and an unbalanced 1440 grid. |
| Integrity and UX clarity | 3 | One coherent cream and ink look with logo bands. Held back by density (calendar and Settings) and duplicated Settings content. |
| **Total** | **14 of 20** | "Good", lower end. |

The measurements do not support "the look is outdated" as a token problem: colour, contrast and structure are consistent. What reads as old is density, native-looking controls and emoji icons (P2 below).

## Measured table (all 36 combinations, same fixture)
| Screen | Contrast fails | Unnamed or unlabelled | Heading / landmark errors | Targets under 44 px (375 light) | Sideways scroll | CLS (single run) | Console errors |
|---|---|---|---|---|---|---|---|
| First run | 0 | 0 | 0 | 0 of 5 | 0 | 0.058 | 0 |
| Today | 0 | 0 | 0 | 52 of 352 (47 under 24) | 0 | 0.49 to 0.92 | 4 (local-server only) |
| News | 0 | 0 | 0 | 2 of 44 | 0 | 0.196 | 0 |
| Calendar | 0 | 0 | 0 | 5 of 131 | 0 | 0.77 | 1 (local-server only) |
| Lists | 0 | 0 | 0 | 1 of 31 | 0 | 0.45 | 0 |
| More | 0 | 0 | 0 | 2 of 66 | 0 | 0.80 | 0 |
| Settings | 0 | 0 | 0 | 24 of 96 | 0 | 0.196 | 0 |
| Bin | 0 | 0 | 0 | 0 of 8 | 0 | 0.0003 | 0 |
| Checkup | 0 | 0 | 0 | 1 of 7 | 0 | 0.021 | 0 |

Notes on the numbers (read these before quoting any):
- Console errors are HTTP 501 on `POST /api/places|daily|fx|holidays`: the local static server has no Pages Functions. An artifact of the setup, not a finding.
- "Under 44 px" counts the input box. Most are checkboxes 22 to 24 px wide and 44 px high (Today 47, Settings 24). The `f-tap` time links (96 by 18 px) and `nws-outlet` buttons pass because a `::after` pad gives a 44 px hit area (`weather.css:117-121`); counted by my script, not a defect.
- Tab walk: my driver left details closed, so it showed 79 "unreached" on Today; those are controls inside closed disclosures. The repo guard (`test_a11y.py`, opens details) is the authority: 0.
- CLS is a headless local reading, one to three runs, fixture with instant stubs; real network will differ. Today: 0.913, 0.916, 0.493 (three runs). Calendar 0.769 x3. News and Settings 0.196 x3. Good is under 0.1, poor over 0.25.
- Smallest text on a real element: 13 px; the 3.2 and 5 px readings are SVG chart axis labels in the Budget ring (`USD`, `None`).
- Colours painted per screen: 4 to 16 distinct; type sizes on Today: 13 (281 nodes), 15 (290), 17 (18), 22, 22.5, 28. A tidy scale.

## Findings
| Id | Tag | Where | Measured | Fix direction |
|---|---|---|---|---|
| F1 | P1 | Footer on every route | `FOOTER.foot` shifts 589 to 0 px on each load: 0.196 of CLS on Today, News, Settings, Calendar (0.112). The footer paints before the page content, then is pushed away. | Reserve height for `main` (min-height of the viewport minus bars) or render the footer after the first screen draws. One CSS line, then re-measure 4 runs. |
| F2 | P1 | Today and Calendar cards | Cards pushed down as they fill: Calendar 0.62 from one `SECTION.wcard` 260 to 0; Today 0.07 to 0.11 per step across 5 steps. Skeletons exist (Weather card) but heights differ from filled cards. | Skeletons with the final height per card type; `min-height` on each card body; measure again with real network. |
| F3 | P1 | Today at 375 px | 12 cards stacked = 10,526 px page (fixture is the full set; a default layout is shorter, UNKNOWN). Everything is equal weight; the first screen holds one weather skeleton and the To-do. | Today summary on top (the ZP-CAL4 idea), collapsed cards by default after the first week, "Coming up" first. |
| F4 | P2 | Calendar 375 | The month grid's weekday row sits at about y 320 of 812 (read from `calendar-375l.jpg`, not computed); the day panel, chips and add button still crowd it. The round add button overlaps the last grid row (cell "27" partly covered at scroll 0, `calendar-375-safe.jpg`). | Bottom padding equal to the FAB size plus gap on the month grid; keep chips inside the drawer. |
| F5 | P2 | Checkboxes (Today To-do, Settings, Lists, Checkup) | 22 or 24 px wide by 44 px high, 74 of them across screens. WCAG 2.5.8 wants 24 by 24 or spacing; 22 px fails by 2. | Make the label the target (padding to 44 by 44) or draw a 24 px box with a 44 px hit area. |
| F6 | P2 | Settings 375 | Overview list (search, 8 rows) is followed by every section again below (Weather places, What shows on Home with 12 rows of tick + Wide + Edit + Remove, backups, key). 4,708 px page. Row actions wrap onto a second line. | Make each overview row open its own section (one section visible at a time); put Wide, Edit, Remove into a row menu. |
| F7 | P2 | Calendar, Today | Moon phase emoji in every day cell and in the chips (`🌙 Moon`); checklist section 4 says emoji standing in for icons is a habit to avoid. Renders at different sizes on different platforms (UNKNOWN on iPhone). | One drawn moon icon set (SVG, same 24 px line style as the tab bar). |
| F8 | P2 | 1440 Today and More | Three columns of unequal height leave empty blocks (Geneva card 150 px tall beside a 700 px calendar). Cards use no span rule to balance. | Masonry-like ordering by height, or a two-column grid with the calendar spanning two rows. |
| F9 | P2 | Native controls | `select`, date input and tick boxes use browser look (`more-1440d.jpg` Budget, Currency, Date) beside branded pill buttons; they read as unfinished next to the card style. | Style selects and date field with the existing field tokens; keep the native picker. |
| F10 | P3 | Header | The "Settings" control is a text link on desktop and an outlined pill on some 375 screens; More page also shows a second "Settings" pill. | One treatment, one place. |
| F11 | P3 | Bin | Screen is nearly empty with the sample data (8 controls); fine, but the empty state has no illustration or next step. | Short empty-state line with an example. |

## What works well
- 0 contrast failures across 36 combinations, light and dark; secondary text keeps 4.5:1.
- 0 horizontal overflow at 375 and 1440; fixed tab bar uses `env(safe-area-inset-bottom)`: 34 px padding measured with the 47 and 34 px override, content above it intact (`*-375-safe.jpg`).
- Dark theme is a real design (cool navy, orange accent kept, card borders) not an inversion.
- First run is a single clear card: heading, two sentences, one primary and one quiet button (0 CLS issue, 5 controls, all 44 px).
- Heading order, landmarks, labels clean on all nine screens; every interactive element has a name.
- Colour tokens: 1 hard-coded hex outside `tokens.css` (the `.save-bar` fallback); accent per card (`--accent-weather` and others) gives the logo bands meaning.

## Leaders compared
Sources: the documented leader list in `docs/design-leaders-zimpost.md` (Google Calendar and Fantastical, 3 or more sources each, read 2026-12-10). The pattern notes below are from the public products as I know them, not freshly opened today: ESTIMATED, no screenshot or asset copied.
| Leader | Home or flow compared | What it does | Zimpost now | Take |
|---|---|---|---|---|
| Google Calendar (phone) | Month plus the day under it; add event | Month grid with colour dots and a short agenda under it; one round add button; event colour from its calendar; views in a drawer | Same shape since ZP-CAL1 (grid first, round add button). Chips for layers and holidays still sit under the grid; the add button covers the last row | Keep the grid-first layout; move layer chips to a drawer; pad the grid for the button; event colour by calendar (planned ZP-CAL3) |
| Fantastical | Add event | One text line understood in plain language ("Lunch Friday 1pm"), live preview of the parsed event, mini month with the agenda in one view | Add sheet with fields; 2 taps plus typing (ZP-M5 measured) | A one-line quick add with parsed preview as the first option; fields stay as the fallback |
| Things 3 (lists, 3 or more sources) | Today and a list | A calm Today with sections, round ticks, headings that carry meaning, almost no chrome | Lists screen has round 44 px ticks and Undo bar (strong). Today has no sections or ranking | A Today with "Now", "Next", "Later" and collapsed cards below it |
| Todoist (ESTIMATED, one source in repo) | Settings and onboarding | One setting per screen with a short title | Settings shows every section on one 4,708 px page | One section per screen, overview as the list |

## Screenshot paths (`docs/audit-shots/`, 45 JPEG files, 2.3 MB, quality 55)
Naming: `<screen>-<375|1440><l|d>.jpg` (l light, d dark); `<screen>-375-safe.jpg` has the iPhone insets (47 top, 34 bottom). The 375 light files are full page; others are the first screen. In full-page 375 files the fixed tab bar shows mid page: a screenshot artifact.
- First run: `first-run-375l.jpg`, `first-run-375d.jpg`, `first-run-1440l.jpg`, `first-run-1440d.jpg`, `first-run-375-safe.jpg`
- Today: `today-375l.jpg`, `today-375d.jpg`, `today-1440l.jpg`, `today-1440d.jpg`, `today-375-safe.jpg`
- News: `news-375l.jpg`, `news-375d.jpg`, `news-1440l.jpg`, `news-1440d.jpg`, `news-375-safe.jpg`
- Calendar: `calendar-375l.jpg`, `calendar-375d.jpg`, `calendar-1440l.jpg`, `calendar-1440d.jpg`, `calendar-375-safe.jpg`
- Lists: `lists-375l.jpg`, `lists-375d.jpg`, `lists-1440l.jpg`, `lists-1440d.jpg`, `lists-375-safe.jpg`
- More: `more-375l.jpg`, `more-375d.jpg`, `more-1440l.jpg`, `more-1440d.jpg`, `more-375-safe.jpg`
- Settings: `settings-375l.jpg`, `settings-375d.jpg`, `settings-1440l.jpg`, `settings-1440d.jpg`, `settings-375-safe.jpg`
- Bin: `bin-375l.jpg`, `bin-375d.jpg`, `bin-1440l.jpg`, `bin-1440d.jpg`, `bin-375-safe.jpg`
- Phone Checkup: `checkup-375l.jpg`, `checkup-375d.jpg`, `checkup-1440l.jpg`, `checkup-1440d.jpg`, `checkup-375-safe.jpg`

## Limits and what is UNKNOWN
- Not measured: LCP and TBT (see `MEASURE-2026-12-14.md`), Lighthouse, VoiceOver, real iPhone, real network (stubs return instantly, so CLS may be higher or lower live).
- Not driven: the add-event sheet and the stock page flows (covered by `test_stocks_page.py`, `measure_add_event.py`); sign-in does not exist (no accounts).
- Fixture is the full twelve-card set; a default layout is shorter.
- One CLS run per combination except where three are listed.

## Suggested next slices (owner decides)
1. ZP-CLS1: F1 and F2 (footer and card skeleton heights), then 4 interleaved runs.
2. ZP-UI8: F5 and F9 (checkbox target, field styling) plus F7 moon icons.
3. ZP-UX1: Today summary and Settings one-section-per-screen (F3, F6), with the owner choosing from mock-ups.
