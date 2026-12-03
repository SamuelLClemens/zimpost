# ZimplyTax handoff

## 2026-12-03: plan
- Shipped: `docs/zimplytax/PLAN.md` (owner answers, package design, decisions T1 to T8, gates,
  slices T1 to T10) and `docs/zimplytax/tax-rules-2026.md` (sourced 2026 rules; 49 source links,
  open items marked UNVERIFIED). Pointers added to ZimPost `CLAUDE.md` and `docs/PLAN.md`.
- No code yet. Guards not changed yet (slice T1 adds `site/tax/js` and `check_tax.py`).
- Open: G1 legal, G2 tax professional, G3 final 2026 PDFs, G4 domain, G5 GitHub Actions.
- Owner decided T8: the door is visible on production from T1, with a practice banner until G1 and G2.

## Next: slice T1, skeleton and door
Open a new session in `/Users/zim/Claude Code/MyDay` on Sonnet and paste:

```
Read CLAUDE.md, docs/zimplytax/HANDOFF.md and only the "The package", "Privacy on a shared
origin" and slice T1 sections of docs/zimplytax/PLAN.md. Build slice T1 on branch feat/tax-1:
the self-contained site/tax/ app (CSP meta, own tokens in a bright playful palette with light and
dark, router, welcome screen with a friendly guide character and a "Let's start" button, version
line, own sw.js scoped to /tax/ and its manifest builder, update banner that never reloads by
itself), scripts/check_tax.py, site/tax/js in the parse and size guards, the
visible door, and a "Practice version, not for filing yet" banner on every tax screen (T8). Prove: offline reload under /tax/, ZimPost's asset-manifest unchanged, same-origin-only
network log, check_tax fails on a planted outside fetch. 375 and 1440 screenshots. PR, then
update docs/zimplytax/HANDOFF.md.
```
