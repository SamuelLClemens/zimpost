# Handoff: 2026-12-08 (ZP-P4 safe update)

## Shipped
- PR 97, audit slice P4: a new release no longer takes over a page with unsaved text.
  - Cause: `sw.js` called `skipWaiting` at install. The new worker took over every open page and its
    `activate` deleted the old cache while a dirty page still used it. Measured on main: the dirty page
    showed the old version but loaded the new `tools.js` (mixed releases).
  - Fix: the new worker waits. The page sends `zp-activate` with its own dirty state; the worker asks every
    OTHER window (`zp-dirty?`, 1.5 s, silence counts as dirty) and calls `skipWaiting` only when all are clean.
    The worker reads only its own cache (`caches.open(CACHE)`), never `caches.match` across releases.
  - `update.js`: clean page moves at once (or when it goes hidden); dirty page shows "Update ready"; a tap
    forces the move for that window. Test: `scripts/test_update.js` (37 checks).

## Verified
- Headless Chrome over CDP, 1440 and 375 px, three releases built with `build-manifest.py`: (1) typed text kept,
  old and new caches both kept, chip shown; (2) once clean and back in the app, only the new cache is left;
  (3) a clean page moves to the next release with no tap. 0 page exceptions. Harness: `zp-p4/proof.py` in the
  week notes folder (outside the repo).
- First jump from the live release (old worker, no `zp-activate`), 13 harness cold starts with a reading:
  10 moved to the new release, 3 stayed on the old one (cause unknown). In the 11 runs with a take-over probe the
  old page always got its own files. One earlier reading (no probe) showed the old page with the new `tools.js`;
  not reproduced, cause unknown. That is the same mix `main` causes on every update today.
- `python3 scripts/check.py` green.

## Not done / known issues
- Not checked on the owner's iPhone Home Screen yet (needed for update work). Live copies on the old release
  update on the next fresh start (swipe away, reopen), not on return, for this one release only.
- A tap on "Update ready" while ANOTHER window is dirty does nothing visible (that window must be clean first).
- A background tab the browser has frozen cannot answer, so it counts as unsaved and holds the move until visited.
- Next audit slices: P2 back up everything, P3 secret store, then P11. Stacked, not parallel.
- Still open from earlier: see `docs/PLAN.md` open list and the owner desk.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` section 11, child accounts, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take audit slice P2 (back up everything); check its done criterion in
> docs/PLAN.md first. On the owner's iPhone, confirm the P4 update path (type in Settings, publish, return).
