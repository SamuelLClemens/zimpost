# Handoff: 2026-12-04 (master session, slices A1 to A4)

## Earlier (summary, details in git)
- On `main`: slices 1 to 3, 2b, 5, 8, 13a, 13, 13b PR 1, 14, 15, calendar views, rain strip, private
  layers (PIN), slice 9 news core, glance line, 13b iOS spike, ZimplyTax footer link, Phone Checkup
  design (PLAN slice 21), and A1 to A4 below. Owner iPhone install and update proof: still NOT done.
- GitHub Actions had run ZERO times on this private repo (probe PR 2026-12-04, see result below) (workflow `guards` is active, 0 runs by the
  API). Likely billing or a spending limit on the account: owner check. Only the Cloudflare Pages
  check and local `python3 scripts/check.py` back each PR until that is fixed.

## Shipped this session (all merged, owner approved merge on green)
- A1 (PR 44): one unit-tap handler for the stack, `js/lib/cards.js`; Units row removed.
- A2 (PR 46): `js/lib/fmt-tap.js` text scan, tap a time (12/24 h) or date (day/month order);
  store key `fmt`. NOT done: money tap (A2b: shown currency, `/api/fx`, "as of").
- A3 (PR 47): Fold all / Open all bar on Today and Settings, foldable Settings groups
  (`js/lib/fold-groups.js`, store key `foldS`). Sections inside a card do not fold.
- A4 (PR 49): `js/lib/home-list.js`, "What shows on Home" in Settings: show switch and arrows,
  `hidden` on the layout card, `layout.move`. NOT done: gallery, drag, remove with undo, edit sheet.

## Verified
- Each slice: headless Chrome, real clicks, 375 and 1280 px, persistence after reload, guards green.
- NOT verified: the owner's iPhone for any of A1 to A4; wind, pressure and length taps live; GDELT
  shape on live `/api/places`; behaviour across a service worker update.

## Open decisions and owner steps
1. GitHub Actions billing or settings (see above).
2. APP_KEY: owner says set; earlier "not accepted" report unresolved. Confirm news loads on production.
3. 13b PR 2 (Connect Google) needs the owner's Google Cloud OAuth client and Pages secrets, one step
   per message from the 13a list, before it can be built.
4. Phone Checkup battery wording: review by Omer Hanegbi or Omri Siri before launch.
5. Private layers: PIN shipped; careful security review still to do.
6. Sign-in later or never (decision 27 stays "no accounts"), decide at D0.

## Next slices (stacked: all change `asset-manifest.json`; merge one, then branch from main)
- A2b money tap; B1 Google-style month and day; B2 drag to move; B3 layers; C1 to-do and reminders.
- 9b news grouping after checking `/api/places` live; Phone Checkup slice 21; 13b PR 2, 13c.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and `docs/owner-brief-2026-12-04.md` sections 1 and 5 (rows B1, B2).
> Build slice B1: month stays on top, a tapped day opens below with hour and half-hour rows,
> scrolled to now, tap a slot to add, tap an event to edit all fields. Reuse `js/widgets/calendar.js`
> patterns. Done when shown at 375 and 1280 px, light and dark, guards green, new release via
> `scripts/build-manifest.py`. Out of scope: drag (B2), layers (B3). Start no other sessions.
