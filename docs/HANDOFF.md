# Handoff: 2026-12-25 (home page design; earlier in git)

## Shipped
- Nothing live. Plan, working model, six pictures and test sheet for the new home page | branch `feat/home-redesign-plan`, docs only.
- HR-1, sums and tests that no page loads | branch `feat/home-ring` (`7798d4f`), local only, written before the owner's yes; dropped if the answer is no.

## Verified
- `check.py` green. Model in headless Chrome at 320, 375 and 1200 px, light and dark: no sideways overflow, no script errors;
  unit taps 10 of 10; every button of the private options page works.
- Two blind reviewers, mark 85, did NOT pass it: design 80 and 79, plan 83 and 79. Proven faults corrected afterwards, not scored again.

## Not done / known issues
- Not tried: a real iPhone, Android letters, a screen reader, a real finger, the five-second test with three people.
- PR 202 stays open and unmerged until the owner answers.
- Left as taste: `docs/home-redesign-brief.md`.
- From 2026-12-24, still open: Games stage 1 built and not published (`feat/games-gravitiest`, local; reword its last docs commit before a push);
  a Habits test at 1280 px looks flaky; MP-1c not tried by finger drag, VoiceOver, full keyboard or with the live weather curve, its hour labels sit far from the line
  and card heights are uneven on wide screens; MP-1b heavy-rain line 7.6 mm/h is ESTIMATED, and clock changes in another zone may shift times by 1 h;
  ZP-RD2-1b date cut off at 320 px and double size; ZP-P3 rollback does not see the moved key; `_headers` cache rules cover plain addresses only;
  less common address forms still get the home screen while offline.

## Playbook changes
- Section 9: the owner's ring picks of 2026-12-25, plan not approved yet.

## Open decisions (need the owner)
1. Home page, five questions sent to the CEO session: the plan below the mark, the design below the mark, new colours and letters, "Use my location", closing PR 202.
2. Later, with HR-6: own photos in the backup file or not.
3. Games stage 1 (owner desk). Group colour on Today tiles. On the phone: the heading typeface, Stocks key, calendars, notes folders, quiz, P4 and P3 update paths.
4. `www.zimpost.com` redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
5. Legal list (`docs/news-design.md` 11, 14.5), child accounts, sharing gates; rich news N-1 to N-5; ZP-WXPROXY; family command centre
   Q1, Q3 to Q5, Q7, Q8; Nightaroo gates G-* and NR-Q1 to Q7.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and docs/home-plan.md. Only after the owner's yes: help with the five-second test (HR-0, `docs/home-test.md`).
> 8 of 9 right: build HR-2 on `feat/home-ring`. Fewer: stop and tell the owner.
> Done when: the nine answers stand in `docs/home-test.md`. Out of scope: merging, PR 202, new downloads.
