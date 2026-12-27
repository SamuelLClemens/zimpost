# Zimpost design master

Single consolidated design document for Zimpost (zimpost.com, project folder `MyDay`). It merges every design document of the project. Nothing is deleted: the source files stay where they are and section 9 lists them.

- Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.
- Written: 2026-12-18. Read from the local checkout (`main`, 6 commits behind `origin/main`) plus `git show origin/main:` for the newer files (`docs/redesign-2026-12.md`, PLAN, HANDOFF, IDEAS, PLAN-DONE as of PR 172).
- Rule for facts: a fact has a source path, or it is labelled ESTIMATED. Nothing here was measured again for this master. Figures are quoted from the source named next to them.
- Not read in full (headings, summaries and decision sections only): `news-design.md` (1,634 lines), `sharing-design.md` (1,214), `family-command-centre-design.md` (598), `calendar-design.md` (688), `PLAN.md` (575). Read them at their own path before building from them.
- The Almanac `docs/DESIGN-CHECKLIST.md` is used as a method aid only (see Conflicts, C6).

## 1. Purpose and status

**Product.** Zimpost is the owner's personal daily app: one busy person on an iPhone opens it in the morning to see what is now, what is next and what not to forget, later with the family (`docs/AUDIT-2026-12-17.md`, "The real user"). It is not the Zimbabwe postal service (`reports/design-upgrade-plan-2026-12-18.md` section 2).

**Where the design stands (2026-12-18).**

| Item | State | Source |
|---|---|---|
| Look D (merged look from the best patterns) | Chosen by the owner 2026-12-11; tokens and ZP-UI1 to UI7, UI4b shipped 2026-12-11 to 12-12 | `docs/design-large-update.md` section 9.7 |
| Audit 2026-12-16 (design and UX, 14 of 20) | Findings F1 to F11, several since fixed | `docs/DESIGN-AUDIT-2026-12-16.md` |
| Audit 2026-12-17 (overall 5.4 of 10; Design 6.0, UX 4.8, Code 6.3) | Open; ranked fixes in section 5 | `docs/AUDIT-2026-12-17.md` |
| Today as mock-up B (ZP-TODAY-B, Now, Next, Later, tiles) | Shipped 2026-12-16 | `docs/HANDOFF.md`, `docs/mockups/zp-today-2026-12-16/README.md` |
| ZP-TILES-INFO, ZP-NEWS-IMG, ZP-STEADY, ZP-DONE-FEEL, ZP-SKYLINE | Shipped 2026-12-17: PRs 167, 168, 170, 171, 172 | `origin/main:docs/PLAN-DONE.md` |
| ZP-REDESIGN (Home dashboard, detail pages, Edit mode, picture News, family screen) | Plan and mock-ups merged (PR 169); direction A chosen; clickable canvas and picks for Calendar, News and bars 2026-12-18 | `docs/redesign-2026-12.md`, `docs/redesign-canvas-2026-12-18.md` |
| ZP-DESIGN2 (Today page, design loop) | Branch `claude/zp-design2-today-67fdb4` exists; per the shared plan: direction B timeline, critic score about 74.5 of 100 after four rounds, PR 173 open, owner decided 2026-12-18 to ship it after two small fixes and make the card-grid rework a later slice. Not verified by me: no PR state was fetched | `reports/design-upgrade-plan-2026-12-18.md` section 6, item 4 |
| ZP-RD1 (pages and the way home) | Merged to `main` (commit 6aa71d4) | `git log origin/main`, checked 2026-12-23 |

**Owner decisions on design (dated).**
- 2026-12-03: the logo is the design guide and sets the palette (PLAN decision 29).
- 2026-12-10: "the design needs to get updated, it looks outdated"; model the most widely accepted best designed and most user friendly sites (`docs/design-large-update.md` top; memory `design-model-best-designed-sites`).
- 2026-12-11: picked look C, then the merged look D (`design-large-update.md` section 9, 9.7).
- 2026-12-13: publisher news pictures stay OFF until counsel reviews (PLAN build order).
- 2026-12-16: Today ranked as Now, Next, Later (`docs/mockups/zp-today-2026-12-16/README.md`).
- 2026-12-17: redesign wishes (one Home, detail pages, one Edit, picture News, family iPad); free-licence pictures only (owner answer ZA-2); seven core languages; per-project `DESIGN.md` (`docs/redesign-2026-12.md` section 1; memory `design-brief-and-choiceful-libraries`).
- 2026-12-18: redesign canvas picks: Calendar A (Schedule list on the phone, week grid on the computer), News A (big lead, then rows), bars A (floating ink card, one bar place, one bar at a time); fifth tab (More or Family) still open (`docs/redesign-canvas-2026-12-18.md`).
- 2026-12-18: Council skill not installed; site order Zimpost first; one `DESIGN.md` per project, no design-intelligence folder tree (`reports/design-upgrade-plan-2026-12-18.md` section 6).

## 2. Brand and visual language

Source of values: `site/css/tokens.css` (read 2026-12-18, local `main`) and `docs/design-large-update.md` sections 4 and 9.4. The live file wins over any number below.

### 2.1 Brand rules (non-negotiable)
- The Zimpost logo is the guide: cream ground by day, ink ground by night, four logo bands (sunflower, navy, sky blue, purple) as card-group colours.
- Logo orange is the only action colour. At most one filled orange button per screen (house rule, measured 0 or 1 on every mock; no study found, so a Zimpost choice).
- Red means danger only. Stocks never use red for a fall: down is slate with a down arrow and a minus sign, up is green with an up arrow and a plus. Never red-dominant.
- Calm rules: no streaks, no guilt text, no red "missed" state, no confetti, no endless feeds, no ads, no tracking, no upsell (`docs/design-leaders-zimpost.md` section 5; `docs/mockups/zp-today-2026-12-16/README.md`).
- The device talks only to our own server (memory `device-talks-only-to-our-server`). Storage failures never lose typed input; no automatic reload while input is unsaved.
- No em dashes in any text the owner reads.

