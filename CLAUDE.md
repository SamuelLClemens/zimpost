# Zimpost: single source of truth
@docs/PLAYBOOK.md
A phone-first widget platform (PWA) the owner opens every day. Every widget is a card that can
be minimized, moved and edited. Personal first; later the household shares pieces "like Lego".
Formerly "My Day"; the folder and repo history keep that name.

Milestones: M1 daily use (slice 13), M2 personal complete (15), M3 household (20).
Only build order: `docs/MASTER-PLAN.md` part C. Decisions: `docs/PLAN.md`; backlog: `docs/BACKLOG.md`; merged: `docs/PLAN-DONE.md`. Research: `docs/RESEARCH.md`. Last session and next
prompt: `docs/HANDOFF.md`. Start each session from this file, the handoff and the files the
slice names. Never read the whole repo.
Rollback, restore and running cost: `docs/ops.md`. Daily live check: `.github/workflows/uptime.yml`.

## Owner
- Not technical. Short text, pictures, one small step per message.
- Every question to the owner goes in one AskUserQuestion form with a "You decide" option.
- Owner steps (accounts, sign-ins, secrets) are done by the owner. Claude never types or
  sees passwords, API keys, calendar links, the app key or recovery codes.
- Legal, consent, contract or child-data questions: the owner decides; Claude gives no legal advice, presents neutral options.

## Stack (no build step)
- Everything the phone loads lives in `site/`, the only folder Cloudflare Pages publishes.
  Docs, scripts and `functions/` stay outside it. Paths below are inside `site/`.
- Plain ES modules. `index.html` loads `js/app.js` (router, at most 300 lines), which loads
  screens from `js/screens/`, widgets from `js/widgets/` and helpers from `js/lib/`.
- Styling: `css/tokens.css` (colour, type, spacing, radius, light and dark) plus per-area CSS.
  No inline styles. System font stack; Fraunces for display, self-hosted (`docs/fonts.md`). No CDN.
- Third-party code is vendored in `js/vendor/` (exempt from size checks). No CDN for anything
  the UI needs. External images and map tiles degrade gracefully.
- Hosting: Cloudflare Pages from the PUBLIC GitHub repo; output directory `site`, no build
  command. Server code lives in `functions/api/*.js` and `functions/_lib/` at the repo root
  (Pages Functions, same origin, no CORS).
- Production address: `https://zimpost.com/`. Production deploys only from `main`. Install the
  iPhone app only from production; `feat/*` preview addresses are never installed.
- The BetterVolunteer test site is NOT hosted here (`test.bettervolunteer.org`, PLAN decision 14).
- `package.json` exists only to mark `.js` as ES modules for `node --check` in CI.
- Tales section (provisional product name, design `docs/nightaroo-in-zimpost.md`): its own entry `site/tales/`, own worker,
  own version line (`python3 scripts/tales/build_manifest.py`, not the root builder). The name lives only in `site/tales/js/brand.js`.
  Guards `scripts/tales/check_name.py` and `check_folder.py` run from `scripts/check.py`; the route and API path stay neutral.

## Strings (ZP-I18N1)
- Words a person reads come from `site/strings/en.json` through `js/lib/i18n.js` (`t(key, vars)`; only `en` is allowed in `LANGS`). Home, News and Checkup are moved; guard `strings` in `scripts/check.py`. Widgets still carry their own text until ZP-I18N2.
- Today (ZP-TODAY-B): Now, Next, Later from `lib/today-rank.js` and `today-plan.js`; cards are tiles (`renderStack` `tiles`, open state is view only). No streak, no loss counter, no red "missed" state.

## Widget platform rules (PLAN section 6)
- One ES module per widget: `js/widgets/<id>.js` exporting `manifest` and `render(host, ctx)`.
  The core loads widgets lazily from the registry and never imports one directly.
- A widget touches only `host` and `ctx`: storage through `ctx.piece`, network through
  `ctx.api()`, no globals. A thrown error shows "This card could not load. Retry"; the rest of
  the page keeps working.
