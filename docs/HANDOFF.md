# Handoff: 2026-12-30 (Zimpost project manager)

Old chat: `local_72c41a5f-4d94-41ea-8fab-d8a1a94c7bc4`. CEO chat: line 1 of `~/HQ/CEO-NOW.md`.
Shared notes: `~/Library/Application Support/Claude/side-session-notes/local_20d056c9-0650-4884-a642-e06f64d69392/`.

## Standing order (owner, 2026-12-30, relayed by the CEO chat)
"build all of zimpost and merge and make it live and then we will edit after". Build every planned slice in order, merge
on green, pick the recommended option and list it for later editing. Unchanged: green CI, a separate checker at 375 px
and desktop, upgrade proof, nothing lost on update, security review for saved data; owner yes for money, accounts,
live database, DNS, hosting settings, new data collection, publishing to people, permanent deletion.
Form answers (relayed): MP-7, 7b, 8d, 18, 19 go live only if the security review passes. New on-phone fields: yes.
MP-8b/8c: ask when reached. MP-12/18/19 Cloudflare store: ask at each step.

## Shipped
- Voice recordings in backup; restore never removes one | PR 233 | `43eb35d` | live, version `7afe9e66e0`.

## Verified
- PR 233: separate checker on the live site, 375 and 1440 px: PASS. Upgrade proof 5 of 5.

## Open work, in this order
1. PR 232 (TEMP-1, `ea8d8ba`, worktree zp-temp1): CI running; look pictures updated, upgrade proof passed. Merge on green, then live check.
2. PR 234 (CAL-G, `8fe4fc7`, zp-calg): CI running. Run the upgrade proof, merge on green, live check. Merge main first if 232 changed the manifest.
3. MP-7: two security reviews FAILED (data-loss paths). The builder of the old chat is fixing the second list in zp-mp7-fix
   (`feat/mp-7-review-fixes`, from `964ff41`); check `git log` there, then a new Opus review. No merge before PASS.
   Proofs: the old chat's scratchpad `mp7sec/` (temporary). Findings: rollback must merge; a marker matching "before"
   means finished; never delete or overwrite a copy that may be the only one; repair page needs updates and a way out;
   daily copies continue while "damaged"; restore must accept every recording blob.
4. CLOSE-1: builder of the old chat works in zp-close1 (`feat/close-1`), commits locally. Review, push, PR, checker.
5. PR 231 (DS-1B, zp-ds1b, local WIP `2a3f799`): browser part 2 fails; finish the ring test, update look pictures.
6. Then MASTER-PLAN part C: ENG-4, LAYER-1, DS-2A to D, MP-4, FRESH-1, RING-2, RING-3, MP-5, MP-13, MP-6, MP-9, GAP-1,
   MP-6b, ICS-1, MP-8, DAY-1, FOCUS-1, MP-8b, 8c, 8d, 7b, SHARE-0, MP-10 to 19, 14b, 14c, 16b.

## Unbuilt ideas
- chat: local_72c41a5f-4d94-41ea-8fab-d8a1a94c7bc4
- The "No backup yet" toast covers "Replace with this file" and Cancel on the restore screen at 375 px.
- MP-7: the private layers switch (D4) is not built.
- CAL-G: orange "now" label in the hour column; check a 375 x 667 screen and real Hebrew text.
- From the CEO (add to BACKLOG if missing): rain and snow amount; chance line per time on the ring; rain lines as
  often as data allows; wind speed and direction; new Today layout (pictures first); bigger sun and moon, times on
  tap, moon phase; later 3D sun and moon; UNDO-COVER (backup reminder covers Undo); ENG-4 20-run proof.
  Several of these are in the BACKLOG lines of PR 232 and PR 231.

## Not done / known issues
- zp-mp7 holds a half-finished merge (7 changed files). A hook blocked discarding it: needs the owner's yes. All work is on the new branch.
- Intermittent single failures seen: `test_ring` lines 440/447, `test_a11y` settings screen, `test_safety` under load.
- Nothing above was checked on an iPhone.
- Browser runs: one at a time. Match real Chrome only (`pgrep -f "^/Applications/Google Chrome.app/.*--headless"`),
  a broader pattern matches waiting shells and deadlocks.
- Upgrade proof: put main's `site/` in `<workdir>/prev/site`, then `python3 -I "<workspace>/reports/zimpost-upgrade-proof/upgrade.py" <worktree> <workdir>`.

## Playbook changes
- Section 9: owner ship order and form answers (lands with PR 232; the file then exceeds its 100 lines by a few, trim it).

## Open decisions (need the owner)
1. Abort the unfinished merge in zp-mp7? | recommended: yes (the work is saved on `feat/mp-7-review-fixes`).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> You are the Zimpost project manager. Read CLAUDE.md, docs/PLAYBOOK.md and docs/HANDOFF.md (branch
> `docs/handoff-2026-12-30b` until merged). Do "Open work" in order, then the next slice of MASTER-PLAN part C.
> Done when: each slice is merged, checked live at 375 px and desktop by someone who did not build it, and reported
> to the CEO chat. Out of scope: anything needing the owner's yes until they give it. Up to 3 helpers, one Chrome.
