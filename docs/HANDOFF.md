# Handoff: 2026-12-24 (ZP-START-1; earlier in `docs/PLAN-DONE.md`)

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
- One browser check FAILS in `test_today`, so CI is red: the Next card title sits under the fold (375 px: 766 px,
  limit 713; 1440 px: 868, limit 812). The taller sky causes it. Decide with the look: a shorter sky, or accept
  that the sky names the next thing and change the check. Layout shift median there is close to the 0.1 limit.
- Not proven: live weather with a real key, iPhone Home Screen, finger drag, VoiceOver. At 375 px the full Next
  card is partly under the tab bar; the sky names the event.

## Before (MP-1c, merged)
- PR 199 and 200: each Today card takes the shape of its content (`docs/mp1c-card-shapes.md`).
- MP-1b (PR 196): heavy-rain line 7.6 mm/h is ESTIMATED; other-zone clock changes may shift times by 1 h.

## Playbook changes
- One trap line in section 7 and one decision in section 9 (ZP-START-1).

## Still open from before
- ZP-RD2-1b: at 320 px a date at twice its size is cut off.
- ZP-P3: a rollback to an older build would not see the moved key.

## Open decisions (need the owner)
0. The start screen (PR on `feat/sky-start`): merge, change the look, or drop.
1. Group colour no longer shows on Today tiles: keep it so? Recommended: yes (calm look).
2. Own sky photo in the backup file or not (MP-6); the photo list before any download.
3. On the phone: Stocks key, calendars, notes folders, quiz; the P4 and P3 update paths.
4. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
5. Legal list (`docs/news-design.md` 11, 14.5), child accounts, sharing gates: the owner decides.
6. Rich news N-1 to N-5; ZP-WXPROXY; family command centre Q1, Q3 to Q5, Q7, Q8; Nightaroo gates G-* and NR-Q1 to Q7.

## Next session prompt
The CEO session picks the order. MP-3 waits behind the start screen.
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Act on the owner's answer on PR `feat/sky-start` (ZP-START-1).
> Done when: the answer is carried out, shown at 375 px and desktop, and a checker passes.
