# Handoff: 2026-12-30 (Zimpost manager change; earlier in git)

## Live on main
RAIN-1 (PR 229), ENG-4 test_font only (PR 230). Nothing below is live.

## Branches (worktrees under `.claude/worktrees/`)
| Folder, branch | State | Next step |
|---|---|---|
| zp-temp1, `feat/temp-1-in-icon` (PR 232) | TEMP-1 pushed; RING-LAYOUT `fa16d62` and round 2 WIP `dfc2621` local | Fix tests, new pictures, owner yes, upgrade proof, merge |
| zp-ds1b, `feat/ds-1b-today` (PR 231) | Checker fixes WIP `2a3f799` local | Ring test clean, rebase after PR 232, Linux pictures to owner BEFORE merge, upgrade proof |
| zp-voice, `fix/backup-voice` | WIP `0ba3ae4` local; fault reproduced, fix not yet run | Run `test_backup_voice.py`, `test_backup.py`, storage tests; add test to a CI part; Opus review; merge FIRST (before MP-7) |
| zp-mp7, `docs/mp-7-threats` | Design and owner answers `82dd3ea` local | Build MP-7 after the voice fix; independent review and owner written yes before merge |
| zp-calg, `feat/cal-g-calendar-look` | Layout logic `2723b5a` local, 26 tests | Build views per `docs/cal-g-build.md` |

## Round 2 test state (`dfc2621`)
Passed: check.py, test_ring 375 (164), test_targets (87). Failing, cause unknown: test_ring FONT=wide and WIDTH=320
(ends KeyError 'day'), test_steady 29/30, test_a11y 21/24, test_rtl 39/40, test_today 30/31; test_header not rerun.
Check against `fa16d62` first. The ring box check in `scripts/test_ring_draw.js` and the centring check were changed: review.
Ring 311 to 353 px, centre picture 193 to 251 px at 375. Pictures `round2-*.png` predate the last CSS fix.

## Owner, 2026-12-29 (typed in the old manager chat)
- "I want to make the circle as big as possible and the inner circle as well. can we get the ticks like you made but
  have the length of the tick be the percentage of the percipitation and also can you put the wind info between the sun
  and moon at the bottom and the amount of percipitation should go with the rain time in the same font and with the
  other text and the circle should be higher up on the page when the user clicks anywhere on the circle the info for
  that time is shown to the user all of the info"
- "make the lines for the rain as frequenty as we can get the reports on it" (relayed). Source: chance is hourly only;
  15-minute amounts exist, native only in parts of Europe and North America, not flagged. No new address needed.
- 3D and animated sun and moon: later, with the 3D work.
- Layout is NOT yet approved to go live. Rain lines are wanted. The earlier "Ship icons now" for TEMP-1 is in the same
  PR 232: show the whole new layout before merging.

## MP-7 answers (relayed): see `docs/mp-7-design.md` on its branch
D1 to D7 took the recommended option.

## Traps and tools
- Upgrade proof before every merge: `reports/zimpost-upgrade-proof/upgrade.py REPO WORKDIR` (workspace).
- One Chrome: lock `/private/tmp/claude-chrome.lock`. On 12-30 an empty lock from 15:39 had no test process; check before use.
- zp-eng2 holds two untracked Mac pictures from an earlier session: left alone.
- Voice fix limits: export can still be silently partial if the database is unreadable; new cap 100 MB; iPhone size unmeasured.
- UNDO-COVER (backup reminder covers Undo) is written in BACKLOG on `feat/ds-1b-today`.
- Not done: Obsidian notes for these owner decisions; DS-1B item 19 (13 or 15 px) pictures; ENG-4 20-run proof.

## Next session prompt
> Model: Sonnet. Effort: medium. Zimpost manager. Read CLAUDE.md, this file, the slice block in `docs/MASTER-PLAN.md`.
> Order: voice backup fix, then PR 232 (owner pictures), then DS-1B. Pictures before merge; no-loss proof each time.
> CEO chat: line 1 of ~/HQ/CEO-NOW.md.

## Playbook changes
- None.
