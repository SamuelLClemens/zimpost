# Sub-sessions: the plan for all remaining work (2026-12-04)

The master session (this repo, `MyDay`) owns the order, reviews every PR and merges on green. Each
row below is one sub-session with its own branch and its own PR. The master keeps the Status column
current. Slice ids are the owner brief's temporary ids (`docs/owner-brief-2026-12-04.md`) plus PLAN
slice numbers.

Rules for every sub-session: branch from `main`, stage named files only, never commit to `main`,
guards green (`python3 scripts/check.py`), verify on the real screen at 375 px and 1280 px (headless
Chrome over CDP), run `python3 scripts/build-manifest.py` after any shipped-file change, no
secrets or personal values, no em dashes, open a PR, report to the master. Nearly every build slice
changes `site/asset-manifest.json`, so work may run in parallel but merges are serial: the master
merges one PR, then the next branch merges `main` and rebuilds the manifest. "Parallel" below means
no shared source files.

## The table

Model: S = Sonnet medium, S+ = Sonnet high, O = Opus high. Status (updated 2026-12-04): merged, ready, blocked (what), stacked.

| # | Title | Slices or scope | Model | Branch | Main files | Done criterion | Depends on | Parallel with | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | PLAN renumber and trim | Brief section 6: trim merged slices to one line, add ids A to E, N, note A1 to B2 merged | S | `docs/plan-renumber` | `docs/PLAN.md`, `docs/HANDOFF.md` | `check.py` bytes guard ok with at least 6 KB spare; every open slice listed once with its id | none | all (docs only) | ready |
| 2 | Calendar layers | B3: user groups that fold, saved sets, "hide private" switch | S | `feat/b3-cal-layers` | `js/widgets/calendar.js`, `js/lib/cal-private.js`, `css/calendar.css` | At 375 px a group folds, a saved set switches calendars in one tap, "hide private" removes private layers; all survive a reload | none | 1, 3, 5, 12 | merged (PR 58) |
| 3 | Money tap | A2b: tap a currency to switch the shown currency, rates from `/api/fx` with "as of" | S | `feat/a2b-money-tap` | `js/lib/fmt-tap.js`, `js/widgets/budget.js`, `js/lib/money.js` | At 375 px a tap on an amount changes the shown currency in every card, "as of" date visible, no rate means the amount stays as typed | none | 1, 2, 5 | merged (PR 56) |
| 4 | Move and edit (rest of slice 4) | Add-card gallery, long-press reorder, remove with 30-day undo, edit sheet from `configFields`, layout export and import | S+ | `feat/4-move-edit` | `js/lib/cards.js`, new `drag.js`, `sheet.js`, `gallery.js`, `export.js`, widget manifests | Real touch drag reorders a card; export then import on a fresh browser rebuilds the same layout; remove can be undone | none | 1, 5 | ready |
| 5 | Phone Checkup | Slice 21 from `docs/phone-checkup-design.md`: `/checkup`, fixed rules, no network | S+ | `feat/21-phone-checkup` | new `js/screens/checkup.js`, `js/lib/checkup-rules.js`, `data/checkup-rules.json`, router, CSP check | At 375 px up to five typed numbers give a plan; test proves the six advice safety rules and no network call on the route; battery wording marked for Omer Hanegbi or Omri Siri | none | 1, 2, 3 | merged (PR 57), wording signed off by the owner, disclaimer on the page |
| 6 | To-do and reminders | C1: tasks with due dates in the calendar and the Today glance line, in-app reminders | S | `feat/c1-todo` | new `js/widgets/todo.js`, `js/lib/reminders.js`, `js/widgets/glance.js`, `calendar.js` | At 375 px a task with a due date shows in the calendar day and the glance line; a reminder fires in-app | 2 (both touch `calendar.js`) | 5, 7 | merged (PR 60 and the reminder toast PR, 2026-12-04) |
| 7 | Private layers follow-up | PIN review: change-PIN, 30 s away-lock on device, security review of `private-vault.js`, passkey `prf` test | O | `feat/d-private-review` | `js/lib/private-vault.js`, `private-layers.js`, `docs/private-layers.md` | Written review with findings fixed or listed; change-PIN and away-lock shown at 375 px; `scripts/test_private_layers.js` extended | 2 (both touch `cal-private.js`) | 5, 8 | stacked after 2 |
| 8 | Connect Google (13b PR 2) | Real Connect Google, saved sign-in, calendar list, "Save to", Sign out | S+ then O review | `feat/13b-connect-google` | `functions/api/oauth*`, `js/lib/oauth-start.js`, `calendar-sources.js` | After the owner's OAuth steps, a Google calendar lists and one event saves; no token in any file, log or URL | OWNER: Google Cloud OAuth client and Pages secrets | 1, 5, 9 | blocked: owner steps |
| 9 | Outlook sign-in (13c) | Connect Outlook, add events | S+ then O review | `feat/13c-outlook` | same files as 8 | Same proof for an Outlook calendar | 8; OWNER: Microsoft app registration, work IT answer | none | blocked: 8 and owner |
| 10 | News ranking | 9b: grouping "Reported by N", More or Less like this, Why; first check `/api/places` live (GDELT shape) | S | `feat/9b-news-rank` | `js/widgets/news.js`, `js/lib/news-*.js`, `functions/api/places.js` | At 375 px grouped stories show N sources or "Single source so far"; live GDELT shape recorded in `docs/news-design.md` | OWNER: APP_KEY entered on the phone | 5, 6 | blocked: APP_KEY check |
| 11 | News search and saved | 9c search, 9d saved articles | S | `feat/9c-9d-news` | `news.js`, new `news-search.js`, `news-saved.js`, `store.js` | Search finds a headline; a saved article opens offline | 10 | 5 | stacked after 10 |
| 12 | News languages and compare | 9e foreign sources and translation, 9f compare coverage (now ZP-N9 and ZP-N8, PLAN 10) | S+ | `feat/9e-9f-news` | `news-sources.js`, `functions/api`, `news.js` | One foreign source shows with a translation label; compare shows two outlets side by side | 11; OWNER: Workers AI binding `AI` (and DeepL key only if a language fails) | none | blocked: 11 and owner |
| 13 | Places, threads, briefing | 10 place context and maps, 10c threads and background, 10b daily briefing (now ZP-N2, ZP-N4, ZP-N6 and ZP-N3, PLAN 10) | S+ | `feat/10-places-briefing` | `news.js`, `places.js`, new briefing files | Map pins and a briefing with a clear end at 375 px | 12 | none | stacked after 12 |
| 14 | Voice notes and notes bridges | 8b voice notes; N1 share out, Markdown import, Shortcut test | S | `feat/8b-n1-notes` | `js/widgets/notes.js`, new `voice.js` | A voice note records and plays at 375 px; share out works from the Home Screen app (phone check) | none | 2, 5, 10 | ready |
| 15 | Onboarding and wide grid | Slice 6 quiz and presets, slice 7 wide-screen grid | S | `feat/6-7-onboarding-grid` | `js/lib/presets.js`, `layout.js`, `css/app.css` | Quiz builds a layout from data; 1280 px shows a multi-column grid fed by the same order | 4 (shares `layout.js`, `cards.js`) | 5, 10 | stacked after 4 |
| 16 | Stocks | Slice 11 data, charts, tables; slice 12 consensus, indicators, advice guard | S+ then O wording review | `feat/11-12-stocks` | new `functions/api/stocks.js`, `js/widgets/stocks.js`, `scripts/check_advice.py` | Chart and table at 375 px; `check_advice.py` green; "Information only, may be delayed" line present | OWNER: stocks key as a Pages secret | 5, 14 | built on feat-16; owner key and Opus wording review open |
| 17 | The + button, one search, Morning Edition | C2 quick add, C3 `search(query)`, C4 brief | S+ | `feat/c2-c4-capture-search` | new `js/lib/capture.js`, `search.js`, router, several widgets | After one confirm, typed text becomes an event, task, list item, note or expense; one query finds across cards | 6, 11, 14 | none | stacked after 6, 11, 14 |
| 18 | Sharing design | D0 (PLAN slice 16): identity without accounts, QR, look-only shares, joint calendar, busy-only, reminders, threats | O | `docs/16-sharing-design` | `docs/PLAN.md` section 9, new `docs/sharing-design.md` | Reviewed design with a threat list and the legal questions marked for Omer Hanegbi or Omri Siri | OWNER: legal answers on the eight questions | all (docs only) | design written (`docs/sharing-design.md`), Opus review pending; build blocked |
| 19 | Sharing build | D1 QR copy, D2 PLAN slices 17 to 19 (sync, household, share a piece) | S+ then O crypto review | `feat/16-share-*` | `js/lib/sync.js`, `crypto.js`, `functions/api/sync.js` | A calendar bundle reaches a second phone by QR; live share changes appear on both phones | 18; OWNER: KV namespace and recovery code | none | blocked: 18 and owner |
| 20 | Control centers and notifications | D3 spaces, D4 opt-in notifications, slice 20 own spaces and child role | S+ then O | `feat/20-spaces` | new space widgets, push code | One-tap Family space; a notification arrives on the owner's iPhone | 19; legal answers (child data, push text) | none | blocked: 19 and legal |
| 21 | Sports research | E0: a checked free score source, or a clear "not possible for free" | S | `docs/e0-sports-source` | `docs/sports-source.md` | Source named with terms read and limits measured, or a no | OWNER: legal answer on display terms | all (docs only) | done, see `docs/sports-source.md` |
| 22 | New cards | E1 to E9: sports, photo, Stats, tools, habits, people, meals, links and files, delight | S, one card per PR | `feat/e<n>-<card>` | one new widget per PR plus registry | Each card works at 375 px and folds, hides and orders like the others | 4, 21 (sports) | each other only if the registry line is merged first | stacked after 4 |

