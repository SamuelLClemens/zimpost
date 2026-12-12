# Handoff: 2026-12-12 (ZP-P0, ZP-P3 council; ZP-UPD1, ZP-UI1 to UI7)

## ZP-P0 and ZP-P3 (council plan, 2026-12-12)
- Link inside `.hint` padded to 44 px (`app.css`); Refresh buttons wrap. 375 and 1440 px: 0 overflow, 0 targets under 44 px. Refresh overflow and clipped Home items did not reproduce. Harvest check in IDEAS. PR 117 conflicts with main.

## ZP-UPD1 past installs (2026-12-12)
- `docs/update-delivery.md` lists every past address, manifest and worker; `scripts/browser/test_past_installs.py` (5 old configurations in `scripts/browser/past/`) proves each reaches the current release, data identical. Pre-PR 97 copies move only after the app is closed. Owner desk: 5-step phone check.

## ZP-UI7 Settings, Tools, Checkup (2026-12-12)
- `screens/settings-index.js` (search by label text only, eight grouped rows with values, secret rows "Set" or "Not set"), `settings.css`, Tools icon chips, Checkup chips; Checkup CSP untouched. Tests: `test_settings.py` (new, in CI, 148 checks), `test_update_delivery.py` (search-box scenario, existing user opens Settings). Part A: `test_lists.py` waits for conditions (fails at 4x to 6x CPU slowdown before, passes at 6x and 8x after). Details in the design doc "Shipped, ZP-UI7". Queued in PLAN: ZP-FLAKE1, ZP-UI4b, ZP-UPD1, ZP-A11Y1. Next: ZP-A11Y1 or the owner's iPhone check (desk).

## ZP-UI6 First run (2026-12-12)
- `screens/first-run.js` (four steps, "Add all", "Skip for now" on every step) shows only while the quiz record is `pending` (a new install); the old quiz stays at `#/quiz` for Settings. Additive `addAll` in `lib/quiz-plan.js`; words under `firstrun.*`. Tests: `test_first_run.py` (new, in CI), `test_update_delivery.py` (first-run text kept; existing user byte-identical), `test_targets.py` walks it. Details: `docs/design-large-update.md` "Shipped, ZP-UI6".

## ZP-UI5 News and Money (2026-12-12)
- News: 22 px lead, summaries, end line with Refresh, search on loaded stories. Money: stock page (48 px price, arrow and sign, no red, range from this phone's readings) and a Today tile. Tests `test_stocks_page.py`; details in the design doc. Not done: iPhone check, VoiceOver.

## ZP-UI4 Calendar and Lists (2026-12-11)
- Week/Day strip with dots and a "Now" line; Lists: round 44 px ticks, "..." menu, "N done" fold, Undo bar (`lib/snack.js`). No in-app bin for list items. Tests `test_lists.py`.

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
