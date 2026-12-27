# Zimpost: plan to 9 and 10 on all 16 criteria

Written by Fable, 2026-12-14. Sources: the 2026-12-14 score (private copy), a Sonnet digest of `docs/PLAN.md` and `docs/IDEAS.md` on `origin/main`, the master handoff note, `status/Zimpost.md`, `OWNER-PLAN.md`.
Every move is ESTIMATED until measured on the real screen (values [score kept private]). Nothing from the current plan is removed: this file reorders and adds.
Legal, consent and contract points are not answered here: they go to the internal legal contact.
Already merged this week (not planned again): sharing design docs (PR 139), ZP-CAL1 (PR 140), ZP-CAL2 (PR 141).

## 1. The 16 criteria

| C | Today | Target | The one cause of the gap |
|---|---|---|---|
| C1 Speed | [score kept private] | 10 | Not re-measured after the calendar work (ZP-M1) |
| C2 Accessibility | [score kept private] | 10 | VoiceOver pass on a real iPhone is missing |
| C3 Headers | [score kept private] | 10 | None |
| C4 Privacy and secrets | [score kept private] | 9 | Three open decisions: analytics, archive link, app keys |
| C5 Updates, no data loss | [score kept private] | 9 | No real-phone proof |
| C6 Layout 375 px | [score kept private] | 9 | 17 right-to-left overlaps on home (ZP-RTL1); iPhone not checked |
| C7 Content | [score kept private] | 9 | Share of planned features that are live is not recorded (ZP-M2) |
| C8 Translations | [score kept private] | 9 | English only; language decision open (ZP-OWN-LANG) |
| C9 Tests and guards | [score kept private] | 9 | Flaky CI test needs re-runs (ZP-FLAKE1) |
| C10 Owner and legal | [score kept private] | 9 | Owner desk and counsel items open |
| C11 Task flow | [score kept private] | 9 | Not re-measured after ZP-CAL1 and ZP-CAL2 |
| C12 Design vs leader | [score kept private] | 9 | Spacing rhythm, colour hierarchy, loading states |
| C13 Code quality | [score kept private] | 9 | Dead code and duplicates not counted (ZP-M3) |
| C14 Security in depth | [score kept private] | 9 | Sharing review items 18 to 20 and app keys (ZP-KEY) are in scope |
| C15 Engagement | [score kept private] | 9 | Today does not show the next event or what is coming |
| C16 Trust and honesty | UNKNOWN | 9 | Never measured: network log against the privacy text (ZP-M4) |

## 2. Slices in build order

Model: Sonnet medium unless the row says otherwise. Every slice is proven at 375 px and 1280 px.

