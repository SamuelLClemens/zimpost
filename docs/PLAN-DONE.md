# Zimpost: plan, done work

Merged-slice history moved verbatim out of `docs/PLAN.md` on 2026-12-09 (slice ZP-H1) to keep the plan
under its byte guard. Older history (slices 1 to 21, quick wins, calendar, daily helpers) is in
`docs/PLAN-history.md`. Nothing here is open work except the residue lines kept in `docs/PLAN.md`.

## Shipped since the 2026-12-08 reconcile (each with proof)
Shipped since the last reconcile, each with proof:
- Slice 9b: verification and ranking. Merged (PR 81): `news-group.js`, `news-rank.js`, `news-label.js`, `scripts/test_news_group.js`. Still open: the 400 stories in 300 ms timing on the owner's iPhone (record the number or send option B, design 7.3, to the owner).
- Slice 9c: search. Merged as N1 (PR 65) and N2, live search (PR 66): `news-search.js`, `functions/api/search.js`, `scripts/test_news_search.js`, `scripts/test_news_live.js`. Built under other file names than the old entry named. Still open: the 100 ms on 3,000 stories measurement and the "no query in any URL or log" check, both to be recorded.
- Slice 9d: saved articles. Merged (PR 82): `news-saved.js`, `news-saved-ui.js`, `functions/api/archive.js`, `scripts/test_news_saved.js`, `scripts/test_archive.js`.
- Slice 12 indicators: user-configured indicator labelled "indicator" shipped inside PR 70 (`stocks-data.js` `setIndicator`, `widgets/stocks.js`). Only the Opus review of the stock wording is open.
- Slice ZP-E4 (Tools card): tip and split, unit converter, timer, coin and dice, random picker. Merged (PR 95; ideas carried over from the old `feat/e4-tools` branch). "AI tidy" is not built (owner decision 2026-12-08: not now); it stays in `docs/IDEAS.md`.
- Slice ZP-P1 (audit): visible "Not saved" bar with a retry queue. Merged (PR 94).
- Slice 10b partly: the spoken brief of the At a glance card shipped as G1 (PR 63, `widgets/glance.js`, `speechSynthesis`). The edition Listen button is ZP-N3 below.
- Slice 16 partly: the design and threat model shipped as D0 (PR 69, `docs/sharing-design.md`). The crypto prototype with test vectors is not built.
- Slice 13b: PR 1, the iOS sign-in spike, only (PR 30). Connect, event add and sign-out are not built (`calendar-sources.js` says "slice 13b PR 2").


## Rich news rows shipped 2026-12-09 (table rows of `docs/PLAN.md` section 10)
| ZP-N1 | shipped 2026-12-09 | Sonnet | `#news` screen with sections, text-only mode and the "That is today's news" end at 375 px and desktop |
| ZP-N2 | shipped 2026-12-09 | Sonnet | Self-drawn Natural Earth 5.1.2 country map (`js/lib/news-map.js`, `site/data/maps/`, converter `scripts/build-maps.py`) with regions shaded; disputed lines dashed; Map button on a story; Crimea and Donbas check in the PR |

## Audit 2026-12-08 entries (shipped parts)
### Audit 2026-12-08 (auditor's claims, not yet confirmed)
- Score 6.9 of 10. Report: `/Users/zim/Claude Code/reports/audit-2026-12-08/zimpost.md` (outside the repo), 15 slices in its "Plan to 10".
- Order: P1 "Not saved" bar (merged, PR 94), then P2 back up everything, P3 move the app key and
  calendar links to `secret-db.js` (shipped, PR 99), P4 hold `skipWaiting` until the page is clean (shipped, PR 97). They touch the same storage
  code and version line, so they are stacked after P1, never parallel. Check each finding on the screen first.
- ZP-P3 (secret store): shipped, PR 99. App key and calendar links live only in IndexedDB `zimpost-secrets`/`keys`; one-time move with read-back, a `migrated` marker, then the plain copy is removed. Test: `scripts/test_secret_store.js`. Left: `myday.store.damaged` may hold old plain values; P2 backup must skip `keys`; no IndexedDB means memory only with the bar.
- ZP-WXPROXY (weather through our server): shipped 2026-12-08. `functions/api/weather.js` (kinds geo, forecast, air, marine; place rounded to 2 decimals; fixed queries; fields whitelisted; edge cache), the phone calls only `/api/weather`, `connect-src 'self'`, guard in `scripts/check.py` (csp), test `scripts/test_weather.js`. Notes: `docs/what-leaves-your-phone.md`. Open: news "Save a copy" opens web.archive.org (user-initiated); free Open-Meteo tier is non-commercial and limited per IP, now one shared Cloudflare address, so a paid key (Cloudflare secret) may be needed at scale.
- ZP-P11 (headless browser tests in CI): shipped. `scripts/browser/test_update_delivery.py` (old copy gets the new release; typed text is never reloaded away, no mixed files, old cache kept until clean) and `scripts/browser/test_storage_failure.py` (write throws: bar shows, value kept, write retried). Run by the `browser` job in `guards.yml`. Not covered: IndexedDB (`pieces.js`) failure, real iPhone Home Screen.
- Owner answer: add `www.zimpost.com` and redirect it (desk E9 / AU6; owner DNS step).
- Owner direction: a large update, fresher look, stocks and calendars, easy way to get everything in, leaders as
  models. Words in `docs/IDEAS.md` (2026-12-08). Design first (Opus), then slices.
