# Zimpost: master plan and the only build order (2026-12-27)

This file holds the one order. No other file orders work: `docs/PLAN.md` keeps goals, decisions and data design, `docs/BACKLOG.md` keeps every open item that is not scheduled, `docs/IDEAS.md` keeps the owner's requests as they were said.
Status: written on the owner's order of 2026-12-26 (relayed). The owner approved this order on 2026-12-27 (relayed). It replaces the approved order of 2026-12-23.
Parts A to I are new. Sections 1 to 11 below them come from the plan the owner approved on 2026-12-23; their numbers are unchanged, and what moved is named in place.

## A. The verdict: CHANGE

Keep building, but change what comes first: finish one calm, reliable product before any new section.

**Why build on.** One daily picture, no account, no advertisements, works offline, data stays on the phone. No competitor in `docs/COMPETITORS.md` and `docs/COMPETITORS-2.md` offers all of these together (ESTIMATED: no new market search was made for this plan).

**Why change.** The app has many sections and only one of them, Today, is moving to the approved design. The start code has 15 bytes free of 198,000, so no new feature fits. The tests can block a good change for the wrong reason. A real iPhone, a screen reader and 200 percent text are not proven.

**Where others are stronger, said plainly.**
- Apple Calendar, Reminders and Notes: built into the phone, reminders with the app closed, sharing, transcription. A web app cannot match this depth.
- Google Calendar: reliable sync, sharing, and editing events everywhere. Zimpost shows outside calendars and cannot change them yet.
- Cozi and TimeTree: live family sharing today. Zimpost has only a design.
- Tiimo and Structured: a visual day that is already polished on real phones.
- Google News: far more sources, faster, with pictures that Zimpost may not show.

**Do not build (my recommendation; the owner has not confirmed these).** A bank connection (settled: "Import a file (Recommended)"). Home cameras and home device control; they were asked for on 2026-12-23, so 16b still gets its written verdict. A feed that never ends or ranks by behaviour. Streaks or activity rings. A separate comedy app (comedy notes grow inside Notes). Publisher pictures or team logos without a written answer. Any second design style.

**Use check.** After TEST-1, report on how many of 7 days the owner opened the app by choice. Under 5 days, propose fixes to Today. It is a measurement and does not stop stage 4 (the owner chose to keep building, 2026-12-27). "6 mornings of 7" in section 8 stays the target.

## B. Owner decisions this plan follows

Relayed means that the CEO chat passed the answer on. Short form answers are quoted; the rest is my reading.

| Date | Words | How it is used here |
|---|---|---|
| 2026-12-26, relayed | "One design system first" | DS-1 on Today, then every screen, before new sections |
| 2026-12-26, relayed | "Yes to all 14 (Recommended)" | The 14 changes in `docs/DESIGN.md` are settled |
| 2026-12-26, relayed | "make the zimpost calendar in the taste or style of google calendar" | Calendar screens only (CAL-G) |
| 2026-12-26, relayed | "Top screen (Recommended)" | HEAD-1, then the flat ring, come before the rest of Today |
| 2026-12-26, relayed | "Park it (Recommended)" | Circle scoring and the 3D ring wait |
| 2026-12-26, relayed, later the same day | "Design first (Recommended)" | The 3D trial comes after design work; its exact start is open (section G, 2) |
| 2026-12-26, relayed | "Import a file (Recommended)" | Budget reads a file; no bank connection |
| 2026-12-26, relayed | "Recovery code (Recommended)" | Private calendar recovery |
| 2026-12-27, relayed | Order approved; calendar modelled on the best calendar apps, mainly Google Calendar | Parts C and D; CAL-G |
| 2026-12-27, relayed | "After the backup (Recommended)" | RING-2 stays after MP-7 |
| 2026-12-27, relayed | "Yes, build (Recommended)" | MP-7 is built; the merge still needs the security review and a written yes |
| 2026-12-27, relayed | "No, keep building" | Stage 4 does not wait for one week of use |
| 2026-12-27, relayed | Four additions: bank statement upload with a spending and earnings breakdown; voice or typed input for notes; phone photos as background, a featured photo perhaps later; comedy notes with parts of a comedy app | MP-13, MP-5, MP-6 |
| 2026-12-23, form | Town-only weather, reminders with limits, sign-in stays | MP-4, MP-12, MP-8b, MP-8c unchanged |

My reading of the interview of 2026-12-25: backup comes before new features, calendar editing comes later, and Claude tests alone until the product is ready for 3 to 5 real people. RAIN-1 and LAYER-1 come before the backup although they are new: they are the owner's own requests and store no new kind of data (my proposal, part of section G, 1). The owner also chose to build the whole plan, so no week of use blocks a later slice.

## C. The one order

One slice at a time, top to bottom. An id from an older plan keeps its meaning.

