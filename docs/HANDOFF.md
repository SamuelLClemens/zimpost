# Handoff: 2026-12-05 (audit widget fixes)

## Shipped
- Remaining audit rows: C3 listener cleanup, C4 dead code (`units.setAll`, `pieces.all`), C6 limit 3000 ms,
  F8 pointer capture, clock-time Calm timer, recorder race, F9 glance loading text and place zone,
  stocks market day, F10 unsaved marks (quiz, news search, group names), F11 `/checkup/` precache and
  `404.html`, D3 44 px month cells, D4 hour labels, D7 16 px news fields | PR 86 | `d6bed67`
- F5 to F7, S7 and the `SETS` import had shipped earlier on 2026-12-04 | PR 85 | `8e792e8`
- Earlier today: PRs 79, 80, 83, 84 (audit, security headers, data safety).

## Verified
- Headless Chrome over CDP, 375 and 1440 px: month cell 44.7 and 57 px; news fields 16 px both;
  unsaved mark set and cleared for news search and group name (1 then 0); quiz answer marks dirty.
- Live `https://zimpost.com/` version `eda264640e` equals `main`; unknown path returns 404; `/checkup/` 200.
- `python3 scripts/check.py`: 10 of 10 guards green; new test for the stocks market day.
- Not reproducible, with measures: D5 (label 22 px inside its 48 px button, `.cw-scroll` 307 = 307),
  D6 (three `h4` are in the closed Layers panel), D8 (4 Tab presses leave the date field).

## Not done / known issues
- Offline `/checkup/` on screen, sun times in another zone on screen, drag pointer capture on a touch
  device, the iPhone Home Screen | not measured here.
- F9 "stale weather paint": `asOfNow` already handled staleness; only a disconnected-card guard was added.
- Two moon functions (`lunar.moonOn`, `wx-sky.moonNow`) are both used; merging them is optional.
- `/checkup/` and `/oauth/` send two CSP headers (browsers enforce both).
- Probe scripts live only in the session scratchpad; the stdlib CDP client is in
  `~/Library/Caches/nomadic-audit/cdp.py`.

## Open decisions (need the owner)
1. Cloudflare Web Analytics on `zimpost.com` is blocked by the policy | recommended: turn it off.
2. APP_KEY: confirm that news loads on production.
3. Google Cloud OAuth client and Pages secrets for 13b PR 2.
4. For Omer Hanegbi or Omri Siri: Phone Checkup battery wording, `docs/news-design.md` section 11,
   `docs/owner-brief-2026-12-04.md` section 7, the stocks source terms.
5. Private layers: the planned PIN design security review.
6. `www.zimpost.com` has no DNS record | recommended: add it with a redirect.
7. Sharing gates (slice 16 onward) stay closed until signed.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for the next planned slice in docs/PLAN.md
> (news line 9c onward, if the other session has not taken it; check `gh pr list` first).
> Done when: the slice's done criterion is shown at 375 and 1440 px, guards green, live version equals
> `main`. Out of scope: sharing, anything behind an owner step.
