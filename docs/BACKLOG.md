# Zimpost: backlog (open work that is not scheduled)

Made on 2026-12-27 by moving text word for word out of `docs/PLAN.md` and `docs/MASTER-PLAN.md`; only four audit or critic scores were taken out and marked.
Rules: nothing leaves this file until it ships or the owner drops it. Ids never change. New ideas of the owner go to `docs/IDEAS.md` as short entries, or here when they already have an id.
**This file orders nothing.** Every "order", "next" or "before" below is history. The one order is `docs/MASTER-PLAN.md` part C.

# Part 1: from `docs/PLAN.md` section 10 (slice roadmap)

### Rich news slices ZP-N1 to ZP-N11 (design `docs/news-design.md` part 14, 2026-12-08)
Owner decisions L1 and L2 (`docs/IDEAS.md`): rich news, built for the owner only. These ids are new
and unrelated to the old N1 (PR 65) and N2 (PR 66) of slice 9c. Goals, files and done lines: design
14.7; the old 9e, 9f, 10, 10b and 10c entries moved to design 14.10. Choices N-1 to N-5: design 14.8.

| Id | Was | Model | Done when (short) |
|---|---|---|---|
| ZP-N3 | 10b | Sonnet | One Listen button reads the edition with the phone voice in the Home Screen app; nothing leaves the phone |
| ZP-N4 | rest of 10 | Sonnet | Context tab and place sheet with Wikipedia credit, "Not this", cache; no tiles |
| ZP-N6 | 10c | Sonnet | Threads and timeline as design 6b |
| ZP-N7 | new | Sonnet | In Zimpost and GDELT counts with method links; "Possibly the same story" with a split tap |
| ZP-N8 | 9f | Sonnet, Opus wording review | Compare and slant signals with method and confidence; word guard per choice N-1 |
| ZP-N9 | 9e | Sonnet | Foreign sources and translation as design 6d |
| ZP-N10 | new | Sonnet, Opus sanitiser review | Reader view for open-licence text only, from allowlisted JSON blocks |
| ZP-N11 | new | Opus design check, then Sonnet | War situation map: sourced layers with data dates, "Not Zimpost's own claim", no unsourced front line |

### Slices 13b and 13c: Gmail and Outlook sign-in (Sonnet; Opus reviews token handling)
- Goal: "Connect" for each source per the 13a design; adding an event from Zimpost reaches the
  real calendar; a refused sign-in offers "Show only".
- Done: an event added in Zimpost appears in the Google and Outlook apps; no token in any URL,
  log, commit or chat; signing out removes the token from the phone.

