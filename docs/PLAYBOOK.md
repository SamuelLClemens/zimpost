# Playbook: Zimpost (folder MyDay)

Loaded every session through `@docs/PLAYBOOK.md` in `CLAUDE.md`. It is this project's working
tool: follow it, and add to it. Max 100 lines; move detail into a `docs/` file and link it.

## How to use it
- Start: it is already in context. Follow section 1, then the read map (section 2). Do not explore.
- During: the same turn the owner states an idea, decision or rule, write it down (section 9).
- A trap hit twice, or a command that took trial and error: one dated line in section 7.
- End: `/handoff` lists what changed in this file. The owner has the final say on every decision.

## 1. Start of session
1. Model and effort question first (global rule 2). Sonnet builds; Opus for design (slice 16, crypto reviews).
2. Read plan limits. Weekly use above 70 percent: say so in one line.
3. Read `docs/HANDOFF.md` and only the slice's own block in `docs/MASTER-PLAN.md` part D (the only order) with the `docs/BACKLOG.md` entry it names. Never read the whole repo.
4. `git fetch`, `git branch --show-current`, `git status`. Branch `feat/<n>-<name>`, never `main`.

## 2. Read map (read only this, skip the rest)
- A widget: `site/js/widgets/<id>.js` and PLAN section 6. A screen: `site/js/screens/<name>.js`.
- Look: PLAN section 7, `site/css/tokens.css`. Words: `site/strings/en.json`.
- Sharing or sync (design only): `docs/sharing-design.md`. Rollback and cost: `docs/ops.md`.
- Tales: `docs/nightaroo-in-zimpost.md`, `site/tales/`.
- Skip: `docs/PLAN-DONE.md`, `docs/RESEARCH.md`, `docs/PLAN-history.md`, `site/js/vendor/`.

## 3. Run it locally
Preview entry `myday` in `.claude/launch.json` (static server for `site/`, port 8765).
Pages Functions do not run locally: test `/api/*` on a Pages preview deploy.

## 4. Before any push (local, in this order)
1. `python3 scripts/check.py` (parse, size, bytes, manifest, secrets, csp, strings, tests, advice).
2. Browser proofs when update, storage or touch is involved: `python3 -I scripts/browser/test_*.py` (about 1 minute each, Chrome needed).
3. Real screen at 375 px and desktop (headless Chrome over CDP). Install, update or touch work: also on the owner's iPhone Home Screen.
4. Parse check an edited file by hand: `jsc -m FILE`. Guards green is not a logic check.

## 5. Release or deploy
- After any change to shipped files: `python3 scripts/build-manifest.py` (never bump by hand).
- Tales section has its own version line: `python3 scripts/tales/build_manifest.py`.
- Production deploys only from `main` at https://zimpost.com/. Never install the iPhone app from a `feat/*` preview.
- `asset-manifest.json` is a hot line: branches that change shipped files are stacked, not parallel.

## 6. Push, PR, merge
1. One push per finished slice (global rule 5b).
2. PR green and mergeable (`git fetch`, `gh pr view`), then `gh pr merge N --squash --delete-branch`.
3. Exception: a PR touching share routes, crypto, `site/s/` or the 5.1 render paths merges only
   after an independent security review and the owner's written yes (D-S11).
4. `git checkout main && git pull --ff-only && git fetch -p`; delete merged local branches.