### 2.2 Colour tokens (light, dark)
| Role | Light | Dark |
|---|---|---|
| bg | #F7F1E3 | #0B0F18 |
| surface | #FFFFFF | #1A2133 |
| surface-2 | #EFE5CC | #232C42 |
| text | #0F1420 | #FFF3D6 |
| muted | #46506B | #BDB5A2 |
| line | #E4D8BC | #2E3852 |
| accent fill, accent text | #D45F00, #A34800 | #F58220, #FF9A4A |
| danger | #B3261C | #FF6A5C |
| up, down | #236B28, #46506B | #6CCB73, #BDB5A2 |
| stripes: today, money, world, home | #9C6A00 #1C2F6B #2B6CC4 #6A3FA6 | #FFC21A #5C7BE0 #6EC1FF #C88AD8 |
| `--on-stripe` (glyph on a group chip) | #FFFFFF | #0F1420 |
| `--inv-*` (Undo bar, opposite ground) | ink, cream text, #F58220 | cream, ink text, #A34800 |

- Calendar palette: eight colours, the first four are the logo bands, never red or orange. Budget categories: five built-in plus six slots, chart marks at least 3:1 and always next to a text label.
- Dark theme is a real design (cool navy, orange kept, card borders), not an inversion (`DESIGN-AUDIT-2026-12-16.md`, "What works well").
- Contrast guard: `scripts/check_contrast.py` reads `tokens.css` (`--name: #hex` form). Measured in look D: text at least 4.76 light and 5.47 dark; chip glyph on every group colour at least 4.69 (`design-large-update.md` 9.5).

### 2.3 Type, space, shape, motion
- Type, six sizes: 13, 15, 17, 22, 28, 48 px (`--fs-small/ui/body/title/display/hero`). Labels 15, body 17 with line height 1.45, page titles 28, big numbers 28 (tiles) and 48 (temperature, price). Old names are aliases (`--fs-2xl` is now 28, `--fs-hero` 48).
- Font: system font stack (`--font`). A web font is allowed only if a direction gives a reason and the file is self-hosted (`reports/design-upgrade-plan-2026-12-18.md` section 5). Exception: news headlines use `ui-serif` at 17 px (owner choice 5, `docs/news-design.md` 8.2); the audit calls News a separate look (open, C12 "same look everywhere").
- Space: 4, 8, 12, 16, 24, 32, 48 px (`--sp-1..7`). Audit found 15 gap values and 18 radius values in use; the scale is the target (`AUDIT-2026-12-17.md`).
- Shape: control 12, card 20, sheet 28, pill 999, icon chip 9 (`--r-ctl/card/big/pill/chip`). Cards: cream or ink surface, 1 px hairline border, no shadow (`--elev-1: none`).
- Card head: a 32 px chip in the group colour with a drawn glyph, a 15 px title, optional "More" link. Icons are one drawn 24 px line set (`site/js/lib/line-icons.js`); no emoji as icons (checklist section 4; audit F7).
- Motion: 120 ms feedback, 240 ms change; off or reduced under `prefers-reduced-motion`, and the Postmark stamp still shows (`design-large-update.md` 4.1; HANDOFF ZP-DONE-FEEL). Guideline from NN/g: about 100 ms feedback, 200 to 300 ms large changes.
- Navigation: bottom tab bar of five (Today, News, Calendar, Lists, More), 64 px, pill behind the open tab; side rail 232 px from 1024 px (start side, so right in Hebrew). The redesign proposes "Home" as the first button instead of Today (section 4.1).
- Targets: 44 by 44 px (WCAG 2.5.8 floor 24). Safe-area insets honoured (tab bar padding 34 px measured with the 47 and 34 override).

### 2.4 Voice
Plain words, sentence case, a button names its action, errors name cause and recovery, one date style and one clock (audit fix ZP-ONEVOICE). Summary sentences are built by code from counts, never by AI. Source and "as of" date on every external fact (`design-large-update.md` 9.2; sports and stocks rules).

## 3. Method

Standing method for every design slice (memory `design-loop-fresh-critic`, `design-model-best-designed-sites`, `design-brief-and-choiceful-libraries`; `reports/design-upgrade-plan-2026-12-18.md` section 3).

1. **Read first:** `docs/DESIGN.md` (to be written in ZP-RD1; does not exist yet, see section 8), `docs/DESIGN-MASTER.md` (this file), the Almanac checklist, `reports/design-leaders-2026-12-10.md`.
2. **Leaders as the model.** Name the best designed and most user friendly leaders for the area. A leader needs at least 3 independent agreeing sources; fewer is ESTIMATED and never the reason for a pattern. Record what was taken and what was refused.
3. **Evidence audit.** Screenshots of the main journey at 1440 and 375 px, each problem marked CONFIRMED, SUSPECTED or UNTESTED. The 2026-12-16 and 2026-12-17 audits already exist: reuse them, do not audit again.
4. **Three isolated directions.** Three separate Sonnet medium subagents that cannot see each other, each a rendered screenshot of the same real page, each naming its leader and what it did not copy. Pick by fit to the main task; the owner may overrule. (Prior instance: three mock-ups A, B, C on 2026-12-16 and again on 2026-12-17.)
5. **Build the main journey first, with every state:** loading, empty, error, success.
6. **Fresh-context critic** that did not build the page scores screenshots at 1440 and 375 with the scorecard below, and answers: "What makes this look machine-made first?" and "Which one change helps the user most?" At most 3 rounds (the owner allowed a 4th for ZP-DESIGN2). Pass: 85 of 100 or more and no serious fault in the main journey. The score is a working tool, not proof that users like it.
7. **Record lessons** in the project `DESIGN.md`.

**Scorecard weights (0 to 5 each, from evidence, unchecked scores 0):** main task 20, easy to understand 15, looks like itself not machine-made 15, information organised around the user 10, controls, feedback and motion 10, phone experience 10, accessibility 5, speed 5, trust 5, works reliably 5.