| No. | Slice | What the owner notices | Older ids it carries |
|---|---|---|---|
| | **Stage 1: unblock, then the first screen** | | |
| 0 | DS-1A Today, first half | Plans on one sheet with a tick (done: PR 213 merged and live 2026-12-27; iPhone check open) | HR-3 in part |
| 1 | OPS-2 Maintenance item | Nothing | private notes |
| 2 | ENG-1 Room in the start code | Opens as fast or faster | budget debt |
| 3 | ENG-2 Tests with their own clock | Nothing; work is no longer blocked at night | test debt |
| 4 | HEAD-1 Header and taps | Logo home everywhere, clear icons, the date opens the calendar | IDEAS 1, HR-4 menu |
| 5 | ENG-3 Faster checks | Changes arrive sooner | CI debt |
| 6 | RING-1 Calendar colours on the flat ring | Each mark has the colour of its calendar | IDEAS 3 |
| 7 | DS-1B Today, second half | Tiles, sky card, buttons that sink | IDEAS 2, HR-3 rest |
| 8 | RAIN-1 Rain cloud | Rain you can see beside the temperature | IDEAS 5 |
| 9 | ENG-4 Tests that fail without a reason | Nothing; fewer false alarms | ZP-FLAKE1 leftovers |
| | **Stage 2: one design on every screen (DS-2)** | | |
| 10 | CAL-G Calendar screens | Month, week and day in the taste of Google Calendar | DS-2, ZP-CAL-WIDE, CAL1, CAL3, CAL4 looks |
| 11 | LAYER-1 Calendar layers | Switch any calendar on or off in one tap | IDEAS 7 |
| 12 | DS-2A Lists | Lists look like Today | DS-2 |
| 13 | DS-2B News | News looks like Today, with allowed pictures | DS-2, IDEAS 9 look |
| 14 | DS-2C Stocks, Sports, Tools | One price line, team colours, tidy tools | DS-2, IDEAS 10 |
| 15 | DS-2D More, Settings, card pages | The last screens match | DS-2 |
| | **Stage 3: safe, true, ready for people** | | |
| 16 | MP-4 A true first day | A useful page without a key | ZP-FIRSTRUN, ZP-KEY |
| 17 | MP-7 Nothing gets lost | A backup only you can open | IDEAS backup, PLAN 9.4 |
| 18 | FRESH-1 Fresh data | News, weather and stocks say how old they are, and renew | IDEAS 8 |
| 19 | RING-2 The 3D ring trial | Three pictures of a real-looking ring to choose from | IDEAS 4 |
| 20 | RING-3 Ring extras | Places in colours, temperature and time around it, switches | HR-2b, IDEAS 4 |
| 21 | TEST-1 Real use | One week of your own use, then 3 to 5 people | HR-0, HR-5, stop after MP-4 |
| | **Stage 4: new things (section E)** | Approved with the order, 2026-12-27 | |

## D. The slices, ready to build

Tool status comes from the tool belt on 2026-12-27: TRUSTED (caught planted faults), READY (works here), CANDIDATE (not tried), GAP (nothing fits). "Built in" means a part of the browser or of GitHub, or a test in this repository, with no belt entry of its own. No slice depends on a CANDIDATE alone.
Every slice also has: `python3 scripts/check.py` green, both CI jobs green, a `checker` who did not build it (READY), and the live site checked after deploy.
Every slice reports its start code growth and stays under 1,500 bytes unless its own block says otherwise or it first frees room.
"Screen proof" means headless Chrome over CDP (READY) at 375 px and 1440 px, light and dark, with no sideways scroll.

### 0. DS-1A Today, first half (DONE 2026-12-27: PR 213, `2ac14bc`; the owner's iPhone check is open)
- **Goal:** merge the built work without hiding why its one CI run failed.
- **Tools:** headless Chrome over CDP READY; `checker` READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** the late-evening layout fix is in (the two Next items stay above the tab bar; measured 721 against a limit of 713 before the fix); CI is green; merged and live. The fixed-clock test case at 23:40 moves to ENG-2.
- **Proof (375 px):** Today at 375 px on the live site.
- **Note:** a rerun at another hour alone would turn green and hide the fault. That is not enough.

### 1. OPS-2 Maintenance item
- **Goal:** close one maintenance item; the details are in the owner's private notes.
- **Tools:** `/security-review` READY; `checker` READY.
- **Model, effort:** Sonnet, medium; an independent second reader.
- **Done when:** the private note is answered point by point, a test guards the result, and every existing test passes unchanged.
- **Proof (375 px):** one page of each family at 375 px on the live site, console clean.

### 2. ENG-1 Room in the start code
- **Goal:** free at least 12,000 bytes of start code without raising the limit (ESTIMATED reachable).
- **Tools:** `scripts/check_budget.py`, built in; `web-perf` and Lighthouse READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** the budget guard shows 186,000 or less of 198,000; the limit is unchanged; each part that moved behind `import()` opens on the first tap, also offline after one visit. Look first at `quickadd.js` (10,160), `secrets.js` (8,625), `stocks-data.js` (8,208), `skyline-calc.js` (5,504) and `fmt-tap.js` (5,884); measure before choosing.
- **Proof (375 px):** quick add, Stocks and unit taps at 375 px, online and offline; start time before and after, five runs each.
- **Note:** the style sheet is not urgent. It measures 142,147 of 158,000 since comments are dropped. From now on each design slice removes the old rules it replaces.

### 3. ENG-2 Tests with their own clock
- **Goal:** no browser test depends on the hour at which it runs.
- **Tools:** headless Chrome over CDP READY; the fixed clock in `test_rtl.py` is the pattern (built in).
- **Model, effort:** Sonnet, medium.
- **Done when:** `harness.py` sets one fixed clock for every test; the 28 files that read the real clock are changed or listed with a reason; a guard refuses a new unpinned clock; the full suite passes at 00:10, 12:00 and 23:50; `test_today.py` gets a second case at 23:40 that checks both Next items are above the tab bar. The same slice adds `docs/BACKLOG.md` to the byte limits in `check.py` and to the ids that `scripts/measure/plan_share.py` counts.
- **Proof (375 px):** Today at 375 px at the three times. Every difference is a wanted one, or becomes a listed fault.

