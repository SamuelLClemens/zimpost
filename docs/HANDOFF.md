# Handoff: 2026-12-23 (ZP-RD2-1b; earlier in `docs/PLAN-DONE.md`)

## Shipped
- ZP-RD2-1b, the Fraunces typeface, self-hosted: `site/fonts/` (Latin 67,148 and Latin-ext 59,344 bytes, weights
  600 to 700, plus `OFL.txt`; owner approved both downloads). Used for the name, the date on Today, the Now
  title and empty-page titles. Source and checksums: `docs/fonts.md`. New `FONT_BUDGET` 130,000.
- Verified: `check.py`, every browser test, `test_font.py` at 320, 375 and 1440 px, light and dark,
  offline, and with the font file missing.
- Not tried: the owner's iPhone Home Screen, VoiceOver.
- Known: at 320 px a date at twice its size is cut off (309 px in 264 px; the old serif needed 352 px).
- `css/zimpost.css` has 4 bytes of budget left: MP-1c must free room first.
- Playbook changes: none.

## MP-1b, the day's weather as a picture (PR 196, b2803c3)
- Files: `lib/daywx-calc.js` (pure), `lib/daywx.js`, `drawWx` in `lib/dayline.js`. One checker, seven faults, fixed.
- Layout shift on Today, limit 0.1: phone median 0.010; desktop highest 0.088.
- Not tried: VoiceOver, reduced motion on a device, the owner's iPhone, the live curve with a real town.
- MP-1c (CEO design remarks, not started): sun times show twice, tight spacing, low rain bars.
- Heavy-rain line (7.6 mm/h) is ESTIMATED. A clock change in another time zone may shift times by 1 h.
- The Weather card may label rain one hour late (hourly sums cover the hour before). Check, then fix.

## ZP-RD2-2, the Dayline (2026-12-23)
- Today shows the day as one line: the dot (drag it), things with a time, the sun or moon arc, named free
  time, "Back to now", and "Add at HH:MM", which quick add uses. It replaces the Sky line band.
- Files: `lib/dayline.js` (lazy, boot budget), `lib/dayline-calc.js` (pure), `css/dayline.css`.
- Proof: `test_dayline.js`, `browser/test_dayline.py` at 320, 375 and 1440 px, light and dark.
- Changed guard: at 375 px the fold rule in `test_today.py` now asks for the Now title, not the whole card.
- Not done: nothing tried on the owner's iPhone (dragging by finger).
- Playbook changes: two traps added in section 7 (Today redraw on return; quick add test race).

## Earlier (see `docs/PLAN-DONE.md` and git history)
- ZP-BAR1: `lib/bar-slot.js` decides which bar shows; test `test_bar_slot.py`. After CSS edits run
  `build-css.py`, then `build-manifest.py`.
- ZP-SKYLINE: `lib/skyline-calc.js` (sun times, pure); its band is now the Dayline (`.day`, one piece).
- ZP-TODAY-B: `lib/today-rank.js`, `lib/today-plan.js`, `screens/today.js`, `lib/today-more.js`.
- Canvas and picks: `docs/redesign-canvas-2026-12-18.md`. Nightaroo: `docs/nightaroo-in-zimpost.md`.

## Still open from ZP-P3 (secret store, PR 99)
- A rollback to an older build would not see the moved key. Not yet checked on the owner's iPhone.

## Open decisions (need the owner)
1. Own sky photo in the backup file or not (MP-6); the photo list before any download.
2. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; the
   P4 update path; saved key and calendars after the P3 update.
3. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
4. Legal list in `docs/news-design.md` 11 and 14.5, child accounts, sharing gates: the owner decides.
5. Rich news N-1 to N-5; ZP-WXPROXY yes or no. Family command centre Q1, Q3, Q4, Q5, Q7, Q8.
6. Nightaroo gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT; NR-Q1 to NR-Q7 (owner desk).

## Next session prompt
The CEO session picks the order (`docs/MASTER-PLAN.md`, in force).
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Slice MP-1c: tidy the day weather picture (sun times once, more
> space, taller rain bars). Done when: shown at 375 and 1440 px, day and night. Out of scope: new data.
