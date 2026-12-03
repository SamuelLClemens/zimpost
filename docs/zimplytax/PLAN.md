# ZimplyTax plan (a packaged feature inside ZimPost)

Started 2026-12-03. Tax year 2026 (returns filed in early 2027). Sourced figures and rules:
`docs/zimplytax/tax-rules-2026.md` (every item is SOURCED, DRAFT or UNVERIFIED).
Tax track handoff: `docs/zimplytax/HANDOFF.md` (ZimPost's own `docs/HANDOFF.md` is not touched).

## Owner answers (2026-12-03)
| Topic | Answer |
|---|---|
| Name | ZimplyTax. zimplytax.com was unregistered on 2026-12-03; owner registers it |
| Where | Inside ZimPost for now, behind its own door, packaged so it can move to zimplytax.com |
| First user | US citizen or green card holder living in Israel, W-2 from a US employer |
| Work place | Both: fully remote from Israel, and partly in the US (days split) |
| Israeli return | Later version |
| States | None in v1 (first state is Florida, no income tax). The app checks the last US state and warns for states that keep taxing people abroad (CA, NY, VA, SC, NM) |
| Saving | Opt-in, passcode-locked, on the device only; one-tap delete |
| Look | Bright and playful: guide character, big buttons, soft colours, small celebrations, light and dark |
| Language | English in v1; strings in `site/tax/data/i18n/en.json` so Hebrew can follow |

## Goals
1. One interview produces every federal form this user needs, filled in.
2. The lowest legal US tax: compare FEIE, FTC, and FEIE plus FTC, pick the best, explain why.
3. Private: works offline, nothing about the tax return leaves the device, provable from the network log.
4. Anyone can answer: every question has a plain-words explanation and an example.
5. Accurate: golden tests on hand-checked fictional returns; every figure sourced.

## Out of scope for v1
Israeli annual report (Form 1301), state returns (warning only), 1040-NR, self-employment,
rental and investment income beyond simple bank interest, e-file of any kind, filing FBAR.

## Forms v1 handles (detail in `tax-rules-2026.md`)
Form 1040, Schedules 1, 2, 3 and B (Part III foreign accounts), Form 2555, Form 1116, Form 8938
(abroad thresholds), Schedule 8812 where children qualify, Form 4868 guidance (June 15 automatic
extension abroad). FBAR: a filled worksheet of the values plus the link to file online.

## The package (how it lives inside ZimPost and how it moves out)
- Everything is in `site/tax/`: its own `index.html`, `css/`, `js/`, `data/`, `forms/`, `icons/`,
  `sw.js`, `asset-manifest.json`, `manifest.webmanifest`. Relative paths only.
- It is NOT a ZimPost widget. A widget runs inside ZimPost's document, which has no CSP and talks
  to outside hosts. The tax app is a separate page.
- No import may resolve outside `site/tax/`, and ZimPost code never imports tax code.
- The door: a small ZimPost link or card that opens `./tax/` (core change, one line in Settings).
- Caching: ZimPost's `scripts/build-manifest.py` lists only its own folders, so `tax/` is already
  outside the ZimPost cache. The tax app has `site/tax/sw.js` scoped to `/tax/` with its own
  manifest and builder `scripts/tax_build_manifest.py`. OCR files (several MB) go into a separate
  cache fetched on first use, never the first-load precache.
- Moving to zimplytax.com later: copy `site/tax/` to a new repo and point the domain at it. On-device
  data does not follow a new origin, so the encrypted export and import (slice T8) is the move path,
  and `/tax/` on zimpost.com then becomes a redirect page (ZimPost PLAN section 14).

## Privacy on a shared origin
- Own meta CSP in `site/tax/index.html`, which travels with the folder:
  `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:;
  connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'none'`.
- `connect-src 'self'` still allows ZimPost's `/api/*`. So a guard `scripts/check_tax.py` fails on
  `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` or `/api/` in `site/tax/`,
  except the asset loaders listed in the guard, and on any import leaving `site/tax/`.
- Tax data uses its own IndexedDB database `zimplytax`, never ZimPost's `store.js` or localStorage.
  Same-origin ZimPost code could read it, which is why it is encrypted and opt-in (decision T3).
- No analytics. No logging of entered values. Real taxpayer data never goes in fixtures, tests,
  screenshots, issues or commits: fixtures use invented names and `000-00-0000` style placeholders.

## Decisions
| # | Decision | Reason |
|---|---|---|
| T1 | Built inside ZimPost as `site/tax/`, packaged to move (owner, 2026-12-03) | Owner wants one site for now; packaging keeps the move cheap |
| T2 | No e-file, print, sign and mail | E-file needs IRS authorized provider status and a server |
| T3 | Opt-in encrypted save (WebCrypto AES-GCM, PBKDF2) in IndexedDB `zimplytax` | Reconciles "nothing saved" with "never lose input"; protects data on a shared origin |
| T4 | FBAR values only | FinCEN accepts FBAR online only (BSA E-Filing) |
| T5 | No analytics | No new data collection without an owner decision |
| T6 | Own tokens and look, not ZimPost's retro palette | Owner chose bright and playful; keeps the package portable |
| T7 | Engine figures only from `site/tax/data/tax-2026.json`, each with a source URL | Accuracy; yearly updates touch data, not code |
| T8 | Door shown on production from T1 (owner, 2026-12-03). Until G1 and G2 are signed, every tax screen shows a "Practice version, not for filing yet" banner | Owner wants it visible now; the banner keeps unreviewed output from being filed |

Note: ZimPost is a private repo, so "anyone can read the code to check the privacy promise" is not
available until the move. Network-log proof in every slice stands in for it.

## Gates and owner steps
- G1 Legal (Omer Hanegbi or Omri Siri): disclaimer, "maximum refund" wording, liability, name and
  trademark. Launch is blocked until signed.
- G2 Accuracy: a tax professional who serves Americans in Israel reviews the golden fixtures.
- G3 Final 2026 IRS PDFs: field maps wait for final versions (Form 1116 was still 2025 on 2026-12-03).
- G4 Domain: owner registers zimplytax.com (not pointed anywhere yet).
- G5 GitHub Actions has never run in this repo, so CI does not block PRs. Until the owner enables
  it, every engine slice pastes the local `jsc -m` test output into its PR.

## Slice roadmap (one slice per session in `/Users/zim/Claude Code/MyDay`, branch `feat/tax-<n>`)
Each slice: guards green (`scripts/check.py` and `scripts/check_tax.py`), done criterion shown on the
real screen (headless Chrome over CDP at 375 and 1440) or in test output, PR, then update
`docs/zimplytax/HANDOFF.md`. Branches that touch `site/asset-manifest.json` are stacked.

- **T1 Skeleton and door (Sonnet).** `site/tax/` with index.html (CSP), tokens, app.js router,
  welcome screen with guide character, version line, own sw.js and manifest builder, update banner
  that never reloads by itself; `scripts/check_tax.py`; add `site/tax/js` to the parse and size
  guards; the visible door and the practice banner (T8). Done: offline reload works under `/tax/`, ZimPost's cache
  unchanged, network log same-origin only, guard fails on a planted `fetch("https://...")`.
- **T2 Tax data and core engine (Opus).** First resolve every UNVERIFIED item the engine needs
  (Foreign Earned Income Tax Worksheet, Schedule 8812, SALT cap, Article 17(2), totalization, FBAR
  due date) from irs.gov or the statute. `data/tax-2026.json`, `js/tax/federal.js`,
  `scripts/test_tax_engine.js`. Done: 6 golden fictional returns match hand calculations to the dollar.
- **T3 FEIE, Form 2555 (Opus).** Bona fide residence and 330-day tests, US-day wage allocation,
  housing exclusion with Israel city limits, stacking. Done: golden returns for remote-only,
  partly-US and failed-test cases.
- **T4 FTC, Form 1116, optimizer (Opus).** Israeli tax input, carryovers, ACTC interaction,
  `js/tax/optimize.js` with a plain explanation. Done: golden returns where each method wins.
- **T5 Interview (Sonnet).** `data/interview.json` graph with `showIf`, explain bubbles, examples,
  progress, back and edit, day-counter calendar, bank account list, last-state check. Done: a
  fictional user answers everything and sees the result, 375 and 1440.
- **T6 W-2 photo (Sonnet).** Self-hosted Tesseract.js, lazy, confirm screen per box, manual
  fallback. Done: a fictional sample W-2 image fills the boxes; no outside host in the network log.
- **T7 Filled forms (Sonnet, needs G3).** Self-hosted pdf-lib, field maps from the final PDFs,
  one combined PDF, mailing instructions (Austin address, signatures, June 15), FBAR worksheet.
  Done: PDF field read-back equals the engine for every golden return.
- **T8 Encrypted save, export and import (Sonnet; Opus reviews the crypto).** Done: save, close,
  restore; wrong passcode fails safely; export file imports on a fresh profile.
- **T9 Fun and polish (Sonnet).** Celebrations, character moods, dark mode, accessibility, safe
  areas, reduced motion.
- **T10 Accuracy and launch gate (Opus).** G1 and G2 signed, disclaimer screen, door shown on
  production, practice banner removed.

## Later
Israeli annual report (Form 1301) with Hebrew; state returns starting with the sticky states;
1040-NR for Israelis who are not US persons; the move to zimplytax.com.
