# Zimpost: plan history

Sections moved verbatim out of `docs/PLAN.md` on 2026-12-09 (slice NR-1) to keep the plan under its
60 KB guard. Nothing here is open work.

## Merged slices (one line each; PR numbers from `git log origin/main`, reconciled 2026-12-08)

- Slice 1: shell, weather, self-update. Merged (PR 2). Files: `index.html`, `sw.js`, `js/app.js`, `js/lib/{store,update,weather,icons,dom}.js`, `css/tokens.css`. The iPhone install and second-merge update proof is not recorded in the handoff; confirm it when next on the phone.
- Slice 2: retro-modern look. Merged (PR 7). Contrast guard `scripts/check_contrast.py`.
- Slice 2b: logo palette. Merged (PR 13; owner picked option A, 2026-12-03). Section 7 holds the values.
- Slice 3: widget core, card shell, minimize, IndexedDB pieces. Merged (PR 11). Every record carries `pid`, `sid`, `level`.
- Slice 4: move and edit (long-press reorder, move up and down, edit sheet from `configFields`, add gallery, remove with 30-day undo, layout export and import). Merged (PR 62). Open: the iPhone touch-drag check.
- Slice 5: Mekonging weather port. Merged (PR 16); later weather work PR 18, 26, 33, 36.
- Slice 6: onboarding quiz and presets. Merged (PR 76). Open: the owner walks the quiz on the phone.
- Slice 7: wide-screen grid from 900 px, Wide switch, grid drag. Merged (PR 75).
- Slice 8: notes and shopping list. Merged (PR 23).
- Slice 8b: voice notes (recorder, clips in the note piece, 10 minute cap). Merged (PR 72). Open: the iPhone Home Screen test (record, stop, close, reopen, record again; WebKit bug 215884), which needs the owner.
- Slice 9: server guard and news core (`/api/news`, `/api/places`, app-key guard, label sheet). Merged (PR 38). Design: `docs/news-design.md` sections 1, 7, 8.
- Slice 11: stocks data, charts and tables. Merged (PR 70, with 12). Source chosen in section 11 (Finnhub). Open: owner key as Pages secret and the live check against the source site.
- Slice 12: sourced consensus and advice guard (`scripts/check_advice.py`). Merged (PR 70). Open: user-configured indicators labelled "indicator", and the Opus review of the wording.
- Slice 13a: calendar design (`docs/calendar-design.md`). Merged (PR 15).
- Slice 13: merged calendar card with "Show only" links (decision 10). Merged (PR 21). Calendar views and layers since: PR 24, 27, 29, 31, 37, 58.
- Slice 14: personal calendar with logging (My days card, day entries in the calendar, ICS export). Merged (PR 32).
- Slice 15: budget log, Mekonging port. Merged (PR 28); reached M1 apart from 13b and 13c.
- Slice 21: Phone Checkup (`/checkup`, design `docs/phone-checkup-design.md`). Merged (PR 57). Battery part removed 2026-12-08 (decision 34). Open owner step: confirm the UNCONFIRMED storage paths on a real phone.
- Quick wins A1 to A4: A1 tap any unit (PR 44), A2 tap a time or date (PR 46), A3 Fold all and Settings groups (PR 47), A4 What shows on Home (PR 49), A2b tap the budget total to switch currency (PR 56).
- Calendar B1 to B3: B1 tapped day with hour rows (PR 52), B2 drag to move and stretch events (PR 53), B3 layers, groups, saved sets, hide private (PR 58). Private layers behind a PIN (slice D, PR 37) await review (SUBSESSIONS row 7).
- Daily helpers: C1 To-do and reminders (PR 60, toast follow-up PR 71), C2 Calm card, stretches and breathing (PR 67; not the older "calendar slice C2", PR 31), G1 At a glance settings and spoken brief (PR 63), G2 picture of the day and on this day (PR 64), glance line (PR 41).
- News: N1 search, filters and more sources (PR 65), N2 search all news and place photos (PR 66); these cover part of 9c and 10, which stay listed below until checked against their done criteria.
- Tools card (ZP-E4): tip and split, units, timer, coin and dice, picker. Merged (PR 95). Audit P1 "Not saved" bar (PR 94). News 9b grouping and ranking (PR 81), 9d saved stories (PR 82).
- Docs: D0 sharing design and threat model (PR 69; `docs/sharing-design.md`), E0 sports score source (PR 68), owner brief and decision 33 (PR 39), SUBSESSIONS plan (PR 55). Slice 13b PR 1, the iOS Google sign-in spike, merged (PR 30).

