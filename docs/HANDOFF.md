# Handoff: 2026-12-26 (DS-1 tokens live; earlier in git)

## Shipped
- DS-1 slice 1: approved tokens, design page `docs/DESIGN.md`, card corner 24. PR 211, `5266436`. Live, version `6b8d65f376`.
- The CSS bundle drops comments (158 KB budget: about 16 KB free). Font test waits for the painted font.

## Verified
- CI green; a checker who did not build it compared old and new at 375 and 1440 px, light and dark: only the corners differ.
- Live 375 px, Settings: corner 24, no sideways scroll.

## Not done / known issues
- Gravitiest link: shipped in PR 212 (plain link to the games site, no data passed).
- Browser tests `test_font` and `test_targets` failed once locally and passed on rerun.
- Older: Hebrew "!" on Now card; week and month cells clip names at 375 px; News card "Needs attention";
  encoded-path headers (workspace `reports/zimpost-open-items-2026-12-26.md`).

## Playbook changes
- Section 7: CSS bundle and font-test lessons. Section 9: games link request.

## Open decisions (need the owner)
- None.

## DS-1 Today A (branch `feat/ds1-today`)
- Checked: check.py, browser tests, an independent checker at 375 and 1440 px, light and dark. Its faults
  (double tap ticked two tasks, wrong message on failed reopen, stray line, check icon) fixed in `1faa107`.
- Open: boot JS nearly full; an ongoing overnight event sits under Morning; overlap bars differ from the picture;
  one unexplained single failure each in `test_dayline` and `test_ring` (FONT=wide), both passed on rerun.
- Not verified: a real iPhone, screen reader, 200 percent text. PR, CI and live proof: see the PR.

## Next session prompt
> Model: Sonnet. Effort: medium. Zimpost. Worktree `.claude/worktrees/zp-ds1-today`, branch `feat/ds1-today`, PR 213.
> Read CLAUDE.md, this file. 1. PR 213 is NOT merged: CI job `browser` is red (run 52025032733), one check:
> `test_today.py` today-375 "MP-3: both Next items are above the tab bar, with the weather reading", 721 of 713.
> Passes locally; Linux fonts are wider. Likely cause (not proven): the larger day name or the taller ring room in
> `screens/today.js`. Reproduce with wider fonts, gain 8 px or more, run the guards, one push, merge on green,
> check zimpost.com, report to the CEO chat, ask the iPhone check.
> 2. Planning brief `/Users/zim/HQ/briefs/planning-2026-12-26.md` (planning only, top 5 to the CEO chat). Not started.
> CI `browser` job takes about 26 minutes. CEO chat: line 1 of /Users/zim/HQ/CEO-NOW.md.
> One headless Chrome at a time: lock /private/tmp/claude-chrome.lock.
