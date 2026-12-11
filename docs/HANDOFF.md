# Handoff: 2026-12-11 (ZP-I18N1 string layer, ZP-DESIGN2 look D)

## ZP-I18N1 string layer (2026-12-11)
- `js/lib/i18n.js` + `site/strings/en.json` (flat keys, `{name}` placeholders, `{one, other}` plurals, `Intl` dates and numbers). Loaded in `app.js` in parallel with the secret store; a failed load still draws, with readable words, and is counted (`stats()`). Home, News and Checkup speak through it; index.html and checkup html keep the same English as first paint, `scripts/check_strings.py` (check `strings`) fails on a literal or a key mismatch. Only `en` is allowed (`LANGS`); no switch, no Hebrew file.
- `scripts/browser/test_rtl.py`: lang he, dir rtl at 375 px with an Intl Hebrew fixture, three screens, counts against LTR. Checkup CSP is now `connect-src 'self'` (owner desk). Widgets, Settings, quiz: ZP-I18N2. Figures: audit row (speed not claimed: machine load). Out of scope list: top of `scripts/check_strings.py`.


## ZP-A11Y1 touch targets (2026-12-10)
- `scripts/browser/test_targets.py` (CI browser job, about 52 s: two passes, the second with all fonts monospace): 375 px, insets 47 and 34; quiz walk, Home with 12 cards open, News, Settings, Checkup. Fails on a control under 44 by 44, no name, Tab miss, no focus change, or a control in an inset. `LIST=1` prints each one, `SHOTS=dir` saves screens.
- Baseline 31 under 44 (5 real once the `::after` tap area of `.f-tap` counts); fix in `news.css`, `weather.css` (`.f-tap` and `.u-tap` tap area, 44 px floor) and `mycal.css`. Now 0. Figures: audit row ZP-A11Y1. Not measured: Lighthouse, iPhone, VoiceOver, cards with live data (IDEAS).

## ZP-PRF1 CSS bundle (2026-12-10)
- `index.html` links one sheet, `css/zimpost.css`, built by `scripts/build-css.py` (15 sources in the old link order; `build-manifest.py` runs it first; guard `css-bundle`). Sources stay (404, checkup, oauth and old cached pages use them). 0 differing pixels in 24 screens. Medians: audit row ZP-PRF1.

## ZP-S1 rate limit and CORS (2026-12-10)
- `functions/_lib/guard.js`: 60 calls per address per minute, then 429 with `Retry-After`; address only from `cf-connecting-ip`, kept as a digest; fails open. `site/_headers` removes the wildcard CORS header. Test `scripts/test_guard.js`. Not checked: a real burst.

## ZP-B2 and ZP-B1 (2026-12-10, merged)
- B2: "Not saved" shows the reason; `lib/persist-request.js` asks for persistent storage at the first save; `scrubDamaged` cleans `myday.store.damaged`. B1: Settings "Back up everything" (`lib/backup.js`), never the secret store; restore previews counts. Not built: merge restore, encrypted backup. Not checked on the iPhone.

## ZP-DESIGN1 and ZP-DESIGN2 looks, docs and mocks only
- `docs/design-large-update.md` (section 9: merged look D), mocks in `docs/design/mock/` (`build_d.py`, `capture_d.py`). HELD: no ZP-UI build until the owner picks C or D (desk ZP-OWN-DESIGN2).

## ZP-H1 plan history (2026-12-09)
- `docs/PLAN.md` is open work only; merged history is in `docs/PLAN-DONE.md` and `docs/PLAN-history.md`. Byte caps are in `scripts/check.py`. A merged slice moves from PLAN to PLAN-DONE with its PR number.

## NR-3 reader (2026-12-10), `site/tales/` only
- Story format v1 `stories/<id>/story.json`; `js/lib/timing.js`; route `#/read/<id>`; Hebrew mirrors. Tests: `scripts/test_tales_timing.js`, `scripts/browser/test_tales_reader.py`. Not built: audio clock (NR-10), offline stories.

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
7. ZP-OWN-DESIGN2: look C or D (pictures `docs/design/mock/img/pair-cd-*-375.png`).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (see docs/AUDIT-2026-12-09.md, after ZP-B2); check its done criterion first. Rich news starts with ZP-N1
> (design `docs/news-design.md` 14.7); it needs none of the owner's choices. The family wall starts with
> ZP-FAM1 (design `docs/family-command-centre-design.md` section 8); it depends on nothing (Q1 only sets the test iPad).
> Nightaroo starts with NR-2 (Sonnet), NR-5 (Sonnet) and NR-6 (Sonnet), side by side; design section 8.
