# Zimpost design record

Grows with real lessons. Rules of the look are in `CLAUDE.md` ("Look") and `site/css/tokens.css`. Mock-ups and scores: `docs/design/zp-design2/`.

## Today, direction chosen 2026-12-18 (ZP-DESIGN2): "the day as a timeline"
Leaders: Fantastical (the day as a readable timeline, time above the title, round nodes for tasks and square chips for events) and CARROT Weather (a sense of the time of day). Not copied: jokes, streaks, gamification, gradients, weather art.
- Colours: unchanged tokens. Sunflower (`--stripe-today`) marks "now" (day Sky line fill and the Now node); navy (`--stripe-money`) fills the Sky line at night. Orange is only the add button and Done. Tile top rules use the four logo bands by group.
- Type: system font. Date 28 px display, "Morning / Afternoon / Evening / Night" as a small caps kicker, Now title 26 px (22 px on a phone), time above each row title.
- Spacing: `--sp-*` tokens only. Node column 44 px. Phone: date, Sky line, add line, Now, Next, then tiles; the first screen holds the whole main journey.
- Components: `.tl` dashed spine with nodes; `.now` card with a 6 px sunflower edge; the add line is one row, its date and list fields appear only with focus or text; Weather tile is full width on a phone.
- Wide screen (900 px and up): date and Sky line across the top, timeline column (340 to 440 px) beside a 3-column tile grid.

## Lessons
- Three isolated directions were A calm list (Things 3, Apple Reminders), B timeline, C editorial front page (GOV.UK, The Guardian). B won on fit to "see today at a glance" and on needing no new font. C's serif set it apart but broke the system-font rule; A hid the add fields behind focus (kept here, taken from A).
- `index.html` links only the built `site/css/zimpost.css`. After any CSS edit run `python3 scripts/build-css.py`, then `build-manifest.py`. A designer who edits `today.css` alone sees nothing.
- A fresh critic scores low on Speed and Reliability when it sees only pictures. Give it measured facts (tap targets, CLS, a11y checks) next to the screenshots.
- The "Due:" toast covers the first rows and the tab bar at 375 px (open bug in `docs/PLAN.md`); hide it in design screenshots, fix it for real.
- Score history of Today: round 1 55, round 2 63, round 3 about 74.5 of 100 (pass 85). Open findings: placeholder reads as typed text, hint under Next clipped by the tab bar, 12/24 hour tap has no cue, tiles are still a stock grid, tiles repeat Now and Next.
