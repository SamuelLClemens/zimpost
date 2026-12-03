# Handoff

## 2026-11-30 to 2026-12-01: kickoff and slice 1 build (summary)
- Skeleton, guards (`scripts/check.py`), CI, manifest builder, then slice 1: installable shell,
  weather by typed city, Settings, self-update (reload only when no input is unsaved).
- Verified locally: guards, `jsc -m`, 375x812 render, simulated deploy reload, unsaved-edit chip.
- Owner chose one merged calendar (Google plus Outlook); IT answer on publishing the work
  calendar is still needed before the calendar slice.

## 2026-12-02: Zimpost widget platform plan (docs only)
- Shipped: `docs/PLAN.md` rewritten as the Zimpost widget platform: widget contract, card
  shell, layout model, quiz and presets, retro-modern look, nine widgets, household sharing
  design (records, roles, encrypted KV sync, invite codes, revocation), 20-slice roadmap with
  milestones M0 to M3. `CLAUDE.md` updated with the widget, sharing and advice rules.
  `docs/RESEARCH.md` is the evidence base.
- Defaults the owner has not confirmed (PLAN decisions 18 to 21, marked DEFAULT): stack then
  grid; local-first with optional encrypted sync; stocks data plus sourced consensus only; ICS first.
- Open owner decisions: PLAN section 12 (stripe hues, font, admin sight of a child's space,
  invite-code joining, work calendar policy). Legal and child-data questions: Omer Hanegbi or Omri Siri.
- Not done: no code changed. The iPhone install and second-merge update proof from slice 1 is
  not recorded anywhere; confirm it first.
- Old slice numbers map to new ones (PLAN section 10, renumbering note).

## Session board (2026-12-02)
- zimpost-plan: finished; PR 4 merged (plan, CLAUDE.md, handoff).
- zimpost-cloudflare: in progress. Pages deploy succeeded (17 files). The `*.pages.dev` address
  is not recorded and a survey found `zimpost.com` does not resolve (no DNS answer), although
  PLAN section 13 says the domain step is done. Verify before slice 2.
- Slice 2 session: not started (needs the owner's go).
- Outstanding: slice 1 iPhone install and second-merge update proof; PLAN section 12 decisions
  (defaults 18 to 21, stripe hues and font, admin-parent visibility, invite codes, work-calendar
  IT policy). Legal questions: Omer Hanegbi or Omri Siri.

## 2026-12-02: slice 2 retro-modern look (merged, PR 7; logo PRs 8 and 9)
- Tokens, stripe band, contrast guard (`scripts/check_contrast.py`). Sun orange is 2.83:1 on cream,
  so buttons carry a 1px `--accent` edge. `zimpost.com` serves main.
- Owner: iPhone install and update proof NOT done yet ("later today", 2026-12-03).

## 2026-12-03: slice 3 widget core and minimize (merged, PR 11, `b10c247`, live `ba73ea2870`)
- New: `js/lib/{registry,cards,pieces,layout}.js`, `js/widgets/weather.js`, `css/cards.css`.
  `store.js` schema 2 adds `layout` (one weather card); place, units kept. `today.js` renders the stack.
- Pieces in IndexedDB `zimpost`/`pieces`, pid `p-<cid>`, `sid: "me"`, `level: "private"`; memory
  fallback when IndexedDB throws. `ctx.api()` rejects until slice 9. No menu, move or edit (slice 4).
- Proof: headless Chrome over CDP against a scratch copy of `site/` with test-only widgets (sync
  throw, async rejection, missing module), an unknown type and a canned forecast: 20 of 20 checks,
  run twice. Migration from schema 1, minimize measured (body height 0), reload, simulated deploy
  (version line and worker changed, card still folded), Retry re-runs, unknown card kept with all
  fields, IndexedDB blocked, no overflow at 375 and 1280, light and dark shots.
- Not verified: real iPhone.

- GitHub Actions has never run in this repo (0 runs): `guards.yml` does not execute; guards run
  locally only. Owner settings item.

## 2026-12-03: owner redirect (docs only)
- Owner: the live page looked empty. New order (PLAN decisions 28, 29, section 10 build order):
  2b logo palette, 5 full Mekonging weather port, 13a calendar design (Opus), 13 calendar card,
  13b and 13c Gmail and Outlook sign-in with "Show only" link fallback, then the rest.

## Next: slice 2b (logo palette), then slice 5 (Mekonging weather port)
Slice 4 (move and edit) needs the owner's iPhone for touch; build it after the phone check.