### 4. HEAD-1 Header and taps
- **Goal:** the same top on every page, and each thing you see leads where you expect.
- **Tools:** three directions plus a fresh critic READY; `docs/DESIGN.md`; axe-core with `target-size` READY; our own small drawn icons. Lucide (CANDIDATE) is not used.
- **Model, effort:** Sonnet, medium.
- **Done when:** the logo goes home from every page; search and settings are icons with names for a screen reader; the Today tab shows the date; the date opens Calendar and the weather icon opens Weather; every target is at least 44 px; start code grows by less than 2,000 bytes; the owner has checked Today once on the iPhone Home Screen, with VoiceOver and 200 percent text, and each result is written down.
- **Proof (375 px):** every route at 375 px, also in Hebrew and with large text.

### 5. ENG-3 Faster checks
- **Goal:** the `browser` job takes 10 minutes or less instead of about 26.
- **Tools:** actionlint and zizmor TRUSTED; GitHub Actions matrix, built in.
- **Model, effort:** Sonnet, medium.
- **Done when:** the tests run in 3 or 4 parallel parts balanced by measured time (Ring 5:02, Steady 2:59, Dayline 2:33, Settings 2:18 are the longest); every test stays its own step; a last job still named `browser` fails when any part fails or is skipped, because `main` requires that name; a guard proves that every test file is in exactly one part. Confirm the free minutes for a public repository before the first run.
- **Proof:** one run with a fault planted on purpose is red, one clean run is green. The tests inside keep their 375 px checks.

### 6. RING-1 Calendar colours on the flat ring
- **Goal:** the marks around the circle carry the colour of their calendar.
- **Tools:** `dataviz` colour check READY; headless Chrome over CDP READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** colour matches the calendar everywhere, and a word or shape says the same; overlaps stay readable; the overlap bars match the approved picture; the ring still appears on a slow load or says why not; the moon never covers the sun; a decision is written on hold-to-add.
- **Proof (375 px):** no plans, 3, 12 and overlapping plans, plus one over midnight, light and dark.

### 7. DS-1B Today, second half
- **Goal:** the approved page is complete on Today: tiles, sky card, small count, sinking buttons.
- **Tools:** strict critic with scored examples READY; Apple-principles audit READY; `frontend-design` skill CANDIDATE, for a second opinion only.
- **Model, effort:** Sonnet, medium.
- **Done when:** changes 1 to 9 of `docs/DESIGN.md` are on Today; exactly one item on the first screen uses the largest type size; no fact is cut off at 375 px; an overnight plan stands under the right part of the day; old styles are removed; a fresh critic passes it.
- **Proof (375 px):** morning, evening, empty and full day at 375 px beside the approved picture.

### 8. RAIN-1 Rain cloud
- **Goal:** rain is seen, not read: the word in a cloud, drops on the temperature.
- **Why before the backup:** it stores nothing.
- **Tools:** plain CSS and SVG, built in; webstatus.dev check READY; transitions.dev CANDIDATE, for reading only.
- **Model, effort:** Sonnet, medium.
- **Done when:** it shows only when the forecast says rain; it stands still when the phone asks for less motion; the number stays readable; less than 1,500 bytes of start code.
- **Proof (375 px):** rain, no rain, old data and less motion.

### 9. ENG-4 Tests that fail without a reason
- **Goal:** find the cause of the single failures in `test_dayline`, `test_ring` (wide font), `test_font`, `test_targets` and `test_a11y`.
- **Tools:** the debugging method of the belt READY; headless Chrome over CDP READY.
- **Model, effort:** Opus, high (unknown cause).
- **Done when:** each failure is reproduced and explained, or 20 runs in a row pass after ENG-2 and that is recorded as "not reproduced"; no blind retry and no longer wait is added.
- **Proof:** the 20-run log; 375 px remains the first size in each of these tests.

### 10. CAL-G Calendar screens
- **Goal:** month, week and day with the best of the leading calendar apps, Google Calendar as the main model, inside our own colours.
- **Tools:** study of several leading calendar apps first (`docs/design-leaders-zimpost.md`); three directions plus a fresh critic READY; `Intl` READY; the belt time zone method READY.
- **Model, effort:** Opus, high for the page design; Sonnet, medium for the build.
- **Done when:** the owner approves one page on phone pictures; changes 10 to 14 of `docs/DESIGN.md` are in; no plan name is cut at 375 px in month or week; an event of three days or more shows on every day.
- **Proof (375 px):** month, week and day at 375 px with 0, 5 and 40 plans, and in Hebrew.
- **Limit:** Google's taste, not its logo, icons or fonts. Editing events stays in MP-8b.

### 11. LAYER-1 Calendar layers
- **Goal:** one row of chips switches calendars, holidays, moon and habits on and off.
- **Why before the backup:** it stores only on and off choices, no new kind of personal data.
- **Tools:** the layer chip of `docs/DESIGN.md`, built in; axe-core READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** the choice survives an update and an export; hidden is never deleted; the ring and the calendar follow the same choice; private layers keep `docs/private-layers.md`.
- **Proof (375 px):** all off, one on, all on; reload; old saved data.

### 12. DS-2A Lists
- **Goal:** tasks, shopping and notes use the plan rows and ticks of Today.
- **Tools:** strict critic READY; axe-core READY; GOV.UK form patterns READY for reading.
- **Model, effort:** Sonnet, medium.
- **Done when:** one main thing leads, empty lists say what to do, undo works, old styles are gone.
- **Proof (375 px):** empty, 5 and 100 rows, long words, Hebrew.

### 13. DS-2B News
- **Goal:** the news list and reader in the same design, with a picture on each story where the licence allows.
- **Tools:** strict critic READY; WebP through headless Chrome READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** each story has an allowed photo with its credit, or our own drawn picture; publisher pictures stay off (section G, 4); the "Needs attention" card says what to do; the list ends.
- **Proof (375 px):** 0, 10 and 60 stories, offline, slow pictures; nothing jumps while loading.

