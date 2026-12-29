# Zimpost: plan

Kickoff as "My Day": 2026-11-30 (Opus). Rewritten as a widget platform: 2026-12-02. Production
address: `https://zimpost.com/`. Folder: `~/Claude Code/MyDay`. Research behind this plan:
`docs/RESEARCH.md`. Items marked **DEFAULT** are recommended answers the owner has not yet
confirmed; they hold until the owner says otherwise.

## 1. Goal
Zimpost is a phone-first widget platform the owner opens every day. Every widget is a card that
can be minimized, moved and edited. It works fully for the owner alone, on the owner's device,
before any sharing exists. Later household members are looped into any or all pieces, or get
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
25. **Household sharing, Lego style** (owner, 2026-12-02). Household members can be looped into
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
34. **Phone Checkup: battery part removed** (owner, 2026-12-08: remove the battery part if the page cannot show the
    battery health or help the user with the battery). A web page cannot read battery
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
  the internal legal contact before any child account is created. Not answered here.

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

The order is `docs/MASTER-PLAN.md` part C. Open slices that are not scheduled are in `docs/BACKLOG.md`.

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

Not started (2026-12-08): ZP-N1 to ZP-N11 (replace 9e, 9f, 10, 10b, 10c; only Commons place photos exist, PR 66), 13c Outlook sign-in, 17 to 20. Full entries in `docs/BACKLOG.md`.

### Moved to `docs/BACKLOG.md` part 1 (2026-12-27, word for word)
The one build order is `docs/MASTER-PLAN.md` part C. These headings moved with all their items:

- Rich news slices ZP-N1 to ZP-N11
- Slices 13b and 13c: Gmail and Outlook sign-in
- Calendar and UX slices from the 2026-12-14 score
- BUILD ORDER IN FORCE: `docs/MASTER-PLAN.md`
- Build order
- Build order from the Fable plan
- Slice D1: calendar share by QR, with Stop and Resume
- Slice 16: sharing design spike
- Slice 17: sync engine
- Slice 18: household and members
- Slice 19: share a piece
- Slice 20: own spaces, child role, revocation
- Done audit and header notes
- Audit 2026-12-08
- Stocks: free data
- Secure unlock for the most sensitive data
- Family command centre ZP-FAM1 to ZP-FAM22
- After Life ZP-AL1 to ZP-AL14
- Nightaroo NR-2 to NR-17
- Look update ZP-UI1 to ZP-UI7
- Later
- ZimplyTax link

## Games section (slice GAMES-1, planned 2026-12-28; not started)
Owner, 2026-12-28 (relayed by the CEO): "i want to have gravitiest added as game which is a feature of zimpost until we
want to move it to a website". Asked again because the game is already public at games.zimpost.com, the owner chose
"Games section link". Nothing is copied into this repository.
- Today: More holds one "Gravitiest" link that opens games.zimpost.com (GAMES-LINK, shipped).
- Build: that link becomes "Games", a screen that lists games from one data file (name, one line, address), so more games
  are one entry each. Each opens its own address in a new tab with `noopener noreferrer`. Words in `strings/en.json`.
  The screen says a game needs a connection (the game has no offline copy yet). Not on Today.
- Files: `site/js/lib/games.js` (new), `site/js/screens/games.js` (new), `screens/pages.js`, the router, `en.json`, one test.
- Done when: More, Games, Gravitiest opens the game at 375 px and desktop, shown on the real screen and live.
- Model, effort: Sonnet, medium.
- Shipped 2026-12-28: PR 228 (GAMES-1). RAIN-1 (rain cloud on the ring) follows in its own PR.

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
| Stock quotes and ratings | Stocks (slices 11, 12) | https://finnhub.io/docs/api , https://finnhub.io/pricing | Pages secret `FINNHUB_KEY` | CHOSEN 2026-12-04, read on finnhub.io itself. Free: $0, "Personal Use. Terms apply", 60 calls/min. Free endpoints: Quote (c d dp h l o pc t, no volume), Basic Financials (52-week, 10-day volume), Recommendation Trends (counts per category). Candles and Price Target are Premium, so no provider history; the card draws a line from daily readings kept on the phone. Terms of service not read: legal item before any public release (the internal legal contact). |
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
   child)? Legal and consent questions go to the internal legal contact.
4. Invite-code joining with no logins (decision 27) and the recovery-code step.
5. The work calendar policy answer from IT (slice 13).
6. The fifteen legal items in `docs/news-design.md` section 11 (for the internal legal contact).
   Each blocks only the feature it names. (Build order, milestones and the news choices were
   settled by the owner on 2026-12-03: decisions 30, 31 and 32. The news second round choices
   were settled on 2026-12-04, recorded in decision 32.)
7. Decision 33 (build order accepted, 2026-12-04): number the slices, and send the eight legal questions in
   `docs/owner-brief-2026-12-04.md` section 7 to the internal legal contact.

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
