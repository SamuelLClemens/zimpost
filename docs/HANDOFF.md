# Handoff: 2026-12-04

## Earlier (summary, details in git)
- On `main` (`ce775a2`): slices 1 to 3, 2b, 5, 8, 13a, 13, 13b PR 1, 14, 15, calendar views (C2),
  rain strip (PR 36), private calendar layers behind a PIN (slice D, `docs/private-layers.md`) and
  slice 9 news core (PR 38), PR 39 brief, 13b iOS spike (PR 40) and the glance line (PR 41). GitHub Actions has never run here: guards run locally only.
- Owner iPhone install and update proof: still NOT done.

## Shipped today
- Slice 9, news core | PR 38, merged. Server: `functions/api/news.js` (body `{feeds:[ids]}`, 15 min
  edge cache), `functions/api/places.js` (GDELT, POST body only), `functions/_lib/upstream.js`
  (https only, host check on every redirect hop), `functions/_lib/feeds.js` (40 feed allowlist).
  Client: `js/widgets/news.js`, `lib/news-feed.js`, `lib/news-label.js`, `lib/news-sources.js`,
  `css/news.css`. `store.js` SCHEMA 8 adds the card once. Without the app key the card shows a
  calm "Add the app key in Settings".
- Owner interview (7 rounds, 28 answers), competitor round 2 and the build order | PR 39 (docs
  only, the owner merges). `docs/owner-brief-2026-12-04.md` (decisions, honest limits, slices A1
  to A4, B1 to B3, C1 to C4, D0 to D4, E0 to E9, N1, eight legal questions, phone checks),
  `docs/COMPETITORS-2.md` (19 products, most rows ESTIMATED), PLAN decision 33.
- Owner accepted the build order on 2026-12-04: quick wins, calendar, daily helpers, sharing,
  new cards.

## Verified
- News: `scripts/test_news.js` (405, 401, 400, redirect refusal, cache); headless Chrome over CDP
  on a local serve with saved real feeds, 375 and 1280 px, light and dark; 8 sample feeds parse.
- Docs: `python3 scripts/check.py` all ok after merging `main` into the docs branch; no em dashes.
- NOT verified: the live edge cache, GDELT (429 on every probe, so its JSON shape and the
  `domain:` operator are unknown), the owner's iPhone, and every claim in the brief's section 8.

## Not done / known issues
- Brief slices have temporary ids. PLAN section 10 is not renumbered: the file is within 1.6 KB of
  its limit, so merged slice entries must be trimmed to one line each first.
- A one-time calendar copy needs a short-lived encrypted drop on the server (a QR code holds about
  2 KB); the interview form said otherwise (brief section 2).
- "however google maps does it" was read as Google Calendar; "shorts" as sports. To confirm.
- `js/lib/wx-units-tap.js` does the unit tap on the weather card only; Settings still has the
  Units row (`js/screens/settings.js`, `units.setAll`).

## Open decisions (need the owner)
1. PR 39 and PR 42 (ZimplyTax footer link): PR 39 is merged; PR 42 is open and green, the owner merges.
2. Add `APP_KEY` as a Cloudflare Pages secret and type it once in Settings (owner step, news).
3. Send the eight legal questions (brief section 7) to Omer Hanegbi or Omri Siri | recommended:
   send now, they block only D and E slices.
4. Sign-in later or never (decision 27 stays "no accounts") | decide at D0.

## Docs branch 2026-12-04 (master session)
Adds `docs/phone-checkup-design.md` and PLAN slice 21; owner chose show only, built inside this repo. Owner reports APP_KEY, legal questions and work IT answer done (not seen by Claude).

## Next session prompt (two tracks, one session each; both change `asset-manifest.json`, so run
## them one after the other or stack the second on the first)
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and `docs/owner-brief-2026-12-04.md` sections 1 and 5 (row A1).
> Build slice A1, tap units everywhere: widen `js/lib/wx-units-tap.js` into a shared helper so a
> tap on any printed unit (temperature, wind, pressure, length, distance) on any card changes that
> unit family in every card at once and is remembered; wind cycles its full set; remove the Units
> row from Settings.
> Done when: at 375 and 1280 px, light and dark, a tap on a unit in one card changes the same unit
> in every other card without a reload, the choice survives a reload, Settings has no Units row,
> targets are 44 px, guards green, new release built with `scripts/build-manifest.py`.
> Out of scope: time, date and money taps (A2), folding (A3), calendar, sharing. Start no other
> sessions.

> News track: read `docs/news-design.md` sections 2 and 3. Check `/api/places` on the live site
> first (GDELT's real shape), then build 9b: grouping ("Reported by N", "Single source so far"),
> More and Less like this, Why. Out of scope: 9c to 9f, slice 10.
