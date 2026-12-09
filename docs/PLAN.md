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

## 4. Out of scope until the owner decides
Analytics of any kind, ads, a public release, buy or sell recommendations of our own, brokerage
or bank connections, location tracking. (Decision 33 moved opt-in notifications and invited
friends in scope.)

## 5. Decisions
Decisions 1 to 15 come from the "My Day" plan and still hold unless a later entry changes them.

1. **Static plain-JS PWA, no build step.** Any session can read any file; no Node on the Mac.
2. **Cloudflare Pages plus Pages Functions.** Output directory `site/`; server code in
   `functions/api/*` at the repo root; secrets in Pages settings; KV and Workers AI as bindings.
3. **Slice size.** Each slice fits one session (section 10).
4. **Personal values on the device only** until the owner turns sync on (decision 19). They reach
   `/api/*` in POST bodies, never query strings.
5. **A calendar link is a password.** Pasted into Settings on the phone only, never chat, commit
   or log. The Function fetches it server-side. Sharing a calendar shares events, never the link.
6. **`/api/*` is not an open proxy.** Host allowlist, `X-App-Key` header checked against the
   `APP_KEY` secret, no body logging, edge cache for public feeds.
7. **Update delivery for iOS.** `sw.js` reads `asset-manifest.json`; on return to the app it
   checks for a new version; reload only when no input is unsaved, else an "Update ready" chip;
   version line always visible. Built in slice 1.
8. **Fixed start address** `./` on production. A move needs a redirect recorded here.
9. **Weather from a typed city**, geocoded by Open-Meteo. Phone location needs a decision first.
10. **Work and personal calendars as one list** (owner, 2026-12-01). See slice 13. Precondition:
    the owner confirms with the work IT team that publishing the work calendar is allowed; if only
    busy times are allowed show "Busy (work)"; if not allowed, ship personal only.
11. **Phone first.** The 375x812 first view must be useful without scrolling: a "Today" summary
    card on top, other cards collapsed or compact as the quiz presets decide.
12. **Guards from the first commit** (`scripts/check.py`): parse, size, bytes, manifest, secrets.
13. **zimpost.com is the production address** (owner, 2026-12-02), attached as a Pages custom
    domain. `feat/*` previews stay on `pages.dev` and are never installed.
14. **The BetterVolunteer test site is not hosted here** (owner, 2026-12-02). It goes on
    `test.bettervolunteer.org`. Nothing in this repo changes for it.
15. **Stocks are in Milestone 1** (owner, 2026-12-02), now as slices 11 and 12.
16. **Zimpost is a widget platform** (owner, 2026-12-02). The product is the card system; each
    feature is a widget behind one contract (section 6). The old "screens" become widgets.
17. **Widget contract.** One ES module per widget in `site/js/widgets/<id>.js` exporting a
    manifest and a render function (section 6). The core never imports a widget directly; it
    loads it lazily from the registry, so a widget can fail without taking the page down.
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
23. **Retro-modern look** from Mekong's design system (section 7), replacing the slice 1 tokens.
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
28. **Mekonging weather and calendar first** (owner, 2026-12-03). After slices 1 to 3 the live
    page looked empty; the owner wants the real widgets next. Weather is the whole Mekonging
    weather (now, hourly, 7 days, multi-model forecast), ported from `Mekong/js/weather.js` and
    its screen, not redrawn. The calendar looks and works like Mekonging's own calendar, plus
    Gmail and Outlook in the same list. Build order in section 10.
29. **The logo is the design guide** (owner, 2026-12-03). Palette and look follow the Zimpost
    logo (section 7). Slice 2b applies it before the weather port, so new widgets are built once.
30. **Build order and milestones** (owner, 2026-12-03, "go with the recommended options"). After
    the calendar slices: notes and voice notes, budget, move and edit, news, places, briefing,
    stocks, then the quiz, grid and personal calendar (section 10). This replaces the order of
    decision 28. M1 and M2 are redefined to match (section 2).