| # | Id | What it does | Moves (ESTIMATED) | Done when | Size | Owner |
|---|---|---|---|---|---|---|
| 1 | ZP-CAL3 (being built) | Event colour from its calendar, today ring, at most 3 dots and "+N" | C12 [score kept private] | 375 px month view shows all three; contrast 4.5 or more | M | no |
| 2 | ZP-CAL4 | Today shows the next event and a "Coming up" count | C15 [score kept private] | 375 px: Today names the next event within the first screen | S | no |
| 3 | ZP-M1 to ZP-M4 (measuring) | Lighthouse again, planned-feature share, dead code count, network log against the privacy text | C16 UNKNOWN to a number, C1, C7, C13 get dated numbers | `docs/MEASURE-<date>.md` with the numbers | S | no |
| 4 | ZP-M5 (new, measuring) | Taps, seconds, wrong input, Back and deep link for "add an event"; screenshots next to Google Calendar, 10 points | C11 [score kept private], C12 number | Pairs at 375 px in `docs/`; under 4 taps, under 15 s | S | no |
| 5 | ZP-C12b (new), "loading placeholders" and "swipe row actions" from IDEAS | One spacing scale, one colour order, loading placeholders, pressed state | C12 [score kept private] | 10 of 10 points in the ZP-M5 list | M | no |
| 6 | ZP-RTL1, "week-grid 11 px labels" | Fix the 17 right-to-left overlaps and the small labels | C6 [score kept private] | RTL test list: 0 overlaps at 375 px | M | no |
| 7 | ZP-FLAKE1 | Replace fixed waits and the Tab walk in CI tests | C9 [score kept private] | 5 local runs in a row green, no re-run | S | no |
| 8 | ZP-C13 (new), ZP-P3 | Remove what ZP-M3 counted; clean the "damaged" store of old plain values | C13 [score kept private] | Dead-code count 0; test for ZP-P3 | M | no |
| 9 | ZP-T16 (new) | Fix every mismatch ZP-M4 finds; ZP-DATA1 source register | C16 [score kept private], C4 | Privacy text matches the log line by line | S | wording: owner |
| 10 | ZP-UI7 | Settings, Tools and Checkup in the new look | C12 | 375 px screenshots pass the 10 points | M | no |
| 11 | Rescued cards E1, E5, E6, E7 | Sports, habits, people, meals cards in look D | C7 | Each card on Today at 375 px | M | no |
| 12 | "One-line Today summary", "search across the whole app" (IDEAS) | A reason to open the app each morning | C15 [score kept private] | 375 px: summary line present, search finds a note and an event | M | no |
| 13 | ZP-SCOPE (new) | Owner marks which planned features belong to "version 1" | C7 honest base | List in `docs/PLAN.md` with the date | S | yes |
| 14 | ZP-KEY (new id), ZP-ARCH1, ZP-WXPROXY | App keys, archive link through our own server, weather through our server | C4 [score kept private], C14 [score kept private] | Network log: the device calls only our server | M | yes: three decisions |
| 15 | `www.zimpost.com`, rate limit rule `api-flood` | Redirect and flood limit | C14 | `curl` shows the redirect; 429 after the limit | S | yes: Cloudflare steps |
| 16 | ZP-PHONE (ZP-IPHONE1, ZP-P11, 9b, ZP-UI4b, ZP-UPD1, ZP-A11Y1 checks) | One iPhone session: Bin, Calendar, First run, update, VoiceOver | C5 [score kept private], C2 [score kept private], C6 | Owner answers each step | S | yes |
| 17 | ZP-OPS1, ZP-B1 | Uptime check, rollback page, whole-app backup (never reads `keys`) | C5 | Restore test passes locally | M | no |
| 18 | ZP-I18N2, language picker, ZP-OWN-LANG | All strings in the string layer; drafts (Haiku low); native reader | C8 [score kept private] | Key parity and a signed brief per language | M | yes: languages, readers |
| 19 | D1 (design merged in PR 139) | Calendar share by QR, live view, Stop and Resume. Never self-merge | C7, C14 [score kept private] after review | Review PASS on items 18 to 20; Stop ends access in under 5 s | L (Opus high review) | yes: sign lines 3, 5, 8; two-factor sign-in confirmed; store choice; outside review |
| 20 | ZP-LEGAL (new id) | One grouped message for counsel | C10 [score kept private] | Each item answered with a date | S | counsel |
| 21 | ZP-N3 to ZP-N11, ZP-N2b | Rich news (owner only): listen, context, pictures, threads, compare, map | C7 | Per slice | L | N8, N9: news legal items |
| 22 | 13b, 13c | Gmail and Outlook "Connect" | C7 | Per slice (Opus token review) | L | yes: app registrations, work IT answer |
| 23 | 16, 17, 18, 19, 20 | Crypto prototype (Opus high), sync, household, sharing, child role | C7 | Per slice | L | yes: KV, recovery; counsel for 20 |
| 24 | ZP-ST1 to ZP-ST9 | Stocks free data with disclaimer (ST3 Haiku) | C7 | Per slice | M each | ST5, ST9: counsel |
| 25 | ZP-FAM1 to ZP-FAM22 | Family centre, end-to-end encrypted | C7, C15 | Per slice | L | several legal points |
| 26 | ZP-AL1 to ZP-AL14 | After Life | C7 | Per slice | L | AL-Q1 to Q8, legal points |
| 27 | NR-4, NR-5, NR-7 to NR-17 | Nightaroo at `/tales/`: paused by the owner on 2026-12-10, kept here | C7 | Per slice | L | owner reopens; gates |
| 28 | Kept, held or small | ZP-SEO1 (held), ZP-E4 AI tidy (not now), 9c, slice 12 wording review, AI clean-up, news country map, Face ID unlock, Shabbat times check, tools extras, "Learn one thing", push notifications, on-device Whisper, Notes wording check | varies | Per idea | S each | some |

