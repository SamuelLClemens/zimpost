# Leaders behind look D (ZP-DESIGN2, 2026-12-11)

Source list for section 9 of `docs/design-large-update.md`. Patterns only: no logo, artwork, icon
set, text, font file or screenshot of another product is in this repo. The icons in the mocks are
original 24 px line drawings in `docs/design/mock/build.py` and `build_d.py`.

## 1. How a product counts as a leader

- **LEADER:** at least 3 independent sources agree that it is among the best designed or easiest
  to use in its field. The 11 leaders and their sources come from the workspace report
  `reports/design-leaders-2026-12-10.md` (every source there was opened on 2026-12-10).
- **ESTIMATED:** fewer than 3 agreeing sources. Used only as a supporting example, never as the
  reason for a pattern.
- **Reference system:** a published design system or standard (Material 3, Apple Human Interface
  Guidelines, WCAG 2.2, NN/g). Used for numbers and rules, not called a leader.
- Popularity and profit were searched for every area (2026-12-11). Most traffic and revenue pages
  were blocked or behind a paywall, so size is recorded only where a source was read, and it never
  decides a pattern on its own.

## 2. Leaders (3 or more sources, from the 2026-12-10 report)

| Leader | Area | Sources | Size or profit, where read |
|---|---|---|---|
| GOV.UK | Plain pages | Dezeen 2013, Wallpaper 2013, Gizmodo | Not a business |
| Things 3 | Lists | Apple Design Awards 2017, TechRadar, The Sweet Setup, MacRumors, Zapier | Not found |
| Todoist | Lists | Zapier, The Sweet Setup, TechRadar, MacRumors | ESTIMATED: 30 million registered users ([Wikipedia](https://en.wikipedia.org/wiki/Todoist), 1 source) |
| Apple Reminders | Simple lists | TechRadar, The Sweet Setup (2018), Zapier | Built into iPhone |
| Fantastical | Calendar | Zapier, The Sweet Setup, TechRadar (2021) | Not found |
| Google Calendar | Calendar | TechRadar, Zapier, The Sweet Setup | Not found |
| The Guardian | News | Webby 2016, SND award (InPublishing), Creative Boom 2025 | Not found |
| Robinhood | Stock page | TechRadar, Apple Design Awards 2015, Pratt IxD (2025) | ESTIMATED: 2025 revenue 4.5 billion USD, net income 1.9 billion USD ([InvestmentNews](https://www.investmentnews.com/equities/robinhood-caps-record-2025-with-q4-revenue-surge-but-shares-fall-on-investor-concerns/265225), 1 independent source read) |
| CARROT Weather | Weather | The Sweet Setup, MacStories, Apple Design Awards 2021, Macworld | Not found |
| Duolingo | First run | Apple Design Awards 2023, GoodUX (Appcues), Screens Design | ESTIMATED: Q4 2025 revenue 282.9 million USD, 52.7 million daily users ([Duolingo investors](https://investors.duolingo.com/news-releases/news-release-details/duolingo-reports-fourth-quarter-and-full-year-2025-results), the company's own report) |
| Headspace | First run | Apple Design Awards 2023, GoodUX (Appcues), Irrational Labs | Not found |

## 3. Pattern sources (rules and studies, 3 or more agreeing)

| Pattern | Sources (links from the 2026-12-11 research pass; Gmail, NN/g skeletons and WCAG 2.5.7 re-opened and checked) | What they agree on |
|---|---|---|
| Undo after remove | [Gmail Undo Send](https://support.google.com/mail/answer/1284885) (5, 10, 20 or 30 s), [Material snackbar](https://m3.material.io/components/snackbar/specs), [NN/g user control and freedom](https://www.nngroup.com/articles/user-control-and-freedom/), [WCAG 2.2.1 timing](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) | Offer a short "Undo" right after a destructive step; the message must not vanish too fast to use |
| Swipe needs a button too | [WCAG 2.5.7 dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [NN/g hidden gestures](https://www.nngroup.com/articles/hidden-gestures/) | A rule (WCAG, AA) plus one study. Every swipe action must also be reachable by a single tap |
| Loading placeholders | [NN/g skeleton screens](https://www.nngroup.com/articles/skeleton-screens/) (whole-page loads only, under 10 s; under 1 s show nothing) | ESTIMATED: one study, opened and checked. Kept because it costs nothing and limits itself |
| Empty states | [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/) | ESTIMATED: one study. Never a blank area: say what goes here and offer one button that starts it |
| Visible search | [NN/g search: visible and simple](https://www.nngroup.com/articles/search-visible-and-simple/) | ESTIMATED: one study. A visible text box where people search a lot; an icon where they search rarely |
| Bottom tabs, rail on wide screens | [Material 3 navigation bar](https://m3.material.io/components/navigation-bar/specs) (3 to 5 places), [Material 3 rail](https://m3.material.io/components/navigation-rail/specs), [Apple tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [NN/g mobile navigation](https://www.nngroup.com/articles/mobile-navigation-patterns/) | At most 5 tabs on a phone, labels always shown, a rail or sidebar on wide screens |
| Pull to refresh | [NN/g pull to refresh](https://www.nngroup.com/articles/pull-to-refresh/), [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) | A hidden gesture; WCAG exempts only the browser's own one. No leader evidence that it helps. REJECTED for Zimpost |
| Settings | [NN/g settings design](https://www.nngroup.com/articles/settings-design/), Apple Settings (built in) | ESTIMATED: one study plus one example. Group settings under plain headings; show the current value on the row |

## 4. ESTIMATED or LEFT OUT (2026-12-11 pass)

- **ESTIMATED:** New York Times (Q4 2025 revenue 802.3 million USD; news app design has 1 award),
  weather.com (high traffic rank, no design award found), Yahoo Finance (about 150 million monthly
  users, no independent design review), Calm, Instagram navigation, Similarweb top-site ranks.
- **LEFT OUT:** a leader for home-screen widgets and for settings screens (no 3 agreeing
  independent sources found; the Apple and Material system guidance is used as reference instead),
  a leader for "one primary action per screen" and for a "today summary sentence" (no study found;
  both are kept as Zimpost choices and labelled so in section 9).
- Full research notes with every link tried: the side-session note
  `zp-design2-leaders-research.md` (outside the repo).

## 5. Never taken, from any leader

Streaks and guilt messages (Duolingo), endless feeds and autoplay, ads and tracking, red for a
falling stock (Robinhood), confetti on trades, sarcastic text (CARROT), paywalls and upsell screens,
notification nagging, and any logo, artwork, icon set, text or font file.