Sub-session cards could not start worktrees (Claude Desktop had no record of the folder), so rows 2, 3 and 5 were built in the master session. Open the folder once in Claude Desktop to fix that.

Owner steps that are not sessions: enter the APP_KEY on the phone (only the owner types it); Google
and Microsoft OAuth setup; Workers AI binding; stocks key; KV namespace; legal answers from Omer
Hanegbi or Omri Siri; the iPhone install and update proof for production; battery wording review.

## Briefs

Each brief is what the master hands the sub-session. Read `CLAUDE.md`, `docs/HANDOFF.md` and the
files named in the table first.

**1 PLAN renumber and trim.** Shorten every merged slice in PLAN section 10 to one line, give every
open slice its id from the owner brief, mark A1 to A4, B1 and B2 merged, keep PLAN under 54 KB.
Docs only. Start no other sessions; report back to the master.

**2 Calendar layers.** Build B3: user-made groups of calendars that fold, saved sets of visible
calendars, and a "hide private" switch that uses the existing private layers. The per-calendar tick
chips already exist in `calendar.js`. State is device-only through the store. Start no other
sessions; report back to the master.

**3 Money tap.** Build A2b: a tap on an amount switches the shown currency everywhere, using cached
rates from `/api/fx` and a visible "as of" date. Never guess a rate; an amount without a rate stays
as typed. Follow the pattern of `js/lib/fmt-tap.js`. Start no other sessions; report back to the
master.

