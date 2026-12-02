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

## 2026-12-02: slice 2 retro-modern look (branch feat/2-retro-look, PR open, not merged)
- Done: new `css/tokens.css` (names kept, `--surface-2`, `--accent-fill`, `--on-accent`, `--stripe-*`
  added), `css/app.css`, theme-color metas, manifest colours, stripe band, `scripts/check_contrast.py`
  wired into `check.py` (6 guards). Stripe hues fixed in PLAN section 7. `js/lib/theme.js` was not
  needed: metas are scoped by `prefers-color-scheme`, CSS follows the phone.
- Measured: sun orange is 2.83:1 on the cream page (fails 3:1), so buttons carry a 1px `--accent` edge.
  All text pairs 4.5:1 or more, stripes 3.10 to 11.61:1, stripe to sun orange distance 37.7 or more.
- Screens: headless Chrome CDP, 375 and 1440, light and dark, no horizontal overflow.
- `zimpost.com` resolves (Cloudflare, HTTP 200) and serves the app; live version equals main.
- Owner: iPhone install and update proof NOT done ("build first, install after"). PLAN section 12
  items "You decide": defaults 18 to 21, hues, font (system stack kept). Owner approves the look first.
- Not verified: iOS status bar on the Home Screen (style `default`), real phone.

## Next: slice 3, widget core and minimize
Open a new session in `/Users/zim/Claude Code/MyDay` on Sonnet after PR for slice 2 is merged; run `/slice`.