**Proof rules (project `CLAUDE.md` and global rules).**
- A fix is done only when shown on the real rendered screen, including 375 px. Headless Chrome over CDP, not the browser pane (always `document.hidden`). Parse-check edited JS with `jsc -m`.
- Layout shift is the number to trust (does not depend on load); paint and blocking times are noisy (same screen measured 700 and 374 ms). Quote speed only from 4 or more interleaved runs with the noise figure.
- Every shipped file change needs a new release (`scripts/bump_version.py`); CSS source edits are followed by `python3 scripts/build-css.py` then `python3 scripts/build-manifest.py`.
- Local guards first, one push per finished slice (GitHub Actions budget).

**Library rule** (`reports/ui-libraries-lessons-2026-12-17.md`, one video, ESTIMATED): no library or outside UI gallery or MCP connector without the owner. Check last release, licence and weight first; try a native element (`<dialog>`, `<details>`, `popover`) or an in-house part first. The video's libraries target React or Tailwind and do not fit this vanilla, no-build app; the patterns do.

**Almanac checklist as a lens** (`/Users/zim/Claude Code/docs/DESIGN-CHECKLIST.md`): contrast 4.5:1 and 3:1; computed spacing; body about 65 to 75 characters a line; one depth cue per surface; one purposeful motion; every state visible; themed selection, caret and focus ring; findings tagged P0 to P3. Habits to avoid: same-size card grids as the whole page, big-number hero blocks, gradient text, emoji as icons, modals where not needed.

## 4. Design decisions per screen and feature

### 4.1 Home and Today
Sources: `docs/redesign-2026-12.md`, `docs/mockups/zp-today-2026-12-16/README.md`, `docs/HANDOFF.md`, `docs/AUDIT-2026-12-17.md`.
- **Shipped:** Today = date, Sky line, Now (one big card), Next (two rows), add-task form, Later (folded with a count), then every card as a tile (two columns; a tap opens the card at full width, view only). Ranking in `lib/today-rank.js`, data in `lib/today-plan.js`. Tiles show a value, count or status; empty tiles fold into "Not set up yet" (ZP-TILES-INFO). Postmark stamp and Undo on a tick (ZP-DONE-FEEL). Sky line (ZP-SKYLINE). No jumping pages (ZP-STEADY, limit 0.1).
- **Proposed (owner has not picked):** rename the first page "Home" with Today as the Now, Next, Later part; address stays `#/`. Direction A "Dashboard" (recommended): a drawn sky band, one box to add or find, Today, quick tiles to the owner's own sites, cards in S, M, L, picture news row. Direction B "Front page", C "Family board" are kept as alternatives (`redesign-2026-12.md` section 3).
- **Rules:** at most two large cards by default; at most four pictures on Home; size says what matters; Home is the first button on every page and every detail page has "Home" top left; unknown address says so and offers Home (today it silently shows Today, audit); detail pages at `#/c/<card id>`; same order on each page (title and Edit, main answer, detail, source and time).
- **One Edit mode** (RD4): size S, M, L, move earlier or later, settings, remove (30-day undo kept), add, all by button so it works by thumb, keyboard and screen reader. Layout data: one new optional field `tile`, old fields never rewritten; a test loads today's saved layout and compares every old field.
- Screen sizes: phone 375 one column; iPad upright 768 and 820 two columns; iPad sideways 1024 and 1180 three columns; desktop 1440 four columns. 1440 grid must not leave empty sides (audit F8).
- Leaders: Things 3, Todoist, Apple Reminders (lists), CARROT Weather (glance then detail), Edge new tab page (dashboard, ESTIMATED), Duolingo and Headspace (first run).

### 4.2 Calendar
Sources: `docs/calendar-design.md`, `docs/design-large-update.md` 9.3, `docs/DESIGN-AUDIT-2026-12-16.md`, `docs/AUDIT-2026-12-17.md`.
- Leaders: Fantastical and Google Calendar. Week strip with dots per calendar, agenda right under it, a "Now 11:29" line between events, one colour bar per calendar, the grid is the page (ZP-CAL1 shipped grid first, one round add button).
- Add event: Title first with focus, other fields under "More options" (ZP-CAL2 shipped); one-line quick add with parsed preview is the leader move (Fantastical), fields remain the fallback.
- Sources (Google, Outlook, secret ICS link): "Connect" or "Show only"; tokens and secret links stay on the phone; the server only swaps codes, refreshes and fetches (`calendar-design.md` section 0). Defaults the owner may change: Google Personal mode, work calendar Show only (section 7 there).
- Open design faults: the grid sits in a foldable card, moons are the heaviest mark and drawn in reverse in light mode, 1440 px uses a third of the width (the widest gap of all, audit 2026-12-17). Slice ZP-CAL-WIDE (takes in RD8).
- Remaining unbuilt per PLAN: ZP-CAL3 (event colour from calendar, today ring, at most 3 dots with "+N"), slices 13b and 13c (Connect, event add, sign-out).

### 4.3 News
Sources: `docs/news-design.md` (parts 0 to 14; parts 8 and 14 for look), `docs/redesign-2026-12.md` section 6, `docs/design-large-update.md` 9.3.
- Leader: The Guardian (finite edition, lead headline, section label above headline). Also BBC and CNN for lasting ideas only (ESTIMATED; old reports; pages refused automated reading).
- Rules: finite list that ends "That is the news for now" (shipped wording: "That is today's news"; one voice is an open item); lead headline 22 px; summary line under each headline; Refresh button with "Updated 10:05" (no pull to refresh: rejected, hidden gesture, WCAG 2.5.7); news group uses the sky-blue "world" colour; words sit under pictures, never over them; picture 16:9 with credit under it; no red; "Single source so far" outlined pill; "Reported by N" plain text; text-only mode keeps no pictures.
- Every story shows, in order: a free-licence photo with credit, our own country or place map, a drawn section tile (ZP-NEWS-IMG shipped the photo or map). Publisher pictures stay OFF until counsel reviews (owner, 2026-12-13); legal item 16 in `news-design.md` goes to Omer Hanegbi or Omri Siri.
- Honest words: never "true" or "verified"; show how many independent outlets report it; compare coverage with no trust score; machine translation flagged with the original one tap away; no AI by default.
- Open design faults: buttons heavier than headlines, big empty boxes at 1440 px, News uses its own serif and boxes (audit 2026-12-17). Planned ZP-N3 to ZP-N11, RD5, RD6 (section 7).

