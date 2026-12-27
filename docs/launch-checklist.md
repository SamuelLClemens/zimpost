# Zimpost launch checklist (ZP-LAUNCH1)

Written 2026-12-09 from facts already in the repository. Every line names its source. A line marked
UNKNOWN is not in the repository; the owner or the named contact must supply it. No secret value
appears in this file: secret names are listed, never values.

Status key: `[ ]` open. Owner steps are written in full in the audit (`docs/AUDIT-2026-12-09.md`,
"Owner and counsel steps"); the desk entries are in `reports/owner-desk-2026-12-08.md`.

Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.

## 1. Before the release

- [ ] Confirm `main` is the commit you intend to release. Source: `docs/ops.md` section 2, step 1 (`git log --oneline -n 10 origin/main`).
- [ ] Build the manifest after any change to shipped files: `python3 scripts/build-manifest.py`. Source: `CLAUDE.md`, "Update delivery"; `docs/ops.md` section 2, step 4.
- [ ] Run the project guards and confirm all pass: `python3 scripts/check.py` (checks: parse, size, bytes, manifest, secrets, contrast, console, advice, csp, tales, tests). Source: `scripts/check.py` (`CHECKS` list); `CLAUDE.md`, "Guards".
- [ ] Run the browser tests in CI (update delivery, tales update, storage failure, news screen, news map): `python3 -I scripts/browser/test_*.py`. Source: `.github/workflows/guards.yml` (job `browser`); `CLAUDE.md`, "Guards".
- [ ] Run the full test folder when the change touches its area: `scripts/test_*.js` (run by `check.py` "tests"). Source: `scripts/check.py` (`check_tests`).
- [ ] Parse-check each edited JavaScript file locally: `jsc -m FILE` (path in `CLAUDE.md`, "Verify"). Source: `CLAUDE.md`, "Verify (proof, not claims)".
- [ ] Confirm the CSP line in `site/_headers` still matches `docs/csp.md`. Source: `CLAUDE.md`, "Hard rules" (CSP); `scripts/check.py` ("csp").
- [ ] Open a pull request from a branch, never from `main`; wait for green CI; squash merge with `gh pr merge N --squash --delete-branch`. Source: `CLAUDE.md`, "Git"; `CLAUDE.md` "Merge and clean" (owner rule 2026-12-04).
- [ ] Pull `main` and check the live manifest after the Cloudflare deploy. Source: `docs/ops.md` section 2, step 7; `docs/ops.md` section 1.
- [ ] Verify on the real screen at 375 px and desktop width with headless Chrome. Source: `CLAUDE.md`, "Verification" (`docs/PLAN.md` slice criteria; the screenshot tool path is UNKNOWN in this repository).

## 2. Deploy and live checks

- [ ] Deploy path: Cloudflare Pages builds from the GitHub repository, output directory `site`, no build command. Source: `CLAUDE.md`, "Stack"; `docs/ops.md` section 3 (Restore notes).
- [ ] Cloudflare Pages project name and account owner: UNKNOWN in the repository. Owner records them in the password manager. Source: `docs/ops.md` section 3 ("Domain" line refers to the owner's accounts).
- [ ] Daily live check runs and is not paused (GitHub Actions tab, workflow `uptime`, opened once a month). Source: `docs/ops.md` section 1; `.github/workflows/uptime.yml`.
- [ ] A manual live check after the release: Actions, `uptime`, Run workflow. Source: `docs/ops.md` section 1 ("Run it by hand").
- [ ] Confirm no open GitHub issue labelled `uptime` after the deploy. Source: `docs/ops.md` section 1 (issue behaviour).

## 3. Rollback (if the release breaks the site)

- [ ] Fast path: Cloudflare dashboard, Workers and Pages, the Zimpost project, Deployments, "Rollback to this deployment". Source: `docs/ops.md` section 2, fast path steps 1 to 5.
- [ ] After a dashboard rollback, run `uptime` with `expect_version` set to the old version; it must be green. Source: `docs/ops.md` section 2, fast path step 5.
- [ ] Repository fix that makes a rollback permanent: revert the squash merge, rebuild the manifest, run `check.py`, open a PR. Source: `docs/ops.md` section 2, "Fix on the repository" steps 1 to 7.
- [ ] Measured repository fix time: about 25 seconds of local work (dashboard clicks not measured). Source: `docs/ops.md` section 2, "Measured time".
- [ ] Rollback cannot target a preview deployment or one older than the 100 most recent. Source: `docs/ops.md` section 2, fast path note.

## 4. Owner steps before or at launch

- [ ] ZP-OWN-CF: Cloudflare dashboard: Web Analytics off. Blocks the analytics line in cat 8. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-CF row (line 83); `docs/ops.md` section 4 (no analytics is added).
- [ ] ZP-OWN-CF: Cloudflare dashboard: confirm the rate-limit rule on `/api/*`. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-CF row (line 83).
- [ ] ZP-OWN-CF: Cloudflare DNS: `www` CNAME to `zimpost.com`, proxied. Blocks ZP-S3 (redirect of `www`). Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-CF row (line 83); ZP-S3 row (line 73).
- [ ] ZP-S3 after the `www` record: redirect `www` to the apex, HSTS `includeSubDomains`; preload only if every subdomain is HTTPS. Source: `docs/AUDIT-2026-12-09.md` ZP-S3 row (line 73).
- [ ] ZP-OWN-KEY: Confirm `APP_KEY` and the Finnhub secret are set in Cloudflare Pages settings; type the key in Settings on the phone; report which cards show data. The values are never shown to Claude. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-KEY row (line 84); `docs/ops.md` section 3 (secret names and storage).
- [ ] Secret names in use: `APP_KEY`, `FINNHUB_KEY`, and the calendar sign-in client secrets. Values live only in Cloudflare Pages settings and the owner's password manager. Source: `docs/ops.md` section 3, "Secrets".
- [ ] Calendar sign-in set-up (client identifiers, redirect addresses, consent screens): UNKNOWN in this checklist. The decisions are cited in `docs/PLAN.md` (decisions 5 and 13a), which this checklist does not copy. Source: `docs/ops.md` section 3 (names the decisions).
- [ ] Registrar and renewal date for `zimpost.com` recorded in the owner's password manager. Source: `docs/ops.md` section 3, "Domain".
- [ ] Yearly domain fee: UNKNOWN in the repository; owner records it. Source: `docs/ops.md` section 4 (cost table row "Domain").

## 5. Phone checks (owner, Home Screen copy)

- [ ] ZP-IPHONE1: install check from the Home Screen copy. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82).
- [ ] ZP-IPHONE1: "Update ready" appears after a release and does not reload while text is unsaved. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82); `docs/ops.md` section 2 ("What a rollback does to users").
- [ ] ZP-IPHONE1: a typed note survives. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82); `CLAUDE.md`, "Hard rules" (typed input).
- [ ] ZP-IPHONE1: keyboard fits the screen. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82).
- [ ] ZP-IPHONE1: microphone works (voice input). Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82).
- [ ] ZP-IPHONE1: map and news screens. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82).
- [ ] ZP-IPHONE1: VoiceOver pass. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82); score note for category 3 (line 104).
- [ ] Claude records the phone results (Haiku, low) after the owner reports them. Source: `docs/AUDIT-2026-12-09.md` ZP-IPHONE1 row (line 82).
- [ ] Safe-area insets on the iPhone (fixed bars use `env(safe-area-inset-*)`): verify on the phone. Source: `CLAUDE.md`, "Known facts worth keeping" (iOS Home Screen).