## Audit 2026-12-04: open items (done)
All rows fixed or closed with a measured reason in 86; see `docs/audit-2026-12-04.md`.
- Idea: one policy for `/checkup/` and `/oauth/` (today each sends the main policy plus its own).
- Owner: Cloudflare Web Analytics is injected on `zimpost.com` and blocked by the policy (report S4); `www` has no DNS record.

Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.

## Scores slice 2026-12-05 (headers)
- Shipped: `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-site` on `/*`.
  No popup sign-in exists (design 2.2 is a full-page redirect), so `same-origin-allow-popups` is not needed;
  if 13b ever adds a popup, relax COOP then. CORP is `same-site`, not `same-origin`, so the ZimplyTax
  subdomain could still load Zimpost files. Nothing the app loads is cross-origin (the four Open-Meteo
  `connect-src` fetches moved to `/api/weather` in ZP-WXPROXY, 2026-12-08; `connect-src` is `'self'`).
- Not shipped: deferring the widget stylesheets. Upper bound (local Lighthouse, 3 runs): removing 11 of 14 sheets
  cut FCP from 1.51 s to 0.95 s, but the cards are rendered by JS, so a late-loaded sheet flashes unstyled cards:
  media="print" swap on load gave CLS 0.218 in one of 3 runs (baseline 0.006) and unstable LCP. Phone LCP is gated
  by the JS card render, not by CSS. Would need the widget CSS merged or loaded by `app.js` before cards render.

## Renumbering note (2026-12-02)
Old slices map: 2 news is now 9; 3 calendar is 13; 3b stocks is 11 and 12; 4 and 5 (rich news,
context) fold into 9 and 10; 7 learn one thing is Later; 8 notes is 8; 10 tablet view is 7;
11 and 12 (boards, sharing) are 16 to 20.

## Moved from PLAN section 3: Interview answers (kept, 2026-11-30 to 2026-12-02)
Categories only. Places, city, tickers and links are personal and typed on the phone.

| Topic | Answer |
|---|---|
| News places | Home city and country, other places the owner cares about, world headlines. |
| News style | Images and maps, context and history, under-covered places. |
| Context source | Free Wikipedia background and optional free AI notes. |
| Calendar | Google (personal) and Outlook (work), merged into one list. |
| Phone | iPhone. |
| Look | Sleek, beautiful, little scrolling. Widened 2026-12-02: retro-modern, navy and cream, 1970s emblem feel (section 7). |
| Stocks | A few picks plus market numbers, now with charts, tables and sourced analyst consensus. |
| Reach | Personal first; later wife and children, Lego style (decision 25). |
| Weather place | A city the owner types. No phone location. |

## Moved from PLAN section 7 (palette, stripes, action colour), 2026-12-12
Logo colours (`design/logo-options/B.svg`): ink `#0F1420`, deep navy `#1C2F6B`, sky blue
`#2B6CC4`, cream `#FFF3D6`, sunflower `#FFC21A`, orange `#F58220`, red `#E63A2E`, purple `#3A1F63`.
Slice 2b applied them (option A, 2026-12-03); values in `css/tokens.css`, checked by `scripts/check_contrast.py`.
- Ground: logo cream by day (`#FFF3D6`, cards `#FFFBF0`), logo ink by night (`#0F1420`, cards
  `#18213A`), following the phone's light or dark setting. `theme-color` metas and the web manifest match.
- Four-stripe band: the logo bands mark the card groups (**today**, **money**, **world**, **home**;
  **me** uses a hairline). It appears under the page header and on the hero card. Day / night values:
  today sunflower (`#9C6A00` / `#FFC21A`), money navy (`#1C2F6B` / `#5C7BE0`), world sky blue
  (`#2B6CC4` / `#6EC1FF`), home purple (`#6A3FA6` / `#C88AD8`). Light mode uses darker shades where a
  logo band fails 3:1 on cream; dark mode lightens navy and purple so they show on ink. A stripe sits
  CIE76 25 or more away from the orange action fill.
- Logo orange is the only primary-action colour: `#D45F00` by day (logo `#F58220` is 2.35:1 on
  cream), `#F58220` by night, label in ink, 1px `--accent` edge. Logo red means danger only
  (`#B3261C` / `#FF6A5C`). A pressed chip is ink by day, cream by night, not colour.