### 4.4 Lists, To-do and quick add
Sources: `design-large-update.md` 9.1 and 9.3, `AUDIT-2026-12-17.md`.
- Leaders: Things 3, Todoist, Apple Reminders. Round 44 px ticks, a typed add line at the top, finished items folded under "1 done", a "..." button on every row holding the swipe actions (WCAG 2.5.7), 10-second Undo bar plus the 30-day bin (`#/bin`, shipped ZP-UI4b).
- Not taken: Things "magic plus" drag, Todoist karma, streaks.
- Open faults: no groups by Today, Tomorrow, Later; dates shown as "2026-12-18"; "Comedy" and "If I am gone" folders meet each new person (audit).
- Quick add: ZP-QUICKADD-1 shipped (PR 165). ZP-QUICKADD-2 open: "Gym every Monday 7pm" must keep its text or make a real repeat; show what was read before saving.

### 4.5 Money and stocks
Sources: `design-large-update.md` 9.1 and 9.6, `docs/stocks-free-data.md` (named in PLAN, not read here).
- Leader: Robinhood (pattern only). One big price (48 px), change with arrow and sign, one line chart, one range switch, provider and date, an "Indicator" tag, "Information only, may be delayed" in every card.
- Not taken: red for losses, buy and sell buttons, confetti, price alerts.

### 4.6 Sports card
Source: `docs/sports-design.md` (read in full, 92 lines).
- Fixed rules: data and third-party consensus each with provider and "as of" date; never its own pick, bet, parlay or ranking; never a link to a betting site; standing line "Information only, may be delayed. Not betting advice."; betting lines hidden behind a switch off by default and absent for any child profile until the legal question (age and region gating) is answered by Omer Hanegbi or Omri Siri; followed teams typed on the phone and sent in a POST body only.
- Graphs are small SVG drawn in the repo, no chart library, no CDN. Build order: E1 schedule and score list with form chart (shipped, PR 153), standings and points trend, player sparkline, lines panel only after the legal answer.

### 4.7 First run
Sources: `design-large-update.md` 9.1 and section 6, `AUDIT-2026-12-17.md`.
- Leaders: Duolingo, Headspace. Four steps, a four-part progress bar, "Add all" as the main button, "Skip for now" on every step, "You can change it any time", icon chip per choice. Shipped as ZP-UI6.
- Open faults: choosing six cards or none still shows twelve; the last step says "hold a card to move it" but tiles cannot be dragged; no word about the app key; "All set" while weather and news cannot work. Slice ZP-FIRSTRUN.

### 4.8 Settings, More, Tools, Bin
Sources: `design-large-update.md` 9.3, `DESIGN-AUDIT-2026-12-16.md` F6 F9 F10, `AUDIT-2026-12-17.md`.
- Settings (shipped ZP-UI7): search box and eight grouped rows showing the current value, with chips. Leader GOV.UK and Apple Settings (ESTIMATED). Open: every section repeats below the overview (4,942 px); row actions wrap; a second "Settings" control on More; says "Home" where the tab says "Today".
- More and Tools: timer, calculator, converter with icon chips and one orange Start. Audit calls it the most dated screen: seven open forms with five input shapes. Slice ZP-MORE; the redesign folds More into Home (RD7) and keeps `#/more` working.
- Native `select`, date and checkboxes look unfinished beside the branded fields: style with field tokens, keep the native picker (F9, F5).

### 4.9 Family command centre (the wall and the pocket)
Source: `docs/family-command-centre-design.md` (headings, sections 0, 10 and the owner decisions read), `docs/redesign-2026-12.md` section 7.
- Two surfaces: the wall (old iPad, always on, `/wall/`) and each person's phone. Nothing shared by default; un-share is one tap; family data locked on the phone before it leaves (Option B, owner decision 2026-12-08, no lawyer review); the iPad is its own member and gets keys only for items put on the wall.
- Wall rules: never signs in as a person; receives only items marked "Family phones and the wall"; shared calendars "Busy only" by default; money, notes, health, stocks and After Life can never reach the wall; "Who did it?" label with coloured names, not a sign-in; one-tap Guest view (clock, weather, picture); settings behind a PIN; works both ways up; touch targets 64 px, main text at least 28 px; dims at night (Q5 default 22:00 to 06:30).
- Leaders studied there: Skylight, Hearth, Cozi (vendor pages, ESTIMATED). Take: a colour per person everywhere, tick with one tap. Leave: yearly fees, everyone sees everything.
- Build: FAM1 to FAM5 need no sync (wall, weather, list, board, fun strip); FAM6 to FAM22 need slices 16 to 19 and carry "legal point for the end consultation". Child account (FAM17) is gated by the project rule until Omer Hanegbi or Omri Siri answer.

### 4.10 Sharing (D0, calendar by QR)
Source: `docs/sharing-design.md` (opening, sections 1, 14, 15 read).
- Principles: no accounts, key pair on the device; the server stores no plaintext and never learns names, titles or links; a share is explicit, per bundle and per person, and shows what it contains first; private layers never shared unless ticked one by one; a calendar link is a secret and never shared; leaving and revoking are one tap; everything arriving in a share is hostile input.
- UX facts: the default is round QR in person; a friend scanning with the phone camera lands on a page saying "Open Zimpost, tap Receive and scan again"; from inside Zimpost they land on the calendar at once.
- Status: design only, five reviews, a sixth required before D1. Slice D1 (copy by QR with Stop and Resume) is not started and is never self-merged (D-S11).

### 4.11 Phone Checkup
Source: `docs/phone-checkup-design.md`.
- A guided checkup at `/checkup/`, on the Zimpost stack: pick the phone, see where in Settings to look, type three to five numbers, fixed rules run in the browser, a personal battery and storage plan. No AI, nothing uploaded; every field optional; never ask for sensitive items. Battery part removed 2026-12-08 (PLAN decision 34). Show only, no sharing (owner 2026-12-04). Battery wording needs review by Omer Hanegbi or Omri Siri. Audit: 1 of 7 targets under 44 px; empty state has no next step (F11 applies to Bin).

