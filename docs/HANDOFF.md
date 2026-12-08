# Handoff: 2026-12-08 (ZP-P11 headless browser tests in CI)

## Shipped
- Audit slice P11: two headless Chrome tests, run by a new `browser` job in `.github/workflows/guards.yml`
  (each test is its own step with `if: always()`, so one failure never hides the other).
  - `scripts/browser/test_update_delivery.py` (19 checks): old copy gets the new release by itself when clean;
    a page with typed text is not reloaded, keeps its text, still runs the old files (no mix), keeps both caches,
    shows "Update ready"; once clean and the person leaves, it moves and the old cache goes (PR 97 behaviour).
  - `scripts/browser/test_storage_failure.py` (17 checks): a throwing write (quota full, then blocked) shows the
    "Not saved" bar with the reason, keeps the value in memory, and the write is retried (by itself, and by
    "Retry now") until it reaches localStorage (PR 94 behaviour).
  - `scripts/browser/harness.py`: stdlib DevTools client, Chrome launcher, swappable-folder server, release builder
    (copies `site/`, appends a marker, rebuilds the manifest with `build-manifest.py`'s own `compute()`). No site file touched.

## Verified
- Local, Chrome 158, 375 px: both tests green (about 1 minute and 35 s).
- Each test fails when the behaviour is broken on purpose (one change at a time, restored after):
  `skipWaiting()` at install (4 checks fail); clean page never asks the worker (3 and 2 checks fail);
  `persist()` no longer calls `markFailed` (6 fail); retry timer removed (2 fail).
- `python3 scripts/check.py` run locally.

## Not done / known issues
- No test of the IndexedDB (`pieces.js`) failure path, and nothing on the owner's iPhone Home Screen.
- The unsaved-text case uses the Settings calendar form; another form that sets `data-dirty` is not covered.
- First jump from an old live release (worker without `zp-activate`) is not testable here (see P4 handoff).
- No bug found in the app by these tests.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; confirm the P4 update path on the iPhone.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` section 11, child accounts, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (P2 back up everything, P3 secret store
> if not merged); check its done criterion in docs/PLAN.md first.
