# CAL-G build notes (mock-up: `docs/mockups/cal-g-2026-12-28/`)

Done: the pure logic in `site/js/lib/cal-layout.js` (test `scripts/test_cal_layout.js`). Nothing
imports it yet, so the app looks the same.

## Logic to use
- `weekBars(items, days)`: all-day and multi-day bars with lanes, for a month row or the week's top lane.
- `daySegments(items, ds)` then `layoutDay` (`cal-week.js`): timed blocks, overlap columns, over midnight.
- `stackDay`, `nameOr`, `blockText`, `fitLines`: whole names, else start time, else no text; "+N".
- A day cell passes to `stackDay` only the plans that are not bars, with the bars' height taken off `room`.
  "+N" must also count a bar that the cell has no room to draw.
- Give every drawn item the full name as `aria-label`, and `dir="auto"` on its text.

## Files per view
| View | Files |
|---|---|
| Month | `widgets/calendar.js` (`grid`, `cellHtml`, `dayPanel`), `css/calendar.css` |
| Week | `lib/cal-week.js` (`timeGrid`), `widgets/calendar.js` (`weekGrid`, `weekStrip`, `spanDays`), `css/calendar.css` |
| Day | `lib/cal-week.js`, `widgets/calendar.js` (`dayGrid`), `css/calendar.css` |
| All | `widgets/calendar.js` (`chips`, `layersHtml`), `strings/en.json`, `lib/cal-drag.js` |

## Steps left
1. Month: rows with bars, names, "+N", full-circle today (change 11); measure text with a canvas and
   repaint on a width change and after the fonts load.
2. Week and day: bar lane on top, blocks from `daySegments`, text from `blockText`. Drag must not
   save a segment's "00:00" or "24:00" as the event's time: read the stored item.
3. `lib/calendar-sources.js`: an all-day event that starts before the loaded range arrives without its
   earlier days, so a bar at the range edge does not show "continues". Pass first and last along in memory.
4. Changes 10 to 14 of `docs/DESIGN.md`: moon and Hebrew dates into More, tick box layer chips, calendar
   fills the screen, add button in the sheet.
5. Right to left: replace physical `left`, `right`, `border-left` and `text-align: left` with logical ones
   in `calendar.css` and in the `data-css` of `cal-week.js`; check `cal-drag.js`. Proof in Hebrew.
6. Measure unused rules on the real screen (browser CSS coverage, all views, both widths), then remove.
7. Proof at 375 px with 0, 5 and 40 plans; run `test_steady.py`, `test_taps.py`, `test_lists.py`, `test_rtl.py`.

## Style rules that look unused (static search only, nothing removed)
- `calendar.css`: `.cal .f-tap`. The calendar renders times with `timeText`, which makes no tap element.
- `calendar.css`: the comment "A time or date switch inside the calendar..." has no rule of its own.
- Not unused, built from strings: `.cal-c-*`, `.cw-e-*`, `.set-*`, `.cal-strip-week`.
- Not unused, but a name clash: `.cal-more` styles both the "+N more" line in a cell and the form's
  "More options" fold, so the fold's border and margin also reach the cell line. Rename one.

## Seen, not changed
- `widgets/calendar.js` `chips()`: the add button's `aria-label` sits in a single-quoted string, so a
  screen reader reads the `${...}` source text. Fix in the build.
