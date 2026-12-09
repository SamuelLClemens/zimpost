# Handoff: 2026-12-04

## Shipped
- Phone Checkup feature design | docs/phone-checkup-design | commit 5313812 (no remote yet, not pushed)

## Verified
- Settings menu paths: checked against Apple, Google and Samsung support pages by a research agent; sources linked in `docs/phone-checkup-design.md`.
- Em dash check on the design doc: grep count 0.

## Not done / known issues
- No remote and no PR | the GitHub repo does not exist yet; `main` has no commits.
- No CLAUDE.md, PLAN.md, CSP or CI guards | site-wide shape belongs to `/kickoff`.
- Four settings paths unconfirmed: Low Power Mode on iPhone, Samsung storage, cycle count on iPhone 14 and earlier, battery health on non-Pixel Android | need a real-device check.
- Storage thresholds (under 10% urgent, 10% to 20% light) are ESTIMATED, not vendor figures.

## Open decisions (need the owner)
1. Does "shares phone health" mean show it to the user, or let the user send it? | recommended: show only; sharing, if added, is user-initiated copy or share sheet, never a hosted link.
2. Battery repair advice wording | recommended: review with Omer Hanegbi or Omri Siri before launch.
3. Hosting and repo for zimpost.com (GitHub Pages like Nomadic Almanac, or other) | recommended: decide in `/kickoff`.

## Next session prompt
> Model: Opus. Effort: high.
> Open in: /Users/zim/Claude Code/Zimpost.
> Read docs/HANDOFF.md and docs/phone-checkup-design.md. Run /kickoff for the zimpost.com site; the Phone Checkup is its first planned feature and its security controls (CSP connect-src 'none', no analytics on the route, no URL inputs) must fit the site shape.
> Done when: CLAUDE.md, docs/PLAN.md, guards and CI exist on a branch, with Phone Checkup listed as a slice.
> Out of scope: any feature code. Start no other sessions.
