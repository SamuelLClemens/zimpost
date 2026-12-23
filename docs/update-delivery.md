# Update delivery for past installs (ZP-UPD1, 2026-12-12)

Question: does a phone that installed Zimpost from an old address, an old manifest or an old worker still
receive new releases, and does it keep its data? Answer: yes for every row below, proven by
`scripts/browser/test_past_installs.py` (CI job `browser`, 50 checks). No site file changed, so no release.
Rule 9 (global) and the owner's rule of 2026-12-11: no phone is left behind, nothing on it is lost.

## How an installed copy gets a release
1. The page (old code, from its own cache) checks `asset-manifest.json` with no-store on return to the app.
2. It registers `sw.js?v=<version>`. The server returns the CURRENT `sw.js` for any query, so the old page
   always fetches the current worker, whatever release the page itself is.
3. The current worker installs and WAITS (PR 97). It takes over when a page sends `zp-activate` and every other
   window answers "clean", or when no window of the old release is left open.
4. On takeover it deletes only caches that start with `myday-`. User data is never in a cache.

## Inventory: addresses, manifests, workers (every row has its commit)
| # | Kind | Value | Commit | Note |
|---|---|---|---|---|
| 1 | Host | `https://zimpost.com/` | 422db7b (docs), 71d3a2b (first site) | The only host a phone installs from. |
| 2 | Host | `*.pages.dev` previews | CLAUDE.md, PLAN section 14 | Rule: never installed. Not provable from the repo (ESTIMATED). |
| 3 | Host | `www.zimpost.com` | audit-2026-12-04 S9 | No DNS record (curl exit 6, 2026-12-12). Nobody can hold it. |
| 4 | Manifest | `start_url` `./`, `scope` `./`, no `id`, name "My Day" | 71d3a2b | Resolves to the site root. |
| 5 | Manifest | same, name "Zimpost" | 3dbb358 | Rename only. |
| 6 | Manifest | same, look colours | aa54b07 | |
| 7 | Manifest | same, logo icons | f78f593 | Icon files are read at install only. |
| 8 | Manifest | same, logo palette = current file | 10fbd89 | Unchanged since (`git log` on the file). |
| 9 | Worker | W1 `sw.js?v=`, scope `/`, prefix `myday-`, takes over at install | 71d3a2b | |
| 10 | Worker | W2: leaves `/oauth` alone | 1b6b9e5 | |
| 11 | Worker | W3: also caches `./checkup/` | d6bed67 | |
| 12 | Worker | W4: new release waits for a clean page | 5f7b651 (PR 97) | |
| 13 | Worker | W5: map files fetched on demand | 2b70089 | |
| 14 | Worker | W6 (current): leaves `/tales/` to its own worker | ad4da28 | |
| 15 | Page update script | U1: reloads on takeover, never asks | 71d3a2b | Pages from before PR 97. |
| 16 | Page update script | U2 (current): asks the worker, answers "clean" | 5f7b651 | |
| 17 | Routes | `_routes.json` only `/api/*`; `/oauth/`, `/checkup/` are folders | 33d8492 | No start address ever moved. |
| 18 | Section | `/tales/` manifest (`./` in `/tales/`), prefix `tales-rel-` | ad4da28 | Own worker, new in 2026; test_tales_update.py. |

Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.

Cache prefix: `myday-` in every worker W1 to W6 (so each takeover removes every older release cache).
Worker scope: the default (`/`) for all, registered as `sw.js?v=<version>`.

## What each installed copy receives today (test scenario, evidence)
| Installed from | Scenario | Returns to the app | After the app is closed and opened | Data |
|---|---|---|---|---|
| W1, U1, "My Day" (rows 4, 9, 15) | `past-first-release` | Old release kept, new worker waits | Current release, version line, cache | identical |
| W2, U1 (rows 10, 15) | `past-oauth-bypass` | Same as above | Current release | identical |
| W3, U1, "Zimpost" (rows 5 to 8, 11, 15) | `past-checkup-shell` | Same as above | Current release | identical |
| W4, U2 (rows 12, 16) | `past-hold-worker` | Moves by itself | Not needed | identical |
| W5, U2 (rows 13, 16) | `past-lazy-maps` | Moves by itself | Not needed | identical |
| W6, U2 (current) | `update-clean-page` and the typed-text scenarios in `test_update_delivery.py` | Moves, or waits while text is typed | Not needed | identical |

"Identical": the old-shaped `myday.store` keeps every key (only `schema` may rise), every other local key and
an IndexedDB table are byte-identical. All values are synthetic.
Rows 1, 4 to 8: the test serves the current site at the same address, so the address and manifest of every
row are exercised; no address or manifest needed a redirect.

## Gaps found
| Gap | Evidence | Fix |
|---|---|---|
| Copies of W1 to W3 with U1 (installed before PR 97, 2026-12-08) do not move while the app stays open: U1 never answers the new worker's question, so the worker waits. | `info` lines of the three scenarios: "worker waiting: True"; after close and reopen the current release runs. | None by code. Taking over for such a page cannot tell a clean page from one with typed text, and a takeover under typed text is the mix PR 97 removed. They move at the next full close of the app, which iOS does on its own. Owner check below. |
| Nothing else found. | 50 of 50 checks, 0 failures. | None. |

## Live check (read-only, `curl -sI -A "site-check"`, 2026-12-12, one request each)
| Address | Status | Release identity |
|---|---|---|
| `https://zimpost.com/` | 200 | |
| `https://zimpost.com/manifest.webmanifest` | 200 | `start_url` `./`, `scope` `./` |
| `https://zimpost.com/sw.js` | 200, `no-cache` | |
| `https://zimpost.com/asset-manifest.json` | 200 | version `d644528370`, equal to `main` d5ec0dd |
| `https://zimpost.com/tales/`, `/tales/sw.js` | 200, 200 | tales version `39a426417c` |
| `https://www.zimpost.com/` | no answer (DNS) | |

## Keep it true
- A new address, a changed `scope`, a manifest `id` or a worker rename needs a row here and a scenario in the
  test first. Keep `start_url` and `scope` as `./`; keep the `myday-` prefix so old caches are removed.
- When `www.zimpost.com` is added: it is a different origin with its own storage, so a copy installed from `www`
  would start empty. Redirect `www` to the apex and keep the Home Screen install on the apex.
- Fixtures: `scripts/browser/past/` holds the old workers, update scripts and manifests verbatim (file name =
  commit). The scenarios swap in a stub page and the old files; CI has a shallow clone, so nothing is read from git.
