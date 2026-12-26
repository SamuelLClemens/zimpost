# Handoff: 2026-12-26 (the ring on Today; earlier in git)

## Shipped
- Today shows the day as a ring; Settings can switch back to the Line. PR 209, `10bbea2`.
- The ring still shows on a slow connection. PR 210, `17f04b4`. Both live.
- MP-3 (short Today, PR 208): `docs/mp3-short-today.md`. In ring mode its first-screen layout does not apply.

## Verified
- CI green on both PRs; a checker who did not build the ring lost no data and found no hidden plan.
- Live at 375 px, simulated slow 4G: ring 1.4 s after "Skip for now" (3 of 3); reload with service worker keeps it.

## Not done / known issues
- Not tried: a real iPhone, Safari, a screen reader, clock-change days, town and sky on the live site.
- The ring has no hold-to-add; the moon can cover the sun; Now and Next sit lower on a phone.
- Now card misplaces "!" in Hebrew titles; with typed text, a return to the Line can box "Now".
- A new visitor on Today sees "Needs attention" on the News card: cause not checked.
- From MP-3: Undo focus in card lists is untested; CSS budget is tight (cut before adding).

## Playbook changes
- Section 7: CI fonts are wider than this Mac's; measure lazy screen parts on slow 4G.
- Section 9: owner decisions of 2026-12-26 (design system first).

## Open decisions (need the owner; asked through the CEO chat)
1. Approve the design-system page | recommended: yes to all 14.
   Pictures: `../reports/zimpost-design-system-2026-12-26/` in the workspace.
2. Older open items: git history of this file.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay. Own worktree and branch.
> Read CLAUDE.md, docs/HANDOFF.md, the "Added 2026-12-26" block of docs/IDEAS.md and the approval answer from the CEO chat.
> After the approval: write the approved tokens and parts into DESIGN.md, then apply them screen by screen (one slice each).
> Done when: the first screen shows the approved look at 375 and 1440 px, checked by someone who did not build it, merged and live.
> Before approval: only the two small fixes (News "Needs attention"; encoded-path headers, see the workspace report
> `zimpost-open-items-2026-12-26.md`). Out of scope: Gravitiest, the 3D step, circle scoring (parked), MP-4.
