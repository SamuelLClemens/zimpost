# Handoff: 2026-12-10 (ZP-PRF1 CSS bundle)

## ZP-PRF1 CSS bundle (2026-12-10)
- `index.html` links one sheet, `css/zimpost.css`, built by `scripts/build-css.py` (14 sources in the old link order; `build-manifest.py` runs it first; guard `css-bundle`). Sources stay (404, checkup, oauth and old cached pages use them). 0 differing pixels in 24 screens. Medians: audit row ZP-PRF1.

## ZP-S1 rate limit and CORS (2026-12-10)
- Live check 2026-12-10: `https://zimpost.com/` 200, release 348774af58, no `access-control-allow-origin` header; `/api/news` answers 405 with `allow: POST`.
- `functions/_lib/guard.js`: 60 calls per address per minute, the 61st gets 429 with `Retry-After`, before the key check (401, 403, 405, 400 bodies unchanged). Address only from `cf-connecting-ip`; counter key is a SHA-256 digest with the minute and app key, so no address is kept; fails open on a Cache API fault. Per data centre, fixed window: it blunts floods only.
- `site/_headers`: `! Access-Control-Allow-Origin` removes the wildcard Cloudflare adds to static files. No `/api/*` answer set CORS. Test `scripts/test_guard.js`. Not checked: a real burst (not run on production).

## ZP-B2 and ZP-B1 (2026-12-10, merged)
- B2: "Not saved" shows the reason; `lib/persist-request.js` asks for persistent storage at the first save; `scrubDamaged` cleans `myday.store.damaged`. B1: Settings "Back up everything" (`lib/backup.js`), never the secret store; restore previews counts. Not built: merge restore, encrypted backup. Not checked on the iPhone.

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