### 14. DS-2C Stocks, Sports, Tools
- **Goal:** one clear price line, team colours, and tools that look made by one hand.
- **Tools:** `dataviz` READY with our own SVG. uPlot stays parked.
- **Model, effort:** Sonnet, medium. Two pull requests if the change passes 600 lines.
- **Done when:** the graph shows source, date and range and gives no advice wording; sports use colours and short names, no logos; each tool has one main action.
- **Proof (375 px):** each screen at 375 px with fresh, old and missing data.

### 15. DS-2D More, Settings, card pages
- **Goal:** the last screens match, and the old look is gone.
- **Tools:** strict critic READY; html-validate 11.30.0 READY (sample pages); axe-core READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** every route in `docs/PLAYBOOK.md` uses the seven parts of `docs/DESIGN.md`; unused style rules are removed; every shown unit is its own switch.
- **Proof (375 px):** one picture sheet of all routes at 375 px, light and dark, shown to the owner.

### 16. MP-4 A true first day
- **Goal:** a new person has a useful page in two minutes, without a key.
- **Tools:** headless Chrome over CDP READY; `measure_network.py`, built in; `/security-review` READY.
- **Model, effort:** Opus, high for the server part; Sonnet, medium for the screens.
- **Done when:** town weather works without a key through our server, town only (yes of 2026-12-23); each refusal says why; the page "what leaves your phone" matches the measured network calls; old layouts are unchanged.
- **Proof (375 px):** a clean profile at 375 px from first tap to useful page, timed; also offline and with a refused permission.

### 17. MP-7 Nothing gets lost
- **Goal:** a backup that only the owner can open, and "undo to yesterday".
- **Tools:** Web Crypto, built in; `/security-review` and two blind reviewers READY; `test_backup.py`, built in.
- **Model, effort:** Opus, high for the design; Sonnet, medium for the build.
- **Done when:** a restore on a clean phone works, a wrong passphrase is refused, an old file still opens, a full phone keeps the old copy; the independent review has no open finding; the owner's written yes is recorded before merge.
- **Proof (375 px):** back up, clear, restore and compare every item; the same on a real iPhone by cable (READY, not tried).
- **Rule:** no slice that stores a new kind of data starts before this one is live.

### 18. FRESH-1 Fresh data
- **Goal:** news, weather and stocks renew when the app comes back, as often as each source allows.
- **Tools:** `measure_network.py`, built in; headless Chrome over CDP READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** each source has a written limit from `docs/sources-register.md`; old data shows its age; no source is called more often than its limit; no reload while something is being typed.
- **Proof (375 px):** return after 5 minutes, 1 hour and 1 day; provider down; offline.

### 19. RING-2 The 3D ring trial
- **Goal:** find out whether a realistic ring is better than the flat one, before building it.
- **Tools:** Blender 4.5 without a window READY; oxipng READY; WebP through headless Chrome READY; fresh critic READY. Own local picture generation is a GAP on this Mac.
- **Model, effort:** Opus, high for the trial; Sonnet, medium for the build after a yes.
- **Done when:** three directions exist as phone pictures with the day still drawn by code on top; all pictures together stay under 150 KB (proposal); a fresh critic prefers one to the flat ring for reading the day, not only for beauty; the owner picks one or keeps the flat ring. A missing picture falls back to the flat ring. After three failed tries, get better tools before a fourth. The parked circle scoring resumes here, with the same critic.
- **Proof (375 px):** the three beside the flat ring at 375 px, noon and night, with the same plans.

### 20. RING-3 Ring extras
- **Goal:** true sun and moon positions and phase, temperature and time around the ring, and up to three places in colours.
- **Tools:** the sums of HR-1, built in; the belt time zone method READY; `Intl` READY.
- **Model, effort:** Sonnet, medium.
- **Done when:** each extra has its own switch and is off at first; sun and moon times agree with three sources for five cities; the next plan is still on the first screen with no extra tap.
- **Proof (375 px):** all off and all on, a polar day, a clock change, places on both sides of the date line.

### 21. TEST-1 Real use
- **Goal:** the truth from real people. It does not block stage 4.
- **Tools:** real iPhone by cable with Safari READY, not tried; VoiceOver by hand; `docs/home-test.md`.
- **Model, effort:** Sonnet, medium; the owner holds the phone, one small step at a time.
- **Done when:** the owner used it for one week and says on how many days by choice; 3 to 5 people did the five-second test (8 of 9 right for three people, the same share for more); iPhone, VoiceOver and 200 percent text each have a written result; faults are ordered; the result is reported to the owner.
- **Proof (375 px):** real phones, plus every reported fault repeated at 375 px. No tracking in the app; people tell us.

## E. Stage 4, in this order

Not active. Each row gets the six lines of part D when it is next. "Done when" is the row with the same MP number in `docs/BACKLOG.md` part 2, section 4, unless it is written here. All need screen proof at 375 px.

