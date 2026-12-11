# Handoff: 2026-12-11 (ZP-UI2 shell, ZP-UI1 tokens, ZP-I18N1)

## ZP-UI2 shell and tabs (2026-12-11)
- Look D shell: top bar (name, Settings), `nav.tabbar` (Today, News, Calendar, Lists, More; 64 px, pill, `aria-current`), a side rail from 1024 px (start side, right in Hebrew). `js/lib/nav.js` checks the hash and keeps one host per route: a page with typed text stays hidden and comes back as it was, and counts as unsaved for the update check. `#/calendar`, `#/lists`, `#/more` draw the existing cards (`screens/pages.js`); Today still shows all. No search. Test `scripts/browser/test_shell.py`; update test extended. Not done: iPhone Home Screen (owner desk). Next: ZP-UI3.

## ZP-UI1 tokens for look D (2026-12-11)
- ZP-OWN-DESIGN2 closed: owner chose D on 2026-12-11. `site/css/tokens.css` now has D's ground, sizes (13 15 17 22 28 48, `--fs-small..hero`, old `--fs-s..2xl` are aliases), `--on-stripe`, `--inv-*`, `--skel`, `--r-chip`, `--up`/`--down`, `--sp-7`, `--r-ctl/big/pill`. `--r-card` stays 12 (D wants 20; ZP-UI3). Guard covers chip glyph, Undo bar, up/down. Layout: 0 elements moved. Home still has 8 font sizes (hardcoded 11 and 12 px in calendar and weather CSS, UI3 and UI4). Next: ZP-UI2.

## ZP-I18N1 string layer (2026-12-11)
- `js/lib/i18n.js` + `site/strings/en.json` (flat keys, `{name}` placeholders, `{one, other}` plurals, `Intl` dates and numbers). Loaded in `app.js` in parallel with the secret store; a failed load still draws, with readable words, and is counted (`stats()`). Home, News and Checkup speak through it; index.html and checkup html keep the same English as first paint, `scripts/check_strings.py` (check `strings`) fails on a literal or a key mismatch. Only `en` is allowed (`LANGS`); no switch, no Hebrew file.
- `scripts/browser/test_rtl.py`: lang he, dir rtl at 375 px with an Intl Hebrew fixture, three screens, counts against LTR. Checkup CSP is now `connect-src 'self'` (owner desk). Widgets, Settings, quiz: ZP-I18N2. Figures: audit row (speed not claimed: machine load). Out of scope list: top of `scripts/check_strings.py`.


## ZP-A11Y1 touch targets (2026-12-10)
- `scripts/browser/test_targets.py` (CI browser job, about 52 s: two passes, the second with all fonts monospace): 375 px, insets 47 and 34; quiz walk, Home with 12 cards open, News, Settings, Checkup. Fails on a control under 44 by 44, no name, Tab miss, no focus change, or a control in an inset. `LIST=1` prints each one, `SHOTS=dir` saves screens.
- Baseline 31 under 44 (5 real once the `::after` tap area of `.f-tap` counts); fix in `news.css`, `weather.css` (`.f-tap` and `.u-tap` tap area, 44 px floor) and `mycal.css`. Now 0. Figures: audit row ZP-A11Y1. Not measured: Lighthouse, iPhone, VoiceOver, cards with live data (IDEAS).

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