### 4.12 After Life (private folder)
Source: `docs/after-life-design.md`.
- Owner's five sections first: funeral wishes, will (where the paper is, optional labelled copy), per-person folders (one per child), passwords and access for a trusted person, where to find things; suggested sections are optional. Each note carries a "Last checked" date and "Give to the trusted person after" or "Keep private".
- Design stance: security first, modelled on Signal; our server never reads it; content in its own encrypted store; handover requires request, wait (default 30 days), and a Deny the owner can use. Rename only the display name (id `fd-gone` kept). Passwords: point to a real password manager with emergency access.
- Wording rule: no After Life content in logs, export, sync, AI or on the wall. Legal points go to the owner's end consultation.

### 4.13 Nightaroo and tales
`docs/nightaroo-in-zimpost.md` (named in HANDOFF, not read here). Paused by the owner (memory `nightaroo-builds-paused`); not part of this design pass.

## 5. Audit findings still open, ranked

Ranking: audit 2026-12-17 "Top ten fixes" (most recent), with 2026-12-16 findings added where still unfixed. Status is as of `origin/main` PR 172 unless stated.

| Rank | Finding | Source | Status |
|---|---|---|---|
| 1 | Six sentences say data "stays on this phone" when places, tickers and the private calendar link go to our server (`site/strings/en.json:85,89,115`; `presets.js:55`; `widgets/weather.js:223`; `settings-calendars.js:77`). Trust C16 scored 4 | AUDIT-2026-12-17 worst five 1 | Open, held as ZP-PRIVACY-LINES; wording from Omer Hanegbi or Omri Siri |
| 2 | A new person gets a half-dead app: no key means weather, news and stocks fail after "All set", nothing explains an app key, a failed city does not name its cause | same, finding 2 | Open: ZP-FIRSTRUN; how to get a key is an owner decision (ZP-KEY) |
| 3 | Pages jump: More 0.517 at 375 px, about 0.19 on four wide screens, 0.237 on wide More (limit 0.1) | same, finding 3; 2026-12-16 F1 F2 | Fixed for 6 screens by ZP-STEADY (PR 170); re-measure with 6 median runs is still advised (not re-run here) |
| 4 | Interchangeable look: twelve equal tiles, ten-point C12 score 4 of 10, calendar uses a third of a wide screen | same, finding 4; F3 | Partly: TODAY-B, TILES-INFO shipped; grid rework is the later slice; 85 target open |
| 5 | Quick add damages a repeating task ("Gym every Monday 7pm" becomes "Gym every") | same, finding 5 | Open: ZP-QUICKADD-2 |
| 6 | Calendar: moon drawn in reverse in light mode (full moon black disc), round add button covers day 27, heavy moons, 1440 px two thirds empty | audit 12-17 design; F4 F7 | Moon icons redrawn in ZP-TODAY-B (Today, calendar badge); full calendar pass open: ZP-CAL-WIDE |
| 7 | Tools (More): seven open forms, five input shapes, "Pick one below" while the picker is above | audit 12-17 | Open: ZP-MORE (RD7) |
| 8 | One voice: "Home" and "Today"; "2:14 AM" and "02:14"; dates as 2026-12-18; "Due:" toast covers the tab bar at 375 px (`css/lists.css:47`, the Postmark bar sits in the same place) | audit 12-17 heuristic 4; PLAN open note | Open: ZP-ONEVOICE; toast fix wanted before RD1 |
| 9 | Targets: 22 to 24 px checkboxes (74 across screens), time links 16 to 18 px high, 26 px all-day button; `test_targets.py` exempts all inline controls | F5; audit C2 | Open, narrow the exemption; part of ZP-UI8 idea |
| 10 | Settings repeats every section under the overview (4,942 px); row actions wrap | F6; audit 12-17 | Open: one section per screen |
| 11 | Native select and date inputs unstyled; header "Settings" control inconsistent; Bin empty state without a next step | F9 F10 F11 | Open, P2 and P3 |
| 12 | Deep links `#/calendar/2026-12-25`, `#/lists/todo`, `#/settings/appkey` and any wrong address show Today silently | audit 12-17 UX | Open: RD1 handles unknown addresses |
| 13 | Not measured: axe-core, Lighthouse, WebPageTest, real iPhone, VoiceOver, live network log | audit limits | Open: ZP-MEASURE-2, needs the owner's install yes and a phone |
| 14 | Translations: 1 of 7 core languages; only Home, News and Checkup use the string table | audit C8 | Open: ZP-I18N2 |

Score sheet reference (2026-12-17): C1 speed 5, C2 accessibility 7, C3 headers 8, C4 privacy 6, C5 updates 7, C6 layout 375 px 6, C7 completeness 5, C8 translations 3, C9 tests 8, C10 blockers 2, C11 UX flow 5, C12 visual design 4, C13 code 7, C14 security in depth 5, C15 engagement 5, C16 trust 4. The 2026-12-16 scores (14 of 20) used a gentler ruler; the audit states the app did not get worse, the ruler got stricter.

## 6. Skills and knowledge learned

**Measurement and tooling**
- Layout shift is the reliable number; timing is noisy; CLS limit 0.1 good, over 0.25 poor, three Google pages agree but are not independent (`AUDIT-2026-12-17.md`).
- Harness: headless Chrome over CDP via the repo's `scripts/browser/harness.py`; `wait_for` returned quietly on timeouts (assert its result; fixed in ZP-STEADY); local static server returns 501 on `/api/*` so those console errors are a setup artifact.
- Tab-walk drivers must open `<details>` first or controls in closed disclosures count as unreached (repo guard `test_a11y.py` is the authority).
- "Under 44 px" counts the input box: a checkbox 22 by 44 px fails by 2; a `::after` pad can give a 44 px hit area legitimately.
- Mock layout lesson (Postmark): its entrance made 375 px 13 px too wide until the page area was clipped; it sits where the date was, never over words.

