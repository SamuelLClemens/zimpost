# Handoff: 2026-12-04 (audit session)

## Shipped
- Guards run the unit tests, parse timeout fails | PR 79 | `a4045a0`
- Security headers for the main app (CSP, HSTS, frame rule, Permissions-Policy), inline styles moved
  to the CSSOM, `/api/*` nosniff and byte cap, `csp` guard | PR 80 | `7dc7041`
- Storage reconnect and unsaved-write retry, private-layer save queue, damaged settings kept, safe
  routes, keyboard order arrows, Escape on the edit sheet | PR 83 | `8a4e39a`
- Audit report `docs/audit-2026-12-04.md`, PLAN backlog entry, CLAUDE.md merge rule and guard list | this PR
- Other sessions merged meanwhile: slice 9b (PR 81), slice 9d (PR 82). Slices 6 (PR 76) and 7 (PR 75) are merged.

## Verified
- Scores before and after: code 7.5 to 8.5, security 6.0 to 9.0, design 8.0 to 8.5, functionality 7.5
  to 8.5, overall 7.0 to 8.5 (evidence in the report).
- Live `https://zimpost.com/` at version `fa8d8378db`, headless Chrome over CDP, 375 and 1440 px:
  headers present once each (`curl -sI`); app policy violations 0; `#/constructor` shows Today (11
  cards); Enter on a move arrow reorders and keeps focus; Settings overflow 0 px; Escape closes the edit
  sheet; an item added after the database was deleted under the page survives reload.
- Local, same method: 8 of 8 simultaneous private-layer saves kept after lock and unlock.
- `python3 scripts/check.py`: 10 of 10 guards green. Em dashes in the diffs: 0.

## Not done / known issues
- Open audit rows (S7, C3, C4, F5 to F11, D3 to D8) | small widget fixes, left because another session
  was merging news slices into the same files and manifest. Listed in PLAN section 10,
  "Audit 2026-12-04: open items".
- No new feature slice was built in this session | the context had compacted twice (global rule 1).
- Not verified: anything behind the app key on live (never typed by Claude), the iPhone Home Screen
  (install, update, touch-drag, voice note), `/checkup/` offline on screen.
- `/checkup/` and `/oauth/` send two CSP headers (the main one and their own); browsers enforce both.
- Parallel sessions: every PR that ships files conflicts on `site/asset-manifest.json`. Merge `main`,
  take either side, run `python3 scripts/build-manifest.py`, push, merge right after CI.

## Open decisions (need the owner)
1. Cloudflare Web Analytics is injected on `zimpost.com` and now blocked by the policy (one console
   error per page load, no effect on the app) | recommended: turn it off in the Cloudflare dashboard.
2. APP_KEY: confirm that news loads on production.
3. Google Cloud OAuth client and Pages secrets for 13b PR 2 | one step per message from the 13a list.
4. For Omer Hanegbi or Omri Siri: Phone Checkup battery wording, the fifteen items in
   `docs/news-design.md` section 11, the eight in `docs/owner-brief-2026-12-04.md` section 7, the stocks
   source terms.
5. Private layers: the planned security review of the PIN design.
6. `www.zimpost.com` has no DNS record | recommended: add it with a redirect to the apex.
7. Sharing design gates (slice 16 onward) stay closed until signed. Sign-in stays "no accounts" (decision 27).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for "Audit 2026-12-04: open items" (PLAN section 10):
> fix the open rows of `docs/audit-2026-12-04.md` in one stacked PR, starting with F5, F6 and F7.
> Done when: each row is fixed and shown in headless Chrome at 375 and 1440 px, guards green, live
> version equals `main`. Out of scope: news slices (another session), sharing, anything behind an
> owner step. Check `gh pr list` first; merge on green.
