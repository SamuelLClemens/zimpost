# Operations: notice, roll back, restore, cost (ZP-OPS1)

Plain words, exact steps. Written 2026-12-09. The app is static files in `site/`, published by
Cloudflare Pages from the public GitHub repository (public since 2026-12-17), plus Pages Functions in `functions/`.
A user's own data (layout, pieces, notes) lives on each user's device, never on our server in
plain text. A rollback or a repository restore therefore cannot lose or expose it. Never ask a
user for their data to fix an outage.

## 1. How we notice a problem
- The workflow `uptime` (`.github/workflows/uptime.yml`) runs once a day at 06:23 UTC (owner decision 2026-12-16, Actions budget; it was hourly). It fetches
  `https://zimpost.com/` and `https://zimpost.com/asset-manifest.json`, checks that the start page
  answers 200 and holds the version line, and compares the live `version` with the `version` in
  `site/asset-manifest.json` on `main`. A fresh merge needs minutes to deploy, so a mismatch is
  retried three times, 90 seconds apart, before it counts as a failure.
- On failure it opens one GitHub issue labelled `uptime`, adds a comment each hour while the
  failure lasts, and closes the issue when the check passes again. It needs no secret and calls
  no analytics.
- Run it by hand: GitHub, Actions, `uptime`, Run workflow. The optional box "expect_version"
  compares the live version with a value you type instead of `main` (a forced mismatch test); a
  manual run never opens an issue.
- GitHub pauses scheduled workflows after 60 days without repository activity. A push or a manual
  run wakes it. A paused check is silent, so open the Actions tab once a month.

## 2. Rollback: the site is broken after a release
### Fast path (no code change): Cloudflare dashboard
The owner or an engineer with access to the Cloudflare account does this.
1. Open https://dash.cloudflare.com/ and sign in.
2. Workers and Pages, then the Pages project for Zimpost, tab Deployments.
3. Find the last production deployment that worked (compare commit message and time).
4. Open its menu (three dots), choose "Rollback to this deployment", confirm.
5. In a private window open `https://zimpost.com/asset-manifest.json`. The `version` must be the
   old one. Then run `uptime` with "expect_version" set to that old version; it must be green.

Source: Cloudflare Pages rollbacks, https://developers.cloudflare.com/pages/configuration/rollbacks/
(read 2026-12-09). Preview deployments are not valid rollback targets, and deployments older than
the 100 most recent are removed and cannot be rolled back to.
A dashboard rollback changes what is served, not `main`. The next merge deploys the broken code
again unless the repository fix below is done.

### Fix on the repository (makes it permanent)
1. `git fetch`, then find the broken squash merge: `git log --oneline -n 10 origin/main`.
2. `git switch -c fix/revert-NNN origin/main`
3. `git revert <merge commit>` (a squash merge is one commit, no `-m` flag).
4. `python3 scripts/build-manifest.py`. The manifest version must change, or installed copies
   will not fetch the old files back.
5. `python3 scripts/check.py`. It must pass.
6. Push, open a pull request, wait for green, squash merge. Cloudflare deploys `main`.
7. Check the live manifest version, then run `uptime`.

### Measured time (dry run, 2026-12-09, on a scratch branch that was discarded)
- Steps 2 to 5 of the repository fix, run on the real repository: revert under 1 second,
  manifest rebuild 1 second, `scripts/check.py` 23 seconds. About 25 seconds of work.