**Design patterns that earned their place** (3 or more sources each in `docs/design-leaders-zimpost.md` section 3)
- Undo after remove (Gmail, Material snackbar, NN/g, WCAG 2.2.1): short but long enough to use, longer while touched.
- Every swipe needs a visible button (WCAG 2.5.7, NN/g hidden gestures).
- Bottom tabs of at most five with labels, rail on wide screens (Material 3, Apple, NN/g).
- Pull to refresh: REJECTED.
- ESTIMATED (one study): skeletons for whole-page loads only; empty states that say what goes here and offer one button; visible search where people search a lot; settings grouped with current value on the row.
- Disclosure at most 2 levels (NN/g); body 17 px (Apple, GOV.UK); targets 44 px (Apple, WCAG 2.5.5 AAA).

**Accessibility**: `test_a11y.py` covers names, labels, headings, landmarks, contrast, Tab, focus ring, live regions, 320 px reflow and reduced motion on 9 screens, 375 and 1440, light and dark, ltr and rtl. 0 contrast failures in 36 combinations (2026-12-16). Hebrew right-to-left tested on D mocks. Not yet run: screen reader, axe-core, Lighthouse.

**Pitfalls found**
- A guard exempting a whole class of controls can hide real failures (inline links under 44 px).
- Copy that contradicts the data note destroys trust faster than any visual fault (finding 1).
- Emoji icons render at different sizes per platform (moon).
- A first-run choice with no visible effect teaches people their choice does not matter.
- Mixing libraries makes a page that looks like several products; mixing looks (Settings list, More forms, News serif) does the same.
- Mock-up numbers compare fairly only on like-for-like content (the before Home held 12 expanded cards, the D mock 6).
- Weekly design videos are single sources: lessons from them are ESTIMATED.

**Leaders reference** (`reports/design-leaders-2026-12-10.md`, 11 leaders): GOV.UK, Things 3, Todoist, Apple Reminders, Fantastical, Google Calendar, The Guardian, Robinhood, CARROT Weather, Duolingo, Headspace. Never taken from any: streaks, endless feeds, autoplay, ads, tracking, red for falling stock, confetti, sarcasm, paywalls, notification nagging, any logo, artwork, icon set, text or font file. LEFT OUT (no 3 sources): a leader for home-screen widgets, settings screens, "one primary action", "today summary sentence".

## 7. Plan: ordered slices

Status key: SHIPPED with PR number, OPEN, HELD (owner or legal), NOT STARTED. Models follow the global table (Sonnet medium to build, Opus high for design review of crypto and security). PR numbers below are from `docs/PLAN-DONE.md`, `docs/HANDOFF.md` and `design-large-update.md`; where none is written the status is as stated in the source, not re-verified.

### 7.1 Shipped (design-relevant)
| Id | Done when | Status |
|---|---|---|
| ZP-UI1 to UI7, UI4b | Look D tokens, shell and tabs, cards and Today, Calendar and Lists, News, first run, Settings and Bin; contrast guard green both modes | SHIPPED 2026-12-11 and 12-12 (PR numbers in `PLAN-DONE.md`, not read here) |
| ZP-A11Y1 | Names, labels, headings, landmarks, contrast, focus, 320 px, reduced motion; Hebrew | SHIPPED 2026-12-12 |
| ZP-CAL1, CAL2, CAL4 | Grid first, add form with Title first, Today shows next event | SHIPPED |
| ZP-M1 to M5, C12b, FLAKE1, C13, T16, UI7 re-measure | Measuring and hygiene | SHIPPED PRs 147 to 152 |
| ZP-E1, E5, E6, E7 cards | Sports, habits, people, meals | SHIPPED PRs 153, 154, 155, 159 |
| ZP-SEARCH1 | App search `#/search` | SHIPPED PR 163 |
| ZP-TODAY-B | Today as Now, Next, Later plus tiles, drawn icons and moons | SHIPPED 2026-12-16 |
| ZP-QUICKADD-1 | Quick add bar on Today | SHIPPED PR 165 |
| ZP-TILES-INFO | No tile shows only a label; at most one "nothing yet" line | SHIPPED PR 167 |
| ZP-NEWS-IMG (with ZP-N5) | Credited photo or own map per story, 0 outside requests | SHIPPED PR 168 |
| ZP-REDESIGN plan and mock-ups | Three directions plus family screen, clickable | SHIPPED (docs) PR 169 |
| ZP-STEADY | Layout shift 0.1 or less on 6 screens, test in CI | SHIPPED PR 170 |
| ZP-DONE-FEEL | Postmark stamp and Undo; failed save keeps the task open | SHIPPED PR 171 |
| ZP-SKYLINE | Sunrise to sunset line with now, moon at night | SHIPPED PR 172 |