**4 Move and edit.** Finish PLAN slice 4: add-card gallery, long-press reorder (touch tested), remove
with 30-day undo, edit sheet generated from `manifest.configFields`, layout export and import. The
"What shows on Home" list in `home-list.js` is the base. Start no other sessions; report back to the
master.

**5 Phone Checkup.** Build slice 21 from `docs/phone-checkup-design.md`: a `/checkup` route with the
fixed rules file, no network call, no analytics, CSP `connect-src 'none'`, and a test of the six advice
safety rules. Every path marked UNCONFIRMED stays out until checked on a real phone. Start no other
sessions; report back to the master.

**6 To-do and reminders.** Build C1: tasks with due dates in the calendar and the glance line,
in-app reminders only. Branch after sub-session 2 has merged. Start no other sessions; report back
to the master.

**7 Private layers follow-up.** Review the PIN design and code, fix or list findings, add change-PIN
and the 30 second away-lock, run the passkey `prf` test. Opus. Start no other sessions; report back
to the master.

**8 Connect Google.** Build 13b PR 2 after the owner has made the OAuth client and set the Pages
secrets. Only the owner enters keys; no token in any file, log or URL. Opus reviews token handling
before merge. Start no other sessions; report back to the master.

**9 Outlook sign-in.** Build 13c after sub-session 8 and the Microsoft registration. Start no other
sessions; report back to the master.