- `feat/e4-tools` ideas were carried over and rebuilt (slice ZP-E4, PR 95, `docs/IDEAS.md`); the old branch waits for the owner to see the list, then the week master deletes it.

## Decisions settled by merged slices (moved verbatim from `docs/PLAN.md` section 5, 2026-12-09)
Each has a one-line stub in the plan with its number.

1. **Static plain-JS PWA, no build step.** Any session can read any file; no Node on the Mac.
2. **Cloudflare Pages plus Pages Functions.** Output directory `site/`; server code in
   `functions/api/*` at the repo root; secrets in Pages settings; KV and Workers AI as bindings.
3. **Slice size.** Each slice fits one session (section 10).
7. **Update delivery for iOS.** `sw.js` reads `asset-manifest.json`; on return to the app it
   checks for a new version; reload only when no input is unsaved, else an "Update ready" chip;
   version line always visible. Built in slice 1.
8. **Fixed start address** `./` on production. A move needs a redirect recorded here.
9. **Weather from a typed city**, geocoded by Open-Meteo. Phone location needs a decision first.
12. **Guards from the first commit** (`scripts/check.py`): parse, size, bytes, manifest, secrets.
13. **zimpost.com is the production address** (owner, 2026-12-02), attached as a Pages custom
    domain. `feat/*` previews stay on `pages.dev` and are never installed.
14. **The BetterVolunteer test site is not hosted here** (owner, 2026-12-02). It goes on
    `test.bettervolunteer.org`. Nothing in this repo changes for it.
15. **Stocks are in Milestone 1** (owner, 2026-12-02), now as slices 11 and 12.
16. **Zimpost is a widget platform** (owner, 2026-12-02). The product is the card system; each
    feature is a widget behind one contract (section 6). The old "screens" become widgets.
17. **Widget contract.** One ES module per widget in `site/js/widgets/<id>.js` exporting a
    manifest and a render function (section 6). The core never imports a widget directly; it
    loads it lazily from the registry, so a widget can fail without taking the page down.
23. **Retro-modern look** from Mekong's design system (section 7), replacing the slice 1 tokens.
28. **Mekonging weather and calendar first** (owner, 2026-12-03). After slices 1 to 3 the live
    page looked empty; the owner wants the real widgets next. Weather is the whole Mekonging
    weather (now, hourly, 7 days, multi-model forecast), ported from `Mekong/js/weather.js` and
    its screen, not redrawn. The calendar looks and works like Mekonging's own calendar, plus
    Gmail and Outlook in the same list. Build order in section 10.
29. **The logo is the design guide** (owner, 2026-12-03). Palette and look follow the Zimpost
    logo (section 7). Slice 2b applies it before the weather port, so new widgets are built once.
30. **Build order and milestones** (owner, 2026-12-03, "go with the recommended options"). After
    the calendar slices: notes and voice notes, budget, move and edit, news, places, briefing,
    stocks, then the quiz, grid and personal calendar (section 10). This replaces the order of
    decision 28. M1 and M2 are redefined to match (section 2).

## Specs of shipped widgets (moved verbatim from `docs/PLAN.md` section 8, 2026-12-09)

1. **Weather, Mekonging port** (decision 28). Open-Meteo, no key. Everything Mekonging's weather
   shows: current reading, hourly, 7 days, the multi-model forecast and its source switch, in
   Mekonging's layout. Folded, the card shows one line. Mekong-only parts (city lists, marine,
   travel spots) are left out; the place comes from Settings. Storage: piece cache. Sharing:
   shareable (place and units).
5. **Notes.** Quick capture first (one tap, keyboard up), then title and body. Type `doc` per
   note, with conflict copies on sync (section 9.4). Never lost by an update; no automatic reload
   while a note is unsaved. Export as Markdown. Sharing: shareable, per note or per notebook.
6. **Shopping list.** Type `log` (add, tick, remove events), so two people editing at once merge
   without loss. Quick add, tick, "clear ticked". Sharing: shareable; the first piece the family
   will use together, so it is built shareable from slice 8.
8. **Personal calendar with logging.** Own events stored on the device (type `log`), shown in the
   merged calendar as another source and exportable as ICS. "Logging": a per-day entry (a short
   note, a mood or habit tick, what I did) attached to a date, shown in a day view and a month
   strip. Sharing: shareable per event or per day entry.