### Calendar and UX slices from the 2026-12-14 score (private copy; leader Google Calendar; ordered by score gain per effort)
- ZP-CAL1 (C11, C12): grid first, calendars and options folded into one panel, one round add button. Built on branch `feat/zp-score-calendar`.
- ZP-CAL2 (C11), shipped: the add form puts Title first with focus, folds Type, Where, Note and Reminder under "More options", and Escape closes it only when nothing is typed (the plus opens it on the selected day since CAL1).
- ZP-CAL3 (C12): event colour from its calendar, today ring, at most 3 dots with "+N".
- ZP-CAL4 (C15): Today shows next event and the "Coming up" count.
- ZP-M1 to ZP-M4, shipped: measuring slices, results in `docs/MEASURE-2026-12-14.md`. Open: Lighthouse itself (needs the owner's yes to install it) and a live network log.
- Rescued cards E1 sports, E5 habits, E6 people, E7 meals: draft commits are in `reports/week-2026-12-14/rescue/`; they predate look D and need a rework, ranked after CAL1 to CAL3.

### BUILD ORDER IN FORCE: `docs/MASTER-PLAN.md` (owner yes, 2026-12-23)

> Old order, kept for its details only. It orders nothing. The order is `docs/MASTER-PLAN.md` part C.

Slices MP-1 to MP-19, one at a time; one week of real use after MP-4. It completes ZP-RD2-COMPARE and replaces the order of every list below; the lists stay for their details. Calendars and Gmail and Outlook sign-in are kept by the owner: MP-8b (13b) and MP-8c (13c). Parked, not dropped: the bigger stocks section, habits month grid, stamp and Sunday postcard, paper and sage look, chart library.

MP-1c (card shapes, `docs/mp1c-card-shapes.md`), open: day line drag not proven on a phone; group colour left Today tiles (owner to confirm); picture hour labels far off, rain unlabelled; uneven wide-screen card heights; empty cards keep waiting height (MP-3).

- **Limit (day line):** `dayItems` takes only events that start today or yesterday, so an event of three days or more leaves the line from its third day.
- Audit files named below: copy in the owner's private folder (removed 2026-12-23).

### Build order (2026-12-17, after ZP-NEWS-IMG; audit `docs/AUDIT-2026-12-17.md`, overall [score kept private]; one slice at a time, this order)

> Old order, kept for its details only. It orders nothing. The order is `docs/MASTER-PLAN.md` part C.

Every slice also ends with guards green and a check on the live site. Publisher news pictures stay OFF until the owner records sign-off (owner answer 2026-12-13: counsel reviews first).
- 1. ZP-STEADY: shipped (`docs/PLAN-DONE.md`).
- 2. ZP-DONE-FEEL: shipped (`docs/PLAN-DONE.md`).
- 3. ZP-SKYLINE: shipped (`docs/PLAN-DONE.md`).
- **Open, found while testing ZP-SKYLINE:** the "Due:" toast sits above the tab bar since ZP-DESIGN2, but both bars can still show at once. Now slice **ZP-BAR1** (one bar place, one bar at a time), before ZP-RD1. **Shipped 2026-12-20 (ZP-BAR1, branch feat/zp-bar1):** `lib/bar-slot.js`, floating ink card, test `scripts/browser/test_bar_slot.py`. Branch fix/zp-due-toast is now superseded (kept until the owner approves its deletion).
- **ZP-RD1 shipped 2026-12-21 (PR pending):** card pages `#/c/<id>`, Home keeps its scroll place, not-found page, calm light look (tokens, one accent, serif display), `docs/DESIGN.md`. Today design round done (three directions, A built): fresh critic [scores kept private] after four rounds, so PR 187 stays open; next faults in `docs/HANDOFF.md`.
- **Redesign picks (2026-12-18):** direction A; Calendar A, News A, bars A; canvas, picks and the leader sources in `docs/redesign-canvas-2026-12-18.md`; slice order in `docs/DESIGN-MASTER.md` 7.2. Fifth tab (More or Family) open on the owner desk.
- **4. ZP-FIRSTRUN** (Sonnet medium). Tell the truth about what works. Done: with no key, the last step lists apart what is ready and what needs a key; Today shows only the picked cards; a failed city says why; the "hold a card to move it" line is true or gone; existing layouts are unchanged (test). How a person gets a key: owner, ZP-KEY.
- **5. ZP-QUICKADD-2 shipped 2026-12-23** (PR 189): never a guessed day or time; an unread part is named before saving; 16 study wordings in `scripts/test_quickadd_parse.js` (15 right, 1 asks, 0 wrong); the time shows on Calendar and Search. Open idea: a real repeat for "every Monday".
- **ZP-RD2 (owner pick, 2026-12-23):** Dayline base, mixed with the best of the other two, most customisable, no postcard, no chips; scores A, B, C [kept private]. Owner, 2026-12-23: build now, real photos in the real site. Built: ZP-RD2-1 (sky header, `docs/sky-photos.md`), ZP-RD2-2 (Dayline); next 3 to 6: tiles, "Make it yours", more photos, evening. ZP-RD2-COMPARE (`docs/zp-rd2-outside-prompt.md`) no longer blocks: mixed in when the owner brings the answers. All in `docs/zp-rd2-build.md`; wishes in `docs/IDEAS.md`.
- **6.** Re-score all 19 angles (`docs/AUDIT-2026-12-17.md`), then one slice each: Today's stamp, Where is this?, A year ago (`docs/IDEAS.md` 2, 4, 5); then ZP-I18N2 (7 languages).
- After that, in the audit's order: ZP-CAL-WIDE (calendar is the page, moons quiet and right way round in light mode), ZP-MORE, ZP-ONEVOICE, ZP-MEASURE-2 (axe-core, Lighthouse, live network log, iPhone), the fun list in `docs/IDEAS.md`.
- **ZP-PRIVACY-LINES (held, do not build now).** Remove the six "stay on this phone" lines; prepared on a branch, not merged and not live until the owner confirms. Wording from the internal legal contact.

### Build order from the Fable plan (2026-12-14)

> Old order, kept for its details only. It orders nothing. The order is `docs/MASTER-PLAN.md` part C.

Moved word for word to the end of `docs/PLAN-FABLE-2026-12-14.md` (2026-12-23). Its open items have a place in `docs/MASTER-PLAN.md` section 7.

### Slice D1: calendar share by QR, with Stop and Resume (owner request 2026-12-14; design `docs/sharing-design.md` 15; NOT started)
- Goal: the owner shows a round QR on one phone, a second person scans it and sees chosen calendars; the owner can Stop sharing and Resume sharing per person at any time. Live view (not a one-time copy) needs the stop switch to work: Stop makes the share unreadable; Resume re-enables it without a new scan.
- Gate D-S11 (CLAUDE.md Git): never self-merge; write the review request to the OWNER DESK.
- Needs first (design 15): design review PASS, the owner's account and hosting security steps (private notes), section 12 proofs, `camera=(self)`, the owner signs the plain-words lines.
- Done: second phone sees the calendar by QR at 375 px; Stop hides it, Resume shows it again; hostile fixtures create no element.

### Slice 16: sharing design spike (design PART shipped, D0 PR 69; crypto prototype open; Opus)
- Goal: confirm or change sections 9.2 to 9.6 by prototyping the crypto and protocol, and settle the
  owner decisions in section 12.
- Files: `docs/sharing-design.md` (D0 design), a crypto test page or script with test vectors.
- Done: wrap and unwrap of a piece key between two simulated devices works; revoke-and-rotate is
  shown; the legal and child-data questions are named for the owner's contacts; PLAN updated.
- Verify: the vectors run and pass; no key or token in any file.

### Slice 17: sync engine (Sonnet)
- Goal: sync across the owner's own devices: change log, revisions, KV functions, recovery code,
  "Sync now". No other people yet.
- Files: `functions/api/sync.js`, `functions/_lib/acl.js`, `js/lib/{sync,crypto,recovery}.js`.
- Owner steps: create and bind the KV namespace; write down the recovery code.
- Done: a note edited on phone A appears on phone B after return to the app; an offline edit syncs
  later; a stale write is rejected and kept as a conflict copy; the server holds only ciphertext
  (checked by reading a stored blob).
- Verify: guards, two-browser test, blob inspection, KV limits recorded in section 11.

### Slice 18: household and members (Sonnet; Opus reviews the crypto)
- Goal: household record, invite codes, member join with key pair and token, member list.
- Files: `functions/api/household.js`, `js/screens/household.js`, `js/lib/members.js`.
- Done: a second device joins by invite code and appears as a member; an expired or reused code is
  refused; no personal data is collected.
- Verify: guards, two-device test, refused-code tests.

### Slice 19: share a piece (Sonnet)
- Goal: loop members into a piece (viewer or editor), a "Shared with me" group, the family space.
- Files: `js/lib/grants.js`, `js/lib/sheet.js` (Share), `functions/_lib/acl.js`.
- Done: a shopping list shared to a second member appears on their layout and merges edits from
  both; a private piece is invisible to them; a viewer cannot write (the server returns 403).
- Verify: guards, two-member tests including a forbidden write.

### Slice 20: own spaces, child role, revocation (Sonnet; Opus reviews), reaches M3
- Goal: personal spaces per member, child role limits, revoke with key rotation, plain messages
  about what an admin can see.
- Precondition: the owner's answer on child visibility and the reply of the legal contacts
  (section 12).
- Files: `js/lib/spaces.js`, `js/lib/revoke.js`, `functions/api/household.js`.
- Done: a child has their own space; a revoked member can no longer fetch or decrypt new data; the
  UI states what the revoked member already saw.
- Verify: guards, revoke test, a decrypt attempt with the old key fails.

### Done audit and header notes
Audit 2026-12-04 (done) and the scores slice 2026-12-05 (headers): `docs/PLAN-history.md`.

### Audit 2026-12-08 (auditor's claims; shipped items moved to `docs/PLAN-DONE.md`, 2026-12-09)
- Score [kept private]. Report: kept outside the repo, 15 slices in its "Plan to 10".
- ZP-P3 (PR 99): the damaged copy is scrubbed since ZP-B2 (PR 123, `docs/MEASURE-ZP-C13.md`); no IndexedDB means memory only with the bar.
- ZP-WXPROXY open: "Save a copy" opens web.archive.org (user-initiated); free Open-Meteo is non-commercial and per-IP limited, so a paid key may be needed at scale.
- ZP-P11 not covered: IndexedDB (`pieces.js`) failure, real iPhone Home Screen.
- Owner answer: add `www.zimpost.com` and redirect it (desk E9 / AU6; owner DNS step).
- Owner direction (large update, fresher look, leaders as models): see "Look update" below.
- `feat/e4-tools` ideas rebuilt (ZP-E4, PR 95, `docs/IDEAS.md`); the old branch waits for the owner, then is deleted.

### Stocks: free data (ZP-STOCKS research, 2026-12-08; owner decision, not reviewed by a lawyer)
Owner: add all the free data we can, with a disclaimer, personal use. Research and the full slice table: `docs/stocks-free-data.md`.
Order (stacked, server files; after ZP-P3 and the week's other server and CI slices): ZP-ST1 disclaimer and source line (Sonnet);
ST2 last-known fallback (Sonnet); ST3 check Finnhub free endpoints live (Haiku); ST4 currencies (Sonnet); ST5 history, Massive bars (Sonnet; counsel first);
ST6 SEC filings (Sonnet); ST7 company news (Sonnet, if free); ST8 crypto (Sonnet); ST9 tips file, HELD for counsel.

### Secure unlock for the most sensitive data (owner idea, 2026-12-08; open, design not started here)
- Idea: the easiest and most secure way to unlock the most sensitive data: the device's Face ID, fingerprint or
  device passcode where the device offers it, and a strong passcode as the fallback. A design is being written for
  ZimplyTax first; Zimpost only records the idea and reuses that design later (candidates: the private calendar
  layers PIN, the "After Life" folder (was "If I am gone"), the vault, later encrypted sync). No code and no decision here yet.

### Family command centre ZP-FAM1 to ZP-FAM22 (design `docs/family-command-centre-design.md`, 2026-12-08)
Owner L5: for the owner and the family. A wall on an old iPad plus each person's phone; nothing shared by default.
Owner rule, 2026-12-08: the device talks only to our own server, never directly to an outside company.
Ideas C1 to F7: `docs/IDEAS.md`. Files and full done lines: design section 8. FAM1 to FAM5 need no sync.
Owner decision 2026-12-08 (no lawyer review): build it all, end-to-end encrypted (design 4.0, 4.5); legal points go to the end consultation. FAM17 (child role) keeps the CLAUDE.md gate.

| Id | Model | Done when (short) |
|---|---|---|
| ZP-FAM1 | Sonnet | `/wall/` clock, date, night dim, Privacy mode at 1024x768 and 375 px; wall-safe syntax guard green |
| ZP-FAM2 | Sonnet | Wall weather from `/api/weather` (after ZP-WXPROXY), place rounded |
| ZP-FAM3 | Sonnet | Set-up guide; the owner's iPad shows the wall 24 hours without sleeping |
| ZP-FAM4 | Sonnet | Wall-only list and message board survive reload and update; nothing sent |
| ZP-FAM5 | Sonnet | Fun and house strip (countdowns, bin day, picture of the day via `/api/*`, timer) |
| ZP-FAM6 | Opus | Web Crypto and key storage proven on the family's iPad; `wall` role in the sharing design |
| ZP-FAM7 | Sonnet, Opus review | Two phones and the wall join one family (needs slices 16 to 18) |
| ZP-FAM8 | Sonnet | Shared shopping list phones and wall, nothing lost (needs slice 19) |
| ZP-FAM9 | Sonnet | Calendars shared by choice, "Busy only" respected on the wall (needs D0 D2) |
| ZP-FAM10 | Sonnet | "What I share" page, one-tap stop; shared message board |
| ZP-FAM11 | Sonnet | Meals: recipe to list in one tap, tonight's meal on the wall |
| ZP-FAM12 | Sonnet | House: Wi-Fi password only on tap, bills without amounts |
| ZP-FAM13 | Opus check, then Sonnet | Photos frame; the owner's R2 binding first; legal point |
| ZP-FAM14 | Sonnet | Adults' chore chart rotates weekly, ticks on the wall |
| ZP-FAM15 | Opus | Lost device: remove rotates keys; recovery code restores own pieces |
| ZP-FAM16 | Sonnet, Opus review | Sensitive items reach only named devices, not the wall |
| ZP-FAM17 | Opus | Child role; gate: legal contacts answer first (CLAUDE.md) |
| ZP-FAM18 | Sonnet | Children's routines, stars, school times, babysitter page; legal point |
| ZP-FAM19 | Sonnet | Birthdays and countdowns; children after FAM17 |
| ZP-FAM20 | Sonnet, Opus review | Health: allergies, medicine reminders; legal point |
| ZP-FAM21 | Sonnet | "On my way home" typed, expires in 2 hours, never GPS; legal point |
| ZP-FAM22 | Sonnet | Voice messages to the wall, locked clips; legal point |

### After Life ZP-AL1 to ZP-AL14 (design `docs/after-life-design.md`, 2026-12-08)
Owner L7: rename "If I am gone" to "After Life" and grow it (final wishes, will, per-person folders, trusted-person
access, where things are). Content locked on the phone; our server never reads it. Ideas AL-I1 to AL-I32:
`docs/IDEAS.md`. Full done lines and files: design section 6. Questions AL-Q1 to AL-Q8: owner desk 2026-12-08.

| Id | Model | Done when (short) |
|---|---|---|
| ZP-AL1 | Sonnet | Folder named "After Life", id `fd-gone` kept, every note kept |
| ZP-AL2 | Opus | Own encrypted store, verified move, plain copy and plain export gone |
| ZP-AL3 | Sonnet | Section list, "Last checked", "What is missing" |
| ZP-AL4 | Sonnet | Section templates as data |
| ZP-AL5 | Sonnet | One folder per child, "open on" date labels |
| ZP-AL6 | Opus | Printed recovery kit, locked export, restore on a second phone |
| ZP-AL7 | Sonnet | Passwords card pointing to a password manager |
| ZP-AL8 | Opus | Face ID via passkey PRF on the owner's iPhone, passcode fallback |
| ZP-AL9 | Opus | Opt-in encrypted copy on our server (ciphertext only) |
| ZP-AL10 | Opus | Handover: request, wait, Deny, release (needs 16 and 18) |
| ZP-AL11 | Sonnet | Recipient's read view with first 48 hours checklist |
| ZP-AL12 | Sonnet | Yearly review reminder |
| ZP-AL13 | Sonnet | Guards: no After Life data in logs, export, sync, AI, wall |
| ZP-AL14 | Opus check, then Sonnet | Encrypted photo of a signed page |

### Nightaroo NR-2 to NR-17 (design `docs/nightaroo-in-zimpost.md`, 2026-12-09)
Provisional name, one constant (`site/tales/js/brand.js`). Route `/tales/`, own worker and version line.
Full goals, files, done lines, needs and parallel rules: design section 8. Ideas NR-I1 to NR-I9:
`docs/IDEAS.md`. A gated slice starts only after the owner's decision on its gate is in section 5.

| Id | Model | Gate | Done when (short) |
|---|---|---|---|
| NR-4 | Opus | none | Story key and link format with test vectors |
| NR-5 | Sonnet, Opus review | none | Token gate, owner-only family, caps, hashes only |
| NR-7 | Sonnet | G-BOOKS | Three public-domain tales, 3 sources each |
| NR-8 | Sonnet | G-VOICE | Line recorder, kept on the device |
| NR-9 | Sonnet, Opus review | G-VOICE, G-CONSENT | Encrypted upload, play and delete |
| NR-10 | Sonnet | G-VOICE | Words lit in time with a real voice |
| NR-11 | Sonnet | G-VOICE, G-CONSENT | Share flow on two phones, "New family" in Settings |
| NR-12 | Sonnet | G-CHILD | Calm child player, offline |
| NR-13 | Sonnet | G-VOICE; G-BOOKS if not our own text | One Hebrew story, right to left |
| NR-14 | Sonnet, Opus review | G-CHILD, G-VOICE | Family-written stories, drafts never lost |
| NR-15 | Sonnet, Opus review | G-VOICE | Privacy page, delete everything, retention |
| NR-16 | Sonnet | all four | Family test kit, first 5 families |
| NR-17 | Opus check, then Sonnet | domain (N2) | Move to own domain, no recording lost |

Shipped: NR-2 (PR 115), NR-3 (PR 120) and NR-6 (PR 113), rows in `docs/PLAN-DONE.md`. Paused by the owner (2026-12-10): NR-5 and the rest start only when the owner reopens them. The rest stack on the section's version line.

### Look update ZP-UI1 to ZP-UI7 (design `docs/design-large-update.md`)
- Shipped, owner chose look D (2026-12-11): UI1 to UI6 are PRs 128 to 133; UI7 (Settings, Tools, Checkup) is the next PR. Leaders: `reports/design-leaders-2026-12-10.md`.
- ZP-FLAKE1 (queued): CI-only misses (the Tab walk in `test_targets.py`, fixed waits in browser tests); idea: press Tab until focus wraps.
- ZP-RTL1 (queued): on the Saturday 10:00 UTC content RTL adds 17 home text overlaps vs 12 at 03:30 UTC (Shabbat times, Israel schedule, Parshat Hashavua rows); look at the screen. `test_rtl.py` now pins the clock to 03:30 UTC.
- ZP-UI4b (shipped, this PR; open: owner phone check and the retention question on the desk): leaders Google Keep and Gmail (trash with Restore and "Delete forever" behind a confirm), Apple Notes (Recently Deleted). Data: no new store; the bin IS the stored log (`cal-log.js`): an item whose last op is `del` is in the bin. Additive ops: `restore` (brings the item back at its first position) and a permanent delete that erases every op of that id in one atomic update. Old logs fold exactly as before; backups carry the bin because they carry the pieces.
- Voice recordings in backup (2026-12-30, `fix/backup-voice`, WIP): export lost them (600,000 audio bytes gave a 3,423 byte file). Fix written; open: browser proof after the fix, `guards.yml` part for `test_backup_voice.py`, strict read on export.
  (a) Screen `#/bin` (link on More, title "Bin"): one list of deleted To-do, Shopping and Calendar items, newest first, each with Restore and "Delete for good"; "Empty the bin" at the top. Restore puts the item back where it was; permanent delete and Empty ask first (inline, focus on Keep) and say "cannot be undone". No automatic purge; retention is an owner question (OWNER DESK). Empty bin text when nothing is in it.
  (b) Undo and Restore return an item to its first position (before: Undo put it at the end of an undated list). Done: shopping list of 5, delete item 2, Undo, item is 2nd again (before: 5th).
  (c) The Undo bar survives a tab switch for its 10 seconds (moved out of the page that is dropped); the item is in the bin either way. Done: delete, switch to Today, the bar is still shown and Undo restores (before: bar gone with the page, no way back but a backup).
  Numbers for all: 0 px sideways scroll, 0 targets under 44 px at 375 and 1440, contrast 4.5:1, rtl, keyboard, update scenario with existing items loses nothing.
- ZP-UPD1 (shipped): past installs reach the current release (`docs/update-delivery.md`). Open: owner phone check.
- ZP-A11Y1 (built 2026-12-12, `test_a11y.py`, proof in `docs/proof/`): still open are the owner's VoiceOver and Lighthouse runs (owner desk) and a real iPhone pass.

### Later (unnumbered; each needs its own plan entry first)
Featured photo from the phone's pictures, kept on the device (owner, 2026-12-27, after MP-6).
Learn one thing (Wikimedia featured feed), kitchen-wall presence mode (now ZP-FAM above), push notifications, a
public release (needs the lawyer), one search box across widgets (a `search(query)` hook),
on-device Whisper transcription (only if the phone keyboard dictation is not enough; see MP-5), a cron Worker for news grouping (only if slice 9b is too slow),
on-device translation (Bergamot WASM on the phone, or the Chrome Translator API on desktop),
an AI framing note in Compare (declined for now, 2026-12-04). Decision 33 gives push, wall mode
and the search box a place in the brief's build order.

### ZimplyTax link (owner, 2026-12-03)
ZimplyTax is a separate app with its own repo, build and Cloudflare Pages project at
`https://zimplytax.zimpost.com/` (zimplytax.com later). Its plan lives in that repo
(`~/Claude Code/ZimplyTax`). ZimPost only gets a "ZimplyTax" link, added by a small PR
during ZimplyTax slice T1. No tax code or tax data lives in this repo.

Renumbering note (2026-12-02): `docs/PLAN-history.md`.

# Part 2: from the plan of 2026-12-23 (`docs/MASTER-PLAN.md`)

Slice numbers here are MP numbers: 7 means MP-7.

## Zimpost: one new plan for everything (approved by the owner, 2026-12-23)

Compared: the Gemini plan, the GPT plan, what is on `main` at 2a4ff02, and every open item in `docs/PLAN.md`.
Method: 60 ideas, shuffled, with no names on them, were judged by a council of five. The names were matched after the vote.
Status: APPROVED by the owner on 2026-12-23 (form). It completes and widens slice ZP-RD2-COMPARE and replaces the build order of RD2: own photo moves to MP-6, the low quick add to MP-5, the evening close to MP-9.
The first part of MP-1, the sky header (ZP-RD2-1), is merged (PR 192).

## 2. The verdict

| Area | Today | Verdict |
|---|---|---|
| Privacy, safe updates, tests | Strong | KEEP |
| Look of Today | Tidy, not yet special | CHANGE first |
| First day for a new person | Needs a key before weather and news work | CHANGE early |
| Adding things | Quick add makes tasks only | CHANGE early |
| Lists, Calendar, More, News | Work, but do not look like one product | CHANGE |
| Calendars | Secret links work, read only; Gmail sign-in is only a test button, Outlook sign-in does not exist | KEEP the links, BUILD the sign-in |
| Reminders | Only while the app is open | BUILD, approved with limits |
| Family sharing | Designed, not built | BUILD last, after a security review |
| More specialist cards | Many planned, few improve the daily page | They live on Me and Family, so Today stays short |

"100 times better" is the direction. Section 8 holds targets that can be measured.

## 3. What the council decided

41 of 60 ideas were voted to build, 14 to wait, 5 to stop. This section shows the votes as they fell; the owner's decisions above come first. "BUILD, changed" means that more members wanted a change or a merge than wanted the idea as it stood.

| Whose idea | Ideas | Build | Later | Stop | Average mark |
|---|---|---|---|---|---|
| Gemini | 23 | 16 | 6 | 1 | 5.9 |
| GPT | 21 | 15 | 5 | 1 | 6.2 |
| Zimpost before | 28 | 16 | 8 | 4 | 5.7 |
| Claude | 5 | 5 | 0 | 0 | 8.4 |

An idea can come from more than one plan, so the rows add up to more than 60.
Claude's group is small and was written last, after both other plans were read. Its higher average is therefore not proof of better ideas.
The five members are all Claude models and may share a taste. The names were hidden, but that taste cannot be ruled out.

### Where the members agreed
- The first job is the look and the daily page. All five put the look and the day line near the top.
- The day line needs a plain list under it. All five: the list idea (55) is not a rival, it is the other half.
- "One thing" and "three priorities" are one feature: one large, up to two small.
- Hints are the engine, and the umbrella is the first hint.
- Four of five would stop the habits month grid, because empty squares show missed days.

### Where they disagreed (not hidden)
- **Month of skies:** marks from 4 to 9. The skeptic would wait: a lovely demo, and gaps feel like guilt. Kept, moved late, and changed so that no gap is ever shown.
- **Home wall:** marks from 3 to 8. Three would wait for sharing. Kept as a later slice on one device.
- **Locked backup:** the security member wants it first. The others want the look first. Middle way: safety copies in slice 7, and its review starts early.
- **The day line:** the highest mark, but the skeptic warns that people may admire it and never drag it, and the architect that dragging is a hidden action. If one week of use shows that, the list leads and the line follows.

### New ideas from the council, not in any plan
| Idea | From | Place |
|---|---|---|
| Leave-by: type the travel minutes once; the line shows "leave at 07:50" as a shrinking block. No location | architect, user | 8 |
| "Ring me": send one item to the phone's own calendar with an alarm, no server | skeptic, cost | 8 |
| Works in the first minute without a key, after choosing a town | skeptic, architect | 4, approved: town only |
| Welcome back: after days away, only what still matters | user | 9 |
| Undo everywhere and a 30-day bin | cost | 5 |
| Undo to yesterday: dated safety copies on the phone | security | 7 |

## 4. The order of work

> Old order, kept for its details only. It orders nothing. The order is `docs/MASTER-PLAN.md` part C.


One slice at a time. "Ideas" are the numbers in section 5. After slice 4 the owner uses the site for a week, then confirms the rest.

| No. | Slice | What the owner notices | Done when | Ideas and old items |
|---|---|---|---|---|
| 1 | MP-1 The sky and the shapes | The page opens on the real sky; no two neighbouring cards look alike | Real screen at 375 px and wide, day, night, no city; text readable on every sky | 25, 29, 60; RD2-1 (unfinished work exists), RD2-3, ZP-TODAY-CARDS, loading shapes |
| 1b | MP-1b Weather as a picture (new; built after the day line) | The day's weather as one curve that moves with the day line | Rain, heat and sunset times read in 5 seconds; the words match the picture; no city, old data and offline each say so | section 4c |
| 2 | MP-2 The day line | Slide through the day, tap a gap to fill it, plain list below | "What is next, when am I free" answered in 5 seconds, with and without dragging | 43, 55; RD2-2 |
| 2b | HR-0 to HR-5 The ring (new, WAITS for the owner's yes; `docs/home-plan.md`) | The day as one 24-hour ring: plans, sun, moon, weather, a picture inside | First the five-second test with three people: 8 of 9 right, else it is not built; then section 9 of the plan | owner, 2026-12-25; replaces the held start screen of PR 202 |
| 3 | MP-3 A short Today | One large thing, two small ones, then an end | No cut line at 375 px; what is folded shows a count; critic 40 of 50 | 3, 5, 9, 12, 42, 56; This Evening |
| 4 | MP-4 A true first day | A useful page in two minutes | A test person without a key has a working day; the privacy table matches the real network calls | 33, 36, 47, no-key start; ZP-FIRSTRUN, ZP-KEY |
| | **Stop: one week of real use** | | The owner confirms or changes the rest | |
| 5 | MP-5 Capture anything | One box for a task, shopping, a note, spending, an event | Five kinds saved, nothing guessed silently, "every Monday" works, everything can be undone for 30 days | 4, 17, 27, 31, 48, bin |
| 6 | MP-6 Make it yours | Sky or own photo, sizes, order, colour, text, in one place | Ten changes without help; all survive an update | 6, 23, 49; RD2-4, RD2-5 |
| 6b | MP-6b Me and Family pages (new) | Everything has one clear home | A test person finds sports, sleep, shopping and the family page in 5 seconds each; no card lost its data or place without being told | section 4b; design check first |
| 7 | MP-7 Nothing gets lost | "Undo to yesterday", and a backup only you can open | Restore on a clean phone works, the private vault too if the person chooses it; wrong passphrase refused; independent review and written yes | 20, safety copies; PLAN 9.4, D-S11 |
| 7b | MP-7b After Life and the vault (new) | One locked place for what the family will need | See section 4b | AL1 to AL8, AL12, AL13; secure unlock |
| 8 | MP-8 Calendar and leave-by | Events loudest, moons quiet; "leave at 07:50"; "Ring me" | Month readable at 375 px; leave = start minus travel, get ready = leave minus preparation; the alarm rings on the owner's iPhone | 50, leave-by, ring me; ZP-CAL-WIDE, CAL1, CAL3, CAL4 leftovers |
| 8b | MP-8b Gmail sign-in | Sign in once; see, add and change events; the links keep working | An event added here appears in Google Calendar; still signed in after 8 days and after an update; signing out removes the token | 14; slice 13b |
| 8c | MP-8c Outlook sign-in | The same for Outlook; a refused work account falls back to the link | An event added here appears in Outlook; still signed in after an update; signing out removes the token | 14; slice 13c |
| 8d | MP-8d Private calendar and sleep (new) | Your own private layers, richer and still locked | See section 4b | private layers, sleep |
| 9 | MP-9 Put the day away | A calm end, routines without score, a kind return | Close, move, let go, undo; a week away shows no pile; streak removed | 7, 45, welcome back; RD2-6 |
| 10 | MP-10 The day thinks ahead | "Take a coat", "This fits before lunch" | Six rules, each with a reason, a test and an off switch; at most two at once | 13, 38 |
| 11 | MP-11 Paste anything | A school message becomes dates to tick | 20 sample messages, no date saved without a tick, pasted text discarded | 16, 46 |
| 12 | MP-12 Closed-phone reminders | Reminders arrive with the app closed | 10 of 10 arrive on the owner's iPhone; switching off deletes the stored address and times | 53; approved with limits |
| 13 | MP-13 Lists and money | Usual shop in two taps; three money numbers | Usual shop in 20 seconds; the age of the numbers is shown | 19, 35, 37, 51, 52; left per day, swipe actions |
| 14 | MP-14 News and paper | News that ends, can be read aloud; a sheet for the fridge | "Caught up" shown; private cards never print unless chosen | 8, 40, 44; ZP-MORE, ZP-ONEVOICE, ZP-N2b, ZP-N3, printable week |
| 14b | MP-14b Stocks section (new) | Your picks with history, facts and news | Every figure shows source and time; no advice wording | 30; ST1 to ST8 |
| 14c | MP-14c News that knows you (new) | Threads, places, compared sources, situation map | Every map layer has a source and a date; "why this" on every story | 24; N4, N6 to N11 |
| 15 | MP-15 Your days as skies | A gallery of your own days | 60 test days survive backup; no gap, count or day number on the tiles | 15; a year ago, month look-back |
| 16 | MP-16 Wide screen and home wall | A real desktop page; the family tablet | Private cards are never loaded in wall mode; readable from 2 metres | 1, 2, 10; FAM1, FAM3, FAM4, FAM5 |
| 16b | MP-16b Home devices and cameras (new) | Your devices from one page | The verdict is written and approved before any code | section 4b |
| 17 | MP-17 Languages | Seven languages, right-to-left | Every screen in all seven, Arabic and Hebrew checked by eye | 11; ZP-I18N2, ZP-RTL1 leftovers |
| 18 | MP-18 Your second device | Phone and computer agree | Two offline edits both survive; a lost device can be removed | 22, 59; slices 16 to 18 |
| 19 | MP-19 The household | Shared lists, lanes, picture chores, guest view | A removed member sees nothing new | 18, 26, 34, 41, 54; slices 19 and 20, D1 |

**Calendars, in every slice:** no update may remove a calendar, its link, its colour or a sign-in. If a sign-in ends for a reason we cannot prevent, the card says so and offers "Sign in again"; events already on the phone stay visible. Design: `docs/calendar-design.md`. Opus reviews how sign-in tokens are handled. The owner makes the Google and Microsoft registrations, one step at a time.

Slices 7, 7b, 8d, 18 and 19, and any other that touches crypto or sharing, merge only after an independent security review and the owner's written yes.
ZP-MEASURE-2 runs after slices 4, 10 and 17.

### Edge cases to settle in each slice's spec
- 1 and 2: no city, no events, all-day events, two at once, midnight, polar day, clock change, less motion, screen reader, large text.
- 4: refused permission, offline, town not found, provider down.
- 5 and 11: 03/04 dates, no year, several dates, past dates, other languages, very long text, offline.
- 7: lost passphrase, full storage, old backup file, faulty update.
- 8: travel over midnight, changed event, alarm already exported.
- 8b and 8c: refused or cancelled sign-in, sign-in ended by the provider, work account blocked, offline, the same calendar by link and by sign-in (shown once), several accounts, wrong clock.
- 6b: a card on two pages, old layouts, an empty Family page, one person using the app alone.
- 7b: lost kit, forgotten passphrase, a changed password that was not updated, someone forcing the phone open, old plain copies in backups.
- 8d: irregular or missing entries, end of a pregnancy (kind words, no more counting), sleep over midnight, clock change, forgotten PIN.
- 14b and 14c: provider down, old figures, markets closed, disputed borders, wrong story match.
- 16b: hub offline, a command sent twice, a guest holding the phone.
- 9 and 15: closing after midnight, twice, or not at all; changed city; deleted line.
- 10: old forecast, missing times, wrong hint, deleted event.
- 12: refused permission, new phone, deleted task, server down, two devices, time zone.
- 16: someone taps out of wall mode; tablet left open overnight.
- 18 and 19: two edits at once, removed person, clock wrong on one device.

## 5. All 60 ideas, by the council's mark

Votes are keep / change / wait / stop. Place is the slice number.

| Mark | Idea | From | Result | Votes | Range | Place |
|---|---|---|---|---|---|---|
| 9.8 | 43 Day line | Gemini, GPT, Zimpost before | BUILD | 4/1/0/0 | 9 to 10 | 2, with a plain list under it |
| 9.4 | 48 One capture box | Gemini, GPT | BUILD | 5/0/0/0 | 9 to 10 | 5 |
| 9.2 | 29 Every card has its own form | Claude | BUILD | 5/0/0/0 | 9 to 10 | 1 |
| 9.0 | 53 Reminders with the app closed | Claude, Zimpost before | BUILD | 4/1/0/0 | 8 to 10 | 12, approved with limits |
| 8.8 | 38 Hints between cards | Claude | BUILD | 5/0/0/0 | 8 to 9 | 10 |
| 8.6 | 25 Sky look, logo colours, Fraunces | Zimpost before | BUILD | 4/1/0/0 | 8 to 9 | 1 |
| 8.6 | 33 First run that tells the truth | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 4 |
| 8.4 | 16 Paste a message, get the dates | Claude | BUILD | 5/0/0/0 | 8 to 9 | 11 |
| 8.2 | 12 Limit on how much Today shows | GPT | BUILD | 5/0/0/0 | 7 to 9 | 3 |
| 8.2 | 20 Locked backup | Gemini, GPT, Zimpost before | BUILD | 4/1/0/0 | 7 to 10 | 7 |
| 8.2 | 31 Repeats such as every Monday | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 5 |
| 8.2 | 50 Calendar as a full page | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 8 |
| 8.0 | 7 Evening close | Gemini, GPT, Zimpost before | BUILD | 5/0/0/0 | 7 to 9 | 9 |
| 7.6 | 45 Routines without streaks | GPT | BUILD | 5/0/0/0 | 7 to 8 | 9 |
| 7.4 | 47 What leaves your phone | Zimpost before | BUILD | 5/0/0/0 | 7 to 9 | 4 |
| 7.2 | 5 Just one thing, large | Zimpost before | BUILD, changed | 2/3/0/0 | 6 to 8 | 3 |
| 7.2 | 19 Used recently in shopping | Gemini | BUILD | 5/0/0/0 | 7 to 8 | 13 |
| 7.2 | 23 Make it yours, one place | Zimpost before | BUILD | 3/2/0/0 | 6 to 8 | 6 |
| 7.2 | 54 Household sharing | Gemini, GPT, Zimpost before | LATER | 0/0/5/0 | 5 to 8 | 19 |
| 7.0 | 3 Up to three priorities | GPT | BUILD, changed | 1/4/0/0 | 6 to 8 | 3, joined with 5 |
| 6.8 | 15 Month of skies | Claude | BUILD | 2/2/1/0 | 4 to 9 | 15, changed: no gaps shown |
| 6.8 | 42 Visible end of the page | Gemini | BUILD | 4/1/0/0 | 6 to 7 | 3 |
| 6.6 | 52 Money in three numbers | Gemini, GPT | BUILD | 4/1/0/0 | 5 to 7 | 13 |
| 6.6 | 60 Drawings and short motion | GPT | BUILD | 5/0/0/0 | 6 to 7 | 1 |
| 6.4 | 44 Three headlines, then caught up | Gemini | BUILD | 5/0/0/0 | 6 to 7 | 14 |
| 6.2 | 13 Umbrella cue | Gemini | BUILD, changed | 1/4/0/0 | 6 to 7 | 10, as the first hint |
| 6.2 | 37 Swipe a row | Zimpost before | BUILD | 5/0/0/0 | 5 to 7 | 13, with undo and buttons |
| 6.2 | 55 Morning spine list | Gemini | BUILD, changed | 0/5/0/0 | 5 to 7 | 2, as the list form of the day line |
| 6.0 | 17 Sort later | GPT | BUILD, changed | 1/4/0/0 | 4 to 7 | 5, inside the box |
| 6.0 | 22 Second device | Zimpost before | LATER | 0/0/5/0 | 5 to 7 | 18 |
| 6.0 | 27 Note becomes a task | GPT | BUILD | 5/0/0/0 | 5 to 7 | 5 |
| 6.0 | 56 Calm / Full switch | Zimpost before | BUILD, changed | 0/5/0/0 | 5 to 7 | 3 |
| 5.8 | 2 Home wall on a tablet | GPT, Zimpost before | LATER | 1/1/3/0 | 3 to 8 | 16 |
| 5.6 | 9 This Evening pocket | Gemini | BUILD | 3/2/0/0 | 4 to 7 | 3, with a visible count |
| 5.4 | 8 Print for the fridge | Gemini, Zimpost before | BUILD | 5/0/0/0 | 5 to 6 | 14 |
| 5.2 | 46 Import a calendar file | Gemini | BUILD | 5/0/0/0 | 4 to 6 | 11 |
| 5.0 | 6 Three card sizes | Gemini, GPT | BUILD, changed | 1/4/0/0 | 4 to 6 | 6 |
| 5.0 | 10 Family noticeboard | GPT | LATER | 0/2/3/0 | 4 to 6 | 16, one device first |
| 5.0 | 51 Smart lists | GPT | BUILD, changed | 2/3/0/0 | 4 to 6 | 13, two or three views |
| 4.8 | 18 Children's picture chores | Gemini | LATER | 1/0/4/0 | 3 to 7 | 19 |
| 4.8 | 36 Example day | Gemini | BUILD, changed | 0/5/0/0 | 3 to 6 | 4, as an optional preview |
| 4.6 | 1 Wide screen in three zones | GPT | BUILD, changed | 1/2/2/0 | 3 to 6 | 16 |
| 4.6 | 41 Family lanes | Gemini | LATER | 0/0/5/0 | 3 to 6 | 19 |
| 4.6 | 49 Real sky photos | Zimpost before | BUILD, changed | 0/4/1/0 | 4 to 6 | 6, a few, optional |
| 4.2 | 4 Quick action icons | GPT | BUILD, changed | 1/4/0/0 | 4 to 5 | 5, as four words under the box |
| 4.2 | 11 Seven languages | Gemini, Zimpost before | LATER | 0/1/4/0 | 4 to 5 | 17; layout is ready for right-to-left from slice 1 |
| 4.2 | 59 Compare two versions | GPT | LATER | 0/0/5/0 | 3 to 5 | 18 |
| 4.0 | 57 Face ID for private cards | Zimpost before | LATER | 0/0/5/0 | 3 to 6 | 7b, only with real encryption |
| 3.8 | 26 Guest view for a sitter | Gemini, GPT | LATER | 0/0/5/0 | 3 to 4 | 19 |
| 3.8 | 32 After Life | Zimpost before | LATER | 0/0/5/0 | 2 to 5 | 7b, owner's request |
| 3.8 | 34 Me / Shared / Kid switch | Gemini | LATER | 0/0/5/0 | 3 to 4 | 19 |
| 3.8 | 40 Listen to the news | Zimpost before | BUILD | 3/0/2/0 | 3 to 5 | 14 |
| 3.6 | 35 Old notes fold away | Gemini | BUILD, changed | 1/4/0/0 | 3 to 5 | 13, only offered |
| 3.2 | 24 More news depth | Zimpost before | LATER | 0/1/4/0 | 3 to 4 | 14c |
| 3.0 | 28 Paper and sage look | Gemini, GPT | STOP | 0/0/0/5 | 3 to 3 | parked |
| 2.6 | 21 Children's tales | Zimpost before | LATER | 0/0/5/0 | 2 to 3 | paused by the owner |
| 2.4 | 14 Gmail and Outlook sign-in | Zimpost before | STOP | 0/0/0/5 | 2 to 3 | 8b and 8c, kept by the owner |
| 2.4 | 58 Habits month grid | Zimpost before | STOP | 0/1/0/4 | 2 to 3 | parked |
| 1.8 | 30 Stocks extension | Zimpost before | STOP | 0/0/0/5 | 1 to 2 | 14b, owner's request |
| 1.0 | 39 Stamp and postcard | Zimpost before | STOP | 0/0/0/5 | 1 to 1 | parked |

LATER ideas that have a slice number wait for that slice. Ideas 24, 30, 32 and 57 were LATER or STOP and are placed by the owner's request of 2026-12-23. STOP is the council's vote, not a deletion: idea 14 is built by the owner's decision, so is idea 30; the others are parked.
Also taken from the two plans: 48 px targets for main actions (GPT), the five-second test (GPT), the seven ownership questions before MP-18 (GPT), and right-to-left tests from the start (Gemini). Already built: offline use, reorder, weather, chosen news.

## 7. Every open item we already had

| Item | Place |
|---|---|
| ZP-RD2-COMPARE | This document completes it |
| ZP-RD2-1 to RD2-6 | MP-1, 2, 1, 6, 6, 9 |
| ZP-FIRSTRUN, ZP-KEY | MP-4 |
| ZP-TODAY-CARDS, loading shapes | MP-1 |
| ZP-CAL-WIDE, CAL1, CAL3 and CAL4 leftovers | MP-8 (first check what already shipped) |
| Swipe row actions, left per day | MP-13 |
| ZP-MORE, ZP-ONEVOICE, ZP-N2b, ZP-N3 (listen), printable week | MP-14 |
| ZP-I18N2, ZP-RTL1 leftovers | MP-17 |
| ZP-MEASURE-2, ZP-A11Y1 owner runs, Lighthouse, re-score of the 19 angles | After MP-4, MP-10, MP-17 |
| ZP-BAR1 | Shipped 2026-12-20; correct the list |
| ZP-PRIVACY-LINES | Stays held; the owner decides on the wording |
| "What leaves your device" table | MP-4 |
| This Evening | MP-3 |
| A year ago, this month against last | MP-15 |
| Slices 16 to 20, D1 calendar QR | MP-18, MP-19 |
| ZP-FAM1, FAM3, FAM4, FAM5 | MP-16 |
| ZP-FAM2, FAM6 to FAM22 | With and after MP-19; the Family page itself starts in MP-6b |
| Secure unlock | MP-7b |
| ZP-N4, N6 to N11 | MP-14c |
| ZP-AL1 to AL8, AL12, AL13 After Life | MP-7b |
| ZP-AL9, AL10, AL11, AL14 | After MP-19 |
| Nightaroo NR-4 to NR-17 | Paused by the owner; correct the line in PLAN that says to start NR-5 |
| Where is this?, New since your last visit, wrong-fact button | Later |
| 13b and 13c Gmail and Outlook | MP-8b and MP-8c, kept by the owner |
| ZP-ST1 to ST8 stocks | MP-14b; ST9 stays held |
| Habit month grid | Parked; routines come first |
| Today's stamp, Sunday postcard | Parked; not in the owner's redesign pick |
| uPlot or Chart.js | Parked; our own small drawings are enough for now |
| ZP-WXPROXY leftovers, ZP-UPD1 phone check, ZP-DATA1, ZP-SEO1, ZP-OPS1 | Upkeep, with the nearest slice |
| ZP-FLAKE1 leftovers (check first), ZP-P11 storage failure on a real iPhone, live network log | Upkeep, with the nearest slice |
| Open the exact search result | MP-13 |
| ZP-SCOPE | Answered by section 4 |
| ZP-ARCH1, `www` redirect, hosting rules, ZP-PHONE | Owner steps, unchanged |

# Part 3: queued by the newest plan of 2026-12-27

The order and the "done when" of each are in `docs/MASTER-PLAN.md` parts C, D and E; this list keeps the ids findable.

| Id | What | Place in the order |
|---|---|---|
| LOOK-0 | Picture guard: approved 375 px pictures compared on every run | with ENG-2 |
| SAFE-0 | Safety net: keep the data, show the space, remind to export | before HEAD-1 |
| FAULT-1 | Note a fault, storing nothing | with SAFE-0 |
| CLOSE-1 | Evening close | after RAIN-1 |
| FIND-1 | Search everything | after DS-2A |
| GAP-1 | Fits the gap (task length) | after MP-9 |
| ICS-1 | Calendar file in and out | before MP-8 |
| DAY-1 | Day types | after MP-8 |
| FOCUS-1 | One thing | after DAY-1 |

Asked with their slice (owner, 2026-12-27, relayed): new fields on the phone, any automatic backup place, any install, any cost. Open proposals: `docs/MASTER-PLAN.md` part G, items 14 to 21.
Not scheduled, kept as ideas: a daily local snapshot beside "undo to yesterday" (MP-7); the test suite on a second browser engine; a last-updated time on cached weather (FRESH-1 covers it); a postmark with Undo as a still mark on a finished task.

Found while building ENG-1 (2026-12-27), not fixed there:
- `test_past_installs.py` reopens the page after a fixed pause of 3 s. Under load the page can open before the browser has promoted the waiting worker, and the scenario `past-checkup-shell` then fails with the old page still shown. The same state appears on `main` with no pause. Replace the fixed pause with a wait for the worker (with ENG-3).
- Quick add: two Enters before the reader file arrives save the task twice (also on `main` before ENG-1).
- A long press that follows a short tap while `drag.js` is still loading lifted nothing in one check; a fix is in, not proven.

Found while finishing ENG-2 (2026-12-27), not fixed there:
- A page served by the worker sometimes comes up as the bare shell (`Version ...`, no route): one module fails to load although the worker has it stored, so `app.js` never runs. Cause UNKNOWN. It hits a load that is under way 70 to 110 seconds after its Chrome started, once per Chrome at most: in `test_steady.py` always the last quick loads of Settings at 1440 px (seen as three wrong widths "after a tap on a link"; 1 of 20 runs, 2026-12-28), in `test_mp3.py` the very long title (3 of 20 runs; a 4th run broke on a missing `.snack` at line 352, not looked into), in `test_ring.py` the step "offline", there also on unchanged `main` (3 of 4 runs at about 20:40, 0 of 4 at about 23:20, same machine, same commit). `test_steady.py` passes an earlier dead load unseen: `load()` only waits for the static shell. Seen once in a net log: the failed module made no request at all; two seconds later 33 queued worker update checks ran, two more seconds later Chrome's component updater started. Ruled out: a missing cache entry, the test server, page code run by the pinned clock. Seen once with worker and network events logged (2026-12-28): the worker stayed `running`, `activated`, with no error; three modules (`js/lib/steady.js`, `i18n.js`, `dom.js`) started together 102 ms into the page and ended together 58 ms later as `net::ERR_ABORTED`, cancelled by the page side; a `fetch()` of each from the dead page then gave 200. Ruled out: a missing cache entry, the test server, page code run by the pinned clock, a stopped worker. Not ruled out: Chrome's own background work. Next step: find what cancels the three requests (a trace of the page process); compare with `--disable-background-networking --disable-component-update`.
- The test Chrome talks to the outside (component updates, form signatures of the made-up pages to an autofill service, a variations seed). The tests say "no network". The two flags above would end it; every test must be rerun with them.
- `harness.Server.close()` stops serving but leaves the socket listening: a request after it hangs instead of failing. `test_ring.py` goes offline right after it.

## Correction 2026-12-28

- HR-2 (choose the sky picture in Settings, `docs/IDEAS.md`) is **not built**, although `docs/MASTER-PLAN.md` part C lists it as shipped. Open work.
- ENG-4 20-run proof (open, 2026-12-30): the browser tests once reported flaky are not yet shown to pass 20 times in a row.
- Voice backup limits (2026-12-30): a file is capped at 100 MB (iPhone memory use unmeasured); an export can still be partial without saying so if the database cannot be read.
- Voice backup follow-ups (2026-12-30): measure 20, 50 and 90 MB files on a real iPhone; after a restore a kept recording can sit in a second Notes card that the file's layout does not show; the unlocked file holds audio of deleted and private notes (MP-7 locks it).
- Fault, Budget target in the layout export (2027-01-02, found in MP-13 planning): `lib/export.js` writes each card's `config` into the layout file, so the Budget target (a money value) is in a file that is meant to carry layout only. Move the target out of `config`, or strip it on export.
- MP-7 review follow-up (2026-12-30): backups carry no store schema number, so a later migration would not rerun on restoring an older file.
- Gravitiest link (CEO chat, relayed from the Gravitiest manager, 2026-12-30): finish line 3 of Gravitiest needs a visible link to its own free address. Today the link is only under More, Games (PR 228). Take any more visible link in plan order, and not before the CEO chat says the five levels are live.
- Live check of PR 232 (2026-12-30), not fixed: (1) at 375 px the moon times wrap to four lines and leave "AM" and "PM" alone; (2) fog and thunderstorm shapes read "Cloudy" under the date.
- CAL-G-FIX (next fix slice, from the live check of PR 234, 2026-12-30): (1) no "now" time label in the hour column; (2) all-day bars, "+1", week overlap blocks and day blocks are under 44 px; (3) a 15-minute block cuts its name; (4) hour column shows 24-hour while blocks show 12-hour; (5) at 375 px week overlap blocks are blank or show only "12"; (6) top hour label is half clipped; (7) text in "New group name" is lost on view switch.

## Today ring layout (owner, 2026-12-28)

- RING-LAYOUT (built in PR 232): a smaller weather shape around the temperature, on the line of the weekday; under the date the sky word, today's rain or snow amount and the wind; the ring centred on a phone; bigger sun and moon buttons that show rise and set times, the moon with its phase.
- OWNER-FIX-1230 (owner, 2026-12-30): (1) the circle returns to its earlier size, as large as possible with the sun and moon arc, the times and all other parts whole; (2) no weather picture over the temperature on a clear day; a bigger one when there is weather; the sky word and the amount centred; (3) with nothing planned only the picture shows, with no sentence about the empty day or its daylight; (4) the hint about adding something with a time is removed.
- Later, with the 3D work: animated 3D sun and moon.

- RAIN-LINES (approved by the owner 2026-12-29): one line per hour mark in blue, its length is that hour's chance of rain or snow; no track, no line at 0 or unknown; snow hours dashed. Hourly only, never interpolated: the source gives rain chance hourly (15-minute data exists for amounts only). No new address, request size or caching change.
- RING-LAYOUT round 2 (owner, 2026-12-29, built): the circle and the inner picture as large as possible; the circle higher up, right under the date and temperature; the wind between the sun and the moon at the bottom; the amount on the sky word's line in the same font; a tap anywhere on the circle shows all information for that time.

## Found 2026-12-28 (kept here until shipped)
- TEMP-1 (owner request, relayed by the CEO chat): the temperature stands inside every weather icon on the Today ring. Branch `feat/temp-1-in-icon`; pictures wait for the owner.
- UNDO-COVER (app fault, found during ENG-4): the backup reminder (`.bar-card`, `css/postmark.css`) sits over the Undo bar (`.snack`, `css/lists.css`), so Undo cannot be tapped after a Drop at 375 px when no backup exists. `test_mp3` fails on it; CI does not run that test. Not fixed; not part of the current plan order.
- ENG-4 stays open: the `test_font` cause is fixed (`zimpost#230`); the 20-run proof for the other named tests is incomplete (2 runs each). Likely cause of the older single failures: the test server's listen queue of 5, raised by ENG-2.

## Open, found 2026-12-31
- At 320x568 the tab bar partly hides the first plan row in rain.
- At 320 px the long snow line under the date takes three lines.
- The rain drops under the cloud are barely visible.
- At 1440 px the right half of Today is blank.

## TEAM-ART (new 2027-01-01, `docs/MASTER-PLAN.md` part D)
- Batches 1 and 2 (record and news drawings): built on branch `feat/team-art-1-news`, not yet merged.
- Open: batches 3 to 5 (team helmets and marks). Each needs the items under "Before team art" in the slice block; the rights question goes to Omer Hanegbi or Omri Siri first.

## Carried from the manager hand-over, 2027-01-01 (unbuilt, not listed above)
- Backup and safety: the "No backup yet" message covers Replace and Cancel on restore at 375 px; MP-7's private layers switch (D4) is built on `feat/mp7-d4`, waiting for the security review and merge; a weak passphrase is accepted (low).
- CAL-G: check 375x667 and real Hebrew text; narrow 12-hour blocks omit AM/PM; reminder notifications still use 24-hour times.
- CLOSE-1: a very long title scrolls the closed page at 375 px; the closed page ignores a 200% root font.
- DS-1B: the first group heading is hidden at 667 px high; the sun and moon start under the tab bar at 812 px; the step button is an icon only.
- DS-2A: one generic row icon; dark unticked circles look filled; a tick by Space drops focus; the font size setting does nothing.
- Today: the ring is 240 px at 375x667; SVG labels ignore 200% text; the Glance empty-state wording; To-dos and Shopping fold into "Not set up yet" although step 4 says "Ready now"; air quality shows no age; diary, holidays and photos are fetched again on open; dotted unit marks on the weather tile.
- News at 200% text overflows 448 px and captions are cut off.
- Watch: a blank Today screen in 2 of 4 trial runs, not seen again in 135 loads.
- RING-3 follow-up: the News "places" tab treats "My location" as a town name (its photo search asks for those words). The place rows at 320 and 375 px had no mock-up approval before the build.