**10 News ranking.** After the owner has entered the APP_KEY on the phone (owner step), check
`/api/places` live and record the GDELT shape, then build 9b. Start no other sessions; report back to
the master.

**11 News search and saved.** Build 9c and 9d on top of 10. Start no other sessions; report back to
the master.

**12 News languages and compare.** Build 9e and 9f (now ZP-N9 and ZP-N8, design `docs/news-design.md` 14.7) after the owner has bound Workers AI. Start no
other sessions; report back to the master.

**13 Places, threads, briefing.** Build slices 10, 10c and 10b (now ZP-N2 and ZP-N4, ZP-N6, ZP-N3; design 14.7) in that order, one PR each. Start no
other sessions; report back to the master.

**14 Voice notes and notes bridges.** Build 8b and N1; the Web Share and Shortcut checks need a real
phone and are listed as owner checks. Start no other sessions; report back to the master.

**15 Onboarding and wide grid.** Build slices 6 and 7 after sub-session 4. Presets are data in
`presets.js`, not code. Start no other sessions; report back to the master.

**16 Stocks.** Build slices 11 and 12 after the owner sets the stocks key. Show only third-party
consensus with provider and date; no own buy or sell call; tickers never in a URL. Opus reviews the
wording. Start no other sessions; report back to the master.

**17 The + button, one search, Morning Edition.** Build C2, C3 and C4 after their dependencies
merge. Start no other sessions; report back to the master.

**18 Sharing design.** Opus writes the D0 design and threat list, widening PLAN slice 16. No code.
Start no other sessions; report back to the master.

**19 Sharing build.** After the design and the owner's KV setup, build D1 and PLAN slices 17 to 19;
Opus reviews the crypto. Start no other sessions; report back to the master.

**20 Control centers and notifications.** After sub-session 19 and the legal answers, build D3, D4
and PLAN slice 20. Start no other sessions; report back to the master.

**21 Sports research.** Find a free score source, read its terms, measure its limits, or write a
clear "not possible for free". Start no other sessions; report back to the master.

**22 New cards.** One PR per card (E1 to E9) after sub-session 4 has merged. Start no other sessions;
report back to the master.

## Owner requests, 2026-12-04 (mapped to rows)
- At a glance: toggles in Settings (done, G1), voice brief and sunrise and sunset (done, G1); images and "more cool things to know about the day" (next: needs an image source decision, row 22).
- Order changes by long-press drag on Home, not in Settings (done, G1, with slice 4).
- News: many more sources, images, search by subject, place or both, fun filters (rows 10 to 13).
- Share everything for the day or for life; a shared family list (shopping and others) appears on each member's own device, for example the wife's family list (rows 18 to 20, design D0 first).