31. **News design choices** (owner, 2026-12-03, recommended options; `docs/news-design.md`
    section 13): phone voice for read-aloud; no AI note in the briefing; publisher photos off;
    serif headlines; voice to text by the keyboard's dictation button; live search through GDELT
    on; briefing at 07:00, built on the next open. The legal items in that file's section 11
    still block the features they name until Omer Hanegbi or Omri Siri answer.
32. **News, second round** (owner, 2026-12-03; `docs/news-design.md` sections 6a to 6e and
    13.1). Saved articles keep headline, outlet, date, summary, own note and an Internet Archive
    link on the phone for good, with no full text. Trust is shown as facts (outlet and country
    counts, owner, funding, headlines side by side, what only some outlets say), never as one
    score. Stories are joined into threads with a timeline and background, foreign outlets are
    added in their own languages, and the news card gets more controls. On 2026-12-04 the owner
    took the recommended option for each open choice: Workers AI `m2m100-1.2b` for languages
    that pass the 20 headline test, DeepL Free for headlines as the fallback; state-run outlets
    shown with a label; the archive lookup on; no AI framing note in Compare.
33. **Expansion brief** (owner interview, 2026-12-04; full answers, limits and slices in
    `docs/owner-brief-2026-12-04.md`, research in `docs/COMPETITORS-2.md`). Tap a unit anywhere
    to change it everywhere; the Units row leaves Settings. Everything folds and remembers its
    state. The owner picks and orders the home cards. Calendar follows Google Calendar (month on
    top, day grid with half hours, tap, drag) with tick-box layers, user groups and saved sets.
    Sharing: a round QR code or a link plus a second code; the sharer picks which calendars, the
    bundle name, live or copy, full or busy only; shares are look-only, plus a joint calendar
    both sides edit. Friends may be invited; no accounts first, optional sign-in later.
    Notifications are opt-in per person and topic. New cards and control centers are listed in
    the brief. Order: quick wins, calendar, daily helpers, sharing, new cards (brief section 5;
    slices not yet numbered here). A public launch still waits for the legal contacts.
34. **Phone Checkup: battery part removed** (owner, 2026-12-08: "remove the battery part if you cant see
    the health or help the user with the battery. I think remove it"). A web page cannot read battery
    health on an iPhone, so the part could not help. Slice ZP-BATTERY removed the battery inputs, steps
    and texts; the storage steps stay. Old saved battery values are left in storage, unread and unchanged.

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
Seven short questions, one per screen, tap answers (typing only for places), skippable, and
re-runnable from Settings (it shows a diff before changing a customised layout).

| # | Question | Sets |
|---|---|---|
| 1 | What do you want first each morning? (weather, news, calendar, money, home) | Card order and which start expanded. |
| 2 | Where do you live, and which other places matter? (typed) | Weather place, news places, place context. |
| 3 | How much news? (headlines only, with pictures, deep) | News size, images, refresh windows (morning, noon, evening). |
| 4 | Do you follow stocks? (none, a few, many) | Whether the stocks card is added and its size. |
| 5 | Which calendars? (Google, Outlook, both, none) | Calendar card and the link fields. |
| 6 | Notes, lists, spending? (each yes or no) | Notes, shopping list, expenses cards. |
| 7 | Who is this for? (just me, family later) | Sharing hint cards stay hidden for "just me". |

Presets the quiz picks from: **Morning brief**, **Money watcher**, **Household hub**, **Minimal**.
A preset is data (a list of cards and defaults in `site/js/lib/presets.js`), so adding one is a
file edit. "You decide" is always an answer and maps to Morning brief.

## 7. Look: retro-modern
**Owner, 2026-12-03 (decision 29): the Zimpost logo is the design guide and sets the palette.**
Logo colours (`design/logo-options/B.svg`): ink `#0F1420`, deep navy `#1C2F6B`, sky blue
`#2B6CC4`, cream `#FFF3D6`, sunflower `#FFC21A`, orange `#F58220`, red `#E63A2E`, purple `#3A1F63`.
Slice 2b applied them (owner picked option A from three pictures, 2026-12-03). Values live in
`css/tokens.css` and are measured by `scripts/check_contrast.py` (4.5:1 text, 3:1 stripes and fill).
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
- Calm base, vivid moments: quiet grounds, vivid stripes, plain controls, 44 px targets.
- Type: system stack by default (rule: no font CDN). Self-hosting Be Vietnam Pro as Mekong does is
  an open owner choice (section 12). Figures use tabular numerals.
- Chart colours: eight fixed hues in one order, 3:1 against the card, checked for colour-vision
  deficiency, following the method in Mekong's S1 notes. Charts are lines, bars and stacks only.
- Motion 150 to 250 ms, off for reduced motion. Icons: one inline line-icon family in the repo.
- Token names from slice 1 stay so earlier screens keep working.
- Earlier source, kept for method only: `Mekong/DESIGN_SYSTEM.md` (1970s emblem).

## 8. Widgets
Each widget lists data source, storage kind, sharing default and what is deliberately left out.

1. **Weather, Mekonging port** (decision 28). Open-Meteo, no key. Everything Mekonging's weather
   shows: current reading, hourly, 7 days, the multi-model forecast and its source switch, in
   Mekonging's layout. Folded, the card shows one line. Mekong-only parts (city lists, marine,
   travel spots) are left out; the place comes from Settings. Storage: piece cache. Sharing:
   shareable (place and units).
