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
- Older: Hebrew "!" on Now card; week and month cells clip names at 375 px; News card "Needs attention".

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

## ENG-3 Faster checks (branch `feat/eng-3-faster-checks`, built 2026-12-27, not pushed)
- The browser tests run in four jobs side by side (`browser-1` to `browser-4`); the last job `browser` fails unless all four pass.
  Same 38 test files and 59 commands as before. Measured before: 27 to 29 minutes. ESTIMATED after: about 8 minutes; unknown until the first run.
- Guard `ci-parts` (`scripts/check_ci_parts.py`): every test file is in exactly one part. A new test goes into the part with the most room.
- Open: five test files ran in no job before and still do not (`NOT_IN_CI` in the guard): owner decision. The planted-fault run and the clean run in CI are still to do.
- `test_past_installs.py` waits for the worker, not for 3 s.

## Next session prompt
> Model: Sonnet. Effort: medium. Zimpost. Read CLAUDE.md, this file, docs/DESIGN.md, docs/IDEAS.md (last two sections).
> 1. DS-1 Today A is merged (PR 213, `2ac14bc`) and live. The iPhone check was asked for through the CEO chat.
> 2. The plan is written: `docs/MASTER-PLAN.md`. Its part C is the only order; part D has each slice.
>    The owner approved it on 2026-12-27 (relayed). The order changed on 2026-12-27 (owner approved, relayed): see part J. OPS-2 is done.
>    ENG-1 is built (start code 185,444 of 198,000 bytes; quick add typing, drag, add to shopping and the update check load after the first paint; `test_start_room.py` guards it). Next: ENG-3, then ENG-2 with LOOK-0, SAFE-0 with FAULT-1, HEAD-1. The owner checks the real iPhone once, when the plan is built.
> CEO chat: line 1 of ~/HQ/CEO-NOW.md. One headless Chrome at a time: lock /private/tmp/claude-chrome.lock.
