# Handoff: 2026-12-05 (stock name search)

## Shipped
- Stocks card: type a company name, matching symbols come up, tap one to add it; the name stays beside
  the symbol. `/api/stocks` accepts `{ search }` | PR 89 | `dbb0b64`
- Owner requests of 2026-12-05 recorded in `docs/IDEAS.md` (notes folders, comedy notes, funeral plan,
  written plus voice notes, AI clean-up, news country map, best scores on every site).
- Earlier today: audit widget fixes (PR 86), COOP and CORP headers (PR 88).

## Verified
- Headless Chrome over CDP with a mocked `/api/stocks`, 375 and 1440 px: 3 matches, each button 44 px;
  no horizontal overflow (375/375, 1440/1440); field 16 px at 375; focus stays in the field; a tapped
  match adds the pick with its name; picks and names survive a reload; no console or CSP errors.
- `python3 scripts/check.py`: 10 of 10 guards green; CI green on PR 89.
- Live `https://zimpost.com/` version `0a154b0a0a` equals `main`; the live card file holds the new code.

## Not done / known issues
- The live Finnhub Symbol Lookup answer is NOT checked (needs the owner's app key on the phone). Whether
  the endpoint is on the free plan is unknown; a refusal shows "Name search is not available now" and a
  typed symbol still works.
- iPhone Home Screen and on-screen keyboard: not measured.
- Not started: notes folders, comedy notes, funeral plan, AI clean-up, news country map, the ZimPost
  score pass, the other sites' score passes. All are in `docs/IDEAS.md`.
- Weekly plan limit read 96% used on 2026-12-05 (resets 2026-12-07).
- Local branches `feat/e1-sports`, `feat/e4-tools`, `feat/e5-habits`, `feat/e7-meals`, `fix/audit-widgets`,
  `x` and several `claude/*` hold work from other sessions; nothing was deleted.

## Open decisions (need the owner)
1. On the phone: type a company name in Stocks and say whether matches appear.
2. AI clean-up: which AI provider (Workers AI is already chosen for translation).
3. For Omer Hanegbi or Omri Siri: what a will or funeral plan must contain; keeping such data in an app.
4. Carried over: Cloudflare Web Analytics off, APP_KEY news check, Google OAuth client, the legal list in
   `docs/news-design.md` section 11, the private layers PIN review, `www` DNS record, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and the 2026-12-05 list in docs/IDEAS.md. Build the notes slice:
> folders in Notes (each folder holds written notes, voice notes or both), with two ready-made folders,
> "Comedy" and "If I am gone" (funeral plan, on the phone only, no legal advice text). Files:
> `site/js/widgets/notes.js`, `site/js/lib/note-doc.js`, `site/js/lib/recorder.js`. Additive migration
> only; no note is lost. AI clean-up is the slice after this one (only on tap, funeral folder excluded).
> Done when: create a folder, move a note, record a clip in a folder and reload, shown at 375 and
> 1440 px; guards green; live version equals `main`.
