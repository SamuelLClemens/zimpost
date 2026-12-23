# Zimpost: plan

Kickoff as "My Day": 2026-11-30 (Opus). Rewritten as a widget platform: 2026-12-02. Production
address: `https://zimpost.com/`. Folder: `/Users/zim/Claude Code/MyDay`. Research behind this plan:
`docs/RESEARCH.md`. Items marked **DEFAULT** are recommended answers the owner has not yet
confirmed; they hold until the owner says otherwise.

## 1. Goal
Zimpost is a phone-first widget platform the owner opens every day. Every widget is a card that
can be minimized, moved and edited. It works fully for the owner alone, on the owner's device,
before any sharing exists. Later the wife and children are looped into any or all pieces, or get
their own spaces, inside one shared household structure, like Lego bricks on one baseplate.

Principles (from the lessons in `docs/RESEARCH.md`):
- Own the data: device storage is the source of truth; export and import always work.
- Layouts never reset on an update; unknown widgets and fields are preserved.
- No paywall, no ads, no algorithmic feed: only what the owner chose, with a bounded
  "done for today" end.
- Short setup: a quiz plus working defaults, never a blank dashboard.

## 2. Milestones
| Milestone | Reached at | Meaning |
|---|---|---|
| M0 | slice 1 (merged) | Installable shell, weather, self-update. |
| M1 Daily use | end of slice 15 | Weather, calendar (with Gmail and Outlook sign-in), notes, voice notes, shopping list, budget log, logo look. Personal only (decision 30). |
| M2 Personal complete | end of slice 14 | Plus move and edit, news (grouping, search, saved articles, foreign sources with translation, compare coverage, threads and background, place context, daily briefing), stocks, quiz and presets, wide-screen grid, personal calendar with logging (decision 30). |
| M3 Household | end of slice 20 | Encrypted sync, members, shared pieces, own spaces, child role, revocation. |

## 3. Interview answers (kept, 2026-11-30 to 2026-12-02)
Answers of 2026-11-30 to 2026-12-02 moved verbatim to `docs/PLAN-history.md` (2026-12-12).

## 4. Out of scope until the owner decides
Analytics of any kind, ads, a public release, buy or sell recommendations of our own, brokerage
or bank connections, location tracking. (Decision 33 moved opt-in notifications and invited
friends in scope.)

## 5. Decisions
Decisions 1 to 15 come from the "My Day" plan and still hold unless a later entry changes them.

1. Settled, full text in PLAN-DONE: static plain-JS PWA, no build step.
2. Settled, full text in PLAN-DONE: Cloudflare Pages plus Pages Functions.
3. Settled, full text in PLAN-DONE: one slice per session.
4. **Personal values on the device only** until the owner turns sync on (decision 19). They reach
   `/api/*` in POST bodies, never query strings.
5. **A calendar link is a password.** Pasted into Settings on the phone only, never chat, commit
   or log. The Function fetches it server-side. Sharing a calendar shares events, never the link.
6. **`/api/*` is not an open proxy.** Host allowlist, `X-App-Key` header checked against the
   `APP_KEY` secret, no body logging, edge cache for public feeds.
7. Settled, full text in PLAN-DONE: iOS update delivery (PR 97).
8. Settled, full text in PLAN-DONE: fixed start address `./`.
9. Settled, full text in PLAN-DONE: weather from a typed city.
10. **Work and personal calendars as one list** (owner, 2026-12-01). See slice 13. Precondition:
    the owner confirms with the work IT team that publishing the work calendar is allowed; if only
    busy times are allowed show "Busy (work)"; if not allowed, ship personal only.
11. **Phone first.** The 375x812 first view must be useful without scrolling: a "Today" summary
    card on top, other cards collapsed or compact as the quiz presets decide.
12. Settled, full text in PLAN-DONE: guards from the first commit.
13. Settled, full text in PLAN-DONE: zimpost.com is production.
14. Settled, full text in PLAN-DONE: BetterVolunteer test site not hosted here.
15. Settled, full text in PLAN-DONE: stocks in M1 (PR 70).
16. Settled, full text in PLAN-DONE: widget platform.
17. Settled, full text in PLAN-DONE: widget contract (section 6).
18. **DEFAULT: simple reorderable stack first, then a grid.** The phone is a single column of
    collapsible cards with long-press reorder (slices 3, 4). The wide-screen grid (slice 7) uses
    the same ordered list and adds only a span per card, so no data model change is needed.
19. **DEFAULT: local-first with optional encrypted sync.** Device storage is the source of truth.
    Sync is off until the owner enables it (slice 17) and stores encrypted blobs in Cloudflare KV.
    The server cannot read content. Export and import work with or without sync.
