# Handoff: 2026-12-08 (plan reconciled)

## Shipped
- Docs only: `docs/PLAN.md` open list reconciled against `git log origin/main` (proof is a PR number per line),
  `docs/IDEAS.md` and this file refreshed. No shipped file changed.
- Merged on main today: Tools card (PR 95), "Not saved" bar and retry queue (PR 94), audit result docs (PR 93).
- Merged earlier and now recorded in the plan: news 9b grouping and ranking (PR 81), 9c search (PR 65, 66),
  9d saved stories (PR 82), stock indicators (PR 70), notes folders (PR 91), stock name search (PR 89).

## Verified
- `git fetch`, then each plan line checked against files and `git log origin/main`. `python3 scripts/check.py` run before the PR.

## Not done / known issues
- Not started: 9e foreign sources, 9f compare, 10 place context (only Commons photos exist, PR 66), 10c threads,
  10b briefing widget (the glance spoken brief exists, PR 63), 13b PR 2 and 13c sign-in, 16 crypto prototype, 17 to 20.
- Open measurements: 9b 400 stories in 300 ms and 9c 100 ms on 3,000 stories, on the owner's iPhone.
- Audit order: P2 back up everything, P3 secret store, P4 hold skipWaiting (own session running), then P11. They
  share storage code and the version line, so they are stacked, not parallel.
- Owner idea 2026-12-08 recorded: secure unlock (device biometrics or passcode, strong passcode fallback); design
  comes from ZimplyTax first.
- "AI tidy" is not built (owner decision 2026-12-08: not now); it stays in `docs/IDEAS.md`.
- `feat/e4-tools` is superseded by PR 95; deleting it waits for the owner's approval (audit slice P6).

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars (link or sign-in), notes folders, quiz walk-through.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` section 11, will and funeral plan wording,
   child accounts, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next unblocked audit slice (P2 back up everything) or the next
> not-started plan slice the owner picks; check its done criterion in docs/PLAN.md first.
