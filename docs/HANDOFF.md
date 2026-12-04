# Handoff: 2026-12-04

## Earlier (summary, details in git)
- On `main` (`9e88b13`): slices 1 to 3, 2b, 5, 8, 13a, 13, 13b PR 1, 14, 15, the calendar views
  (C2) and the rain strip (PR 36). The 2026-12-03 handoff was behind `main`; this one replaces it.
- Open PRs from other sessions, not touched here: 38 (`feat/9-news`, slice 9) and 37
  (`feat/cal-d-private`, private layers behind a PIN, draft).
- Owner iPhone install and update proof: still NOT done. GitHub Actions has never run here.

## Shipped today (docs only, no release)
- Owner interview (7 rounds, 28 answers), competitor round 2 and a proposed build order |
  `docs/owner-brief-2026-12-04` | PR 39 (open, the owner merges).
  - `docs/owner-brief-2026-12-04.md`: decisions table, honest limits, build order with done
    criteria (A1 to A4, B1 to B3, C1 to C4, D0 to D4, E0 to E9, N1), PLAN changes, eight legal
    questions, items to verify on a phone.
  - `docs/COMPETITORS-2.md`: 19 products, links, most rows ESTIMATED.
  - `docs/PLAN.md`: decision 33 and pointers in sections 4, 10 (Later) and 12.

## Verified
- `python3 scripts/check.py`: parse, size, bytes, manifest, secrets, contrast, console all ok.
- `docs/PLAN.md` is 58,415 of 60,000 bytes. Em dash count in the three changed docs: 0.
- Research file checked on disk before use (sections, links, size). Its claims were NOT
  re-checked one by one; Reddit could not be read.
- Nothing was built, so nothing was checked on a screen or a phone.

## Not done / known issues
- Slices in the brief have temporary ids. PLAN section 10 is not renumbered: the file is within
  1.6 KB of its limit, so merged slice entries must be trimmed to one line each first.
- The interview form said a one-time calendar copy needs no server. Wrong: a QR code holds about
  2 KB, so the copy waits encrypted on the server for a short time (brief section 2).
- "however google maps does it" was read as Google Calendar; "shorts" as sports. To confirm.
- A1 changes shipped files, so it shares `asset-manifest.json` with PRs 37 and 38: stack it on
  whichever is still open, or build it after they merge.
- `js/lib/wx-units-tap.js` already does the unit tap on the weather card only; Settings still has
  the Units row (`js/screens/settings.js`, `units.setAll`).

## Open decisions (need the owner)
1. Merge PR 39 | recommended: merge.
2. Build order: the owner said quick wins, sharing, new cards. The brief puts the calendar work
   and daily helpers before sharing | recommended: accept, sharing shares the calendar.
3. Send the eight legal questions (brief section 7) to Omer Hanegbi or Omri Siri | recommended:
   send now, they block only D and E slices.
4. Sign-in later or never (decision 27 stays "no accounts" for now) | decide at D0.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and `docs/owner-brief-2026-12-04.md` sections 1 and 5 (row A1).
> Build slice A1, tap units everywhere: widen `js/lib/wx-units-tap.js` into a shared helper so a
> tap on any printed unit (temperature, wind, pressure, length, distance) on any card changes that
> unit family in every card at once and is remembered; wind cycles its full set; remove the Units
> row from Settings. Run `git fetch` first and stack on PR 37 or 38 if either is still open.
> Done when: at 375 and 1280 px, light and dark, a tap on a unit in one card changes the same unit
> in every other card without a reload, the choice survives a reload, Settings has no Units row,
> targets are 44 px, guards green, new release built with `scripts/build-manifest.py`.
> Out of scope: time, date and money taps (A2), folding (A3), the calendar, sharing. Start no
> other sessions.