2. **News** (design: `docs/news-design.md`, slices 9 to 9d, then rich news ZP-N1 to ZP-N11 in part 14:
   pictures, maps, listen, context, counts and slant signals, owner decision L1 of 2026-12-08). A fixed catalogue of
   outlet RSS feeds (BBC, NPR, DW, France 24, CBC, ABC, RNZ, Al Jazeera, WHO, NASA and others)
   through `functions/api/news.js` with a feed-id allowlist; GDELT DOC for place stories and live
   search. Stories are grouped on the phone into "Reported by N" or "Single source so far"; no
   truth or bias score. Ranked on the phone by freshness, coverage, the owner's places and topics,
   and "More like this" or "Less like this", with "Why am I seeing this?". Search covers 14 days
   on the phone plus optional live GDELT search by POST. A daily briefing (default 07:00, built on
   the next open) can be read aloud with the phone voice. Headline verbatim, short summary, link
   out; no outlet logos; publisher photos off by default. Refreshed when the app becomes visible
   and the last fetch is older than the card's window; edge cache 15 minutes. A bounded "done for
   today" end (about 20 stories). Storage: cache, "read" marks (log), `news.prefs` (doc, private).
   Sharing: shareable (places list only); preferences never.
   Second round (decision 32): "Save" keeps a story on the phone for good with a note and an
   Internet Archive link (`news.saved`, log, private); threads join a story across days with a
   timeline, Wikipedia and Wikidata background and "may be related" links (`news.threads`,
   private); "Compare" shows each outlet's headline with country, owner and funding, and the
   words and numbers that differ, with no score; foreign outlets in their own languages are
   machine translated through `/api/translate`, labelled, with the original one tap away.
3. **Stocks.** Source decided in slice 11 (research: Finnhub free key through a Function with
   caching; verify free-plan quote coverage and the display licence before any build). Parts:
   picks list with day change and an "as of, delayed" stamp; a self-drawn SVG chart (1 day,
   1 month, 1 year); a table (price, change, volume, 52-week range); a consensus block from a named
   third-party provider with its "as of" date; optional user-configured indicators (for example a
   moving average) labelled "indicator". **Advice rules (hard):** no own buy or sell call, no
   personalised recommendation, no ranking of picks, no affiliate links, a visible "Information
   only, may be delayed" line, provider named on every consensus figure. A guard in slice 12 fails
   the build if the words "buy", "sell" or "recommend" appear in stock widget output outside the
   quoted provider field. Any public release, money handling or EU users needs a lawyer: ask
   Omer Hanegbi or Omri Siri first. Storage: picks (doc), quote cache. Sharing: shareable (the
   picks list), never holdings.
