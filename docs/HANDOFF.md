# Handoff: 2026-12-25 (MP-3 short Today; earlier in git)

## Shipped
- MP-3, a short Today: one large thing, two small ones, then an end; Today, Later or Drop for due tasks; This Evening;
  a fuller backup that restores on an empty phone. Spec and limits: `docs/mp3-short-today.md`. Branch `feat/mp3-short-today`.
- Also live: news and sports folding (PR 207).

## Verified
- `check.py` green; Today and backup browser tests green. A reviewer who did not build it could not lose a task in any test
  (old and new backup files, empty profile, failed and full storage, midnight, offline). Screen mark 40 of 50, the bar, with no margin.

## Not done / known issues
- A very long title, and 320 px width, do not fit the first screen. "Next" answers take two taps.
- Undo focus in the To-do, Shopping and Calendar cards is untested. With storage still full, an undone Drop can return to the bin.
- Not tried: a real iPhone or Safari, a screen reader, real key presses.
- CSS budget: about 60 bytes left. The next style change needs a cut first.
- Still open from before: see git history of this file (games stage 1, home page plan HR, PR 202, MP-1b and MP-1c limits).

## Playbook changes
- None.

## Open decisions (need the owner)
1. Home page plan and design questions, closing PR 202.
2. Games stage 1. On the phone: heading typeface, Stocks key, calendars, notes folders, quiz, update paths.
3. `www.zimpost.com` redirect; Cloudflare Web Analytics off; Google OAuth client.
4. Legal list (`docs/news-design.md` 11, 14.5), child accounts, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and MP-4 in `docs/MASTER-PLAN.md`. Build MP-4, a true first day. Do not start MP-5.
> Done when: a test person without a key has a working day and the privacy table matches the real network calls.
> The ring belongs to its own chat: do not touch it.