| No. | Slice | Goal | Tools and status | Model, effort |
|---|---|---|---|---|
| 22 | MP-5 One add box and fun notes | Task, shopping, note, spending and event from one box; list icons; notes with labels, "idea, working, ready" and export. The voice notes that exist stay. Add words by voice or by typing: first check whether the dictation key of the phone keyboard is enough, and whether a browser speech interface sends audio off the phone; ask the owner before using one that does. Comedy notes gain parts of a comedy app (tags, set list) inside Notes | Fresh study of note apps; critic READY | Opus high, Sonnet medium |
| 23 | MP-13 Lists and money, with BUDGET-1 | Usual shop, a plain budget, and upload of bank statements with a breakdown of spending and earnings, read on the phone and never sent; any data leaving the phone needs the owner's yes first; tests use synthetic files only. Open: which statement formats. Done when a wrong or changed file is refused with a reason and nothing is counted twice | `dataviz` READY; `/security-review` READY | Opus high, Sonnet medium |
| 24 | MP-6 Make it yours, with HR-6 | Sky or own photo from the phone, kept on the device, as background; sizes, order, colour, text. A featured photo is a later item in the backlog | WebP by canvas READY | Sonnet medium |
| 25 | MP-6b Me and Family pages | Everything has one home | Three directions and critic READY | Opus high, Sonnet medium |
| 26 | MP-8 Calendar and leave-by | "Leave at 07:50", "Ring me" | Real iPhone READY, not tried | Sonnet medium |
| 27 | MP-8b Gmail sign-in | See, add and change events | `/security-review` READY | Opus high, Sonnet medium |
| 28 | MP-8c Outlook sign-in | The same for Outlook | `/security-review` READY | Opus high, Sonnet medium |
| 29 | MP-8d Private calendar lock and sleep | Face ID or password, with a recovery code, on the phone only | Passkeys, built in; SimpleWebAuthn is listed in the belt, not tried here (CANDIDATE); fallback: passphrase with Web Crypto, built in | Opus high, security review |
| 30 | MP-7b After Life and the vault | One locked place for the family | As 29 | Opus high, security review |
| 31 | SHARE-0 Sharing by round QR, options on paper | Compare a snapshot in the code with a live copy that needs a server; prove that a normal camera reads a round code. Done when the owner picks one | A round code library, for example qr-code-styling, is not on the belt: check it with `tool-radar` first (GAP until then). Fallback: a plain square code | Opus high |
| 32 | MP-9 Put the day away | A calm end | critic READY | Sonnet medium |
| 33 | MP-10 The day thinks ahead | Six hints, each with a reason | tests in this repository, built in | Sonnet medium |
| 34 | MP-11 Paste anything | A message becomes dates to tick | tests in this repository, built in | Sonnet medium |
| 35 | MP-12 Closed-phone reminders | Reminders with the app closed | Real iPhone READY, not tried | Opus high, Sonnet medium |
| 36 | MP-14 News and paper | News that ends, read aloud, printable week | phone voice, built in; critic READY | Sonnet medium |
| 37 | MP-14b Stocks section | History, facts, news | `dataviz` READY | Sonnet medium |
| 38 | MP-14c News that knows you | Threads, compared sources, map | `docs/news-design.md` | Opus high, Sonnet medium |
| 39 | MP-15 Your days as skies | A gallery of days | critic READY | Sonnet medium |
| 40 | MP-16 Wide screen and home wall | A real desktop page | headless Chrome READY | Sonnet medium |
| 41 | MP-16b Home devices | A written verdict first; my recommendation is no cameras | none needed | Opus high |
| 42 | MP-17 Languages | Seven languages | key check of the Almanac READY; `test_rtl.py`, built in; a native reader is a GAP | Haiku low, Sonnet medium |
| 43 | MP-18 Your second device | Phone and computer agree | two blind reviewers READY | Opus high, security review |
| 44 | MP-19 The household, with D1 | Shared lists; calendar by QR as SHARE-0 decided | two blind reviewers READY | Opus high, security review |

MP-7, 7b, 8d, 18 and 19, and any other slice that touches crypto or sharing, merge only after an independent security review and the owner's written yes. No slice may remove a calendar, its link, its colour or a sign-in.

## F. Where every older item went

| Older item | Place now |
|---|---|
| MP-1, 1b, 1c, 2, 3; HR-1, HR-2; DS-1 tokens; GAMES-LINK | Shipped (git log; PR 192 to 212). Leftovers of MP-1c: DS-1B and CAL-G |
| HR-0, HR-5 | TEST-1 |
| HR-2b | RING-3 |
| HR-3 | DS-1A and DS-1B. Where `docs/home-plan.md` and `docs/DESIGN.md` differ, `docs/DESIGN.md` wins (my reading of "One design system first") |
| HR-4 | HEAD-1 (menu), MP-5 (add line), DS-1B (look) |
| HR-6 | MP-6 |
| MP-4 to MP-19, with 6b, 7b, 8b, 8c, 8d, 14b, 14c, 16b | Same ids in parts D and E |
| DS-2 | CAL-G, DS-2A, DS-2B, DS-2C, DS-2D |
| IDEAS table of 2026-12-26: 1, 2, 3, 4, 5 | HEAD-1, DS-1B, RING-1, RING-2 with RING-3, RAIN-1 |
| 6, 7, 8 | MP-5, LAYER-1, FRESH-1 |
| 9 | DS-2B for the look, MP-14 and MP-14c for the rest |
| 10 | DS-2C |
| 11 Games section | The link is live. Landing page and levels belong to Gravitiest |
| 12, 15 | MP-13 with BUDGET-1 |
| 13 | MP-8d |
| 14 | SHARE-0, then MP-19 |
| Everything else that is open | `docs/BACKLOG.md`, with ids and text unchanged |

Upkeep that travels with the nearest slice: ZP-WXPROXY leftovers, ZP-UPD1, ZP-DATA1, ZP-SEO1, ZP-OPS1, ZP-P11, the Hebrew "!" on the Now card, loose documents on old branches. Old branches are listed in `docs/IDEAS.md`; none is deleted without the owner's yes.

## G. Open decisions for the owner

Items 1, 2, 3 and 8 were answered on 2026-12-27 (part B); the numbers are kept.

