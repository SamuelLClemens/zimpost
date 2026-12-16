# Handoff: 2026-12-16 (PRs 147 to 160; earlier CAL1 to CAL4, M1 to M4, ZP-UI, A11Y1)

## Week of 2026-12-14 (Zimpost master 3): PRs 147 to 160, all merged
- Measuring and hygiene: ZP-M5 (147, `docs/MEASURE-ZP-M5.md`), C12b (148, `check_spacing.py`, loading shapes, pressed state), FLAKE1 (149, `harness.settle()`), C13 (150, dead exports 62 to 0, guard `dead-code`), T16 (151, `/api/oauth` in the notes, guard `notes`), UI7 re-measured (152, `docs/MEASURE-ZP-UI7.md`, no code change).
- Rescued cards in look D, each with a browser test at 375, rtl and 1280 px: E1 sports (153, `/api/sports`), E5 habits (154), E6 people (155), E7 meals (159, core `ctx.shopping` and `pieces.notify`). Only E1 sends a request. Harness `wait_for` returns quietly on a timeout: assert its result.
- SUM1 (160): the Today summary already existed; the weather reading joins it and drops out when it would take a third line. Uptime check is daily (owner, Actions budget). Plan: `docs/PLAN-FABLE-2026-12-14.md`.
- Next: app search (search across cards, tasks, events, notes, settings; done when a 375 px search finds a note and an event). Follow-up: `test_today.py` with `WIDTH=1440` fails on main (`limit` undefined; CI runs 375 only). D1 QR sharing stays on the owner desk (D-S11), never self-merge. Open gaps: a link that opens the add form; swipe row actions. Nothing checked on the iPhone.

## ZP-A11Y1 screen pass (2026-12-12)
- `scripts/browser/test_a11y.py` (CI browser job, about 90 s): names, labels, headings, landmarks, lang, contrast, Tab, focus order, focus ring, live regions, 320 px reflow, reduced motion; 9 screens, 375 and 1440, light and dark, ltr and rtl. Before and after tables: `docs/proof/zp-a11y1-*.md`. Fixed: `main` no longer a live region, update chip in a status region, h4 to h3, News title h2, calendar at 320 px. VoiceOver, Lighthouse, iPhone: owner desk.

## ZP-P0 and ZP-P3 (council plan, 2026-12-12)
- Link inside `.hint` padded to 44 px (`app.css`); Refresh buttons wrap. 375 and 1440 px: 0 overflow, 0 targets under 44 px. Refresh overflow and clipped Home items did not reproduce. Harvest check in IDEAS. PR 117 conflicts with main.

## ZP-UPD1 past installs (2026-12-12)
- `docs/update-delivery.md`; `scripts/browser/test_past_installs.py` (5 old configs) proves each reaches the current release, data identical. Pre-PR 97 copies move only after the app is closed. Owner desk: 5-step phone check.

## ZP-UI7 Settings, Tools, Checkup (2026-12-12)
- Settings overview with search by label text only, secret rows "Set" or "Not set"; Tools and Checkup chips. Details: design doc "Shipped, ZP-UI7". Tests `test_settings.py`, `test_update_delivery.py`. Queued in PLAN: ZP-FLAKE1, ZP-A11Y1.

## ZP-UI5 News and Money (2026-12-12)
- News: 22 px lead, summaries, end line with Refresh, search on loaded stories. Money: stock page (48 px price, arrow and sign, no red, range from this phone's readings) and a Today tile. Tests `test_stocks_page.py`; details in the design doc. Not done: iPhone check, VoiceOver.

## ZP-UI4 Calendar and Lists (2026-12-11)
- Week/Day strip with dots and a "Now" line; Lists: round 44 px ticks, "..." menu, "N done" fold, Undo bar (`lib/snack.js`). Tests `test_lists.py`.

## ZP-UI4b Bin and Undo (2026-12-12)
- `#/bin` (link on More, `screens/bin.js`): deleted To-do, Shopping and Calendar items, Restore, Delete for good and Empty the bin (confirm first, no auto purge). The bin is the stored log: `cal-log.js` `binned`, `restore` (first position), `purge`; backups carry it. Undo restores in place; the Undo bar survives a tab switch. Tests `test_lists.py`, `test_cal_log.js`, `test_update_delivery.py`. Not checked on the iPhone; desk has 5 steps and the retention question.

## Nightaroo (NR-1, NR-3, NR-6)
- Design `docs/nightaroo-in-zimpost.md`, legal packet `docs/tales-legal-packet.md` (nothing sent); reader in `site/tales/` only. Owner desk: NR-Q1 to NR-Q7.

## ZP-N1 and ZP-N2 (news screen, country map)
- `#/news` with sections and text-only mode; Natural Earth maps in `site/data/maps/`, `js/lib/news-map.js`. Not built: city names (ZP-N4), followed threads (N6), story pictures (N5). Map wording for disputed lines is with the legal contacts.

## Still open from ZP-P3 (secret store, PR 99)
- A rollback to an older build would not see the moved key; it would need to be typed again. Not yet checked on the owner's iPhone Home Screen.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; confirm the
   P4 update path and that the saved key and calendars survive the P3 update on the iPhone.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` sections 11 and 14.5, child
   accounts, sharing gates.
4. Rich news choices N-1 to N-5 (design 14.8, owner desk 2026-12-08). ZP-WXPROXY yes or no.
5. Family command centre Q1, Q3, Q4, Q5, Q7, Q8 (Q2 and Q6 decided: build it all, encrypted). The owner's
   question "is there a legal issue with that?" goes to the legal contacts at the end consultation.
6. Nightaroo: legal gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT (legal contacts); NR-Q1 to NR-Q7 (owner desk).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take app search (row 12 of `docs/PLAN-FABLE-2026-12-14.md`), one slice, branch, one push, merge on green.
> Then the `test_today.py` 1440 px fix. D1 waits for the owner desk. Rich news starts with ZP-N1 (`docs/news-design.md` 14.7); the family wall with ZP-FAM1.
