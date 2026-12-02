# Handoff

## 2026-11-30: kickoff
- Shipped: project skeleton. Published files live in `site/` (Pages output directory). `CLAUDE.md`, `docs/PLAN.md` (interview answers, decisions,
  sources, design tokens, 12 slices), guards (`scripts/check.py`), manifest builder, CI
  (`.github/workflows/guards.yml`), `.claude/launch.json`. No feature code.
- Verified: `python3 scripts/check.py` passes; a broken JS file, an unlisted shipped file
  and a fake key each make it fail.
- Not done: no GitHub remote and no Cloudflare Pages project yet (owner steps, slice 1).
- Open decisions for slice 1: the owner approves two merges to `main` (the shell, then a
  small change that proves self-update). The phone installs only from production.
- 2026-12-01: the owner chose to merge work (Outlook) and personal (Google) calendars into
  one list in slice 3. Before slice 3, the owner asks the work IT team whether publishing
  the work calendar is allowed.
- Note for the owner: news images, maps and under-covered places arrive in slice 4; the
  first news cards (slice 2) are mostly text.

## 2026-12-02: domain, stocks, BV test site (docs only)
- Decided with the owner: zimpost.com (already in the owner's Cloudflare) is the production
  address, attached as a Pages custom domain in slice 1 (PLAN decision 13). Stocks moved
  into Milestone 1 as slice 3b (decision 15). The BetterVolunteer test site goes on
  `test.bettervolunteer.org`, not on zimpost.com (decision 14); that is BetterVolunteer
  project work, not My Day.
- Not done: no code; no GitHub remote or Pages project yet.

## 2026-12-02: slice 1 code built (branch feat/1-shell-weather, PR open)
- Built: installable shell, weather by typed city (Open-Meteo), Settings, self-update
  (sw.js?v=<manifest version>, reload only when no input is unsaved, else "Update ready").
- Verified locally: guards, `jsc -m` on every JS file, weather rendered at 375x812 with no
  horizontal overflow, a simulated deploy reloaded the page to the new version and removed
  the old cache, an unsaved Settings edit blocked the reload and showed the chip.
- Not done (owner steps): Cloudflare Pages project, zimpost.com custom domain, install on
  the iPhone from https://zimpost.com/, then a second merge to prove the update on the phone.

## Next: finish slice 1 (owner steps)
Open a new session **in `/Users/zim/Claude Code/MyDay`** on **Sonnet**, then paste:

```text
/slice
Slice 1 of docs/PLAN.md: installable shell, weather, self-update. Read CLAUDE.md, this
handoff, and in docs/PLAN.md only section 8 slice 1, section 6 and decisions 4, 7, 8.
Branch feat/1-shell-weather. Owner steps (private GitHub repo, Cloudflare Pages with
output directory site, then custom domain zimpost.com) one tiny step per message, asked with AskUserQuestion. Install on
the iPhone only from https://zimpost.com/ (decision 13); ask the owner to approve each merge to main.
Done when the Home Screen app shows weather for the owner's city and picks up a second
merged change on return. Start no other sessions.
```
