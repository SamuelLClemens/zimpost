# Handoff: 2026-12-24 (MP-1c; earlier in `docs/PLAN-DONE.md`)

## Shipped
- MP-1c, card shapes (PR 199, d0f4cbb, live d5f987855d): each Today card takes the shape of its content and
  waits at its own size; `docs/mp1c-card-shapes.md`. Fix for an empty gap without the app key: PR 200.
- Also: plain date for past tasks, half-typed text survives a close, long events stay on the day line.

## Verified
- `check.py` and all 40 browser test files; one independent checker, faults fixed or listed below.
- 375 px: facts cut off 4 before, 0 after. Shift on a first visit 0.071 to 0.085 before, 0.019 to 0.037 after;
  repeat visits 0.019 to 0.02 (before 0.002 to 0.01). Design critic 31 of 50 (target 40).

## Not done / known issues
- Not tried: finger drag on a phone, VoiceOver, full keyboard use, the live weather curve (needs the app key).
- Weather picture: hour labels sit far from the line, rain unlabelled. Uneven card heights on wide screens.
- MP-1b (PR 196): heavy-rain line 7.6 mm/h is ESTIMATED; other-zone clock changes may shift times by 1 h.

## Playbook changes
- One lesson added in section 7 (PR 199).

## Still open from before
- ZP-RD2-1b: at 320 px a date at twice its size is cut off.
- ZP-P3: a rollback to an older build would not see the moved key.

## Open decisions (need the owner)
1. Group colour no longer shows on Today tiles: keep it so? Recommended: yes (calm look).
2. Own sky photo in the backup file or not (MP-6); the photo list before any download.
3. On the phone: Stocks key, calendars, notes folders, quiz; the P4 and P3 update paths.
4. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
5. Legal list (`docs/news-design.md` 11, 14.5), child accounts, sharing gates: the owner decides.
6. Rich news N-1 to N-5; ZP-WXPROXY; family command centre Q1, Q3 to Q5, Q7, Q8; Nightaroo gates G-* and NR-Q1 to Q7.

## Next session prompt
The CEO session picks the order (`docs/MASTER-PLAN.md`, in force).
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for MP-3: fold Today to one large and two small things.
> Done when: shown at 375 and 1440 px, light and dark, saved card order kept. Out of scope: new data.