4. **Place history and context.** Wikipedia and Wikidata REST summaries for the owner's places and
   a story's place, cached, descriptive User-Agent, CC BY-SA attribution kept. Optional Workers AI
   note labelled "AI note, may be wrong" (slice 10; check the free allocation first). Pattern from
   Kagi News: a short timeline plus a context block per story. A place named in a story opens a
   sheet with a self-drawn Natural Earth map (no tiles, design 14.2), a Wikimedia Commons photo with
   its author and licence (no licence, no photo) and Wikidata facts (`docs/news-design.md`
   section 5). Storage: cache. Sharing: none.
5. **Notes.** Quick capture first (one tap, keyboard up), then title and body. Type `doc` per
   note, with conflict copies on sync (section 9.4). Never lost by an update; no automatic reload
   while a note is unsaved. Export as Markdown. Sharing: shareable, per note or per notebook.
6. **Shopping list.** Type `log` (add, tick, remove events), so two people editing at once merge
   without loss. Quick add, tick, "clear ticked". Sharing: shareable; the first piece the family
   will use together, so it is built shareable from slice 8.
7. **One merged calendar, Mekonging style** (decisions 21 and 28). Mekonging's calendar look and
   own-event entry, plus Gmail and Outlook in one list, each tagged by source with a colour mark.
   Per source: "Connect" by sign-in (read and add events) or "Show only" by secret ICS link through
   `functions/api/calendar.js` (link in the POST body; parses all-day, recurring and time zones;
   can lag hours, stated in the card). One failing source shows the others plus a small notice.
   Events cache on the device. Links and tokens are secrets (decision 5). Sharing: shareable as
   an events snapshot published by the owner's device, never a link or token.
8. **Personal calendar with logging.** Own events stored on the device (type `log`), shown in the
   merged calendar as another source and exportable as ICS. "Logging": a per-day entry (a short
   note, a mood or habit tick, what I did) attached to a date, shown in a day view and a month
   strip. Sharing: shareable per event or per day entry.
9. **Budget log, Mekonging port.** Mekonging's budget (`js/budget-ui.js`, `js/screens/budget.js`,
   `js/currency.js`): quick add with frequent titles, categories plus up to 6 custom ones, donut
   by category, trend, monthly or daily target, currency choice and convert through `/api/fx`
   (open.er-api.com, 12 h cache). Travel parts (trip span, withdrawals, ATM fees, country
   defaults) are left out. Integer minor units plus an ISO currency, CSV export. Type `log`.
   Sharing: shareable as a household budget or private; defaults to private. Not a bank
   connection and not financial advice.
10. **Voice notes** (slice 8b). A microphone button in Notes records with `MediaRecorder`
   (`audio/mp4` on iPhone), stored in the note piece, 10 minute cap, plays back on the phone.
   Text by the iOS keyboard dictation button by default; in-app recognition only by owner choice.
   Audio never leaves the phone through Zimpost. Sharing: with the note.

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

### Merged slices (one line each; PR numbers from `git log origin/main`, reconciled 2026-12-08)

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

### Open slices (reconciled 2026-12-08 against `git log origin/main`; a slice counts as shipped only with its PR number)

