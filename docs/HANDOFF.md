# Handoff: 2026-12-10 (ZP-B2 storage robustness; ZP-B1, ZP-DESIGN1 merged)

## ZP-B2 storage robustness (2026-12-10)
- `pieces.js`: the "Not saved" bar now says the real reason (blocked or full); `lib/persist-request.js` asks `navigator.storage.persist()` once, on the first piece save. `store.js`: `scrubDamaged` cuts `secrets`, `appKey`, `links` and private calendar addresses out of `myday.store.damaged`, also an old copy at start-up. No crypto file touched.
- Test `scripts/browser/test_idb_failure.py` (27 checks, CI browser job). Proof `docs/proof/zp-b2-375.png`. ZP-FLAKE-TALES: `test_tales_update.py` now waits for the typed-text mark (the page module may attach its listener late); 10 of 10 local passes.
- Not checked on the iPhone. The Notes card still says "Saved on this phone" while the bar shows Not saved.

## ZP-B1 back up everything (2026-12-10)
- Settings card "Back up everything": `site/js/lib/backup.js` (build, parse, restore), `screens/settings-backup.js`, `pieces.allRecords/replaceAll`. File `zimpost-backup` v1: layout, pieces, places, calendar list (id, name, colour, kind, on/off), units, fmt, quiz. Never the secret store, app key, links, caches.
- Restore: checks every field, preview of counts, confirm, pieces replaced in one transaction, config rolled back on a failed write. Tests: `scripts/test_backup.js`, `scripts/browser/test_backup.py` (21 checks, CI job). Proof picture `docs/proof/zp-b1-375.png`.
- Not built: merge restore, encrypted backup, calendar links (typed again). Not checked on the iPhone.


## ZP-DESIGN1 new look (PR 122), docs and mocks only
- `docs/design-large-update.md`: principles traced to leaders, today's look measured, tokens, looks A, B, C, first run, slices ZP-UI1 to ZP-UI7. Mocks and pictures in `docs/design/mock/` (`build.py`, `capture.py BEFORE_DIR` without `-I`, needs Pillow). Leaders: workspace `reports/design-leaders-2026-12-10.md`.
- Measured, Home 375 px: today 8 font sizes, 12 shadows, 80 of 312 targets under 44 px; every mock 0 under 44 px, 0 contrast fails. News "Top" tab 3.54:1 today.
- HELD: no ZP-UI build until the owner picks a look (OWNER DESK ZP-OWN-DESIGN, A recommended). RTL rule for the build: number runs isolated left to right.

## ZP-H1 plan history (2026-12-09), docs and guard only
- `docs/PLAN.md` is open work only (under 50,000 bytes). Merged history moved verbatim to `docs/PLAN-DONE.md`: the shipped-since-reconcile list, audit 2026-12-08 shipped items, rows ZP-N1, ZP-N2, NR-2, NR-6, specs of shipped widgets (weather, notes, list, personal calendar, budget, voice notes), the quiz section 6.4 and decisions 1 to 3, 7 to 9, 12 to 17, 23, 28 to 30 (stubs keep the numbers). Older history stays in `docs/PLAN-history.md`.
- `scripts/check.py` caps: PLAN 50,000, PLAN-DONE 20,000, PLAN-history 10,000, HANDOFF 6,000. A new slice is recorded in PLAN; when it merges, move its entry to PLAN-DONE with its PR number.
- Proof: every slice id and PR number before equals the union of both files after (counts in the PR).

## NR-3 reader (2026-12-10), `site/tales/` only
- Story format v1 `stories/<id>/story.json` (lines carry text per language; optional `timing` block, made-up in the test story). `js/lib/timing.js` word times by length; reader taps (forward half), swipes, buttons, arrow keys; Hebrew mirrors. Route `#/read/<id>`; other hashes stay free for NR-4 links.
- Tests: `scripts/test_tales_timing.js`, `scripts/browser/test_tales_reader.py` (CI browser job). Not built: real audio clock (NR-10), offline story saving, position kept across an update.

## NR-6 and NR-1 (docs only)
- `docs/nightaroo-in-zimpost.md` (design, slices NR-2 to NR-17, gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT); `docs/tales-legal-packet.md` (34 questions for Omer Hanegbi or Omri Siri, nothing sent). Owner desk: NR-Q1 to NR-Q7.

## ZP-N1 and ZP-N2 (news screen, country map)
- `#/news` with sections and text-only mode; Natural Earth maps in `site/data/maps/`, `js/lib/news-map.js`. Not built: city names (ZP-N4), followed threads (N6), story pictures (N5). Map wording for disputed lines is with the legal contacts.

## ZP-WXPROXY
- Weather goes through `/api/weather`; checked at 375 px on a local stand-in, not on the iPhone or a Pages preview.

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
7. ZP-OWN-DESIGN: pick look A, B or C (pictures `docs/design/mock/img/pair-*-today-375.png`).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (see docs/AUDIT-2026-12-09.md, after ZP-B2); check its done criterion first. Rich news starts with ZP-N1
> (design `docs/news-design.md` 14.7); it needs none of the owner's choices. The family wall starts with
> ZP-FAM1 (design `docs/family-command-centre-design.md` section 8); it depends on nothing (Q1 only sets the test iPad).
> Nightaroo starts with NR-2 (Sonnet), NR-5 (Sonnet) and NR-6 (Sonnet), side by side; design section 8.
