# Handoff: 2026-12-11 (ZP-UI4 Calendar and Lists, ZP-UI3, ZP-UI2, ZP-UI1)

## ZP-UI4 Calendar and Lists (2026-12-11)
- Calendar: Week and Day show a 7-day strip with dots (phones), the agenda above the hour grid, a "Now" line in the agenda (`nowSlot` in `lib/cal-week.js`). Hour labels are short ("09"), so the whole grid is 13 px (was 11 and 10); Today shows 6 font sizes in all (13 15 16 17 28 48; 16 px is the input zoom guard).
- Lists: round 44 px ticks, a "..." button per row (Done, Delete), finished items under "N done" (`lib/list-row.js`). Delete in To-do, Shopping and Calendar gives a 10 s Undo bar (`lib/snack.js`); the removed item stays in the stored log but no screen lists it (no in-app bin for items), Undo adds it back at the end of an undated list. Calendar Delete no longer asks first. Owner choices (desk): chips kept, bar inverse, search later.
- Tests: `scripts/browser/test_lists.py` (new, in CI); update test has a Lists add-line run. Not done: iPhone Home Screen (owner desk), a "Recently removed" screen for the bin. Next: ZP-UI5.

## ZP-UI1 to ZP-UI3 (2026-12-11)
- Look D tokens (`tokens.css`), shell with five tabs and a side rail (`lib/nav.js`), cards and Today (`screens/today.js`). Details: `docs/design-large-update.md` "Shipped" notes. Tests `test_shell.py`, `test_today.py`.

## ZP-A11Y1 touch targets (2026-12-10)
- `scripts/browser/test_targets.py` (CI browser job): 375 px, insets 47 and 34; fails on a control under 44 by 44, no name, Tab miss or a control in an inset. `LIST=1` prints each, `SHOTS=dir` saves screens. Baseline 31, now 0. Not measured: Lighthouse, iPhone, VoiceOver.

## ZP-B2 and ZP-B1 (2026-12-10, merged)
- B2: "Not saved" shows the reason; `lib/persist-request.js` asks for persistent storage at the first save; `scrubDamaged` cleans `myday.store.damaged`. B1: Settings "Back up everything" (`lib/backup.js`), never the secret store; restore previews counts. Not built: merge restore, encrypted backup. Not checked on the iPhone.

## ZP-DESIGN1 and ZP-DESIGN2 looks, docs and mocks only
- `docs/design-large-update.md` (section 9: merged look D), mocks in `docs/design/mock/` (`build_d.py`, `capture_d.py`). Owner chose D (closed); build slices ZP-UI1 to UI7.

## ZP-H1 plan history (2026-12-09)
- `docs/PLAN.md` is open work only; merged history is in `docs/PLAN-DONE.md` and `docs/PLAN-history.md`. Byte caps are in `scripts/check.py`. A merged slice moves from PLAN to PLAN-DONE with its PR number.

## Nightaroo (NR-1, NR-3, NR-6)
- Design `docs/nightaroo-in-zimpost.md`, legal packet `docs/tales-legal-packet.md` (nothing sent); reader in `site/tales/` only. Owner desk: NR-Q1 to NR-Q7.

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

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (see docs/AUDIT-2026-12-09.md, after ZP-B2); check its done criterion first. Rich news starts with ZP-N1
> (design `docs/news-design.md` 14.7); it needs none of the owner's choices. The family wall starts with
> ZP-FAM1 (design `docs/family-command-centre-design.md` section 8); it depends on nothing (Q1 only sets the test iPad).
> Nightaroo starts with NR-2 (Sonnet), NR-5 (Sonnet) and NR-6 (Sonnet), side by side; design section 8.