20. **DEFAULT: stocks show data, charts and sourced consensus only.** Quotes, history, tables, a
    third-party analyst consensus with provider and "as of" date, and user-configured mechanical
    indicators labelled "indicator". No own buy or sell call, no ranking, no affiliate links, a
    standing "information only, may be delayed" line (advice rules in section 8, widget 3).
21. **Calendars: sign in where possible, link where not** (owner, 2026-12-03; replaces "ICS
    first"). Each source (Gmail, Outlook personal, Outlook work) offers "Connect" (Google Calendar
    API or Microsoft Graph sign-in, can read and add events) and falls back to "Show only" (the
    secret ICS link, read only) when sign-in is refused, for example by the work IT tenant. Tokens
    stay on the phone like the link (decision 5); the client secrets are Pages secrets. Slice 13a
    designs this before any code (Opus).
    Design: `docs/calendar-design.md` (slice 13a, 2026-12-03).
    Addendum (owner, 2026-12-03): each calendar has its own name and colour (dots, day rows,
    chips); the owner adds more in Settings > Calendars; family calendars come in by sharing to
    the owner's Google (only the owner signs in, Personal mode stays); events are added only to
    Google calendars the owner may write; anything else is a Show only link with name and colour.
22. **Layout and data are separate.** A member's layout (which cards, order, collapsed, size) is
    personal and never shared. A piece's data is the sync and sharing unit. This is what lets two
    people see the same piece in different places (section 9).
23. Settled, full text in PLAN-DONE: retro-modern look (PR 7).
24. **News sources.** GDELT DOC API plus publisher RSS for the owner's places. Google News RSS is
    dropped (the research rates it risky); NewsAPI is not used (no production use on the free plan).
25. **Household sharing, Lego style** (owner, 2026-12-02). Wife and children can be looped into
    any or all pieces, or have their own spaces; pieces are visible to others inside one shared
    structure (section 9).
26. **Personal-first path.** Every record carries the sharing fields from the first widget
    (`pid`, `sid`, `level`), all fixed to personal values until slice 16. Sharing becomes a
    field change plus a server, never a rewrite.
27. **Sharing identity without logins.** Members join by a one-time invite code and hold a
    per-device key pair. No email, password or other personal data is collected. The owner has not
    decided this; it is the recommended answer and slice 16 confirms it.
