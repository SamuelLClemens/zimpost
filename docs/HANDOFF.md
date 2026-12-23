# Handoff: 2026-12-23 (ZP-RD2-MOCK; ZP-QUICKADD-2 PR 189; earlier in `docs/PLAN-DONE.md`)

## ZP-RD2-MOCK, three mock-ups and the owner's pick (2026-12-23, docs only)
- One page, three directions for the new Today: A Window, B Dayline, C Post. In the repo:
  `docs/mockups/zp-rd2-2026-12-23/index.html` (hash `#dark-night` and so on sets theme and sky).
  Owner's private page: https://claude.ai/artifact/Gke1NTqZPondkt9YpGSp8R. Skies are drawings.
- Proof: headless Chrome at 320, 375 and 1440 px, light and dark: no sideways scroll, no target
  under 44 px. Two fresh critics (Sonnet): round 1 A 24, B 28, C 32 of 50 with 15 faults, all
  fixed; round 2 A 31, B 33, C 36. Weekday text on a white picture: A 7.0, B 6.7 to 1 (measured).
- Owner's pick (form): Dayline as the base, mixed with the best of the others, the most
  customisable; no postcard look, no chips. Fraunces yes. Sky photos: public domain only.
- Owner idea, same day: blind plans from Gemini and GPT first (`docs/zp-rd2-outside-prompt.md`),
  then compare and mix. Build plan and slices: `docs/zp-rd2-build.md`.
- Not done: no real photos (nothing downloaded), not tested with very large text or on an iPhone.
- Playbook changes: section 9, two lines (pick, outside-plan idea); section 7, one line (mock-up checks).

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
1. ZP-RD2: bring back the Gemini and GPT answers. Later: own sky photo in the backup file or not;
   the photo list before any download.
2. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; the
   P4 update path; saved key and calendars after the P3 update.
3. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
4. Legal list in `docs/news-design.md` 11 and 14.5, child accounts, sharing gates: the owner decides.
5. Rich news N-1 to N-5; ZP-WXPROXY yes or no. Family command centre Q1, Q3, Q4, Q5, Q7, Q8.
6. Nightaroo gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT; NR-Q1 to NR-Q7 (owner desk).

## Next session prompt
> Open in: /Users/zim/Claude Code/MyDay. Read CLAUDE.md, docs/HANDOFF.md, docs/zp-rd2-build.md.
> Slice ZP-RD2-COMPARE: the owner pastes the Gemini and GPT answers to
> `docs/zp-rd2-outside-prompt.md`. Score each and our plan with a fresh critic on the owner's five
> words, list what each does better, write one mixed design into `docs/zp-rd2-build.md`, show it as
> a 375 px mock-up, ask the owner by form. No app code.
>
> Rules for this session:
> - Model and effort: Fable, high (subagents Sonnet or Haiku). One slice only: ZP-RD2-COMPARE. Done when: the owner has said yes to one mixed design and the slices are updated.
> - Work in your own worktree on a branch. Never commit to main. Stage named files only.
> - When CI is green and the PR is mergeable: merge it yourself (squash; no `--delete-branch` in a worktree), pull main, report the merge commit. Never bypass a check.
> - GitHub Actions budget: run every guard locally first, push once when finished, no push to test CI, no rerun without a reason.
> - Check register: look up before any check, add a row after, tagged with your model ID.
> - Start no other sessions. Questions only by form, or in the newest `reports/owner-desk-*.md`.
> - No write to a live database, DNS or account without the owner's yes in this session.
> - No secrets, tokens or personal data in code, logs or replies. No em dashes.
> - Verify on the real screen (375 px too). Run /handoff when the slice ships or at 150k context.
