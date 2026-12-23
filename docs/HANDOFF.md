# Handoff: 2026-12-23 (ZP-RD2-COMPARE done; earlier in `docs/PLAN-DONE.md`)

## The new plan, ZP-RD2-COMPARE done (2026-12-23, docs only)
- `docs/MASTER-PLAN.md`: 60 ideas from the Gemini, GPT and Zimpost plans, judged with the names hidden
  by five members. The owner said yes to the plan and the order (MP-1 to MP-19).
- Owner decisions: playbook section 9. Calendars and Gmail and Outlook sign-in stay (MP-8b, MP-8c).
- Every feature the owner named has a place: section 4b (new slices 6b, 7b, 8d, 14b, 14c, 16b).
- The repository is public: audit scores and personal details stay out of it.
- True today: calendars work by secret link, read only. Gmail sign-in is a test button that saves
  no sign-in; Outlook sign-in is not built.
- Not done: no app code; nothing tried on the owner's iPhone.
- Playbook changes: section 1 (read the slice row in the new plan), section 9 (four decisions).

## ZP-RD2-MOCK (2026-12-23, docs only)
- Mock-ups in `docs/mockups/zp-rd2-2026-12-23/`; the owner picked Dayline
  mixed with the best of the others. Details: `docs/zp-rd2-build.md`. The sky header (ZP-RD2-1) is merged (PR 192).

## ZP-QUICKADD-2, quick add never saves a wrong day or time (2026-12-23, PR 189, d04a9f8)
- Never a guessed day or time; a part that was not understood is named before saving; the time
  shows on Calendar and Search. Live as version 7ad48082b3.
- Proof: 16 study wordings in `scripts/test_quickadd_parse.js` (15 right, 1 asks, 0 wrong);
  `scripts/browser/test_quickadd.py` 29 of 29 at 375 and 1440. Open idea: a real repeat ("every Monday").

## ZP-RD1, pages and the way home (2026-12-21)
- `#/c/<card id>` (`screens/card-page.js`), `#/missing` (`screens/not-found.js`), Home scroll kept,
  calm light tokens, `docs/DESIGN.md`. Test `browser/test_card_pages.py`. Today round: critic 84 of 85.
- Open faults from that round are replaced by ZP-RD2 (new Today).

## Earlier (see `docs/PLAN-DONE.md` and git history)
- ZP-BAR1: `lib/bar-slot.js` decides which bar shows; test `test_bar_slot.py`. After CSS edits run
  `build-css.py`, then `build-manifest.py`.
- ZP-SKYLINE: `lib/skyline-calc.js` (sun times, pure), `lib/skyline.js`; move `.sky` as one piece.
- ZP-TODAY-B: `lib/today-rank.js`, `lib/today-plan.js`, `screens/today.js`, `lib/today-more.js`.
- Canvas and picks: `docs/redesign-canvas-2026-12-18.md`. Nightaroo: `docs/nightaroo-in-zimpost.md`.

## Still open from ZP-P3 (secret store, PR 99)
- A rollback to an older build would not see the moved key. Not yet checked on the owner's iPhone.

## Open decisions (need the owner)
1. Own sky photo in the backup file or not (MP-6); the photo and typeface list before any download.
2. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; the
   P4 update path; saved key and calendars after the P3 update.
3. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
4. Legal list in `docs/news-design.md` 11 and 14.5, child accounts, sharing gates: the owner decides.
5. Rich news N-1 to N-5; ZP-WXPROXY yes or no. Family command centre Q1, Q3, Q4, Q5, Q7, Q8.
6. Nightaroo gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT; NR-Q1 to NR-Q7 (owner desk).

## Next session prompt
> Open in: /Users/zim/Claude Code/MyDay. Read CLAUDE.md, docs/HANDOFF.md, `docs/MASTER-PLAN.md` sections
> 4 and 6, and docs/zp-rd2-build.md. PR 192 (sky header) is merged.
> Slice MP-1, the rest: every card on Today gets the form its content needs (idea 29, RD2-3), loading
> shapes, Fraunces (ZP-RD2-1b: ask before the download).
>
> Rules for this session:
> - Model and effort: Sonnet, medium. One slice only: MP-1. Done when: no two neighbouring cards look alike and text is readable on every sky, at 375 px and wide, on the real screen.
> - Work in your own worktree on a branch. Never commit to main. Stage named files only.
> - When CI is green and the PR is mergeable: merge it yourself (squash; no `--delete-branch` in a worktree), pull main, report the merge commit. Never bypass a check.
> - GitHub Actions budget: run every guard locally first, push once when finished, no push to test CI, no rerun without a reason.
> - Check register: look up before any check, add a row after, tagged with your model ID.
> - Start no other sessions. Write owner questions to the newest `reports/owner-desk-*.md`, then keep working.
> - No write to a live database, DNS or account without the owner's yes in this session.
> - No secrets, tokens or personal data in code, logs or replies. No em dashes.
> - Verify on the real screen (375 px too). Run /handoff when the slice ships or at 150k context.