- The card shell (core) owns minimize, move, edit sheet, add gallery and remove with 30-day undo.
  Edit forms come from `manifest.configFields`; no per-widget form code.
- Layout and data are separate: layout (`layout.v1`: cards, order, collapsed, size, span) is
  personal and per device; a piece's data is the sync and sharing unit. One ordered list feeds
  the phone stack and the wide grid.
- Layouts never reset on an update. Migrations are additive and numbered. An unknown widget
  type is kept and shown as "Update needed".
- Every record carries `pid`, `sid`, `level` from the first widget, fixed to personal values
  (`sid: "me"`, `level: "private"`) until slice 16, except received records (`sid: "recv"`,
  `level: "received"`, `docs/sharing-design.md` 5.1); an unknown value is refused, never defaulted.
- Presets and quiz answers are data in `js/lib/presets.js`, not code.

## Look (PLAN section 7)
- Retro-modern, the logo sets the palette (decision 29): cream day, ink night, logo bands mark
  card groups, logo orange is the only primary-action colour, red for danger only.
- Contrast 4.5:1 for text, 3:1 for stripes and chart colours; 44 px targets; reduced motion honoured.
- Colour changes also go in `manifest.webmanifest` (splash) and the `theme-color` metas.

## Data and privacy (hard rules)
- No secrets in code, logs, URLs, commits or chat. Keys live as Cloudflare Pages secrets
  (`env.*`). `scripts/check.py` fails on common key and private-calendar-link patterns.
- The repo holds no personal values: no home city, places, tickers or calendar links. They are
  typed on the phone and stored on the device only (`js/lib/store.js`, IndexedDB for pieces).
- Personal values travel to `/api/*` in a POST body, never a query string.
- `/api/*` functions: host allowlist, no logging of request bodies, an app-key header checked
  against `env.APP_KEY` (weather alone also answers without one, capped), edge caching of public feeds.
- No new data collection (location, analytics, accounts) without the owner's decision.
- A calendar link is a secret. Sharing a calendar shares events, never the link.
- AI text is labelled "AI note, may be wrong". Wikipedia text keeps its attribution.

## Sharing and sync rules (PLAN section 9; design only, not built)
Design only: no sync or sharing code exists (`docs/sharing-design.md`); these rules bind the build.
- Device storage is the source of truth. Sync must be optional, off by default, and store one
  encrypted blob per piece in Cloudflare KV. The server must never hold plaintext content.
- Encryption in the browser (Web Crypto): per-piece AES-GCM key, per-device ECDH key pair,
  keys wrapped per member. No crypto library, no key or token in any file, log or chat.
- Members join by a one-time invite code, no personal data. Revoking a member rotates the piece keys.
- Built today: backup export and import (`settings-backup.js`) is one plain file, no passphrase;
  it leaves out the app key, secret calendar links and private vault.
- `doc` pieces merge last-write-wins with a visible conflict copy; `log` pieces are append-only with
  tombstones. Nothing typed is silently dropped. No child account before the legal contacts answer.

## Stocks advice rules (PLAN section 8, widget 3)
- Show only third-party consensus with provider and "as of" date, plus user-configured
  mechanical indicators labelled "indicator". No own buy or sell call, no ranking, no
  affiliate links, a standing "Information only, may be delayed" line. Tickers never go in a
  URL, log or commit. `scripts/check_advice.py` (slice 12) enforces the wording.

## ZimplyTax (separate app)
- Lives in its own repo at `https://zimplytax.zimpost.com/`; ZimPost only links to it. No tax
  code or tax data in this repo (`docs/BACKLOG.md`, "ZimplyTax link").

## Update delivery (global rule 9)
- `sw.js` reads `asset-manifest.json`; its `version` names the cache. Never bump by hand:
  run `python3 scripts/build-manifest.py` after any change to shipped files.
