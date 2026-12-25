# Handoff: 2026-12-25 (ZP-START-1; page policies and offline worker; earlier in `docs/PLAN-DONE.md`)

## ZP-START-1: built, NOT merged (held)
- Branch `feat/sky-start`, PR 202 open. The CEO session holds the merge: the owner looks first. No new design round
  until the owner answers. Nothing is live.
- Built: sky photo by the hour, weather layer, sun and moon with real rise and set on the day line, Stocks one
  line until asked. Spec `docs/start-screen.md`. Own photos: ZP-START-2.
- Open faults: two large dark panels, plain photos, the weather layer reads as haze, "Now" card label beside
  "Free for", temperature strip 4 to 6 px off the time line. Scores stay outside this public repository.
- One checker run found seven faults (clock change, long title, other-zone times, Stocks tap, screen reader, cloud
  figure, photo with no town). All are fixed, and the
  recheck passes. Two minor points stay: with text-only zoom the date still clips, and a screen reader reads the
  sun and moon line again after the sky sentence.
- The fold check of `test_today` is fixed: Now sits directly under the sky, then the weather strip, then quick add.
  All browser test commands of CI pass locally. Trade-off for the owner: on a phone quick add now needs a scroll.
  The checker passed the screen before this move; the move itself has test proof and screenshots only.
- Not proven: live weather with a real key, iPhone Home Screen, finger drag, VoiceOver.

## Shipped
- Sign-in page carries its own content policy, plus a guard and a browser test | PR 203, e3fc627.
- Offline worker compares addresses in their plain form, plus a test | PR 204, 3e96fe5; live version 9835193576.
- Earlier today: MP-1c card shapes (PR 199, 200; `docs/mp1c-card-shapes.md`).

## Verified
- Each PR: `check.py`, CI green, an independent checker PASS; live files carry both changes.
- Live `/oauth/` loads with no console errors; response headers unchanged by PR 203.

## Not done / known issues
- `no-store` and `no-cache` folder rules apply only to plain addresses; a file cannot fix that.
- Less common address forms still get the home screen while offline, as before.
- A Habits test at 1280 px failed once on `main` (0d89879) and passed on the next two PRs: looks flaky.
- Games stage 1 is built and NOT published (`feat/games-gravitiest`, local only). It waits for the owner
  (owner desk, 2026-12-24). Reword its last docs commit before any push.
- MP-1c: not tried by finger drag, VoiceOver, full keyboard or with the live weather curve; weather picture hour labels
  sit far from the line; uneven card heights on wide screens.
- MP-1b (PR 196): heavy-rain line 7.6 mm/h is ESTIMATED; other-zone clock changes may shift times by 1 h.
- ZP-RD2-1b: at 320 px a date at twice its size is cut off. ZP-P3: a rollback would not see the moved key.

## Playbook changes
- ZP-START-1: one trap line in section 7 and one decision in section 9.
- Section 7: a folder rule in `_headers` is also written as a tag in that folder's page (guard `csp`).

## Open decisions (need the owner)
0. The start screen (PR 202): merge, change the look, or drop.
1. Games stage 1: see the owner desk.
2. Group colour no longer shows on Today tiles: keep it so? Recommended: yes (calm look).
3. Own sky photo in the backup file or not (MP-6); the photo list before any download.
4. On the phone: the new heading typeface, Stocks key, calendars, notes folders, quiz, the P4 and P3 update paths.
5. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
6. Legal list (`docs/news-design.md` 11, 14.5), child accounts, sharing gates.
7. Rich news N-1 to N-5; ZP-WXPROXY; family command centre Q1, Q3 to Q5, Q7, Q8; Nightaroo gates G-* and NR-Q1 to Q7.

## Next session prompt
The CEO session picks the order (`docs/MASTER-PLAN.md`, in force). MP-3 waits behind the start screen.
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Act on the owner's answer on PR 202 (ZP-START-1).
> Done when: the answer is carried out, shown at 375 px and desktop, and a checker passes.