- Not measured: the dashboard clicks (needs the owner's sign-in), the pull request wait and the
  Cloudflare deploy time. The dashboard path is five clicks; ESTIMATED two minutes.

### What a rollback does to users
Installed copies move to the reverted files at their next return to the app, through the same update
check as any release (`site/js/lib/update.js`). A user with unsaved typing is not reloaded; the page
shows "Update ready" instead.

## 3. Restore notes
- Repository: GitHub holds the only copy of the code besides local clones. Keep one fresh
  clone off the main computer: `git clone --mirror <repo url> zimpost-backup.git` (needs the
  owner's GitHub sign-in; a mirror clone holds every branch and tag). Restore: create an empty
  private repository, `git push --mirror <new url>` from the mirror, then connect Cloudflare Pages
  to it (output directory `site`, no build command) and re-add the secrets below.
- Secrets: they live only in the Cloudflare Pages settings (Settings, Variables and secrets) and
  in the owner's password manager. Names in use: `APP_KEY`, `FINNHUB_KEY`, plus the calendar sign-in
  client secrets (see `docs/PLAN.md`, decisions 5 and 13a). Never write a value into the
  repository, an issue or chat. A lost secret is replaced by creating a new one at the provider and
  pasting it into Pages; the phones then need the new `APP_KEY`.
- Weather without an app key (WX-OPEN): D1 database `zimpost-limits`. Set up once: run the whole of `db/open-weather.sql` in its
  console; bind it in Pages as `LIMITS_DB` for Production only (previews get none, so keyless is off there); redeploy. No secret and
  no variable. Switch on: `UPDATE open_total SET open_on = 1 WHERE id = 1;`. Switch off (the rollback): the same with `0`.
  Caps in units (`CAPS` in `functions/_lib/open-guard.js`; forecast 5 without a key, 20 with one; ESTIMATED from the provider's
  formula): 200 a minute, 1,200 an hour, 6,000 a UTC day for everyone; 300 a day per address. Calls with the app key are counted
  and never refused. A restore needs only a new database and the same four steps.
- Sync storage (Cloudflare KV, only after the owner enables sync, slice 17): holds encrypted
  blobs only, so a lost namespace loses the server copy but not the plain data on the devices. Restore:
  create a new namespace, bind it in Pages, and let each device upload again (export and import
  on the phone always work). The recovery code is held by the owner, never by us.
- Domain `zimpost.com`: DNS and registration are in the owner's accounts. Record the registrar and the
  renewal date in the owner's password manager. Not stored in this repository.
- Test a restore once a year: clone the mirror to a scratch folder and run `python3 scripts/check.py`.

### Locked backups and a rollback (MP-7)
A release older than MP-7 cannot open a locked `.zplock` file; it says the file is not a Zimpost backup and changes
nothing. A release older than D4 restores a file with private layers without them, and does not say so. After a rollback, locked files stay usable only once MP-7 is live again. Keep `backup-lock.js` able to read
format version 1 in every later release (the fixed file `scripts/fixtures/backup-locked-v1.zplock` tests it). Safety
copies live in the database `zimpost-safety`; an older release leaves it untouched.

## 4. Running cost
Source for all Cloudflare lines: https://developers.cloudflare.com/workers/platform/pricing/ and
https://developers.cloudflare.com/kv/platform/pricing/ (read 2026-12-09). Two sources are not
three, so every figure below beyond those pages is ESTIMATED.

| Item | Free plan limit (measured from the pages above) | Cost now |
|---|---|---|
| Pages static files | up to 20,000 files per site (https://developers.cloudflare.com/pages/platform/limits/) | 0 USD |
| Pages Functions (`/api/*`) | 100,000 requests a day, 10 ms CPU per request | 0 USD |
| Workers KV (sync, later) | 100,000 reads and 1,000 writes a day, 1 GB stored | 0 USD |
| Paid plan if a limit is reached | minimum 5 USD a month, 10 million requests included, KV from 0.50 USD per million reads | ESTIMATED 5 USD a month |
| GitHub Actions (guards, `uptime`) | private repository free allowance; `uptime` runs about 24 short jobs a day | ESTIMATED 0 USD |
| Domain `zimpost.com` | yearly registrar fee | unknown, owner to record |
| Finnhub free key | 60 calls a minute, personal use (`docs/PLAN.md` section 11) | 0 USD; terms are a legal item |
| Open-Meteo through `/api/weather` | free tier is non-commercial and limited per address; all calls now share one Cloudflare address | 0 USD now; a paid key may be needed at scale |

The first cost to appear is the Functions request limit: every open card that calls `/api/*`
counts. Watch Workers and Pages, Analytics in the dashboard; no analytics is added to the app.