- On return to the app (`visibilitychange` to visible): `registration.update()` and a no-store
  fetch of `asset-manifest.json`. iOS has no install prompt; this is the path.
- Reload to a new version only when no input is unsaved; otherwise show "Update ready". A new worker
  waits (no `skipWaiting` at install); it takes over and removes old caches only when the asking page
  is clean and every other window answers clean (`zp-activate` in `sw.js`). Test: `scripts/test_update.js`.
- A version line is always visible. Start address is fixed in `manifest.webmanifest`
  (`start_url: "./"`); a move needs a redirect and a PLAN entry.
- `store.js` has a schema version and additive migrations. User data never lives in the release cache.
- `site/_headers` is in the manifest: the service worker stores headers with each file, so a header
  change reaches installed copies only through a new version. Cloudflare adds its analytics script on
  the production host only (blocked by the policy, audit S4): test previews and production both.

## Guards (`python3 scripts/check.py`, run before every commit; CI runs it on every PR)
- parse: every JS file in `site/js/`, `site/oauth/` and `functions/` parses (`jsc -m` locally, `node --check` in CI).
- size: source files at most 1,500 lines and 100 KB. Split by feature before adding more. budget: boot JS (static imports from `app.js`) and `css/zimpost.css` stay under their byte budgets in `scripts/check_budget.py`; Today and the card pages load with the app, every other screen through `import()`.
- bytes: `CLAUDE.md` 12 KB and 150 lines, `docs/PLAN.md` 50 KB (decisions), `docs/PLAN-DONE.md` 20 KB, `docs/PLAN-history.md` 10 KB, `docs/HANDOFF.md` 6 KB.
- manifest: `site/asset-manifest.json` equals a fresh rebuild.
- secrets: no key, token or private calendar link patterns in tracked text files.
- csp: the `/*` policy in `site/_headers` stays strict; no `style=`, `on...=` or `<style` in shipped code
  (use a class, or `data-css` with `applyCss` from `js/lib/dom.js`). Also: contrast, console, advice, ci-parts, clock.
- tests: every `scripts/test_*.js` runs (`jsc -m` locally, Node in CI).
- browser: `python3 -I scripts/browser/test_*.py` drive headless Chrome over CDP (stdlib, no Node): update delivery with typed text, and storage failure. CI job `browser`; locally they need Google Chrome (`CHROME=path` overrides) and take about 1 minute each.
- Guards green is not a parse check of the logic; also test on the real screen.

## Verification (proof, not claims)
- Layout and screenshots: headless Chrome over CDP at 375px and desktop. The built-in browser
  pane is always `document.hidden`; use it only for `javascript_tool` numbers.
- A slice is done only when its done criterion is shown on the real rendered screen, and for
  install, update or touch work, on the owner's iPhone Home Screen.
- Local preview: `.claude/launch.json` entry `myday` (static server for `site/`, port 8765).
  Pages Functions do not run locally without Node; test `/api/*` on a Pages preview deploy.

## Git
- `main` is the integration branch. Work on `feat/<n>-<name>` branches, PR into `main`.
  Never commit to `main` directly unless the owner authorises it in-session.
- Stage named files only (never `git add -A`). Check branch and status before committing.
- Push finished feature branches without asking. Claude merges its own PR once CI is green and
  mergeable (owner rule, 2026-12-04: `git fetch`, `gh pr merge N --squash --delete-branch`); never bypass a check.
- Exception (D-S11, `docs/sharing-design.md` section 14; owner yes 2026-12-10): a PR touching share routes, crypto,
  `site/s/` or the 5.1 render paths merges only after an independent security review and the owner's written yes.
- Delete branches after merge. `asset-manifest.json` is a shared hot line: branches that change
  shipped files are stacked, not parallel.

## Sessions
- One slice per session, in `~/Claude Code/MyDay`. Sonnet for building, Opus for
  design (slices 16 and the crypto reviews). Run `/slice`, finish with `/handoff`.
