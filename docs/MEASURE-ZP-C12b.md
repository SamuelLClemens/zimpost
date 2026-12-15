# ZP-C12b: spacing scale, loading placeholders, pressed state (2026-12-15)

Leader: Google Calendar and Material (pressed state, loading shapes). Proof: `scripts/browser/test_c12b.py` (375 and 1280 px, 6 checks each), screens `docs/proof/zp-c12b/`.

- One spacing scale: padding, margin and gap in `site/css` already used `--sp-1` to `--sp-7` except 10 values. New guard `scripts/check_spacing.py` (in `check.py` as `spacing`): any pixel value that is not a scale step, 44 (tap size), a 1 to 3 px nudge or the two documented tap and grip tricks fails. Fixed one (a 5 px margin in `calendar.css`, now `var(--sp-1)`). Proven to fail on a 13 px test value.
- Colour order: unchanged. Roles already live in `tokens.css` (text, muted, accent for action only, danger for red only, stripes); `check_contrast.py` guards them.
- Loading placeholders: Weather (no data yet) and the News card (busy, no stories) draw grey shapes in the `--skel` token, pulsing only when motion is allowed; Weather carries one status name "Loading weather". Stocks and the summary lines still use text.
- Pressed state: every enabled button, `.btn`, `.chip`, tile and summary dims (`filter: brightness(.9)`); buttons also scale to 98 percent when motion is allowed.
- Not done (still in PLAN): swipe row actions (IDEAS; keyboard path stays the rule), skeletons for Stocks rows and the Calendar. Not checked on the iPhone. The M5 "10 of 10" point 10 (a link that opens the add form) is left open.
