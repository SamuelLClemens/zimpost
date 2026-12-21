# Handoff: 2026-12-18 (ZP-REDESIGN-CANVAS; ZP-DESIGN2; ZP-SKYLINE; ZP-DONE-FEEL; ZP-STEADY PR 170; earlier in `docs/PLAN-DONE.md`)

## ZP-RD1, pages and the way home (2026-12-21)
- `#/c/<card id>` (`screens/card-page.js`, `cards.js` opts.single), `#/missing` for any unknown address (`screens/not-found.js`, `nav.validPath`), Home scroll kept (`app.js`), "Open page" link on an open Today tile. Calm light tokens (one accent, `--font-display` serif, header line 3 px), `docs/DESIGN.md`. Test `browser/test_card_pages.py`.
- Design round (2026-12-21, owner decision): three isolated directions for Today (A quiet list, B hero Now, C tiles first) rendered from the same page, fresh critic: A 80, B 78, C 79. A built, then three more critic rounds: 83, 82, 84 (noise about 4; pass 85). NOT merged at 84. Done: one main action (the orange add button), Now as a white card with link actions, no spine, Next as one card, postmark on Now and card pages, neutral header hairline.
- Next faults (critic, round 4): postmark reads as an icon (add date and city text, cancel lines); accent still on the Open calendar link, chips and Piano dot (make chips and markers neutral); desktop Today busy and lopsided (cap the shell width, fold the 12-tile grid), card page floats off-centre at 1440; weather card empty "Next 24 hours" and underlined link style.

## ZP-BAR1, one bar place (2026-12-20)
- `lib/bar-slot.js` decides which bar shows: Not saved, Save failed, Postmark, Update ready, Due (in that order); the rest wait hidden and follow. Shared look `.bar-card` in `css/postmark.css` (ink card, 600 px centred on a computer); the quiz shows none except Not saved. Postmark now keeps a Postmark and a failure bar separately (`hide("done")`, `hide("fail")`) and its clock waits while hidden.
- Test `test_bar_slot.py` (all pairs, both widths). Next: ZP-RD1 (see the next session prompt).
- Playbook: after CSS edits run `build-css.py`, then `build-manifest.py`; a seeded Due task raises the real Due bar in browser tests, hide it first.

## ZP-REDESIGN-CANVAS (2026-12-18, docs only)
- Clickable canvas of every screen at 375 and 1440 px plus the family iPad; owner picked Calendar A, News A, bars A. All in `docs/redesign-canvas-2026-12-18.md`; order in `DESIGN-MASTER.md` 7.2. New first slice ZP-BAR1 (one bar place). Fifth tab open on the owner desk.

## ZP-DESIGN2, Today redesign (2026-12-18, PR 173; shipped at critic about 74 on the owner's word, target 85 open)
- Three isolated directions (A list, B timeline, C editorial); B built: timeline spine, day-part kicker, Sky line as day ruler, add line above Now (fields on focus). `DESIGN.md`, shots in `docs/design/zp-design2/`, desk entry in the newest owner-desk file.
- Rounds 4 to 6: label, hint, toast above tab bar, tile fold (`lib/today-more.js`), Calendar tile follows 12/24h; critic 74 to 78. Next: slice ZP-TODAY-CARDS (`docs/IDEAS.md`). After a CSS edit run `build-css.py` first.

## ZP-SKYLINE, the Sky line (2026-12-17)
- Band under the date on Today: sunrise to sunset with "now" (a ring; a moon at night, sunset to next sunrise). Polar day or night say so in words. No saved place: nothing is drawn, no room taken.
- Sums and words in `lib/skyline-calc.js` (pure; reuses `sunTimes`, `moonOn`), page part `lib/skyline.js` (`mount(host)`: first saved place, zone from its weather card's reading, else the phone's; refreshes each minute and on return; cleans up when its element leaves). `css/skyline.css`. Words `sky.*` in `strings/en.json`.
- Tests: `scripts/test_skyline.js` (fixed dates and places), `browser/test_skyline.py` (fixed clock by `?at=`, CI, 375 and 1440). For the redesign: move `.sky` as one piece.

## ZP-DONE-FEEL and ZP-STEADY (2026-12-17): see `docs/PLAN-DONE.md` and git history.

## ZP-TODAY-B: Today as mock-up B (2026-12-16, `docs/mockups/zp-today-2026-12-16/`)
- Today = date, Now (one big card), Next (two rows), add-task form, Later (folded, count), then every card as a tile (2 columns; a tap opens the card at full width; view only). Rule in `lib/today-rank.js`, data in `lib/today-plan.js`, screen `screens/today.js`. Line icons and moon phases: `lib/line-icons.js`.
- Owner desk: Tonight hides a task until 18:00 (device only, `todaySnooze`); the List field shows only with two or more To-do cards (named To-do 1, 2); drag to reorder is not on the Today tiles.

## Nightaroo and news screen: see `docs/nightaroo-in-zimpost.md`, `docs/news-design.md` and `docs/PLAN-DONE.md`.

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
> Read CLAUDE.md and docs/HANDOFF.md. Build ZP-BAR1 (`docs/redesign-canvas-2026-12-18.md` sections 3 and 7; fold in or replace `fix/zp-due-toast` 97a1840, never delete it unasked). Then ZP-RD1 (brief `zp-redesign-handover.md` in the shared notes folder; keep bc02195 on `feat/zp-rd1-pages`). Merge without `--delete-branch` in a worktree.