## 7. Traps and lessons (dated, newest last; entries before 2026-12-18 are undated)
- The Browser pane is always `document.hidden`: use it only for `javascript_tool` numbers.
- `site/_headers` is in the manifest: a header change reaches installed copies only through a new version. A folder rule is also written as a tag in that folder's `index.html` (2026-12-24, guard `csp`).
- Reload to a new version only when no input is unsaved.
- Tickers, calendar links and personal values never go in a URL, log or commit.
- 2026-12-21: a bigger display font in the header or date breaks the a11y 320 px reflow check; `.top` must wrap. Design shots need `prefers-color-scheme` light (headless Chrome is dark by default).
- 2026-12-23: mock-up pages: `scrollWidth` at 320 px catches wide tables; a sticky dock can hide the first action, check the first 375x812 screen.
- 2026-12-19: Household sharing (M3) slices list edge cases: other users' data, offline edits, moved or minimized card state, unsaved input on update. Before M3 run /security-review and the Anthropic security plugin once. Source: one video (tool radar, global rules section 11), ESTIMATED; vet any plugin before install and ask the owner first.
- 2026-12-23: a clean Today is redrawn on every return to the app (`app.js`); view state to keep lives in module memory (the Dayline's `kept`), not in a filled field.
- 2026-12-23: the quick add word reader loads with the bar; a browser test waits for its chips before it reads them.
- 2026-12-23: a block that loads late needs its room reserved on phone and desktop, or `test_steady.py` fails (run it for any Today change).
- 2026-12-24: a class with `display` beats the `hidden` attribute (`.sec`): add `[hidden]{display:none}`, then measure layout shift again. 2026-12-26: CI is Linux with wider fonts (`FONT=wide python3 scripts/browser/test_ring.py`); a lazy screen part asks for all its files in one go and is measured on slow 4G. 2026-12-26: the CSS bundle drops comments; Chrome reports no font right after a text change, so font tests wait.

## 8. Needs the owner
- Accounts, sign-ins, secrets, calendar links, the app key: the owner types them, never Claude.
- New data collection of any kind: the owner decides first.
- The owner decides everything. Legal, HR or contract points: Claude gives no advice, presents neutral options, and the decision is recorded with its date (section 9).

## 9. Keep list (never lose anything)
- Backlog: `docs/BACKLOG.md` (items with an id) and `docs/IDEAS.md` (new wishes). Every idea or feature the owner mentions is written there in the same
  turn. An entry leaves only when it ships (note the PR) or the owner drops it in words.
- Decisions (date, decision):
  - 2026-12-23 (owner, form): `docs/MASTER-PLAN.md` is the plan and the order (MP-1 to MP-19); one week of real use after MP-4. New order written 2026-12-27, parts A to I of the same file; approved 2026-12-27 (relayed); no week of use blocks a later slice. Newest order the same day (part J): faster checks second, safety net, evening close and locked backup early; one owner iPhone check when the plan is built (owner, form, same day).
  - 2026-12-23 (owner): calendars stay, with Gmail and Outlook sign-in, and people stay signed in across updates where possible (MP-8b, MP-8c). This overrules the council.
  - 2026-12-23 (owner): weather without a key may send the town, never the exact location, through our server (MP-4). Changed 2027-01-01 (owner, relayed, RING-3): "Add my location" may save and send the phone's position, asked only on tap, rounded to about 1 km on the phone, the exact one never kept or logged.
  - 2027-01-01 (owner, form, relayed, WX-OPEN): weather works without an app key, capped, with one free D1 database holding daily counts only; `docs/ops.md` section 3.
  - 2026-12-23 (owner): closed-phone reminders may store the phone's notification address and times, never the text; deleted when switched off (MP-12).
  - 2026-12-18: every project has this playbook; the owner has the final say on every decision (global rules).
  - 2026-12-10: D-S11, a PR touching share routes or crypto merges only after an independent security review and the owner's written yes.
  - Decision 29: the logo sets the palette (cream day, ink night, orange primary).
  - PLAN decision 14: the BetterVolunteer test site is not hosted here.
  - 2026-12-23 (owner): tabs become Today, Calendar, Me, Family, News from MP-6b; until then the present tabs stay.
  - 2026-12-23 (owner): After Life and the vault come straight after the locked backup (MP-7b). The vault says where passwords
    and wallet recovery words are kept; it never stores them. Devices and cameras start as tiles that open the maker's app (MP-16b).
  - 2026-12-23 (owner): the picture style is the standard: one main picture of real facts per page (`docs/MASTER-PLAN.md` 4c).
  - 2026-12-25 (owner): use the right tools to make everything look as realistic and impressive as possible; the work should always look human made. Every visual change: pick tools from the tool-radar design drawers first, the fresh critic hunts AI tells, real rendered pictures (Blender) where realism helps, unslop on shipped text; the launch report names tools used and skipped.
- Public repository: audit scores and personal details stay in the workspace `reports/`, never here. Exact owner words go to a private file outside the repository; only short decisions go here.
  - 2026-12-23 (owner): the target for Zimpost is the mock-ups page https://claude.ai/artifact/W65xzdGyRbwrrnmeCLauaE,
    direction A layout, in the calm one-orange look of `docs/DESIGN.md`. Fifth tab: replaced by the tabs decision below.
    Later picks still apply (`docs/redesign-canvas-2026-12-18.md`). The tester-study freeze is lifted; ZP-RD2 onward may start.
  - 2026-12-25 (owner picks): the home page becomes a 24-hour ring, picture inside, other places after a tap, three places at most. The rest of `docs/home-plan.md` still waits for a yes. Order (relayed): make the first and best version live, including the picture element. 2026-12-25 (owner, form, relayed): "Circle first": Ring is the default on Today, Line is the other choice in Settings (`site/js/lib/look.js`); tests of the Line set look=line. A 3-person test follows after it is live. 2026-12-26 (owner, relayed): "One design system first": one page approved on phone pictures, then every screen; circle scoring and 3D wait. 2026-12-26 (owner, relayed): style the Zimpost calendar after Google Calendar: with the design system, calendar screens only (docs/IDEAS.md, 2026-12-26).
  - 2026-12-23 (owner): the ambitious redesign (`docs/IDEAS.md`, 2026-12-23 list) starts with three mock-ups on one phone page, a fresh
    critic, then the owner picks. Sky photos: a hand-picked free-licence set in the app plus the person's own photos (device only).
  - 2026-12-23 (owner pick, ZP-RD2-MOCK): build the Dayline as the base, mixed with the best of the other two, the most
    customisable; no postcard look, no chip style. Fraunces typeface yes (self-hosted). Sky photos: public domain only.
  - 2026-12-23 (owner idea): before building, get blind plans from Gemini and GPT (`docs/zp-rd2-outside-prompt.md`),
    compare with `docs/zp-rd2-build.md` and mix the best (slice ZP-RD2-COMPARE). The prompt also asks which tools they would use.
  - 2026-12-23 (owner): own sky photos come from the phone's photo library, only with the person's permission (system picker, device only).
  - 2026-12-23 (owner): use the real design and photos in the real site and build all of it; form answer "Build now". The
    redesign is built now with real photos (`docs/sky-photos.md`); the Gemini and GPT comparison no longer blocks. 2026-12-26 (owner, relayed): add a link in Zimpost to Gravitiest (https://games.zimpost.com/); plain link, no data.

- 2026-12-30 (owner, CEO chat, relayed): build the whole plan, merge each slice when green and make it live, edit after. Manager's reading: no wait for look or wording approval; pick the recommended option and list it. Money, accounts, live data, DNS, hosting settings, new data collection, publishing to people and permanent deletion still need a yes, as do D-S11 merges. PR 232 approved to ship; a dry day shows no "No rain today".

- 2026-12-30 (owner, form in the CEO chat, relayed): MP-7, 7b, 8d, 18, 19 may go live without asking again only if the independent security review passes. New stored fields yes, on the phone (promise, return date, task length, day types, safe-to-spend). Gmail and Outlook sign-in: ask when reached. Cloudflare store for MP-12, 18, 19: yes step by step, ask before anything is switched on, the owner types keys.

## 10. End of session
Run `/handoff`. Put new lessons in section 7, new decisions in section 9, and name each change in
the handoff under "Playbook changes".