## 3. Design leader

Google Calendar for the calendar and Today. Take: an event carries its calendar's colour, a ring marks today, "+N more" instead of crowding, and a short agenda of what comes next. Bin: Gmail and Apple Notes (Restore, "Delete forever"). News: BBC and NPR.

## 4. Owner list

1. Do one iPhone session: Bin, Calendar, First run, update, VoiceOver (ZP-PHONE).
2. Confirm that two-factor sign-in is on for GitHub and Cloudflare.
3. Sign the plain-words lines 3, 5 and 8 of the sharing design; choose the store (KV or Durable Object); agree an independent security review.
4. Decide: analytics, archive link, app keys (ZP-KEY).
5. Confirm the `www.zimpost.com` redirect and the `api-flood` rule in Cloudflare (walkthrough ready).
6. Mark the "version 1" feature list (ZP-SCOPE).
7. Decide the languages and name a native reader for each.
8. Register the Google and Microsoft apps; ask work IT about the work calendar.
9. Answer AL-Q1 to AL-Q8 and the child visibility question; reopen Nightaroo when wanted.
10. For the internal legal contact: 15 news legal items, data provider terms for stocks, child data and consent, family centre legal points.

## 5. What cannot reach 9 without people

- C14: capped [score kept private] until items 2, 3, 4 and 5 are done.
- C4: needs item 4. C5 and C2: need item 1.
- C7: needs item 6; without a signed scope the share stays unknown.
- C8: needs item 7. C10: needs items 1 to 10.

## 6. Build first (nothing needed from the owner)

1. ZP-CAL4 (ZP-CAL3 is already being built)
2. ZP-M1 to ZP-M5 (one measuring session)
3. ZP-RTL1

Expected average (ESTIMATED): [score kept private].

## Moved from `docs/PLAN.md` on 2026-12-23, word for word

#### Build order from the Fable plan (2026-12-14; full table in the owner's `reports/week-2026-12-14/plans/Zimpost.md`; nothing above is removed)
- Shipped: CAL1 to CAL4, M1 to M4 (`docs/MEASURE-2026-12-14.md`), ZP-RTL1 (the 17 home overlaps were words scrolled out of the hour grid, counted by the test but not painted; the test now skips clipped words and the home limit is 0).
- Fable plan to 9 and 10 (2026-12-14), full text: `docs/PLAN-FABLE-2026-12-14.md`. ZP-M5 shipped: `docs/MEASURE-ZP-M5.md`.
- Shipped from this list (proof in `docs/proof/`, details in git): ZP-M5, ZP-C12b, ZP-FLAKE1, ZP-C13, ZP-T16, ZP-UI7, cards E1 sports, E5 habits, E6 people, E7 meals, the Today summary and app search (ZP-SEARCH1). Left over: swipe row actions, more loading shapes, open the exact search result, a user-facing privacy page (wording for counsel).
- Needs the owner: ZP-SCOPE (version 1 list), ZP-KEY, ZP-ARCH1, `www` redirect and `api-flood` rule, ZP-PHONE iPhone session, Lighthouse install yes.
- D1 calendar QR share: owner answer 2026-12-14, a live view with Stop and Resume (design 15). Requires review items 18 to 20, confirmed two-factor sign-in, signed lines 3, 5, 8 and the store choice; never self-merge (D-S11).