### 7.2 Next, in order (PLAN build order of 2026-12-17 and `redesign-2026-12.md` section 10)
History: the only order is `docs/MASTER-PLAN.md` part C.
| Order | Id | Done when | Status |
|---|---|---|---|
| 0 | ZP-DESIGN2 (Today page via design loop) | Timeline direction shipped after two small fixes (one time format, full-height side menu); card-grid rework a later slice; 85 target stays open | OPEN: PR 173 per shared plan, not verified |
| 1 | ZP-BAR1 One bar place | Every bar in one place above the tab bar at 375 and 1440; two at once show only the higher (Not saved, Save failed, Postmark, Update, Due); quiz shows none; floating ink card (browser test). Takes in or replaces `fix/zp-due-toast` 97a1840 | MERGED (main 11f302d) |
| 2 | ZP-RD1 Pages and the way home | At 375, 820, 1180 and 1440 px every card opens; Home returns to the same place; unknown address says so; `docs/DESIGN.md` written | MERGED (main 6aa71d4) |
| 3 | ZP-RD2 New Home frame | Top band, one box, Today, wide grid, new bar; no empty side at 1440; saved layout opens unchanged (test). ZP-QUICKADD-2 shipped on its own (2026-12-23) | NOT STARTED; direction A, shipped timeline Today inside it |
| 4 | ZP-RD3 Card sizes | Every card has S, M, L; no text cut at 375 | NOT STARTED |
| 5 | ZP-RD4 Edit mode | One Edit button; all by thumb and keyboard; undo works; data unchanged (test) | NOT STARTED |
| 6 | ZP-FIRSTRUN | With no key the last step lists what is ready and what needs a key; Today shows picked cards only; failed city says why; "hold a card" line true or gone; layouts unchanged (test) | OPEN, goes after RD4 |
| 7 | ZP-QUICKADD-2 | Title never damaged; "on the 1st", "in 3 days", "next week" set a date or stay whole; form shows what it read | OPEN, goes with RD2 |
| 8 | ZP-RD5 Picture-led News | Pick A: big lead, then rows. Every story has photo, map or tile with credit; nothing jumps while loading | NOT STARTED |
| 9 | ZP-RD6 News on Home | Lead plus three; no extra download for the same picture | NOT STARTED |
| 10 | ZP-RD7 Settings and More | Settings under two screens at 375; `#/more` works (takes in ZP-MORE) | NOT STARTED |
| 11 | ZP-RD8 iPad | Home, News, Calendar both ways up at 768, 820, 1024, 1180 (takes in ZP-CAL-WIDE); Calendar pick A: Schedule first on the phone, week grid with mini month wide | NOT STARTED |
| 12 | ZP-RD9 Family screen v1 | FAM1 to FAM5; runs a full day on the owner's iPad | NOT STARTED, needs iPad model (Q1) |
| 13 | ZP-RD10 Family page | Useful for one person; says plainly who sees what | NOT STARTED |
| 14 | Re-score 19 angles; then Today's stamp, Where is this?, A year ago (IDEAS 2, 4, 5); ZP-I18N2 (7 languages) | | OPEN |
| 15 | ZP-ONEVOICE, ZP-MEASURE-2 | One date style and clock; axe-core, Lighthouse, network log, iPhone | OPEN, MEASURE-2 needs owner |
| 16 | ZP-RD11 onward: FAM6 to FAM22 with PLAN slices 16 to 19 | Each part passes independent security review and the owner's written yes (D-S11) | NOT STARTED, gated |

Direction A is chosen, so the order above stands. Picks and the canvas link: `docs/redesign-canvas-2026-12-18.md`.

### 7.3 Feature slice families (design docs hold full done-lines)
- Rich news ZP-N1 to N11: N1, N2 shipped (country map); N5 done via NEWS-IMG; N3 Listen button, N4 place context, N6 threads, N7 counts, N8 compare, N9 foreign sources, N10 reader view, N11 war situation map are not started (`PLAN.md`).
- Gmail and Outlook Connect (13b, 13c): iOS sign-in spike only (PR 30); Connect, add event and sign-out unbuilt.
- Family ZP-FAM1 to FAM22 (`family-command-centre-design.md` section 8).
- After Life ZP-AL1 to AL14 (`after-life-design.md` section 6): AL1 rename first, AL2 encrypted store before any new section; AL10 handover needs slices 16 and 18.
- Sharing D1 (QR copy), D1b, D2, D3, D4 (`sharing-design.md` section 15); D1 never self-merged.
- Sports: lines panel behind the legal answer (`sports-design.md`).
- Nightaroo NR-2 to NR-17: paused.

## 8. Open owner decisions

1. **Which direction for Home: A Dashboard (recommended), B Front page or C Family board.** Blocks RD2 onward (`redesign-2026-12.md` section 12).
2. **Ship ZP-DESIGN2 timeline now (PR 173)?** Owner decided 2026-12-18 to ship after two small fixes; confirm PR state. The relation of that timeline to the Home dashboard in RD2 is not stated in any source (see C3).
3. **Publisher news pictures:** keep OFF, or ask Omer Hanegbi or Omri Siri. Last answer "No, not yet".
4. **Which iPad is the family screen** (Settings, General, About, Model Name); an old one limits what can run (Q1). Also family Q3, Q4, Q5, Q7, Q8.
5. **Icon chips** (keep D's 32 px chips or C's small square), **Undo bar** on the opposite ground or card surface, **search scope** (whole app now or later): marked Owner in `design-large-update.md` 9.6. Search shipped (PR 163) and chips and Undo bar shipped as proposed; confirm they are accepted.
6. **ZP-PRIVACY-LINES:** the replacement wording for six "stays on this phone" lines (Omer Hanegbi or Omri Siri). Held.
7. **ZP-KEY:** how a person gets an app key; per-device keys.
8. **ZP-SCOPE:** the version 1 list (C7 completeness 5, ESTIMATED 27 percent of 102 slice ids).
9. **ZP-MEASURE-2:** yes to installing Lighthouse and axe-core; a phone session for iPhone, VoiceOver, update check.
10. **Self-hosted web font:** open since `design-large-update.md` section 8; system font stays unless the owner picks one.
11. **Write `docs/DESIGN.md`:** the one-page agent brief (memory rule 2026-12-17). Proposed content: sections 2 and 3 of this master. Owner may say no.
12. **After Life:** AL-Q1 to AL-Q8 (handover, wait 30 days, passwords, unlock, server copy, kit, per-person folders, start with rename). **Sports:** which sports first; ESPN personal-use route; legal question on betting lines. **Sharing:** D-S1 to D-S11 (D-S10 has no default). **Phone Checkup:** battery wording review.
13. **Branch cleanup:** old branches (`draft/e1-sports`, `e5-habits`, `e6-people`, `e7-meals`, `draft/d0-sharing-design`, `docs/zp-d0-fix`, `draft/phone-checkup-design`) hold nothing of value per the audit; deletion needs the owner's approval. This master recommends keeping them until the owner signs a list.
14. **Old merged-session cleanup:** the coordinator asked to show a list before old sessions are removed; none is touched by this file.

### Conflicts (newest preferred)

