# My Day: single source of truth

A personal phone dashboard (PWA) for one owner. One screen, little scrolling: weather, news
for the owner's chosen places, today's calendar. Later: rich news (images, maps, context),
stocks, "learn one thing", notes, a kitchen-wall tablet view, boards for other people.

Milestone 1 = weather, news, calendars and stocks (slice 3b).
Plan and slice roadmap: `docs/PLAN.md`. Last session and next prompt: `docs/HANDOFF.md`.
Start each session from this file, `docs/HANDOFF.md` and the files the slice names. Never
read the whole repo.

## Owner
- Not technical, visual learner, ADHD. Short text, pictures, one small step per message.
- Every question to the owner goes in one AskUserQuestion form with a "You decide" option.
- Owner steps (accounts, sign-ins, secrets) are done by the owner. Claude never types or
  sees passwords, API keys, the calendar link or the app key.

## Stack (no build step)
- Everything the phone loads lives in `site/`, the only folder Cloudflare Pages publishes.
  Docs, scripts and `functions/` stay outside it. Paths below are inside `site/`.
- Plain ES modules. `index.html` loads `js/app.js` (router, at most 300 lines), which loads
  `js/screens/<name>.js` (one per screen) and helpers in `js/lib/`.
- Styling: `css/tokens.css` (colour, type, spacing, radius, light and dark) + `css/app.css`.
  No inline styles. System font stack; no web-font CDN.
- Third-party code is vendored in `js/vendor/` (exempt from size checks). No CDN for
  anything the UI needs to work. External images and map tiles degrade gracefully.
- Hosting: Cloudflare Pages, connected to a private GitHub repo; output directory `site`,
  no build command. Server code lives in `functions/api/*.js` at the repo root (Pages
  Functions, same origin, so no CORS).
- Production address: `https://zimpost.com/` (Pages custom domain, owner's Cloudflare zone).
- The BetterVolunteer test site is NOT hosted here: it goes on `test.bettervolunteer.org`
  (PLAN decision 14). Never add a path or proxy for it to this app.
- Production deploys only from `main`. Install the iPhone app only from the production
  address; `feat/*` preview addresses are for testing, never for the Home Screen.
- `package.json` exists only to mark `.js` as ES modules for `node --check` in CI.

## Data and privacy (hard rules)
- No secrets in code, logs, URLs, commits or chat. Keys live as Cloudflare Pages secrets
  (`env.*`). `scripts/check.py` fails on common key and private-calendar-link patterns.
- The repo holds no personal values: no home city, places, tickers or calendar links. They
  are typed on the phone in Settings and stored on the device only (`js/lib/store.js`).
- Personal values travel to `/api/*` in a POST body, never a query string.
- `/api/*` functions: host allowlist, no logging of request bodies, an app-key header
  checked against `env.APP_KEY`, edge caching of public feeds.
- No new data collection (location, analytics, accounts) without the owner's decision.
  Weather uses a city the owner types, not phone location.
- AI text is labelled "AI note, may be wrong". Wikipedia text keeps its attribution.

## Update delivery (global rule 9)
- `sw.js` reads `asset-manifest.json`; its `version` names the cache. Never bump by hand:
  run `python3 scripts/build-manifest.py` after any change to shipped files.
- On return to the app (`visibilitychange` to visible): `registration.update()` and a
  no-store fetch of `asset-manifest.json`. iOS has no install prompt; this is the path.
- Reload to a new version only when no input is unsaved; otherwise show "Update ready".
- A version line is always visible (footer of the main screen).
- Start address is fixed in `manifest.webmanifest` (`start_url: "./"`). If it ever moves,
  the old address redirects (`_redirects`) and the change is recorded in PLAN.md.
- Storage: `store.js` has a schema version and migrations from v1. Changes are additive.
  User data never lives in the release cache.

## Guards (`python3 scripts/check.py`, run before every commit; CI runs it on every PR)
- parse: every JS file in `site/js/` and `functions/` parses (`jsc -m` locally, `node --check` in CI).
- size: source files at most 1,500 lines and 100 KB. Split by feature before adding more.
- bytes: `CLAUDE.md` 12 KB, `docs/PLAN.md` 60 KB, `docs/HANDOFF.md` 6 KB.
- manifest: `site/asset-manifest.json` equals a fresh rebuild (new, changed or deleted files).
- secrets: no key, token or private calendar link patterns in tracked text files.
- Guards green is not a parse check of the logic; also test on the real screen.

## Verification (proof, not claims)
- Layout and screenshots: headless Chrome over CDP at 375px and desktop. The built-in
  browser pane is always `document.hidden`; use it only for `javascript_tool` numbers.
- A slice is done only when its done criterion is shown on the real rendered screen, and
  for install or update work, on the owner's iPhone Home Screen.
- Local preview: `.claude/launch.json` entry `myday` (python static server for `site/`, port 8765).
  Pages Functions do not run locally without Node; test `/api/*` on a Pages preview deploy.

## Git
- `main` is the integration branch. Work on `feat/<slice>` branches, PR into `main`.
  Never commit to `main` directly unless the owner authorises it in-session.
- Stage named files only (never `git add -A`). Check branch and status before committing.
- Push finished feature branches without asking; never merge without the owner.
- Delete branches after merge. `asset-manifest.json` is a shared hot line: branches that
  change shipped files are stacked, not parallel.

## Sessions
- One slice per session. Open the session in this folder (`/Users/zim/Claude Code/MyDay`),
  on Sonnet for building, Opus for planning. Run `/slice`, finish with `/handoff`.
