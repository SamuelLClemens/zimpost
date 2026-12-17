# Handoff: 2026-12-17 (ZP-TILES-INFO; audit ZP-AUDIT-1217; before it PRs 147 to 165)

## ZP-TILES-INFO (2026-12-17)
- A card sends `ctx.summary(text, ready, empty)`; `empty` marks a card with nothing in it. On Today `lib/today-empty.js` hides those tiles into one "Not set up yet" row (a tap on a name opens it). To-do shows its first due task, Calendar the next one, Tools a count, Weather its age past 1 h.
- `js/early.js` marks a wide Today before first paint: CLS at 1440 px went 0.185 to 0. Test `test_today_tiles.py` (CI), proof `docs/proof/zp-tiles-info/`.

## ZP-AUDIT-1217 (2026-12-17, docs only)
- `docs/AUDIT-2026-12-17.md`: overall 5.4 (Design 6.0, UX 4.8, Code 6.3). Pictures and numbers in `docs/audit-shots/2026-12-17/`. 26 of 26 browser tests and all guards pass. Not run: axe-core, Lighthouse, iPhone, live network log.
- Build order: top of "Build order from the audit" in `docs/PLAN.md`. Publisher news pictures stay off until the owner records sign-off.

## ZP-TODAY-B: Today as mock-up B (2026-12-16, `docs/mockups/zp-today-2026-12-16/`)
- Today = date, Now (one big card), Next (two rows), add-task form, Later (folded, count), then every card as a tile (2 columns; a tap opens the card at full width; the open state is view only, never written to the layout). Rule in `lib/today-rank.js` (`scripts/test_today_rank.js`), data in `lib/today-plan.js`, screen `screens/today.js`. Drawn line icons and the moon phases: `lib/line-icons.js` (calendar badge, weather moon line, Moon chip). Summary sentence, Next up tile and `today-sum.js` are gone; the Stocks line stays above "Your cards".
- Footer: `main` reaches the fold, so the footer starts out of sight (CLS 0 at 375 px in 4 loads). Wide screens: main widens when the stack arrives (`body:has(.stack)`, grid.css), CLS was 0.19 (fixed by ZP-TILES-INFO, `early.js`).
- Decisions for the owner desk: Tonight hides a task until 18:00 (device only, `todaySnooze`); the List field shows only with two or more To-do cards (named To-do 1, 2); drag to reorder is not on the Today tiles.

## Week of 2026-12-14 (Zimpost master 3): PRs 147 to 160, all merged
- Measuring and hygiene: ZP-M5 (147, `docs/MEASURE-ZP-M5.md`), C12b (148, `check_spacing.py`, loading shapes, pressed state), FLAKE1 (149, `harness.settle()`), C13 (150, dead exports 62 to 0, guard `dead-code`), T16 (151, `/api/oauth` in the notes, guard `notes`), UI7 re-measured (152, `docs/MEASURE-ZP-UI7.md`, no code change).
- Cards E1, E5, E6, E7 (153, 154, 155, 159): only E1 sends a request. Harness `wait_for` returns quietly on a timeout: assert its result.
- Then (2026-12-16, PRs 162 and 163): `test_today.py` at 1440 px fixed and run by CI too (162, Today step 18 s for both passes). App search (163, ZP-SEARCH1): `#/search`, a Search link in the header; `lib/search-match.js` (pure, `scripts/test_search.js`), `lib/search-index.js` (reads layout, pieces, Settings labels), `screens/search.js`; `scripts/browser/test_search.py` at 375, rtl, 1280 px. Local only. Gaps: a result opens the page, not the exact note or event; only on-phone events are searched (not subscribed or Google calendars); a typed query marks the hidden page unsaved (as the Settings search does). Nothing checked on the iPhone.
- Next: D1 QR sharing stays on the owner desk (D-S11), never self-merge. Open gaps: a link that opens the add form; swipe row actions; open the exact result.

## ZP-A11Y1 screen pass (2026-12-12)
- `scripts/browser/test_a11y.py` (CI browser job, about 90 s): names, labels, headings, landmarks, lang, contrast, Tab, focus order, focus ring, live regions, 320 px reflow, reduced motion; 9 screens, 375 and 1440, light and dark, ltr and rtl. Before and after tables: `docs/proof/zp-a11y1-*.md`. Fixed: `main` no longer a live region, update chip in a status region, h4 to h3, News title h2, calendar at 320 px. VoiceOver, Lighthouse, iPhone: owner desk.

## ZP-UPD1 past installs (2026-12-12)
- `docs/update-delivery.md`; `scripts/browser/test_past_installs.py` (5 old configs) proves each reaches the current release, data identical. Pre-PR 97 copies move only after the app is closed. Owner desk: 5-step phone check.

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
> Read CLAUDE.md and docs/HANDOFF.md. Build one slice from "Build order from the audit (2026-12-17)" in docs/PLAN.md, the first one not shipped: ZP-TILES-INFO, then ZP-NEWS-IMG.