9. **Budget log, Mekonging port.** Mekonging's budget (`js/budget-ui.js`, `js/screens/budget.js`,
   `js/currency.js`): quick add with frequent titles, categories plus up to 6 custom ones, donut
   by category, trend, monthly or daily target, currency choice and convert through `/api/fx`
   (open.er-api.com, 12 h cache). Travel parts (trip span, withdrawals, ATM fees, country
   defaults) are left out. Integer minor units plus an ISO currency, CSV export. Type `log`.
   Sharing: shareable as a household budget or private; defaults to private. Not a bank
   connection and not financial advice.
10. **Voice notes** (slice 8b). A microphone button in Notes records with `MediaRecorder`
   (`audio/mp4` on iPhone), stored in the note piece, 10 minute cap, plays back on the phone.
   Text by the iOS keyboard dictation button by default; in-app recognition only by owner choice.
   Audio never leaves the phone through Zimpost. Sharing: with the note.

## Onboarding quiz and presets (section 6.4, moved verbatim 2026-12-09)

### 6.4 Onboarding quiz and presets
Seven short questions, one per screen, tap answers (typing only for places), skippable, and
re-runnable from Settings (it shows a diff before changing a customised layout).

| # | Question | Sets |
|---|---|---|
| 1 | What do you want first each morning? (weather, news, calendar, money, home) | Card order and which start expanded. |
| 2 | Where do you live, and which other places matter? (typed) | Weather place, news places, place context. |
| 3 | How much news? (headlines only, with pictures, deep) | News size, images, refresh windows (morning, noon, evening). |
| 4 | Do you follow stocks? (none, a few, many) | Whether the stocks card is added and its size. |
| 5 | Which calendars? (Google, Outlook, both, none) | Calendar card and the link fields. |
| 6 | Notes, lists, spending? (each yes or no) | Notes, shopping list, expenses cards. |
| 7 | Who is this for? (just me, family later) | Sharing hint cards stay hidden for "just me". |

Presets the quiz picks from: **Morning brief**, **Money watcher**, **Household hub**, **Minimal**.
A preset is data (a list of cards and defaults in `site/js/lib/presets.js`), so adding one is a
file edit. "You decide" is always an answer and maps to Morning brief.

## Nightaroo rows shipped (moved from `docs/PLAN.md` section 10, 2026-12-09)

NR-2 merged as PR 115, NR-6 as PR 113, NR-3 as PR 120.

| Id | Model | Gate | Done when (short) |
|---|---|---|---|
| NR-2 | Sonnet | none | Shell at `/tales/`, own update path, name and folder guards |
| NR-3 | Sonnet | none | Reader and word highlight on our own test story (PR 120): `site/tales/js/screens/{library,reader}.js`, `js/lib/{story,timing}.js`, `stories/test-1/`; tests `scripts/test_tales_timing.js`, `scripts/browser/test_tales_reader.py` |
| NR-6 | Sonnet | none | Plain-words legal packet for the four gates: `docs/tales-legal-packet.md` (34 questions, built 2026-12-09; the owner sends it to Omer Hanegbi or Omri Siri) |

PR numbers checked against `gh pr list --state merged` on 2026-12-09: ZP-N1 PR 108, ZP-N2 PR 109, ZP-WXPROXY PR 107, ZP-P11 PR 98, ZP-P4 PR 97, ZP-P3 PR 99, ZP-P1 PR 94.

## History pointers (moved verbatim from `docs/PLAN.md` section 10, 2026-12-10, ZP-D0-FIX, to keep PLAN under 50,000 bytes)

### Merged slices
One line each, PR numbers reconciled 2026-12-08: moved to `docs/PLAN-history.md` (2026-12-09).

### Done audit and header notes
Audit 2026-12-04 (done) and the scores slice 2026-12-05 (headers): `docs/PLAN-history.md`.

Open residue, nothing left:
- Slice 9d (PR 82) and ZP-P1 (PR 94): nothing open.

## Interview answers (moved verbatim from `docs/PLAN.md` section 3, 2026-12-10, ZP-D0-FIX)

Categories only. Places, city, tickers and links are personal and typed on the phone.

| Topic | Answer |
|---|---|
| News places | Home city and country, other places the owner cares about, world headlines. |
| News style | Images and maps, context and history, under-covered places. |
| Context source | Free Wikipedia background and optional free AI notes. |
| Calendar | Google (personal) and Outlook (work), merged into one list. |
| Phone | iPhone. |
| Look | Sleek, beautiful, little scrolling. Widened 2026-12-02: retro-modern, navy and cream, 1970s emblem feel (section 7). |
| Stocks | A few picks plus market numbers, now with charts, tables and sourced analyst consensus. |
| Reach | Personal first; later wife and children, Lego style (decision 25). |
| Weather place | A city the owner types. No phone location. |