Each blocks only the slice it names. The work goes on until then.

| No. | Question | Blocks | Recommended |
|---|---|---|---|
| 4 | Publisher pictures in the news: you said yes on 2026-12-25 (relayed), and the plan keeps them off until sign-off | publisher pictures only | Keep them off; use open pictures. The internal legal contact answers the rights question |
| 5 | Team logos in sports | logos only | Colours and short names until the internal legal contact answers |
| 6 | The person test: exact wording and which 3 to 5 people | TEST-1 | Choose them when slice 20 is live |
| 7 | Your own words in this public repository: an answer of 2026-12-25 asked to remove them, later documents quote you again | none | Keep short decisions only; move long quotes to a private file |
| 9 | Confirm the rest of the "Do not build" list in part A (four additions were answered on 2026-12-27) | MP-16b | Yes |

Older open choices stay in `docs/PLAN.md` section 12. Claude gives no legal advice.

## H. Engineering debts, measured 2026-12-27

| Debt | Measured | Slice |
|---|---|---|
| Start code nearly full | 197,985 of 198,000 bytes | ENG-1 |
| Style sheet | 142,147 of 158,000 bytes; it was fuller before comments were dropped | each DS slice removes what it replaces |
| Tests that read the real clock | 28 files; one CI failure happens only in the last 25 minutes of a day | DS-1A, ENG-2 |
| Tests that failed once without a known cause | 5 files | ENG-4 |
| Browser checks run one after another | about 26 minutes, limit 40 | ENG-3 |
| Plan files at their limit | `docs/PLAN.md` was 54 bytes under its limit | solved here by `docs/BACKLOG.md`; guard in ENG-2 |
| Your data lives on one phone only | plain export exists, no locked copy | MP-7 |
| Not proven on a device | iPhone, VoiceOver, 200 percent text | TEST-1; try each earlier when the phone is at hand |

## I. What was taken from the leaders

One part each, as an idea, never their pictures or names: one sentence that sums up the day (Apple Health), tiles of mixed size (Apple Fitness, without its rings), fewer layers (Shopify), a button that sinks (Duolingo), one big figure (Opal), the day in sections (Tiimo), the sun's curve (Lumy), events on a round clock (Sectograph). Not taken: streaks, confetti, blends outside the sky and the ring.

---

# Kept from the plan of 2026-12-23

In sections 1 to 11 a plain slice number is an MP number: 7 means MP-7. Where they differ from parts A to I, parts A to I win.

### The owner's decisions (form, 2026-12-23)
1. This plan and this order: yes.
2. Calendars stay, with sign-in, and people stay signed in where possible. This overrules the council, which voted to stop Gmail and Outlook sign-in. It is now MP-8b and MP-8c.
3. Weather without a key: yes, town only, through our server, never the exact location; the page says so plainly.
4. Reminders with the app closed: yes, with limits. The server keeps the phone's notification address and the times, never the reminder text, and deletes them when the person switches reminders off. Tested on the owner's iPhone first.
5. Habits month grid, stamp and Sunday postcard, paper and sage look, outside chart library: the council proposed to stop them, the owner did not drop them. They are PARKED: kept in the backlog, not scheduled.
6. Every feature from before and every feature named on 2026-12-23 has a place: section 4b. The bigger stocks section left the parked list.

## 1. The promise

**Zimpost is a living picture of your day. You see your day instead of reading it. It thinks one step ahead, and then it lets you go.**

What it will not be: a wall of equal boxes, a chat robot, an endless feed, a game with streaks, a bank app or a social network.

## 2. The verdict
Moved word for word to `docs/BACKLOG.md` part 2. Replaced by part A.

## 3. What the council decided
Moved word for word to `docs/BACKLOG.md` part 2. Background.

## 4. The order of work
Moved word for word to `docs/BACKLOG.md` part 2. Replaced by part C. Its rows still hold the "done when" of MP-5 to MP-19, and its list of edge cases.

## 4b. Every feature the owner asked for, and where it lives (owner request, 2026-12-23)

Nothing from before is lost. The order in section 4 stays; the lettered slices below are added to it. Slices marked "new" were added on 2026-12-23 after the first approval; the owner chose the tabs, the vault rule, the place of After Life and the start of the devices page the same day.
"Built" means the code exists. It does not mean the owner has tried it on the phone.

### The places in the app
Owner decision, 2026-12-23: Today, Calendar, Me, Family, News. Lists live on Me and Family. Settings and the rest sit behind one button at the top.