## 6. Decisions and counsel gates

- [ ] ZP-OWN-SEO: decide whether to reverse the 2026-12-04 deferral of Open Graph and canonical tags. Blocks ZP-SEO1. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-SEO row (line 85); ZP-SEO1 row (line 68).
- [ ] ZP-OWN-ARCH: decide whether "Save a copy" keeps opening web.archive.org or saves through our server. Blocks ZP-ARCH1. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-ARCH row (line 86); ZP-ARCH1 row (line 75).
- [ ] ZP-OWN-GIT: approve the deletion list written by ZP-GIT1 (branches and worktrees). Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-GIT row (line 87).
- [ ] ZP-OWN-DESIGN: approve the look chosen in ZP-DESIGN1. Blocks all ZP-UI slices. Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-DESIGN row (line 88); ZP-DESIGN1 row (line 59).
- [ ] ZP-OWN-LANG: choose a second language, or "English only". Source: `docs/AUDIT-2026-12-09.md` ZP-OWN-LANG row (line 89).
- [ ] ZP-COUNSEL: the internal legal contact to answer privacy wording, the news legal list, map wording for disputed lines, family and After Life questions, and child accounts. Source: `docs/AUDIT-2026-12-09.md` ZP-COUNSEL row (line 90); `CLAUDE.md`, "Owner" (legal and child-data questions); organisation referral rule.
- [ ] Family and After Life feature gates: the exact gate list is UNKNOWN in this checklist; the slices marked legal or counsel in `docs/PLAN.md` wait for the owner. Source: `docs/AUDIT-2026-12-09.md` ZP-FEAT row (line 76); ZP-COUNSEL row (line 90).
- [ ] Child accounts: no child account before the legal contacts have answered. Source: `CLAUDE.md`, "Sharing and sync rules".
- [ ] Sharing and sync: off by default; enabling it is an owner decision. Source: `CLAUDE.md`, "Sharing and sync rules"; `docs/ops.md` section 3 (sync storage, after the owner enables sync).

## 7. After launch

- [ ] Watch the running cost: the first limit to appear is the Pages Functions request limit. Source: `docs/ops.md` section 4 (final paragraph and cost table).
- [ ] Open the GitHub Actions tab once a month; scheduled workflows pause after 60 days without repository activity. Source: `docs/ops.md` section 1.
- [ ] Test a repository restore once a year (clone the mirror to a scratch folder, run `python3 scripts/check.py`). Source: `docs/ops.md` section 3, last line.
- [ ] Keep one fresh mirror clone off the main computer: `git clone --mirror <repo url> zimpost-backup.git` (owner sign-in needed). Source: `docs/ops.md` section 3, "Repository".

## Counts

- Checklist lines: 51
- UNKNOWN lines: 5 (screenshot tool path; Cloudflare Pages project name and account owner; calendar sign-in set-up detail; yearly domain fee; exact family and After Life gate list)
- Checklist lines without a source: 0
