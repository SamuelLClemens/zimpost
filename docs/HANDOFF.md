# Handoff: 2026-12-08 (ZP-P3 secret store)

## Shipped
- Audit slice P3, PR 99: the app key and calendar links move from plain localStorage (`myday.store` field
  `secrets`) into the IndexedDB secret store (`zimpost-secrets`, store `keys`: `app-key`, `link:<id>`).
  - One-time move: copy all, read back and compare, write a `migrated` marker, read it back, then remove the
    plain copy. Before the marker the plain copy is the source; after it, the plain copy is only removed.
  - A failed or interrupted move keeps the plain copy and retries on the next start and on return to the app.
  - A failed save keeps the value in memory and shows the "Not saved" bar; nothing goes back to plain text.
  - DB version stays 1 (an old window held open by P4 would fail a version bump).
  - `app.js` waits up to 1.5 s for the store before the first screen; `api()` waits before reading the key.

## Verified
- `scripts/test_secret_store.js`: fresh install, old layout, interrupted at each step, store that throws,
  read-back mismatch, stale plain copy after the move, odd data. Breaking verify or the marker fails it.
- Headless Chrome, 375 px and 1440 px, made-up values: release on `main` saves a key and a link, the new
  release moves both, Settings shows "A key is saved on this phone." and the calendar host, a second cold
  start reads from the store, 0 exceptions, no value in console, errors or URL. Proof script and screenshots
  are in the week notes folder (`zp-p3/`), outside the repo.
- `python3 scripts/check.py` and both `scripts/browser/` tests run locally.

## Not done / known issues
- `myday.store.damaged` (kept when the store cannot be parsed) may still hold old plain values.
- P2 (back up everything) must not read the `keys` store.
- No IndexedDB (some private modes): the key lives in memory only, with the "Not saved" bar.
- A rollback to an older build would not see the moved key; it would need to be typed again.
- Not yet checked on the owner's iPhone Home Screen.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; confirm the
   P4 update path and that the saved key and calendars survive the P3 update on the iPhone.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` section 11, child accounts, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (P2 back up everything; it must not read
> the `keys` secret store); check its done criterion in docs/PLAN.md first.