### The table
| Feature | Built today | What is added | Slice |
|---|---|---|---|
| Sports scores | Card with teams and scores | A place on Me, the next game on the day line | 6b (new), 2 |
| Stocks | Card, search by name, consensus with source | Source and "as of" on every figure, history line, currencies, company facts, company news | 14b (new; was parked) |
| News that knows the person | Sections, learned ranking with "Why am I seeing this?", country maps, credited place photos, saved stories, search | A large lead picture and calm sections in the manner of the BBC, read aloud, place sheet, threads, compared sources, foreign news, situation map | 14, then 14c (new; was Later) |
| Notes | Folders, text and voice, words by dictation | Capture box, old notes fold away | 5, 13 |
| Voice memos | Recorder inside a note | One tap to record from anywhere | 5 |
| Comedy writing | A ready folder | One tap for a joke, tags such as new, working, done; a set list with a running time | 13 |
| Shopping list | Card, quick add | Usual shop, shared list | 13, 19 |
| Schedule | Calendar and Today | The day line, leave-by | 2, 8 |
| Calendar for work and personal, modelled on Google Calendar | Month, week and list views; secret links, read only | Sign-in to add and change events, work and personal as separate layers with colours, drag | 8, 8b, 8c |
| Private tracking: mood, habits, cycle and symptoms, intimacy and pregnancy | Four layers in an encrypted vault with a PIN, off the network, simple entries only | See "Private calendar" below | 8d (new) |
| Sleep | A "Sleep" tick in the private habits layer | Bedtime, wake time, how it felt, a week and month view, no score | 8d (new) |
| Budget and spending | Card with entries and totals | Three money numbers, left per day, spending from the capture box | 13, 5 |
| Family fridge as a dashboard | Meals, shopping, to-do, people and countdown pieces, each for one person | One Family page: calendar, meals, shopping, chores, message board, birthdays, bin day, school dates, photo frame, house information, print for the fridge | 6b (new) on one device, 16 on a tablet, 19 shared |
| Personal page with all check-ins | None as one page | Sports, stocks, money, sleep, habits, private calendar, devices, notes | 6b (new) |
| Home devices controlled from the phone | None | See "Home devices and cameras" | 16b (new) |
| Security cameras | None | See "Home devices and cameras" | 16b (new) |
| What to do in case of death: will, wishes, who to call | A private notes folder | After Life: sections, what is missing, a printed recovery kit, a reading view for the chosen person | 7b (new; was Later) |
| Passwords and digital wallets, for the family | None | See "The vault" | 7b (new) |
| The tools a phone has | Calculator-type tools, timer, converter, weather, people, reminders | Everything above, found from one search | 13 |
| More ideas to come | `docs/IDEAS.md` | Each new idea is written there the same day and gets a place here | always |

### Private calendar (8d, after 8c)
Source to port from, read only: the Mekonging personal calendar and the Movin (Garden Moves) one.
- Kept: the encrypted vault, the PIN, the lock after 30 seconds away, neutral words, every layer with its own switch.
- Added: cycle length and next date as a labelled estimate; pregnancy week from a due date or a last period; mood, energy and symptoms on a scale; fuller intimacy entries (details and how it felt); private look-backs; sleep.
- Each person keeps their own on their own phone. Nothing is shared unless that person chooses it, item by item, after MP-19.
- Never: a score, a streak, a target, a fertility or medical claim, a trace on the wall, in search, in hints, in print or in an AI note.
- Done when: old entries survive, a locked vault shows nothing, an estimate says it is one, and a clean phone restores the vault from the locked backup.

### The vault and After Life (7b, straight after 7)
- Order inside: encrypted store first (AL2), then sections (AL1, 3, 4, 5), the printed recovery kit and locked export (AL6), passwords and wallets (AL7), Face ID (AL8), yearly review (AL12), guards (AL13). AL9, 10, 11 and 14 need sharing or a server copy and follow MP-19.
- Owner decision, 2026-12-23: passwords stay in a proper password manager with emergency access, and the vault says which one and how to get in. Recovery words of a wallet are never typed into the app; the vault says where they are kept.
- How the family gets in: the printed kit, kept where the owner chooses, opens the locked copy on another phone. No server is needed.
- **What the security can truly promise.** With a long passphrase, today's encryption cannot in practice be broken by guessing, by people or by AI. An unlocked phone, a found kit, or harmful code served from the site can still give access. So nobody can honestly promise "impossible". The design makes each of these harder and says what is left.
- The will: the app keeps wishes and says where the signed paper is. It gives no legal advice and does not replace the paper. The owner decides the wording.
- Gate: Opus design, independent security review, the owner's written yes.
- Done when: a clean phone opens the vault with the kit only; a wrong passphrase shows nothing; no plain copy is left on the phone.

### Home devices and cameras (16b, after 16)
- First step is a verdict, build, change or stop, for the makers the owner uses. The makers are never named in this public repository.
- Limits, ESTIMATED until checked: a web app has no access to Apple Home or Apple Health. Control needs the maker's own connection or a home hub. Our rule that the phone talks only to our server means that live video would pass through our server; that is costly and sensitive.
- Owner decision, 2026-12-23: start with tiles that open each maker's own app; live control or video only after the verdict.
- Not on the wall unless chosen. No recording and no video kept by us.

### Design direction (owner, 2026-12-23)
Organised, intuitive, calm, inspired by the best of Apple's own apps, inside the logo palette and the rules of section 6: one clear title, large type, few actions, details one tap deeper.
Before MP-6b: look through GitHub for free design resources, checked for licence, upkeep and weight with the tool check. Take ideas first, code only when it solves a present problem.

## 4c. The picture style (owner request, 2026-12-23)

The owner likes the top of the picture page best: the real sky, the bar for the day, the time and the weather changing as the bar moves. The owner wants more of it: as much information as fits, laid out beautifully, with pictures that explain. This is now the standard for every page.

### The rules
1. Each page has one main picture that answers its main question, and one plain sentence that says the same thing in words.
2. A picture shows the person's own real facts. No facts yet: a sentence says what is missing. Never sample figures, never a decorative chart.
3. Much information, calm layout: the picture carries the detail, the text stays short, a tap opens the rest. One main picture and at most two small ones on the first phone screen.
4. Moving a finger over a time picture changes the words with it. Everything also works by tap, by keyboard and with a screen reader; nothing is hidden behind dragging.
5. Meaning never depends on colour alone. Motion follows section 6 and stops when the phone asks for less motion.
6. Pictures are drawn on the phone from data it already has. No chart library and no new outside service without a separate decision.

