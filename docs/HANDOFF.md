# Handoff: 2026-12-17 (ZP-NEWS-IMG; ZP-TILES-INFO PR 167; audit ZP-AUDIT-1217; before it PRs 147 to 165)

## ZP-NEWS-IMG (2026-12-17, takes in ZP-N5)
- Every story that names a place (matched in headline and summary only) shows a Commons photo (ask "Region, Country", measured as good as the plain name) or our map; none: a quiet note. `lib/news-pics.js` (planner, queue, slot fill), slots from `rowHtml`, wired in `screens/news.js`. One request per place, 2 in flight, 10 photos a screen (My places counts), stop on no_key, unauthorized, offline, `rate_limited` (the 429). The index loads with the feeds. A slot is patched in place; `paint()` never runs for a picture.
- Server: `sniff()` in `functions/api/daily.js` (bytes must match the declared type), size checked before the body, `placepic` cache v2, only open licences, an author required for CC BY and CC BY-SA, a busy Commons answer is no longer cached as "no photo".
- Tests: `scripts/test_news_pics.js`, `scripts/browser/test_news_img.py` (CI). Proof: `docs/proof/zp-news-img/`. Not done: publisher pictures (OFF until the owner signs), a live check after deploy.
- Commons search rate limits fast hand measurement; space calls 8 s apart.

## ZP-TILES-INFO (2026-12-17)
- A card sends `ctx.summary(text, ready, empty)`; `empty` marks a card with nothing in it. On Today `lib/today-empty.js` hides those tiles into one "Not set up yet" row (a tap on a name opens it). To-do shows its first due task, Calendar the next one, Tools a count, Weather its age past 1 h.
- `js/early.js` marks a wide Today before first paint: CLS at 1440 px went 0.185 to 0. Test `test_today_tiles.py` (CI), proof `docs/proof/zp-tiles-info/`.

## ZP-AUDIT-1217 (2026-12-17, docs only)
- `docs/AUDIT-2026-12-17.md`: overall 5.4. Numbers in `docs/audit-shots/2026-12-17/`. Not run: axe-core, Lighthouse, iPhone, live network log.
- Build order: top of "Build order from the audit" in `docs/PLAN.md`. Publisher news pictures stay off until the owner records sign-off.

## ZP-TODAY-B: Today as mock-up B (2026-12-16, `docs/mockups/zp-today-2026-12-16/`)
- Today = date, Now (one big card), Next (two rows), add-task form, Later (folded, count), then every card as a tile (2 columns; a tap opens the card at full width; view only). Rule in `lib/today-rank.js`, data in `lib/today-plan.js`, screen `screens/today.js`. Line icons and moon phases: `lib/line-icons.js`.
- Footer starts out of sight (CLS 0 at 375 px). Wide screens: main widens when the stack arrives (`grid.css`); CLS 0.19 fixed by ZP-TILES-INFO (`early.js`), but see ZP-STEADY.
- Decisions for the owner desk: Tonight hides a task until 18:00 (device only, `todaySnooze`); the List field shows only with two or more To-do cards (named To-do 1, 2); drag to reorder is not on the Today tiles.

## Week of 2026-12-14 (Zimpost master 3): PRs 147 to 160, all merged
- Measuring and hygiene: ZP-M5 (147), C12b (148, `check_spacing.py`), FLAKE1 (149, `harness.settle()`), C13 (150, guard `dead-code`), T16 (151, guard `notes`), UI7 (152).
- Cards E1, E5, E6, E7 (153, 154, 155, 159): only E1 sends a request. Harness `wait_for` returns quietly on a timeout: assert its result.
- Then (2026-12-16, PRs 162, 163): `test_today.py` at 1440 px runs in CI. App search (ZP-SEARCH1): `#/search`; `lib/search-match.js`, `lib/search-index.js`, `screens/search.js`; `scripts/browser/test_search.py`. Gaps: a result opens the page, not the exact note or event; only on-phone events are searched. Not checked on the iPhone.
- Next: D1 QR sharing stays on the owner desk (D-S11), never self-merge. Open gaps: a link that opens the add form; swipe row actions; open the exact result.

## ZP-A11Y1 screen pass (2026-12-12)
- `scripts/browser/test_a11y.py` (CI, about 90 s): names, labels, headings, landmarks, contrast, Tab, focus, live regions, 320 px reflow, reduced motion; 9 screens, 375 and 1440, light and dark, ltr and rtl. Tables: `docs/proof/zp-a11y1-*.md`. VoiceOver, Lighthouse, iPhone: owner desk.

## ZP-UPD1 past installs (2026-12-12)
- `docs/update-delivery.md`; `test_past_installs.py` proves 5 old configs reach the current release, data identical. Owner desk: 5-step phone check.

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
> Read CLAUDE.md and docs/HANDOFF.md. Build one slice from "Build order (2026-12-17...)" in docs/PLAN.md, the first one not shipped: ZP-STEADY.