- **C1 Which look is current.** `design-large-update.md` sections 4 and 5 propose looks A, B, C, with C chosen then D (2026-12-11). The 2026-12-16 mock-ups and `redesign-2026-12.md` also use letters A, B, C for different things (Today variants; Home directions). Preferred: look D tokens (live `tokens.css`) for visual language; "A, B, C" in later docs name layouts only. Always write "look D" and "Home direction A" in full.
- **C2 Today variant B versus Home direction A.** HANDOFF says Today was built as mock-up B (shipped). `redesign-2026-12.md` recommends Dashboard A for Home and keeps Now, Next, Later. They fit together (Today becomes the top part of Home), but no source says so for the ZP-DESIGN2 timeline.
- **C3 ZP-DESIGN2 timeline (direction B in the shared plan) versus ZP-TODAY-B.** The shared plan names the timeline "direction B" of its own three; the Today mock-ups named B "Focused". Treated as separate lettering; unresolved whether PR 173 replaces or extends the shipped Today.
- **C4 Today versus Home naming.** Audit: Settings says "Home", the tab says "Today". Redesign: rename the first page "Home" everywhere, Today stays the Now, Next, Later part. Preferred: the redesign (newest); until RD1 ships, the mismatch stays open.
- **C5 Tabs.** Look D: five tabs Today, News, Calendar, Lists, More. Redesign: "More" leaves the bar, Family joins it. Preferred: redesign when RD7 ships.
- **C6 Checklist brand clash.** `/Users/zim/Claude Code/docs/DESIGN-CHECKLIST.md` is the Almanac's and says the dark retro cartographic look wins; for Zimpost the cream and ink logo palette wins. Method parts apply, brand parts do not. The audit of 2026-12-16 already used it by path.
- **C7 News ending line.** Shipped "That is today's news" (D look); redesign "That is the news for now". Preferred: redesign, change at RD5.
- **C8 News typeface.** `news-design.md` 8.2 says headlines in `ui-serif` 17 px; look D says one system font with 22 px lead. Audit 12-17: News has its own serif and boxes (a fault). Preferred: decide in RD5; ESTIMATED that one voice wins.
- **C9 Floating add button.** Google Calendar has one; look D keeps the add action in place; ZP-CAL1 shipped a round add button that covers day 27 (audit). Preferred: audit fix, pad the grid or move the button.
- **C10 Calendar chips and layers.** 2026-12-16 audit: move layer chips to a drawer; ZP-CAL1 folded options into one panel. Treated as the same fix, shipped state not re-checked.
- **C11 Audit scores.** 2026-12-16 total 14 of 20 versus 2026-12-17 overall 5.4 of 10. Different rulers; the 12-17 sheet is newer and stricter and is preferred.
- **C12 Moons.** 2026-12-16 F7: emoji moons. 2026-12-17: drawn moon reversed in light mode. HANDOFF says drawn moons shipped in ZP-TODAY-B. Calendar cells not rechecked.
- **C13 PLAN drift.** Local `PLAN.md` is 6 commits behind and still lists TILES-INFO and NEWS-IMG as open; `origin/main` lists them shipped. This master follows `origin/main`.
- **C14 Pull to refresh.** Rejected in look D; the 2026-12-17 mock-ups do not add it. No conflict, noted so nobody reintroduces it.
- **C15 Publisher news pictures.** Redesign says "no, not yet"; BBC and CNN style layouts shown in mock-ups use drawings. Preferred: OFF until counsel.

## 9. Source index

Every file merged here stays in place. Paths are relative to `/Users/zim/Claude Code/MyDay` unless absolute.

**Zimpost design documents (all read as stated in the head of this file)**
- `docs/DESIGN-AUDIT-2026-12-16.md` (read in full)
- `docs/design-leaders-zimpost.md` (read in full)
- `docs/design-large-update.md` (sections 1 to 4, 5 heading, 7 to 9 read; mock tables not copied)
- `docs/family-command-centre-design.md` (sections 0 and 10 read; others by heading)
- `docs/calendar-design.md` (sections 0, 7, 8 read; others by heading)
- `docs/news-design.md` (sections 0 and 8 read; others by heading)
- `docs/sports-design.md` (read in full)
- `docs/sharing-design.md` (opening, 1, 14, 15 read; others by heading)
- `docs/phone-checkup-design.md` (read, sections in 4.11)
- `docs/after-life-design.md` (opening, 3.1, 5, 6, 9 read)
- `docs/design/mock/` (listed only: `build.py`, `build_d.py`, `tokens-a..d.css`, `look-a..d.css`, `measure.js`, `measure-mocks.json`, pages `a/ b/ c/ d/`, `img/`; no markdown file in the folder)
- `docs/AUDIT-2026-12-17.md` (read in full)
- `docs/PLAN.md` (design parts, by grep and ranges) and `docs/HANDOFF.md` (read in full), both also at `origin/main`
- `origin/main:docs/redesign-2026-12.md` (read in full), `origin/main:docs/mockups/zp-redesign-2026-12-17/README.md`, `docs/mockups/zp-today-2026-12-16/README.md`
- `origin/main:docs/IDEAS.md` and `origin/main:docs/PLAN-DONE.md` (diff against local read)
- Referenced, not read: `docs/nightaroo-in-zimpost.md`, `docs/stocks-free-data.md`, `docs/sports-source.md`, `docs/what-leaves-your-phone.md`, `docs/MEASURE-2026-12-14.md`, `docs/PLAN-FABLE-2026-12-14.md`, `docs/PLAN-DONE.md` (local), `docs/audit-shots/`, `docs/proof/`
- `site/css/tokens.css` (first 80 lines read, local `main`)

**Shared files in `/Users/zim/Claude Code/`**
- `reports/design-upgrade-plan-2026-12-18.md` (general method, Zimpost brief, section 6 owner decisions read)
- `reports/design-leaders-2026-12-10.md` (sections 3, 4 and part 2 header read)
- `reports/ui-libraries-lessons-2026-12-17.md` (read in full)
- `docs/DESIGN-CHECKLIST.md` (read in full; Almanac file, see C6)

**Memory notes** in `/Users/zim/.claude/projects/-Users-zim-Claude-Code/memory/`: `design-model-best-designed-sites.md`, `design-loop-fresh-critic.md`, `design-brief-and-choiceful-libraries.md`.

**Not merged (outside design):** `docs/ops.md`, `docs/launch-checklist.md`, `docs/update-delivery.md`, `docs/private-layers.md`, competitor and research notes, per-slice `MEASURE-*.md` files.
