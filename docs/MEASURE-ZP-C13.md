# ZP-C13: dead code and the damaged store (2026-12-15)

## Dead code (C13)
- Before (ZP-M3, `scripts/measure/dead_exports.py`): 582 exported names in `site/js`, 62 mentioned nowhere else, 0 unreferenced files.
- Now: 520 exported names, 0 unused, 0 unreferenced files. 56 names were used inside their own file, so only the word `export` went. 6 were used nowhere and were deleted: `APP_NAME` (`app.js`), `SETS` (`holidays-local.js`), `isShown` (`snack.js`), `getValue` and `putValue` (`tales/js/lib/db.js`), `lastWriteFailed` and its `failed` flag (`tales/js/lib/store.js`).
- New guard `dead-code` in `scripts/check.py` (reads `dead_exports.py`): a new export that nothing else mentions fails the check. Proven to fail on a test export.
- Limit of the measure: a name used only in its own file counts as unused for the export. The 62 were not tested one by one in a browser; the proof is that no other file names them, the parse check, the guards, and the browser tests listed in the PR.

## Damaged store (ZP-P3 left-over)
- Already shipped in ZP-B2 (PR 123): a store that cannot be parsed leaves `myday.store.damaged` with the `secrets`, `appKey` and `links` members cut out and private calendar addresses masked; copies left by older releases are cleaned once at start-up (`scrubOldDamaged` in `store.js`). Test: `scripts/browser/test_idb_failure.py` case `damaged` (key value 0, secrets member 0, private address 0, typed text kept, live store valid), in the CI browser job.
- No backup of the removed values is made on purpose: a backup of a key or a private calendar link would hold the very secret the clean removes. Everything else in the damaged text stays, so nothing typed is lost.
- The older note "myday.store.damaged may hold old plain values" in PLAN and PLAN-DONE was out of date and is corrected.