Shipped since the last reconcile, each with proof:
- Slice 9b: verification and ranking. Merged (PR 81): `news-group.js`, `news-rank.js`, `news-label.js`, `scripts/test_news_group.js`. Still open: the 400 stories in 300 ms timing on the owner's iPhone (record the number or send option B, design 7.3, to the owner).
- Slice 9c: search. Merged as N1 (PR 65) and N2, live search (PR 66): `news-search.js`, `functions/api/search.js`, `scripts/test_news_search.js`, `scripts/test_news_live.js`. Built under other file names than the old entry named. Still open: the 100 ms on 3,000 stories measurement and the "no query in any URL or log" check, both to be recorded.
- Slice 9d: saved articles. Merged (PR 82): `news-saved.js`, `news-saved-ui.js`, `functions/api/archive.js`, `scripts/test_news_saved.js`, `scripts/test_archive.js`.
- Slice 12 indicators: user-configured indicator labelled "indicator" shipped inside PR 70 (`stocks-data.js` `setIndicator`, `widgets/stocks.js`). Only the Opus review of the stock wording is open.
- Slice ZP-E4 (Tools card): tip and split, unit converter, timer, coin and dice, random picker. Merged (PR 95; ideas carried over from the old `feat/e4-tools` branch). "AI tidy" is not built (owner decision 2026-12-08: not now); it stays in `docs/IDEAS.md`.
- Slice ZP-P1 (audit): visible "Not saved" bar with a retry queue. Merged (PR 94).
- Slice 10b partly: the spoken brief of the At a glance card shipped as G1 (PR 63, `widgets/glance.js`, `speechSynthesis`). The edition Listen button is ZP-N3 below.
- Slice 16 partly: the design and threat model shipped as D0 (PR 69, `docs/sharing-design.md`). The crypto prototype with test vectors is not built.
- Slice 13b: PR 1, the iOS sign-in spike, only (PR 30). Connect, event add and sign-out are not built (`calendar-sources.js` says "slice 13b PR 2").

Not started (no file or PR found, 2026-12-08): the rich news slices ZP-N1 to ZP-N11 below (they replace 9e, 9f, 10, 10b and 10c; only Commons place photos exist, PR 66, `functions/api/placepic.js`), 13c Outlook sign-in, 17 to 20 sync, household, sharing, spaces. The full entries stay below as the plan for each.

### Rich news slices ZP-N1 to ZP-N11 (design `docs/news-design.md` part 14, 2026-12-08)
Owner decisions L1 and L2 (`docs/IDEAS.md`): rich news, built for the owner only. These ids are new
and unrelated to the old N1 (PR 65) and N2 (PR 66) of slice 9c. Goals, files and done lines: design
14.7; the old 9e, 9f, 10, 10b and 10c entries moved to design 14.10. Choices N-1 to N-5: design 14.8.

| Id | Was | Model | Done when (short) |
|---|---|---|---|
| ZP-N1 | shipped 2026-12-09 | Sonnet | `#news` screen with sections, text-only mode and the "That is today's news" end at 375 px and desktop |
| ZP-N2 | shipped 2026-12-09 | Sonnet | Self-drawn Natural Earth 5.1.2 country map (`js/lib/news-map.js`, `site/data/maps/`, converter `scripts/build-maps.py`) with regions shaded; disputed lines dashed; Map button on a story; Crimea and Donbas check in the PR |
| ZP-N3 | 10b | Sonnet | One Listen button reads the edition with the phone voice in the Home Screen app; nothing leaves the phone |
| ZP-N4 | rest of 10 | Sonnet | Context tab and place sheet with Wikipedia credit, "Not this", cache; no tiles |
| ZP-N5 | new | Sonnet | Credited Commons or NASA picture per story through the proxy, or the map; SVG and oversize refused |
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

### Audit 2026-12-04: open items (done)
All rows fixed or closed with a measured reason in 86; see `docs/audit-2026-12-04.md`.
- Idea: one policy for `/checkup/` and `/oauth/` (today each sends the main policy plus its own).
- Owner: Cloudflare Web Analytics is injected on `zimpost.com` and blocked by the policy (report S4); `www` has no DNS record.

### Scores slice 2026-12-05 (headers)
- Shipped: `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-site` on `/*`.
  No popup sign-in exists (design 2.2 is a full-page redirect), so `same-origin-allow-popups` is not needed;
  if 13b ever adds a popup, relax COOP then. CORP is `same-site`, not `same-origin`, so the ZimplyTax
  subdomain could still load Zimpost files. Nothing the app loads is cross-origin (the four Open-Meteo
  `connect-src` fetches moved to `/api/weather` in ZP-WXPROXY, 2026-12-08; `connect-src` is `'self'`).
