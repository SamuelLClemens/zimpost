# Handoff: 2026-12-04 (master session, A1 to A4, A2b, B1 to B3, slice 21)

## Earlier (summary, details in git)
- On `main`: slices 1 to 3, 2b, 5, 8, 13a, 13, 13b PR 1, 14, 15, calendar views, rain strip, private
  layers (PIN), slice 9 news core, glance line, 13b iOS spike, ZimplyTax footer link, Phone Checkup
  design (PLAN slice 21), and A1 to A4 below. Owner iPhone install and update proof: still NOT done.
- GitHub Actions works since the owner set the Actions budget (first runs 2026-12-04, `guards` passes
  on PRs). A1 to A4 merged before that, on local guards only. The Cloudflare Pages preview check
  often stays pending for minutes; it is not a required check (no branch protection on a private free repo).

## Shipped this session (all merged, owner approved merge on green)
- A1 (PR 44): one unit-tap handler for the stack, `js/lib/cards.js`; Units row removed.
- A2 (PR 46): `js/lib/fmt-tap.js` text scan, tap a time (12/24 h) or date (day/month order);
  store key `fmt`. NOT done: money tap (A2b: shown currency, `/api/fx`, "as of").
- A3 (PR 47): Fold all / Open all bar on Today and Settings, foldable Settings groups
  (`js/lib/fold-groups.js`, store key `foldS`). Sections inside a card do not fold.
- A4 (PR 49): `js/lib/home-list.js`, "What shows on Home" in Settings: show switch and arrows,
  `hidden` on the layout card, `layout.move`. NOT done: gallery, drag, remove with undo, edit sheet.

- B1 (PR 52): month view shows the tapped day as an hour grid below the month, scrolled to now,
  half-hour lines, a slot tap starts an event on the half hour (`dayGrid` in `widgets/calendar.js`).
- B2 (PR 53): `js/lib/cal-drag.js`, drag to move (mouse, or touch hold 350 ms) and a grip to stretch,
  15 minute snap, cross-day in Week view, one `edit` op per drop. Own events only.
- A2b (PR 56): tap the budget total to cycle the shown currency (rates date shown).
- B3 (PR 58): Layers panel in the calendar card: foldable groups, saved sets, Hide private chip.
- Slice 21 (PR 57): standalone `/checkup/` page, own CSP (`connect-src 'none'`, meta tag and
  `site/_headers`), rules in `js/lib/checkup-rules.js`, `scripts/test_checkup.js` (run with `jsc -m`,
  not in CI). Battery wording signed off by the owner; visible disclaimer on the page.
- Sub-session cards could not start (Claude Desktop had no record of the folder); the owner opens
  the folder once through the app's folder picker. Until then build in the master session.

## Verified
- Each slice: headless Chrome, real clicks, 375 and 1280 px, persistence after reload, guards green.
- B1 and B2: headless Chrome at 375 (touch emulation) and 1280 px, guards green. NOT verified: a real
  finger on the iPhone for B2 (scroll versus hold), cross-day drag, tapping an existing event on the
  new month day grid.
- NOT verified: the owner's iPhone for any of A1 to A4; wind, pressure and length taps live; GDELT
  shape on live `/api/places`; behaviour across a service worker update.

## Open decisions and owner steps
1. (done) GitHub Actions now runs.
2. APP_KEY: owner says set; earlier "not accepted" report unresolved. Confirm news loads on production.
3. 13b PR 2 (Connect Google) needs the owner's Google Cloud OAuth client and Pages secrets, one step
   per message from the 13a list, before it can be built.
4. Phone Checkup battery wording: review by Omer Hanegbi or Omri Siri before launch.
5. Private layers: PIN shipped; careful security review still to do.
6. Sign-in later or never (decision 27 stays "no accounts"), decide at D0.

## Next slices (stacked: all change `asset-manifest.json`; merge one, then branch from main)
- A2b money tap; B3 layers (tick per calendar exists; user groups that fold, saved sets, hide private);
  C1 to-do and reminders.
- 9b news grouping after checking `/api/places` live; Phone Checkup slice 21; 13b PR 2, 13c.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and docs/SUBSESSIONS.md. Pick the next ready row (4 move and edit,
> 14 voice notes, 6 to-do once 2 is merged: it is). Owner walk-through still open: APP_KEY step 1 of 4
> (Cloudflare Pages secrets), then Google OAuth. Merge on green once `guards` passes. Start no other
> sessions unless the folder was opened in Claude Desktop.