28. Settled, full text in PLAN-DONE: weather and calendar first (PR 16, 21).
29. Settled, full text in PLAN-DONE: the logo is the design guide (PR 13).
30. Settled, full text in PLAN-DONE: build order and milestones.
31 to 33. Settled, full text in PLAN-DONE: news design choices, news second round, expansion brief.
34. **Phone Checkup: battery part removed** (owner, 2026-12-08: "remove the battery part if you cant see
    the health or help the user with the battery. I think remove it"). A web page cannot read battery
    health on an iPhone, so the part could not help. Slice ZP-BATTERY removed the battery inputs, steps
    and texts; the storage steps stay. Old saved battery values are left in storage, unread and unchanged.
35. **Nightaroo as a section of Zimpost** (owner, 2026-12-09). Until a domain is bought and the name is final,
    Nightaroo (provisional name) is built inside this repo at `/tales/`, a separate entry with its own worker and
    version line; design `docs/nightaroo-in-zimpost.md`. Legal gates G-CHILD, G-VOICE, G-BOOKS and G-CONSENT
    hold the slices that need them until the owner records a decision here with its date.

## 6. Widget system

### 6.1 The contract
Each `site/js/widgets/<id>.js` exports:
```text
manifest = {
  id, title, icon, group,            // group = one of today | money | world | home | me
  sizes: ["compact", "full"],        // what the card can show when expanded
  defaults: { size, collapsed, config },
  configFields: [ {key, label, type, hint} ],   // drives the edit sheet, no per-widget form code
  data: "doc" | "log",               // how it stores and merges (section 9.4)
  refresh: { visible: true, minutes: 30 },      // when it re-fetches
  sharing: "private" | "shareable"   // ceiling; the owner may only lower it
}
render(host, ctx)   // ctx: config, piece (read, write), api(), t(), summary(), onResize()
```
Rules: a widget touches only `host` and `ctx`; no globals; its storage goes through `ctx.piece`;
network goes through `ctx.api()` (adds the app key, uses POST, handles offline); a thrown error
renders a small "This card could not load. Retry" body and does not affect other cards.

### 6.2 The card shell (core, not per widget)
- Header: icon, title, one-line summary when collapsed, chevron to minimize, menu button.
- Minimize: the collapsed state is stored per card in the layout and survives updates. The
  collapsed header always shows a useful one-line summary from the widget (`ctx.summary()`).
- Move: a "Rearrange" toggle and a long-press (about 400 ms) on a header start a drag with pointer
  events; the page auto-scrolls near the edges; a placeholder shows the drop point. The menu also
  offers "Move up", "Move down", "Move to top" for people who cannot drag.
- Edit: the menu opens a bottom sheet generated from `configFields` (title override, size, place,
  tickers, calendar link, refresh) plus "Remove" and, from slice 19, "Share".
- Add: an "Add card" gallery lists widgets by group with an empty-state preview.
- Safety: removing a card asks to confirm, keeps its data for 30 days ("Removed cards", undo),
  and never deletes a piece other members still use.

### 6.3 Layout model (personal, per device, exported)
```text
layout.v1 = { schema, mode: "stack"|"grid", cards: [ {cid, pieceId|null, type, collapsed,
              size, span, config}, ... ] }     // array order is display order
```
- Phone: one column, array order. Wide screens (slice 7): the same array flows into a CSS grid
  with `span` 1 to 3 columns; drag works in both. There is one list, so a layout moves between
  devices unchanged.
- A `type` unknown to this build is kept and shown as "Update needed" (rollback safe).
- Migrations are additive and numbered; an update may add cards or fields, never reorder or remove.

### 6.4 Onboarding quiz and presets
Shipped (slice 6, PR 76; the owner walk on the phone is open). The seven questions and the four presets moved to `docs/PLAN-DONE.md`; presets are data in `site/js/lib/presets.js`.

## 7. Look: retro-modern
**Owner, 2026-12-03 (decision 29): the Zimpost logo is the design guide and sets the palette.**
Palette values, the stripe band and the action colour (shipped as look A, PR 7 and slice 2b; look D since PR 128 to 134): `docs/PLAN-history.md`; live values in `css/tokens.css`.
- Calm base, vivid moments: quiet grounds, vivid stripes, plain controls, 44 px targets.
- Type: system stack by default (rule: no font CDN). Self-hosting Be Vietnam Pro as Mekong does is
  an open owner choice (section 12). Figures use tabular numerals.
- Chart colours: eight fixed hues in one order, 3:1 against the card, checked for colour-vision
  deficiency, following the method in Mekong's S1 notes. Charts are lines, bars and stacks only.
- Motion 150 to 250 ms, off for reduced motion. Icons: one inline line-icon family in the repo.
- Slice 1 token names stay. Method source: `Mekong/DESIGN_SYSTEM.md`.
- New look proposal: `docs/design-large-update.md` (ZP-UI1 to UI7, section 10).

## 8. Widgets
Each widget lists data source, storage kind, sharing default and what is deliberately left out.

1. Weather, Mekonging port (slice 5, PR 16): spec moved to PLAN-DONE.
2. News: spec shipped (PR 65, 66, 81, 82); moved to PLAN-DONE (plan trim).
3. Stocks: spec shipped (PR 70); moved to PLAN-DONE.
4. Place history and context: spec moved to PLAN-DONE (PR 66).
5. Notes (slice 8, PR 23): spec moved to PLAN-DONE.
6. Shopping list (slice 8, PR 23): spec moved to PLAN-DONE.
7. Merged calendar: spec moved to PLAN-DONE (PR 21, 32).
8. Personal calendar with logging (slice 14, PR 32): spec moved to PLAN-DONE.
9. Budget log, Mekonging port (slice 15, PR 28): spec moved to PLAN-DONE.
10. Voice notes (slice 8b, PR 72): spec moved to PLAN-DONE.

## 9. Household sharing: data model, permissions, sync

### 9.1 Vocabulary
- **Piece**: one unit of data behind a card (one note, one shopping list, the stocks picks).
- **Layout**: a member's arrangement of cards on one device (decision 22). Cards reference pieces.
- **Space**: a named set of pieces with a member list. Each member has a **personal space**
  (default private) and the household has the **family space** (shared by default).
- **Household**: the one shared structure: members, spaces, pieces.
- **Looped in**: a member who can see (viewer) or change (editor) a piece.

### 9.2 Records (all JSON, all versioned with `schema`)
```text
household = { hid, name, created, members: [mid] }
member    = { mid, name, role: "admin"|"adult"|"child"|"guest", pubKey, joined, revoked? }
space     = { sid, name, kind: "personal"|"family"|"custom", owner: mid, members: [ {mid, level} ] }
piece     = { pid, type, sid, owner: mid, schema, rev, level: "private"|"viewers"|"editors",
              grants: [ {mid, level: "view"|"edit"} ], kind: "doc"|"log", updated }
```
`level` plus `grants` is the whole permission model: a piece is private to its space owner, or
visible to the listed members as viewers or editors. A space default (the family space grants
every adult edit) is applied at creation, then editable per piece. This gives the Lego behaviour:
any piece can be snapped into the family space, or pulled back, at any time, and a card for it
appears on each looped-in member's layout in a "Shared with me" group until they move it.

### 9.3 Roles
| Role | Can |
|---|---|
| admin | Everything: invite, revoke, change any grant, see every space including children's (default; open decision 3 in section 12). |
| adult | Own personal space, edit the family space, share own pieces; cannot invite or revoke. |
| child | Own space, view and edit what is granted; cannot share outward or invite. Default: an admin can see a child's space, and the child is told so plainly. |
| guest | View only on named pieces; no space of their own. |

Enforcement has two layers. Server: an access list per piece in KV metadata (member ids and
levels, not names); requests are checked against it. Cryptographic: only members who hold the
piece key can read content (9.5). Neither layer is trusted alone.

### 9.4 Storage and sync
- **Device (source of truth):** `store.js` keeps small settings in `localStorage` (wrapped, since
  storage can throw); pieces and logs live in IndexedDB (added in slice 3, additive to the
  existing schema). The app is fully usable offline.
- **Two merge kinds:** `doc` (a whole object; last write wins by `rev` and `updated`; on a true
  conflict the loser is kept as a "Conflict copy" the user can merge by hand, so nothing vanishes)
  and `log` (append-only entries with unique ids and tombstones; merge is set union, so list items
  and expenses from two phones combine without conflict).
- **Wire format:** one encrypted blob per piece in Cloudflare KV, key `hh:<hid>:p:<pid>`, value
  `{v, rev, iv, ct, by, at}`. `log` pieces are chunked (one blob per month) to stay small. Index
  keys `hh:<hid>:members` and `hh:<hid>:grants` hold only ids and levels.
- **Server (`functions/api/sync.js`):** GET changes since a revision; PUT a blob with an expected
  `rev` (rejects stale writes); checks the caller's token against the access list; never logs
  bodies. KV is eventually consistent and limits writes per key (verify current limits and the
  free-tier daily write allowance in slice 17; if too tight, move the hot index to a Durable
  Object). Sync runs on return to the app, on a debounce after a local change, and by manual
  "Sync now". It is polling, not push.
- **Export and import:** one JSON file holding layout, pieces and settings, plain or protected by a
  passphrase (PBKDF2 plus AES-GCM). A weekly reminder to export. Import is additive with a preview
  and never overwrites without a confirm. This is also the recovery path.

### 9.5 Encryption
- Each piece has a random AES-GCM 256 key. Content is encrypted on the device before it leaves.
- Each member device holds an ECDH P-256 key pair; the private key stays on the device
  (non-extractable where the browser allows). A piece key is wrapped (ECDH plus AES-KW) once for
  each member who is granted access and stored beside the grant list.
- Joining: an admin creates a one-time invite code (a QR or short code, expires in 24 hours,
  single use). The invitee's device registers its public key and receives a random bearer token;
  the server stores only a hash of it. No email, no password, no personal data.
- Revoking a member: remove the grant, rotate the piece key, re-encrypt and re-wrap for the
  remaining members, delete the member's token. Data the member already saw cannot be unseen;
  the UI says so.
- Recovery: when sync is enabled the admin gets a recovery code (written down, never stored by
  us) that rebuilds the household keys on a new device. Losing both device and code loses the
  encrypted data: the UI says so. The exported backup is the second safety net.
- Visible to the server: ids, sizes, timestamps and grant lists (member ids and levels). Not
  visible: titles, text, amounts, names. This metadata leak is accepted and stated to the owner.
- Child data: collecting data about children has legal weight (consent, retention, region). Ask
  Omer Hanegbi or Omri Siri before any child account is created. Not answered here.

### 9.6 Personal-first path (nothing above is needed to start)
Until slice 16, every piece has `sid: "me"`, `level: "private"`, no `grants`, and no server calls
other than the public-data Functions. The card shell, layout, widgets and export all work. The
fields exist so slice 17 only adds sync and slices 18 to 20 add people.

## 10. Slice roadmap
Each slice is one session on a `feat/<n>-<name>` branch, guards green, done criterion shown on the
real screen (headless Chrome at 375px and desktop, plus the iPhone where stated), then `/handoff`.
**Model:** Opus for design, Sonnet for build, as noted. Paths are inside `site/` unless they start
with `functions/`, `scripts/` or `docs/`. Slice 1 is merged and kept. Owner steps are always one
tiny step per message.

Open slices follow in full, each listed once.

### Merged slices
One line each, PR numbers reconciled 2026-12-08: moved to `docs/PLAN-history.md` (2026-12-09).

### Open slices (reconciled 2026-12-08 against `git log origin/main`; a slice counts as shipped only with its PR number)

Open residue of shipped slices (the shipped entries moved to `docs/PLAN-DONE.md`, 2026-12-09):
- Slice 9b (PR 81): the 400 stories in 300 ms timing on the owner's iPhone is not recorded (or send option B, design 7.3, to the owner).
- Slice 9c (N1 PR 65, N2 PR 66): the 100 ms on 3,000 stories measurement and the "no query in any URL or log" check are not recorded.
- Slice 12 (PR 70): only the Opus review of the stock wording is open.
- Slice 10b (G1, PR 63): the edition Listen button is ZP-N3 below.
- Slice 16 (D0, PR 69): the crypto prototype with test vectors is not built.
- Slice 13b (PR 30, the iOS sign-in spike only): Connect, event add and sign-out are not built (`calendar-sources.js` says "slice 13b PR 2").
- ZP-E4 (PR 95): "AI tidy" is not built (owner decision 2026-12-08: not now); it stays in `docs/IDEAS.md`.

Not started (2026-12-08): ZP-N1 to ZP-N11 below (replace 9e, 9f, 10, 10b, 10c; only Commons place photos exist, PR 66), 13c Outlook sign-in, 17 to 20. Full entries below.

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

### Calendar and UX slices from the 2026-12-14 score (`docs/SCORE-2026-12-14.md`; leader Google Calendar; ordered by score gain per effort)
- ZP-CAL1 (C11, C12): grid first, calendars and options folded into one panel, one round add button. Built on branch `feat/zp-score-calendar`.
- ZP-CAL2 (C11), shipped: the add form puts Title first with focus, folds Type, Where, Note and Reminder under "More options", and Escape closes it only when nothing is typed (the plus opens it on the selected day since CAL1).
- ZP-CAL3 (C12): event colour from its calendar, today ring, at most 3 dots with "+N".
- ZP-CAL4 (C15): Today shows next event and the "Coming up" count.
- ZP-M1 to ZP-M4, shipped: measuring slices, results in `docs/MEASURE-2026-12-14.md`. Open: Lighthouse itself (needs the owner's yes to install it) and a live network log.
- Rescued cards E1 sports, E5 habits, E6 people, E7 meals: draft commits are in `reports/week-2026-12-14/rescue/`; they predate look D and need a rework, ranked after CAL1 to CAL3.

### Build order (2026-12-17, after ZP-NEWS-IMG; audit `docs/AUDIT-2026-12-17.md`, overall 5.4; one slice at a time, this order)
Every slice also ends with guards green and a check on the live site. Publisher news pictures stay OFF until the owner records sign-off (owner answer 2026-12-13: counsel reviews first).
- 1. ZP-STEADY: shipped (`docs/PLAN-DONE.md`).
- 2. ZP-DONE-FEEL: shipped (`docs/PLAN-DONE.md`).
- 3. ZP-SKYLINE: shipped (`docs/PLAN-DONE.md`).
- **Open, found while testing ZP-SKYLINE:** the "Due:" toast sits above the tab bar since ZP-DESIGN2, but both bars can still show at once. Now slice **ZP-BAR1** (one bar place, one bar at a time), before ZP-RD1. **Shipped 2026-12-20 (ZP-BAR1, branch feat/zp-bar1):** `lib/bar-slot.js`, floating ink card, test `scripts/browser/test_bar_slot.py`. Branch fix/zp-due-toast is now superseded (kept until the owner approves its deletion).
- **ZP-RD1 shipped 2026-12-21 (PR pending):** card pages `#/c/<id>`, Home keeps its scroll place, not-found page, calm light look (tokens, one accent, serif display), `docs/DESIGN.md`. Today design round done (three directions, A built): fresh critic 84 of 85 after four rounds (72, 83, 82, 84), so PR 187 stays open; next faults in `docs/HANDOFF.md`.
- **Redesign picks (2026-12-18):** direction A; Calendar A, News A, bars A; canvas, picks and the leader sources in `docs/redesign-canvas-2026-12-18.md`; slice order in `docs/DESIGN-MASTER.md` 7.2. Fifth tab (More or Family) open on the owner desk.
- **4. ZP-FIRSTRUN** (Sonnet medium). Tell the truth about what works. Done: with no key, the last step lists apart what is ready and what needs a key; Today shows only the picked cards; a failed city says why; the "hold a card to move it" line is true or gone; existing layouts are unchanged (test). How a person gets a key: owner, ZP-KEY.
- **5. ZP-QUICKADD-2 shipped 2026-12-23** (PR 189): never a guessed day or time; an unread part is named before saving; 16 study wordings in `scripts/test_quickadd_parse.js` (15 right, 1 asks, 0 wrong); the time shows on Calendar and Search. Open idea: a real repeat for "every Monday".
- **ZP-RD2 (owner pick, 2026-12-23):** Dayline base, mixed with the best of the other two, most customisable, no postcard, no chips; scores A 31, B 33, C 36 of 50. Owner, 2026-12-23: build now, real photos in the real site. ZP-RD2-1 (sky header with four public-domain photos, `docs/sky-photos.md`) is built; next 2 to 6: Dayline, tiles, "Make it yours", more photos, evening. ZP-RD2-COMPARE (`docs/zp-rd2-outside-prompt.md`) no longer blocks: mixed in when the owner brings the answers. All in `docs/zp-rd2-build.md`; wishes in `docs/IDEAS.md`.
- **6.** Re-score all 19 angles (`docs/AUDIT-2026-12-17.md`), then one slice each: Today's stamp, Where is this?, A year ago (`docs/IDEAS.md` 2, 4, 5); then ZP-I18N2 (7 languages).
- After that, in the audit's order: ZP-CAL-WIDE (calendar is the page, moons quiet and right way round in light mode), ZP-MORE, ZP-ONEVOICE, ZP-MEASURE-2 (axe-core, Lighthouse, live network log, iPhone), the fun list in `docs/IDEAS.md`.
- **ZP-PRIVACY-LINES (held, do not build now).** Remove the six "stay on this phone" lines; prepared on a branch, not merged and not live until the owner confirms. Wording from Omer Hanegbi or Omri Siri.

### Build order from the Fable plan (2026-12-14; full table in the owner's `reports/week-2026-12-14/plans/Zimpost.md`; nothing above is removed)
- Shipped: CAL1 to CAL4, M1 to M4 (`docs/MEASURE-2026-12-14.md`), ZP-RTL1 (the 17 home overlaps were words scrolled out of the hour grid, counted by the test but not painted; the test now skips clipped words and the home limit is 0).
- Fable plan to 9 and 10 (2026-12-14), full text: `docs/PLAN-FABLE-2026-12-14.md`. ZP-M5 shipped: `docs/MEASURE-ZP-M5.md`.
- Shipped from this list (proof in `docs/proof/`, details in git): ZP-M5, ZP-C12b, ZP-FLAKE1, ZP-C13, ZP-T16, ZP-UI7, cards E1 sports, E5 habits, E6 people, E7 meals, the Today summary and app search (ZP-SEARCH1). Left over: swipe row actions, more loading shapes, open the exact search result, a user-facing privacy page (wording for counsel).
- Needs the owner: ZP-SCOPE (version 1 list), ZP-KEY, ZP-ARCH1, `www` redirect and `api-flood` rule, ZP-PHONE iPhone session, Lighthouse install yes.
- D1 calendar QR share: owner answer 2026-12-14, a live view with Stop and Resume (design 15). Still blocked on review items 18 to 20, two-factor sign-in, signed lines 3, 5, 8 and the store choice; never self-merge (D-S11).

### Slice D1: calendar share by QR, with Stop and Resume (owner request 2026-12-14; design `docs/sharing-design.md` 15; NOT started)
- Goal: the owner shows a round QR on one phone, a second person (for example the wife) scans it and sees chosen calendars; the owner can Stop sharing and Resume sharing per person at any time. Live view (not a one-time copy) needs the stop switch to work: Stop makes the share unreadable; Resume re-enables it without a new scan.
- Gate D-S11 (CLAUDE.md Git): never self-merge; write the review request to the OWNER DESK.
- Needs first (design 15): design review PASS, 2FA on GitHub and Cloudflare, Cloudflare injection off, section 12 proofs, `camera=(self)`, the owner signs the plain-words lines.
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
- Score 6.9 of 10. Report: `/Users/zim/Claude Code/reports/audit-2026-12-08/zimpost.md` (outside the repo), 15 slices in its "Plan to 10".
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
Owner L7: rename "If I am gone" to "After Life" and grow it (funeral, will, a folder per child, access for the
owner's wife, where things are). Content locked on the phone; our server never reads it. Ideas AL-I1 to AL-I32:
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
| ZP-AL11 | Sonnet | Wife's read view with first 48 hours checklist |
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

Shipped: NR-2 (PR 115), NR-3 (PR 120) and NR-6 (PR 113), rows in `docs/PLAN-DONE.md`. Start now, in parallel: NR-5. The rest stack on the section's version line.

### Look update ZP-UI1 to ZP-UI7 (design `docs/design-large-update.md`)
- Shipped, owner chose look D (2026-12-11): UI1 to UI6 are PRs 128 to 133; UI7 (Settings, Tools, Checkup) is the next PR. Leaders: `reports/design-leaders-2026-12-10.md`.
- ZP-FLAKE1 (queued): CI-only misses (the Tab walk in `test_targets.py`, fixed waits in browser tests); idea: press Tab until focus wraps.
- ZP-RTL1 (queued): on the Saturday 10:00 UTC content RTL adds 17 home text overlaps vs 12 at 03:30 UTC (Shabbat times, Israel schedule, Parshat Hashavua rows); look at the screen. `test_rtl.py` now pins the clock to 03:30 UTC.
- ZP-UI4b (shipped, this PR; open: owner phone check and the retention question on the desk): leaders Google Keep and Gmail (trash with Restore and "Delete forever" behind a confirm), Apple Notes (Recently Deleted). Data: no new store; the bin IS the stored log (`cal-log.js`): an item whose last op is `del` is in the bin. Additive ops: `restore` (brings the item back at its first position) and a permanent delete that erases every op of that id in one atomic update. Old logs fold exactly as before; backups carry the bin because they carry the pieces.
  (a) Screen `#/bin` (link on More, title "Bin"): one list of deleted To-do, Shopping and Calendar items, newest first, each with Restore and "Delete for good"; "Empty the bin" at the top. Restore puts the item back where it was; permanent delete and Empty ask first (inline, focus on Keep) and say "cannot be undone". No automatic purge; retention is an owner question (OWNER DESK). Empty bin text when nothing is in it.
  (b) Undo and Restore return an item to its first position (before: Undo put it at the end of an undated list). Done: shopping list of 5, delete item 2, Undo, item is 2nd again (before: 5th).
  (c) The Undo bar survives a tab switch for its 10 seconds (moved out of the page that is dropped); the item is in the bin either way. Done: delete, switch to Today, the bar is still shown and Undo restores (before: bar gone with the page, no way back but a backup).
  Numbers for all: 0 px sideways scroll, 0 targets under 44 px at 375 and 1440, contrast 4.5:1, rtl, keyboard, update scenario with existing items loses nothing.
- ZP-UPD1 (shipped): past installs reach the current release (`docs/update-delivery.md`). Open: owner phone check.
- ZP-A11Y1 (built 2026-12-12, `test_a11y.py`, proof in `docs/proof/`): still open are the owner's VoiceOver and Lighthouse runs (owner desk) and a real iPhone pass.

### Later (unnumbered; each needs its own plan entry first)
Learn one thing (Wikimedia featured feed), kitchen-wall presence mode (now ZP-FAM above), push notifications, a
public release (needs the lawyer), one search box across widgets (a `search(query)` hook),
on-device Whisper transcription, a cron Worker for news grouping (only if slice 9b is too slow),
on-device translation (Bergamot WASM on the phone, or the Chrome Translator API on desktop),
an AI framing note in Compare (declined for now, 2026-12-04). Decision 33 gives push, wall mode
and the search box a place in the brief's build order.

### ZimplyTax link (owner, 2026-12-03)
ZimplyTax is a separate app with its own repo, build and Cloudflare Pages project at
`https://zimplytax.zimpost.com/` (zimplytax.com later). Its plan lives in that repo
(`/Users/zim/Claude Code/ZimplyTax`). ZimPost only gets a "ZimplyTax" link, added by a small PR
during ZimplyTax slice T1. No tax code or tax data lives in this repo.

Renumbering note (2026-12-02): `docs/PLAN-history.md`.

## 11. Sources
Verify terms, limits and response shape at the start of the slice that uses each one.

| Source | Use | Link | Key | Notes |
|---|---|---|---|---|
| Open-Meteo forecast and geocoding (asked by `/api/weather`, never by the phone) | Weather | https://open-meteo.com/en/docs | None | CC BY 4.0 attribution, non-commercial, limits per IP. MET Norway is the fallback. |
| GDELT DOC 2.0 API | Place stories, live search | https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/ | None | Via `/api/places` and `/api/search`; `artlist` JSON (url, title, seendate, socialimage, domain, language, sourcecountry); at most 1 call per 5 s; terms are a legal item. |
| Publisher RSS | News | catalogue in `docs/news-design.md` section 1.2 | None | Via `/api/news` with a feed-id allowlist; headline, short summary, link out, no logos; display terms are a legal item. |
| Wikipedia and Wikidata REST | Place context | https://en.wikipedia.org/api/rest_v1/ | None | CC BY-SA; descriptive User-Agent; cache. |
| Foreign-language outlet RSS | Many sides (slice 9e) | `docs/news-design.md` section 6d.3 | None | Checked 2026-12-03; funding labels unverified until sourced; terms are a legal item. |
| Translation provider | Foreign headlines and summaries | `docs/news-design.md` section 6d.4 | Binding or key | Owner choice 9: Workers AI `m2m100-1.2b` (chosen 2026-12-04); only server-fetched items; cache 7 days. |
| Internet Archive Wayback availability API | Archive links for saved stories | https://archive.org/help/wayback_api.php | None | Via `/api/archive` by POST; Save Page Now is a link out only. |
| Wikimedia Commons API | Place photos with credits | https://commons.wikimedia.org/w/api.php | None | Author and licence from `extmetadata`; no licence, no photo. |
| Guardian Open Platform | Optional later news source | https://open-platform.theguardian.com/access/ | Developer key | Non-commercial key, 1 call/s, 500/day; legal item before use. |
| open.er-api.com | Budget currency rates | https://open.er-api.com/v6/latest/USD | None | Via `/api/fx`, 12 h cache; attribution per its terms. |
| Web Speech (`speechSynthesis`) | Briefing read-aloud | https://caniuse.com/speech-synthesis | n/a | On the phone, free; needs a tap; Home Screen behaviour checked in slice 10b. |
| MediaRecorder | Voice notes | https://webkit.org/blog/11353/mediarecorder-api/ | n/a | `audio/mp4` on iPhone; microphone re-asked each launch (WebKit bug 215884). |
| Workers AI | Optional place note, optional briefing voice, translation (slice 9e, decision 32) | https://developers.cloudflare.com/workers-ai/platform/pricing/ | Binding | 10,000 free neurons a day; MeloTTS and Aura-1 voices only if the owner picks them. Cache notes. |
| Stock quotes and ratings | Stocks (slices 11, 12) | https://finnhub.io/docs/api , https://finnhub.io/pricing | Pages secret `FINNHUB_KEY` | CHOSEN 2026-12-04, read on finnhub.io itself. Free: $0, "Personal Use. Terms apply", 60 calls/min. Free endpoints: Quote (c d dp h l o pc t, no volume), Basic Financials (52-week, 10-day volume), Recommendation Trends (counts per category). Candles and Price Target are Premium, so no provider history; the card draws a line from daily readings kept on the phone. Terms of service not read: legal item before any public release (Omer Hanegbi or Omri Siri). |
| Google and Outlook ICS | Calendar "Show only" | provider help pages | The link | Secret (decision 5). |
| Google Calendar API, Microsoft Graph | Calendar "Connect" | https://developers.google.com/calendar/api , https://learn.microsoft.com/graph/api/resources/calendar | OAuth client | Verify scopes, consent screens and token limits at slice 13a. |
| OSM tiles and Leaflet | Place sheet maps | https://operations.osmfoundation.org/policies/tiles/ | None | Light use, attribution, valid Referer, no bulk prefetch; vendored Leaflet. Esri keyless tiles are a legal item. |
| Cloudflare KV | Sync blobs | https://developers.cloudflare.com/kv/ | Binding | Check write limits and free-tier daily writes at slice 17. |
| Web Crypto | Encryption | https://developer.mozilla.org/docs/Web/API/Web_Crypto_API | n/a | PBKDF2, AES-GCM, ECDH in the browser; no vendored crypto library. |

## 12. Owner decisions still open
Asked in one batched form with a "You decide" option. Defaults apply if unanswered.
1. The three **DEFAULT** choices (decisions 18 to 20): stack then grid, local-first with optional
   sync, stocks data and sourced consensus only. (Decision 21 was settled by the owner, 2026-12-03.)
2. Stripe meaning and hues (decision 23, fixed in slice 2) and whether to self-host Be Vietnam Pro.
3. Should an admin parent be able to see a child's space (default: yes, shown plainly to the
   child)? Legal and consent questions go to Omer Hanegbi or Omri Siri.
4. Invite-code joining with no logins (decision 27) and the recovery-code step.
5. The work calendar policy answer from IT (slice 13).
6. The fifteen legal items in `docs/news-design.md` section 11 (for Omer Hanegbi or Omri Siri).
   Each blocks only the feature it names. (Build order, milestones and the news choices were
   settled by the owner on 2026-12-03: decisions 30, 31 and 32. The news second round choices
   were settled on 2026-12-04, recorded in decision 32.)
7. Decision 33 (build order accepted, 2026-12-04): number the slices, and send the eight legal questions in
   `docs/owner-brief-2026-12-04.md` section 7 to Omer Hanegbi or Omri Siri.

## 13. Accounts and owner steps
- Cloudflare Pages and the custom domain `zimpost.com`: done in slice 1.
- `APP_KEY` secret and the same key typed in phone Settings: slice 9.
- Calendar links pasted into phone Settings: slice 13, owner only.
- Google Cloud OAuth client and Microsoft app registration, secrets as Pages secrets: slices
  13b and 13c, owner only, one step per message from the 13a list.
- Work IT answer before slice 13.
- Workers AI binding `AI`: slice 9e (translation); slice 10 for the optional AI note.
- DeepL Free key as a Pages secret: slice 9e, only if a language fails the test and falls back.
- Stocks key as a Pages secret: slice 11.
- Consistent store for share envelopes (D1, `docs/sharing-design.md` 4.4); KV namespace and recovery code: slice 17.
- Invite codes handed to family in person: slices 18 to 20.
- Private R2 bucket bound to the Zimpost Pages project as `TALES`: before the NR-5 preview check.
- Merges to `main`: Claude merges its own PR once CI is green and mergeable (owner rule, 2026-12-04); never bypass a check.

## 14. Start addresses (for redirects)
- Production: `https://zimpost.com/` (confirmed in slice 1). `*.pages.dev` addresses are previews
  only and never installed on the Home Screen.
- ZimplyTax is not served from zimpost.com; its addresses are tracked in the ZimplyTax repo.
- Nightaroo: `https://zimpost.com/tales/` until NR-17; then a forwarder that keeps the path and fragment
  (design section 5). Never moved without a redirect.
