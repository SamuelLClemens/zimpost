# Handoff: 2026-12-18 (ZP-DESIGN2; ZP-SKYLINE; ZP-DONE-FEEL;  ZP-STEADY PR 170; earlier in `docs/PLAN-DONE.md`; audit `docs/AUDIT-2026-12-17.md`; before it PRs 147 to 165)

## ZP-DESIGN2, Today redesign (2026-12-18, PR open, NOT merged: critic 74.5 twice, pass is 85)
- Three isolated directions (A list, B timeline, C editorial); B built: timeline spine, day-part kicker, Sky line as day ruler, add line above Now (fields on focus), tile band rules. `DESIGN.md`, shots in `docs/design/zp-design2/`, desk entry in the newest owner-desk file.
- Round 4 (owner asked): label, hint, toast above tab bar, names in Not set up; still 74.5. Left: tile grid is stock (3 or 4 tiles, rest behind More), repeats Now and Next. After a CSS edit run `build-css.py` first.

## ZP-SKYLINE, the Sky line (2026-12-17)
- Band under the date on Today: sunrise to sunset with "now" (a ring; a moon at night, sunset to next sunrise). Polar day or night say so in words. No saved place: nothing is drawn, no room taken.
- Sums and words in `lib/skyline-calc.js` (pure; reuses `sunTimes`, `moonOn`), page part `lib/skyline.js` (`mount(host)`: first saved place, zone from its weather card's reading, else the phone's; refreshes each minute and on return; cleans up when its element leaves). `css/skyline.css`. Words `sky.*` in `strings/en.json`.
- Tests: `scripts/test_skyline.js` (fixed dates and places), `browser/test_skyline.py` (fixed clock by `?at=`, CI, 375 and 1440). For the redesign: move `.sky` as one piece.
- Open: the "Due:" toast covers the tab bar at 375 px (`docs/PLAN.md`).

## ZP-DONE-FEEL, the Postmark (2026-12-17)
- `lib/postmark.js` + `css/postmark.css`, self-contained for the redesign: `done({title, undo, onUndone, after})` shows a fixed bar (stamp with the date, "Done: title", Undo, 10 s, held while touched or focused); `fail(text, {retry, after})` an alert with Dismiss. Words in `strings/en.json` (`postmark.*`).
- Today: a tick whose write stays in memory only (`pieces.isUnsaved`) is taken back, the task stays open, the bar says so. Undo = `tp.reopen`. Still stamp under reduced motion.
- Test `test_postmark.py` (CI, 375 and 1440): stamp, Tab order, contrast, Undo, reload, failed save.

## ZP-STEADY (2026-12-17)
- The wide layout belongs to the page: `html[data-wide]` is set before the first paint by `js/early.js` (now in the head) and per route by `markWide` in `lib/steady.js`; same list in both.
- Card pages show a card only once the cards above it are drawn (`inOrder`, `data-wait`; a slow card holds the rest at most 1 s, 8 s in all). Today tiles keep their height and skip this.
- Test `scripts/browser/test_steady.py` (CI): 6 screens, fast and slow files, limit 0.1. `harness.wait_for` no longer takes a thrown error for "ready".

## ZP-TODAY-B: Today as mock-up B (2026-12-16, `docs/mockups/zp-today-2026-12-16/`)
- Today = date, Now (one big card), Next (two rows), add-task form, Later (folded, count), then every card as a tile (2 columns; a tap opens the card at full width; view only). Rule in `lib/today-rank.js`, data in `lib/today-plan.js`, screen `screens/today.js`. Line icons and moon phases: `lib/line-icons.js`.
- Owner desk: Tonight hides a task until 18:00 (device only, `todaySnooze`); the List field shows only with two or more To-do cards (named To-do 1, 2); drag to reorder is not on the Today tiles.

## Week of 2026-12-14 (Zimpost master 3): PRs 147 to 160, all merged
- Hygiene: M5, C12b (`check_spacing.py`), FLAKE1 (`harness.settle()`), C13 (`dead-code`), T16 (`notes`), UI7.
- Cards E1, E5, E6, E7 (153 to 159): only E1 sends a request. `wait_for` returns quietly on a timeout: assert its result.
- Then (PRs 162, 163): app search (ZP-SEARCH1): `#/search`; `lib/search-match.js`, `lib/search-index.js`, `screens/search.js`; `scripts/browser/test_search.py`. Gaps: a result opens the page, not the exact note or event.
- Next: D1 QR sharing stays on the owner desk (D-S11), never self-merge. Open gaps: a link that opens the add form; swipe row actions; open the exact result.

Earlier: ZP-A11Y1 screen pass (`scripts/browser/test_a11y.py`), ZP-UPD1 past installs (`docs/update-delivery.md`).

## Nightaroo (NR-1, NR-3, NR-6)
- Design `docs/nightaroo-in-zimpost.md`, legal packet `docs/tales-legal-packet.md` (nothing sent); reader in `site/tales/` only. Owner desk: NR-Q1 to NR-Q7.

## ZP-N1 and ZP-N2 (news screen, country map)
- `#/news` with sections and text-only mode; Natural Earth maps in `site/data/maps/`, `js/lib/news-map.js`. Not built: city names (ZP-N4), followed threads (N6). Map wording for disputed lines is with the legal contacts.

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
> Read CLAUDE.md and docs/HANDOFF.md. Build ZP-RD1 (brief: `zp-redesign-handover.md` in the shared notes folder; direction A, Dashboard). The Sky line is `.sky` in Today's date block: keep it as one piece. Merge without `--delete-branch`: it also removes the worktree folder.