- Not shipped: deferring the widget stylesheets. Upper bound (local Lighthouse, 3 runs): removing 11 of 14 sheets
  cut FCP from 1.51 s to 0.95 s, but the cards are rendered by JS, so a late-loaded sheet flashes unstyled cards:
  media="print" swap on load gave CLS 0.218 in one of 3 runs (baseline 0.006) and unstable LCP. Phone LCP is gated
  by the JS card render, not by CSS. Would need the widget CSS merged or loaded by `app.js` before cards render.

### Audit 2026-12-08 (auditor's claims, not yet confirmed)
- Score 6.9 of 10. Report: `/Users/zim/Claude Code/reports/audit-2026-12-08/zimpost.md` (outside the repo), 15 slices in its "Plan to 10".
- Order: P1 "Not saved" bar (merged, PR 94), then P2 back up everything, P3 move the app key and
  calendar links to `secret-db.js` (shipped, PR 99), P4 hold `skipWaiting` until the page is clean (shipped, PR 97). They touch the same storage
  code and version line, so they are stacked after P1, never parallel. Check each finding on the screen first.
- ZP-P3 (secret store): shipped, PR 99. App key and calendar links live only in IndexedDB `zimpost-secrets`/`keys`; one-time move with read-back, a `migrated` marker, then the plain copy is removed. Test: `scripts/test_secret_store.js`. Left: `myday.store.damaged` may hold old plain values; P2 backup must skip `keys`; no IndexedDB means memory only with the bar.
- ZP-WXPROXY (weather through our server): shipped 2026-12-08. `functions/api/weather.js` (kinds geo, forecast, air, marine; place rounded to 2 decimals; fixed queries; fields whitelisted; edge cache), the phone calls only `/api/weather`, `connect-src 'self'`, guard in `scripts/check.py` (csp), test `scripts/test_weather.js`. Notes: `docs/what-leaves-your-phone.md`. Open: news "Save a copy" opens web.archive.org (user-initiated); free Open-Meteo tier is non-commercial and limited per IP, now one shared Cloudflare address, so a paid key (Cloudflare secret) may be needed at scale.
- ZP-P11 (headless browser tests in CI): shipped. `scripts/browser/test_update_delivery.py` (old copy gets the new release; typed text is never reloaded away, no mixed files, old cache kept until clean) and `scripts/browser/test_storage_failure.py` (write throws: bar shows, value kept, write retried). Run by the `browser` job in `guards.yml`. Not covered: IndexedDB (`pieces.js`) failure, real iPhone Home Screen.
- Owner answer: add `www.zimpost.com` and redirect it (desk E9 / AU6; owner DNS step).
- Owner direction: a large update, fresher look, stocks and calendars, easy way to get everything in, leaders as
  models. Words in `docs/IDEAS.md` (2026-12-08). Design first (Opus), then slices.
- `feat/e4-tools` ideas were carried over and rebuilt (slice ZP-E4, PR 95, `docs/IDEAS.md`); the old branch waits for the owner to see the list, then the week master deletes it.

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

### Renumbering note (2026-12-02)
Old slices map: 2 news is now 9; 3 calendar is 13; 3b stocks is 11 and 12; 4 and 5 (rich news,
context) fold into 9 and 10; 7 learn one thing is Later; 8 notes is 8; 10 tablet view is 7;
11 and 12 (boards, sharing) are 16 to 20.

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
- Merges to `main`: Claude merges its own PR once CI is green and mergeable (owner rule, 2026-12-04); never bypass a check.

## 14. Start addresses (for redirects)
- Production: `https://zimpost.com/` (confirmed in slice 1). `*.pages.dev` addresses are previews
  only and never installed on the Home Screen.
- ZimplyTax is not served from zimpost.com; its addresses are tracked in the ZimplyTax repo.
