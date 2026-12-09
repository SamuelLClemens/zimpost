# Handoff: 2026-12-09 (ZP-N2 country map)

## Shipped
- PR 103 (merge 775366c), design and docs only, no code: `docs/family-command-centre-design.md`.
  Two surfaces (old iPad on the wall, phone pocket view), old iPad Safari limits and their code rules
  (separate `site/wall/` in a wall-safe syntax subset, guard `check_wall_syntax.py`), sharing options
  with end-to-end encryption recommended, the `wall` member role, leaders studied, 41 ideas, threats
  T-F1 to T-F9, slices ZP-FAM1 to ZP-FAM14, owner questions Q1 to Q7.
- `docs/PLAN.md`: ZP-FAM table and the owner rule of 2026-12-08 (the device talks only to our own server).
  `docs/IDEAS.md`: every idea id with its legal points. Owner desk 2026-12-08: Q1 to Q7 appended.
- Owner decision "build it all" (later PR, same day): Option B chosen, section 4.0 (owner words, plain facts:
  our server stores locked data, nothing stays on the home Wi-Fi), 4.5 (sync, key handover, lost device,
  second admin), slices ZP-FAM15 to ZP-FAM22, threats T-F10 to T-F14, Q8 (child account rule kept).
- Earlier the same day: ZP-NEWS (design `docs/news-design.md` part 14, slices ZP-N1 to ZP-N11).

## Verified
- iPad facts carry 3 or more sources or say ESTIMATED; links are in the design file. No em dashes;
  `python3 scripts/check.py` green; CI guards, browser and Pages green on PR 103.
- Nothing renders, so there is no 375 px screen check for this slice.

## ZP-T1 API tests (2026-12-09)
- `scripts/test_api_env.js` (mock Response, fetch, edge cache, no real key), `test_api_guard.js` (37 checks: guard, upstream host, hop, size), `test_api_matrix.js` (86 checks: all 12 functions rejected on method, key, size, shape, bad parameter; weather, news, search, places, placepic, archive host, cap, cache). Run by `check.py`; no `site/` change.
- Flakiness: browser tests 5 rounds of 4: 19 of 20 green; the miss was `test_news_screen` at 1280 in round 5. Later reruns failed at Chrome start with load average above 300 (many sessions). Not a code fault; rerun on a quiet machine.

## ZP-N2 country map (2026-12-09)
- Natural Earth 5.1.2 converted once by `scripts/build-maps.py` into `site/data/maps/<iso2>.json` (237 files, largest 54 KB) and `index.json` (223 KB). `js/lib/news-map.js` matches a story to a place on the phone and draws the SVG with createElementNS (path data checked first). A Map button on a story opens it; text-only hides it. The service worker does not precache `data/maps/` (about 2.6 MB, fetched on demand). Crimea and Donbas result: `docs/news-design.md` W2 result. Tests: `scripts/test_news_map.js`, `scripts/browser/test_news_map.py` (375 and 1280, CI step added).
- Not built: city names (ZP-N4), the Map tab of the story page. The map wording for disputed lines is on the owner desk for the legal contacts.

## ZP-N1 News screen (2026-12-09)
- Route `#/news` (the app's routes are `#/path`), `js/screens/news.js`, `lib/news-sections.js` (pure), `lib/news-screen-ui.js`, CSS in `news.css`; the News card has an "Open News" link. Sections Top, World, My places, Topics, Saved; text-only mode (kept on the device, no picture and no photo request); type labels; end line "That is today's news. Updated HH:MM"; three columns from 900 px with a Details pane (key points).
- Feeds come through `/api/news` only; no new host. Followed threads (N6) and story pictures (N5) are not built; the My places photo is the existing `/api/placepic`.
- Type labels: in the 2026-12-04 fixture 5 of 403 stories carry a type (all Live, 3 of 17 feeds): ESTIMATED that feeds rarely give one. Tests: `scripts/test_news_sections.js`, `scripts/browser/test_news_screen.py` (375 and 1280, CI step added).
- The screen keeps no story cache: offline it shows the offline note.

## ZP-WXPROXY (2026-12-08)
- Weather now goes phone to `/api/weather` to Open-Meteo; `connect-src 'self'`; guard in `check.py` (csp); test `scripts/test_weather.js`; notes `docs/what-leaves-your-phone.md`. Checked at 375 px on a local stand-in server, not on the iPhone or a Pages preview.

## Still open from ZP-P3 (secret store, PR 99)
- `myday.store.damaged` (kept when the store cannot be parsed) may still hold old plain values.
- P2 (back up everything) must not read the `keys` store.
- No IndexedDB (some private modes): the key lives in memory only, with the "Not saved" bar.
- A rollback to an older build would not see the moved key; it would need to be typed again.
- Not yet checked on the owner's iPhone Home Screen.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; confirm the
   P4 update path and that the saved key and calendars survive the P3 update on the iPhone.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` sections 11 and 14.5, child
   accounts, sharing gates.
4. Rich news choices N-1 to N-5 (design 14.8, owner desk 2026-12-08). ZP-WXPROXY yes or no.
5. Family command centre Q1, Q3, Q4, Q5, Q7, Q8 (Q2 and Q6 decided: build it all, encrypted). The owner's
   question "is there a legal issue with that?" goes to the legal contacts at the end consultation.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (P2 back up everything; it must not read
> the `keys` secret store); check its done criterion in docs/PLAN.md first. Rich news starts with ZP-N1
> (design `docs/news-design.md` 14.7); it needs none of the owner's choices. The family wall starts with
> ZP-FAM1 (design `docs/family-command-centre-design.md` section 8); it depends on nothing (Q1 only sets the test iPad).
