# Zimpost design record

Grows with real lessons. Rules of the look are in `CLAUDE.md` ("Look") and `site/css/tokens.css`. Mock-ups and scores: `docs/design/zp-design2/`.

## Today, direction chosen 2026-12-18 (ZP-DESIGN2): "the day as a timeline"
Leaders: Fantastical (the day as a readable timeline, time above the title, round nodes for tasks and square chips for events) and CARROT Weather (a sense of the time of day). Not copied: jokes, streaks, gamification, gradients, weather art.
- Colours: unchanged tokens. Sunflower (`--stripe-today`) marks "now" (day Sky line fill and the Now node); navy (`--stripe-money`) fills the Sky line at night. Orange is only the add button and Done. Tile top rules use the four logo bands by group.
- Type: system font. Date 28 px display, "Morning / Afternoon / Evening / Night" as a small caps kicker, Now title 26 px (22 px on a phone), time above each row title.
- Spacing: `--sp-*` tokens only. Node column 44 px. Phone: date, Sky line, add line, Now, Next, then tiles; the first screen holds the whole main journey.
- Components: `.tl` dashed spine with nodes; `.now` card with a 6 px sunflower edge; the add line is one row, its date and list fields appear only with focus or text; Weather tile is full width on a phone.
- Wide screen (900 px and up): date and Sky line across the top, timeline column (340 to 440 px) beside a 3-column tile grid.

## DS-1, approved 2026-12-26
The system page is `docs/DESIGN.md`. It replaces the "Not copied: gamification, gradients" and colour lines above where they differ.

## Lessons
- Three isolated directions were A calm list (Things 3, Apple Reminders), B timeline, C editorial front page (GOV.UK, The Guardian). B won on fit to "see today at a glance" and on needing no new font. C's serif set it apart but broke the system-font rule; A hid the add fields behind focus (kept here, taken from A).
- `index.html` links only the built `site/css/zimpost.css`. After any CSS edit run `python3 scripts/build-css.py`, then `build-manifest.py`. A designer who edits `today.css` alone sees nothing.
- A fresh critic scores low on Speed and Reliability when it sees only pictures. Give it measured facts (tap targets, CLS, a11y checks) next to the screenshots.
- The "Due:" toast covers the first rows and the tab bar at 375 px (open bug in `docs/PLAN.md`); hide it in design screenshots, fix it for real.
- Score history of Today (fresh critic each time, pass 85): rounds 1 to 4 [score kept private] (the owner asked for round 4). Round 4 fixed: visible "Add a task" label, quiet placeholder, hint above the list, no dotted time cue on Today, names in "Not set up yet", the Due toast now sits above the tab bar on a phone. A plateau: what is left is structural, not polish.
- Round 5 (tile rework, owner asked): five tiles on a phone, six on a wide screen, Weather full width then News, Stocks, Budget, People; To-do and Calendar repeat Now and Next so they sit behind "Show N more cards" (`lib/today-more.js`, view only); per-tile top bars dropped, the group colour stays on the icon chip; placeholder "e.g. Dentist Friday 9am". Fresh critic [score kept private].
- Round 6 (owner asked): tighter phone top, add line without its own box, tap hint on the Next heading line, quiet "Not set up yet", darker small grey by day, Calendar tile follows the 12/24 hour setting. Fresh critic [score kept private] (noise between critics across rounds 4 to 6 [score kept private]). SHIPPED at that score on the owner's word, 2026-12-18; the target 85 stays open for slice ZP-TODAY-CARDS (`docs/IDEAS.md`).
- Measured, not faults: the side navigation is a fixed full-height panel (top 0, 900 of 900 px while scrolled); it only looks short in a full-page screenshot. The empty band above the header at 375 is the 47 px safe-area emulation. A tile that looks faded in a screenshot is the 240 ms rise animation replaying; wait 1.2 s before shooting.
- Critic findings still open: Now offers only "Open calendar" when it is an event (a task shows Done and Tonight); the right column on a wide screen holds only tiles; the tile look is the stock rounded box; the tap hint is permanent.
- Open for a later slice (score is still under 85): the first phone screen holds about two Next rows (the tab bar cuts the third); shorten the date and Sky line block; drop the box around the add pill; quieter "Not set up yet"; stronger grey hint text; the tile card look is still the stock one.
- MP-1c: each tile takes the form of its content (`docs/mp1c-card-shapes.md`); no icon circle on tiles, so no group colour there.
