# Handoff: 2026-12-04 (end of master session)

## Earlier (summary, details in git)
- On `main`: slices 1 to 3, 2b, 5, 8, 13a, 13, 13b PR 1, 14, 15, calendar views, rain strip, private
  layers (PIN), slice 9 news core, glance line, 13b iOS spike, ZimplyTax footer link (PR 42),
  Phone Checkup design (PR 43) and slice A1 (PR 44, `8907ff2`). GitHub Actions runs `check.py` on PRs.
- Owner iPhone install and update proof: still NOT done.

## Shipped this session
- PR 43: `docs/phone-checkup-design.md` imported, PLAN slice 21 (Phone Checkup, show only, built
  inside this repo), slice 9 marked merged.
- PR 44, slice A1: one unit-tap handler for the whole stack in `js/lib/cards.js` (uses
  `wx-units-tap.js`); weather and At a glance repaint on `zim:units`; Units row removed from
  Settings; 44 px hit area in `css/weather.css`.

## Verified
- A1: headless Chrome, real mouse click at 375 and 1280 px (dark at 1280): tap on the glance
  temperature changed it in the weather card, persisted after reload, no `#units` in Settings,
  hit area 44 px tall. Guards green.
- NOT verified: the owner's iPhone; wind, pressure and length taps on a live weather card (only
  temperature was clicked); GDELT shape on a live `/api/places`; the live edge cache.

## Open decisions (need the owner)
1. APP_KEY: owner says set; an earlier "app key was not accepted" report is unresolved. Confirm
   the news card loads on production.
2. Sign-in later or never (decision 27 stays "no accounts"), decide at D0.
3. Battery wording for Phone Checkup: review by Omer Hanegbi or Omri Siri before launch.
4. Private layers: PIN ships alone; the careful security review is still to do.

## Next slices (one per session, stacked: all change `asset-manifest.json`)
- A2 tap time, date, money; A3 fold everything; A4 home pick and order (owner brief rows).
- 13b PR 2 (Connect Google), then 13c (Outlook), then full calendar (Shabbat, holidays, moon).
- News 9b after checking `/api/places` live; Phone Checkup slice 21.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and `docs/owner-brief-2026-12-04.md` sections 1 and 5 (row A2).
> Build slice A2: tap a time, date or money amount on any card to switch its format (12/24 h,
> date style, currency) everywhere at once, remembered. Reuse the A1 helper pattern in
> `js/lib/cards.js`. Done when shown at 375 and 1280 px, light and dark, guards green, new release
> via `scripts/build-manifest.py`. Out of scope: folding, calendar, sharing. Start no other sessions.