### The main picture of each page
| Page or card | The picture | It answers | Slice |
|---|---|---|---|
| Today, top | The sky with the day line: events, free gaps, now | What is next, when am I free? | 1, 2 |
| Weather | One curve for the day: temperature, rain as bars below, sunrise and sunset marked | Do I need a coat, and when? | 1b (new) |
| Leave-by | A short line from now: get ready, leave, arrive | When do I leave? | 8 |
| Calendar | The month with full and free days visible at a glance | Which day has room? | 8 |
| Money | One bar: spent, still to pay, left | What can I spend today? | 13 |
| Shopping and meals | The week as seven plates, filled or empty | What is not planned yet? | 13, 6b |
| Sleep | Seven nights as bars on one clock | When did I sleep? | 8d |
| Sports | The two teams, the score, the next game on a line | Who won, when is the next one? | 6b |
| Stocks | A history line with its source and date | How did it move? | 14b |
| News | A large lead photo and a map of the place | What happened, and where? | 14, 14c |
| Family | The fridge week: who is where, on one line per person | Where is everyone today? | 6b, 16 |
| Your days | A wall of the skies of past days | What was that day like? | 15 |

### Done when
For each picture: a person who has not seen it answers its question in 5 seconds; it is shown on the real screen at 375 px and wide, by day and night, with much data, little data, none, and offline; and the plain sentence matches the picture.

## 5. All 60 ideas, by the council's mark
Moved word for word to `docs/BACKLOG.md` part 2. The marks of the 60 ideas.

## 6. What keeps it from being slop

1. Every card gets its form from its content: a list is a list, a number is big, weather is a curve.
2. A picture that shows the person's own facts is content, not decoration (section 4c). Sky blends, group colours, round icon chips and one small burst on a tick follow `docs/DESIGN.md` (DS-1, 2026-12-26).
3. Pills and chips only as `docs/DESIGN.md` names them (part of day, layers).
4. Every line says something true and useful. No cut-off sentence.
5. Logo orange means "do this" and nothing else (decision 29).
6. Fraunces for the day and big moments, the system font for the rest.
7. Motion takes 140 to 250 ms, and is off when the phone asks for less motion.
8. The sky has a height limit, so the next fact is always on the first screen.

Replaced when the slices ship: the postmark on Today, pill-shaped fields and tabs, "system fonts only", the Habits streak.

## 7. Every open item we already had
Moved word for word to `docs/BACKLOG.md` part 2. The older map; the newer one is part F.

## 8. How we know it is better

| Measure | Now | Target |
|---|---|---|
| Fresh critic on real screens, of 50 | kept outside this repository | 40 or more |
| Find the next thing and the next free gap | not measured | 5 seconds |
| New person to a useful page | 7 taps, and a key is needed | 2 minutes, nothing fails unexplained |
| Add a thing of any kind | tasks only | under 5 seconds, five kinds |
| Facts cut off on Today at 375 px | to be counted in MP-1 | 0 |
| Overall audit score | kept outside this repository | 8 after slice 10, 9 at the end |
| Owner opens it by choice | not measured | 6 mornings of 7, told by the owner, no tracking |

If DS-1B (slice 7) does not reach 40 of 50 with a fresh critic, the design changes before more is built on it.

## 9. Tools

The present approach (plain code, no build step) stays.
- Use: axe-core for accessibility checks (already planned). Real browser tests as today.
- Later: a small QR code library, only with MP-18, after a check of its licence and upkeep.
- Skip: Dexie, idb-keyval, i18next, Lucide, Playwright, chart libraries, ical.js. We have working equivalents.

## 10. Risks

- The sky is beautiful for a week and then daily use fails. Limit: capture is the first slice after the week of use.
- A wrong hint is worse than none. Limit: two at once, always a reason, one tap to stop that kind.
- One phone holds the only copy. Limit: until MP-7, the existing backup export, with its age shown from MP-4.
- Closed-phone reminders store a phone address and times on our server. That is new data; the owner said yes on 2026-12-23, with the limits above.
- A no-key start sends a town to a weather service through our server. The owner said yes on 2026-12-23: town only.
- A sign-in can end from the provider's side (access removed, or six months without use, `docs/calendar-design.md` 2.3). Limit: a clear "Sign in again", and the link as a second way.
- One place for everything can become a crowded place. Limit: Today stays short; the rest lives one tap away on Me and Family.
- A vault raises the cost of any mistake. Limit: it ships only after an independent review, and never on the wall.
- The plan is long. Limit: each slice ships alone; TEST-1 (slice 21) reports real use to the owner.
- A bad release reaches installed phones. Limit: roll back by `docs/ops.md`; done when the steps are tried once before MP-7, the first slice that changes stored data.
- iOS can clear stored data. Limit: until MP-7, the existing export; MP-7 is done only with a restore on a clean phone.
- The weather proxy of MP-4 can be abused or cost money. Limit: done only when it has the same rate limit as the other `/api` routes, proven by a test.
- "Unique" and all sizes are ESTIMATED. No new market search was made; the competitor notes in the repository were used.
- "Ring me" is ESTIMATED until it is tried on the owner's iPhone. So is reading stored words when a push wakes the phone.

## 11. Sources
- iPhone push for Home Screen apps (iOS 16.4 and later): https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ , https://documentation.onesignal.com/docs/en/web-push-for-ios , https://www.macrumors.com/2023/02/16/ios-16-4-web-push-notifications/
- Repository: `docs/AUDIT-2026-12-17.md`, `docs/COMPETITORS.md`, `docs/COMPETITORS-2.md`, `docs/zp-rd2-build.md`, `docs/PLAN.md`, `docs/IDEAS.md`
- Both outside plans: pasted by the owner on 2026-12-23. Council votes: 2026-12-23, five members, Sonnet.

Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.
