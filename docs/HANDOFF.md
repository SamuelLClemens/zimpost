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

## DS-1 Today A: state (branch `feat/ds1-today`, not pushed, no PR)
- Verified locally (reported by the build helper, not re-run by the manager): check.py; test_ring (375, wide font,
  320, 1440), test_steady, today, today_tiles, postmark, a11y, a11y_forms, targets, taps, bar_slot, rtl, dayline, shell.
- Not verified: independent checker, manager's own look at the screenshots, CI, live site, a real iPhone.
- Open: boot JS has 15 bytes free; an empty day shows about 65 px blank inside the sheet; `art.dial` in
  ring-draw.js is unused; events show a calendar icon (the picture shows category icons).

## Next session prompt
> Model: Sonnet. Effort: medium. Continue in worktree `.claude/worktrees/zp-ds1-today`, branch `feat/ds1-today`.
> Read CLAUDE.md, this file, docs/DESIGN.md, docs/IDEAS.md (last section).
> 1. DS-1 Today A: run check.py; have a checker who did not build it compare 375 and 1440 px, light and dark, with
>    the approved picture (SHOTS=dir with test_ring.py); one push, PR, merge on green, prove live. Tasks still show
>    twice (sheet and Now/Next) until part B puts Later and Drop on the row.
> 2. Then "Header and taps" and the ring slices (top screen and circle first), then DS-1 Today B.
>    Owner answers of 2026-12-26 are in docs/IDEAS.md (bank file import, recovery code, QR sharing).
> Weekly stop: 75%. Questions and reports go to the CEO chat (line 1 of /Users/zim/HQ/CEO-NOW.md).
