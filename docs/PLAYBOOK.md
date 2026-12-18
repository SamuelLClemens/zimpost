# Playbook: Zimpost (folder MyDay)

Loaded every session through `@docs/PLAYBOOK.md` in `CLAUDE.md`. Procedures only; facts and
rules stay in `CLAUDE.md`, open work in `docs/PLAN.md`, the last session in `docs/HANDOFF.md`.
Keep under 80 lines. Change it in the same PR that changes the procedure.

## 1. Start of session
1. Model and effort question first (global rule 2). Sonnet builds; Opus for design (slice 16, crypto reviews).
2. Read plan limits. Weekly use above 70 percent: say so in one line.
3. Read `docs/HANDOFF.md` and only the slice entry in `docs/PLAN.md`. Never read the whole repo.
4. `git fetch`, `git branch --show-current`, `git status`. Branch `feat/<n>-<name>`, never `main`.

## 2. Run it locally
Preview entry `myday` in `.claude/launch.json` (static server for `site/`, port 8765).
Pages Functions do not run locally: test `/api/*` on a Pages preview deploy.

## 3. Before any push (local, in this order)
1. `python3 scripts/check.py` (parse, size, bytes, manifest, secrets, csp, strings, tests, advice).
2. Browser proofs when update, storage or touch is involved: `python3 -I scripts/browser/test_*.py` (about 1 minute each, Chrome needed).
3. Real screen at 375 px and desktop (headless Chrome over CDP). Install, update or touch work: also on the owner's iPhone Home Screen.
4. Parse check an edited file by hand: `jsc -m FILE`. Guards green is not a logic check.

## 4. Release or deploy
- After any change to shipped files: `python3 scripts/build-manifest.py` (never bump by hand).
- Tales section has its own version line: `python3 scripts/tales/build_manifest.py`.
- Production deploys only from `main` at https://zimpost.com/. Never install the iPhone app from a `feat/*` preview.
- `asset-manifest.json` is a hot line: branches that change shipped files are stacked, not parallel.

## 5. Push, PR, merge
1. One push per finished slice (global rule 5b).
2. PR green and mergeable (`git fetch`, `gh pr view`), then `gh pr merge N --squash --delete-branch`.
3. Exception: a PR touching share routes, crypto, `site/s/` or the 5.1 render paths merges only
   after an independent security review and the owner's written yes (D-S11).
4. `git checkout main && git pull --ff-only && git fetch -p`; delete merged local branches.

## 6. Traps seen before
- The Browser pane is always `document.hidden`: use it only for `javascript_tool` numbers.
- `site/_headers` is in the manifest: a header change reaches installed copies only through a new version.
- Reload to a new version only when no input is unsaved.
- Tickers, calendar links and personal values never go in a URL, log or commit.

## 7. Needs the owner
- Accounts, sign-ins, secrets, calendar links, the app key: the owner types them, never Claude.
- Legal, consent, contract and child-data questions: Omer Hanegbi or Omri Siri.
- New data collection of any kind: the owner decides first.

## 8. End of session
Run `/handoff`. Add any new lesson to section 6, not to a chat message.
