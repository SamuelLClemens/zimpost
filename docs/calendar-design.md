# Calendar design (slice 13a)

Design for PLAN decision 21 and widget 7, written before any calendar code. Docs only.
Date: 2026-12-03. Facts about Google, Microsoft, Cloudflare and Safari were checked on the
official pages listed in section 9 on that date. Anything not stated on those pages is marked
**unverified** or **inference** and has a check in the slice that needs it.

## 0. Summary in short words
- The card looks and works like Mekonging's calendar: month grid with coloured dots, a day list
  under it, quick-add chips, one entry form, a "Coming up" list with reminders.
- Each source (Gmail, Outlook personal, Outlook work) has two ways in:
  - **Connect**: sign in once; Zimpost can read events and add new ones.
  - **Show only**: paste the calendar's secret link; read only; can lag hours.
- Sign-in tokens and secret links stay on the phone. The server only swaps codes for tokens,
  refreshes them and fetches events; it never stores or logs them.
- Defaults chosen here (the owner can change any of them later):
  - Gmail uses a Google project in **Personal mode**: no warning screen, no 7-day expiry, but
    only the owner's own Google account can connect with it.
  - Outlook work starts as **Show only** (or nothing) until IT answers. Connect for a work
    account needs the IT admin to approve the app.
  - Outlook personal uses Connect; it needs a free Microsoft Entra tenant to register the app.

## 1. What to reuse from Mekonging's calendar

Read: `Mekong/js/screens/calendar.js` (471 lines), `Mekong/js/reminders.js`, the travel
calendar functions in `Mekong/js/state.js` (`addCalendarItem`, `updateCalendarItem`,
`deleteCalendarItem`, `calCompare`) and `Mekong/js/personal.js`.

### 1.1 Views (port, restyled with Zimpost tokens)
| Mekonging piece | What it does | Zimpost use |
|---|---|---|
| `calMonthGrid(y, m, byDate, sel, onSelect)` | Monday-first month grid, weekday names from `Intl.DateTimeFormat`, today and selected rings, up to 4 colour dots per day | Port as is. Dots become one colour per **calendar** (the colour the owner gave it in the calendar list, 1.6) instead of per layer. |
| Month header | Previous, month name, next, "Today" chips | Port as is. |
| Selected-day panel | Cards for each item on the day, "Nothing planned" empty line | Port. Each row shows time, title, place, the calendar's name and its colour mark. Own events keep Edit and Delete; remote events show "Open in Google" or "Open in Outlook" instead. |
| Layer chips "Show on the calendar" | Toggle layers on and off, remembered | Port as **source chips**: "Mine" plus one chip per switched-on calendar in the owner's list, each with its own name and colour (decision 21 addendum, 2026-12-03). Kept in the card's layout `config` (per device). |
| Quick-add chips | One tap opens the entry form prefilled with day and type | Port with Zimpost types: "+ Event", "Appointment", "Reminder". |
| `CAL_ICON` table | Emoji per entry type | Port, trimmed to the Zimpost types. |
| Compact summary | (Mekonging's Home "Coming up" card) | The collapsed card summary: next event today, or "Nothing today". |

Card sizes: `compact` is today plus the next 3 days as a list (the phone's first view);
`full` is the month grid plus the day panel.

### 1.2 Event entry (port `calendarFormScreen`, as a sheet inside the card)
- Keep: date (required), time (optional), type, title (required, 120 characters), place, note,
  reminder lead, the default-title rule (switching type fills an empty title only, never
  overwrites a typed one), the "Pick a date" and "Add a title" checks.
- Drop: cost, currency and rating (travel fields; money belongs to the expense widget, slice 15).
- Add: **"Save to"**: Zimpost only (default), or one connected source (Gmail, Outlook). Only
  sources in Connect mode appear; Show only sources are read only.
- Add: end time (default start plus 1 hour) and an "All day" switch, because Google and
  Microsoft events need an end.
- The sheet lives inside the card body because the card shell's edit sheet is for card
  settings (`configFields`), not for data entry. Unsaved text in the sheet counts as unsaved
  input for the update rule (no reload while typing).

### 1.3 Reminders (port `reminders.js` almost as is)
- Keep the `LEADS` list, `itemDueAt`, `upcoming(days)`, the `tick()` scheduler that fires due
  reminders on open and schedules the next 6 hours, and the honest note: alerts need
  notifications allowed and the app open; the in-card "Coming up" list is the reliable path.
- Reminders apply to **own events only**. Google and Outlook events keep their own app's
  reminders; Zimpost does not duplicate them.
- The `fired` map is device state, not piece data: it goes in the card's device store (like
  layout), never in the shared piece, so sharing never fires someone else's reminders.

### 1.4 The private layers (corrected 2026-12-23)
- A first version is built: `js/lib/private-layers.js` and `private-vault.js` hold mood, habits, cycle and
  symptoms, intimacy and pregnancy as simple entries, encrypted on the device behind a PIN.
- Not ported from `personal.js`: cycle estimate, pregnancy week, scales, fuller entries, look-backs. The owner
  asked for them on 2026-12-23: slice MP-8d, `docs/MASTER-PLAN.md` section 4b.
- Holiday and festival layers, journal layers and "Other countries" are Mekonging travel data.
  A public-holidays source could come later as its own PLAN entry.

### 1.5 Mapping onto the widget contract (PLAN 6.1)
```text
manifest = {
  id: "calendar", title: "Calendar", icon: "calendar", group: "today",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: { show: { mine: true } } },
  configFields: [ { key: "days", label: "Days in the list", type: "number" } ],
  data: "log",
  refresh: { visible: true, minutes: 15 },
  sharing: "shareable",
  needs: ["calendar-sources"]          // new: asks the core for the calendar capability (1.6)
}
```
- **Piece data (`ctx.piece`, type `log`)**: own events only, as an append-only list of
  operations. Mekonging edits items in place; Zimpost appends instead, so two devices can
  merge later (PLAN 9.4) and nothing typed is dropped.
  ```text
  { schema: 1, ops: [
    { op: "add",  id: "ev-1a2b", at: 1764750000000, item: { date, time, end, allDay, type, title, place, note, remind } },
    { op: "edit", id: "ev-1a2b", at: 1764750100000, patch: { time: "10:30" } },
    { op: "del",  id: "ev-1a2b", at: 1764750200000 }          // tombstone, kept
  ] }
  ```
  Reading folds the ops by `id` in `at` order (ties broken by list order) into the item list,
  then sorts with Mekonging's `calCompare` (date, then time, untimed last).
- **Not in the piece**: remote events (a device cache, section 1.6), reminder `fired` state,
  source settings, links and tokens. The piece is the future sync, export and share unit, so it
  must never hold a secret or someone else's calendar.
- **Sharing (later, slice 19)**: the owner's device publishes an events snapshot as a separate
  piece. Never a link, a token or the source list.

### 1.6 The calendar capability (core, not widget)
A widget may touch only `host` and `ctx`, and sign-in needs a full-page redirect plus a secret
store. So the **core** owns sources, and the widget gets a narrow handle:
```text
ctx.calendar = {
  sources(),                    // switched-on calendars: [{ id, label, colour, kind: "link"|"google", writable }]
  load(fromYmd, toYmd, onUpdate), // merged remote events from the device cache, refreshed in the background
  add(calendarId, item),        // writable Google calendars only (13b); returns the created event or an error
}
```
**The calendar list (owner decision, 2026-12-03).** The owner controls one list of calendars,
in Settings > Calendars. Each entry is `{ id, name, colour, kind: "link"|"google", enabled }`:
- `name` and `colour` tell calendars apart on the dots, the day list rows and the source chips.
  `colour` is a key into a small fixed palette in `css/tokens.css` (`--cal-*` tokens, measured by
  `scripts/check_contrast.py` at 3:1 on the page and the card, light and dark, and kept well away
  from the orange action colour). Never a free hex value, never red (danger) or orange (action).
- `kind: "link"` is a Show only calendar: the owner adds it with "Add a calendar" (name, colour,
  secret link). `kind: "google"` entries come from Gmail Connect (13b): one per calendar in the
  owner's Google calendar list, named from Google's `summary` and coloured from the palette
  entry nearest to Google's `backgroundColor`. The owner can rename, recolour, switch off or
  remove any entry.
- The list is device config (`store.js` key `calendars`, schema 6), never in a piece. Links and
  tokens are kept apart in the secret store, keyed by the entry `id`.
- Migration 3 to 4 (additive) seeds the list with the three slice 13 entries under their old ids
  (`gmail`, `outlook`, `work`) and their old colours, so every saved link, cached event and chip
  setting survives the update. New entries get random ids, never built from the name.
- The server accepts any calendar id of the form `[a-z0-9-]{1,40}`; it never needs the name.
- Setting up a source (Connect, Show only, Sign out, Remove link) is in **Settings >
  Calendars**, a core screen, not the card's edit sheet.
- Widget code never sees a token or a link. The core attaches them when it calls the server.
- Network goes through `ctx.api()` (core `js/lib/api.js`): POST, `X-App-Key` header, offline
  handling. One failing source returns its error next to the others' events; the card shows the
  rest plus a small notice ("Outlook could not load. Last updated 08:10").
- Remote events cache: a device-only IndexedDB database `zimpost-cache`, store `events`, keyed
  by source and day, so the card opens instantly and works offline. Cleared when a source is
  removed or signed out.

## 2. Connect by sign-in

### 2.1 Shape of the flow (both providers)
OAuth 2.0 authorization code flow. The client secret must stay on the server, so the phone
starts the sign-in and keeps the tokens, and a Pages Function does every step that needs the
secret. This is the "token-mediating backend" pattern from the IETF browser-based apps draft
(section 9, [B2]), with nothing stored on the server.

```text
Phone (Settings > Calendars > Connect)
  1. makes state (random 32 bytes) and code_verifier (random 64 chars), saves both in
     IndexedDB zimpost-secrets/pending, makes code_challenge = BASE64URL(SHA256(verifier))
  2. navigates to the provider's authorize URL with client_id, redirect_uri, scope,
     state, code_challenge, code_challenge_method=S256 (+ Google: access_type=offline)
Provider sign-in and consent screens
  3. redirects to https://zimpost.com/oauth/?code=...&state=...
Phone (static page site/oauth/index.html, first-party script only)
  4. reads code and state, at once calls history.replaceState to remove them from the address bar
  5. checks state against the saved one; on mismatch stops and shows "Try again"
  6. POST /api/oauth  { op: "exchange", provider, code, verifier }   (X-App-Key header)
Pages Function functions/api/oauth.js
  7. POSTs to the provider token endpoint with client_id, client_secret (env), code,
     code_verifier, redirect_uri; returns { access_token, refresh_token, expires_in } in the body
Phone
  8. encrypts and saves tokens in IndexedDB zimpost-secrets/accounts, deletes the pending
     record, returns to Settings showing "Gmail: connected"
```

Later calls:
- **Refresh**: `POST /api/oauth { op: "refresh", provider, refresh_token }`. The Function adds
  the secret, calls the token endpoint, returns the new access token (and for Microsoft a new
  refresh token, which the phone saves over the old one).
- **Read and add**: `POST /api/calendar { source, mode: "connect", access_token, from, to }`
  and `{ ..., op: "add", item }`. The Function calls Google Calendar or Graph with the token in
  the `Authorization` header and returns normalized events. The token passes through in memory
  for that one request and is never stored or logged.

Why the reads go through the Function rather than straight from the phone to Google or Graph:
one path for both modes (the ICS parser and the API results come back in the same shape), the
widget contract's "network through `ctx.api()`" holds, the content security policy can stay
`connect-src 'self'`, and the host allowlist sits in one place. The cost is that the access
token (short-lived, about an hour) crosses our Function in a POST body; the refresh token only
does so on refresh.

### 2.2 Redirect URI and the callback page
- One redirect URI for both providers: `https://zimpost.com/oauth/` (served by
  `site/oauth/index.html`; the trailing slash form is canonical on Pages, so no redirect drops
  the query). Exact match is required by both providers; wildcards are not allowed [G6][M9].
- The authorization **code** does arrive in the callback URL query; that is how the flow works
  and cannot be avoided for Google. It is a one-time code, useless without the code verifier
  (kept on the phone) and the client secret (kept in Cloudflare). Rule stays: **no token** in a
  URL. Guards on the callback page:
  - `history.replaceState` removes the query before anything else runs.
  - No third-party script, image, font or link on the page.
  - `site/_headers` for `/oauth/*`: `Referrer-Policy: no-referrer`, `Cache-Control: no-store`,
    and a content security policy of `default-src 'self'`.
  - The page is a static file, so no Function runs and no Function log sees the query. A custom
    `site/_routes.json` (it belongs in the build output directory, beside `_headers` [C4]) pins
    Functions to `/api/*`. Pages would otherwise generate the file from `functions/`, and a
    future `_middleware.js` could widen the routes to catch `/oauth/`.
- The phone's in-scope start address (`./`) covers `/oauth/`, so the page opens inside the
  installed app where iOS allows it (see the iOS risk in 2.6).

### 2.3 Google (Gmail calendar)
**Scopes (smallest that read every calendar the Google app shows and add events):**
- `https://www.googleapis.com/auth/calendar.events`: "View and edit events on all your
  calendars" [G3]. Accepted by `events.list` and `events.insert` [G4][G5].
- `https://www.googleapis.com/auth/calendar.calendarlist.readonly`: "See the list of Google
  calendars you're subscribed to" [G3]. Needed for `calendarList.list`, which does not accept
  `calendar.events` [G6b].
**Family calendars (owner decision, 2026-12-03).** Family calendars come in by sharing to the
owner's Google account: a household member (or anyone) shares their Google calendar with the owner's
Gmail once, in Google Calendar (step F1). After Gmail Connect, every calendar in the owner's
Google calendar list (`calendarList.list`) appears in Settings > Calendars, each with its own name
and colour (from `summary` and `backgroundColor`), each switchable on or off. Only the owner signs
in, so the Google project stays in Personal mode. Adding events goes only to calendars where
Google says the owner may write (`accessRole` is `owner` or `writer`); the entry form's "Save to"
lists those by name and colour. Any calendar that cannot be shared this way is added as a Show
only link with a name and colour.

- Narrower option, if the owner only wants calendars they own: `calendar.events.owned` ("See,
  create, change, and delete events on Google calendars you own") [G3]. It would hide calendars
  shared by family, so slice 13's "matches the Google app" check would fail. Not the default.

**Project type (verified [G1][G2]):**
- **Personal mode (default).** Google: "Personal mode apps do not require OAuth app
  verification, are not subject to the OAuth user cap or 7-day test user token expiration, and
  do not display the unverified app screen." Limits:
  - Only the Google account that created the project can authorize; any other account gets a
    `client_user_mismatch` error.
  - It is a one-time choice when the project is created; an existing External app cannot switch,
    and a Personal project cannot later be shared or converted.
  - Google's page does not say whether a plain @gmail.com account qualifies; it speaks of "the
    single Google Account that created the application". Verified (2026-12-04): the owner's
    plain @gmail.com account created the project at G1 and signed in during the spike without
    a `client_user_mismatch` error.
  - Consequence: if a household member wants their own Gmail later, they need their own project, or the
    owner moves to an External project (below). Show only links always work for them.
- **External, Testing (not used).** Refresh tokens expire after 7 days unless the only scopes
  are name, email and profile [G1a]; calendar scopes are not, so the owner would have to sign in
  again every week. Limited to 100 test users [G2].
- **External, In production, unverified (fallback).** Users see the "Unverified apps" warning
  for sensitive scopes and can click through it; there is a lifetime cap of 100 new users that
  never resets [G2][G7]. Google documents the 7-day expiry only for Testing, so Production should
  not have it; that is an **inference** (no page says it outright). Verification is not needed
  for a limited audience under 100 users [G8].

**Endpoints and flow details [G6]:**
- Authorize: `https://accounts.google.com/o/oauth2/v2/auth` with `response_type=code`,
  `access_type=offline` (needed for a refresh token), `prompt=consent` (Google returns a
  refresh token only on the first consent; this forces a fresh one on reconnect),
  `include_granted_scopes=true`.
- Token: `POST https://oauth2.googleapis.com/token` (form body) with the client secret.
- PKCE: Google documents `code_challenge` / `code_verifier` (S256) for installed apps [G9]; its
  web-server page does not mention PKCE. We send it anyway. **Unverified for Web clients**;
  13b's first test checks Google accepts it. If refused, `state` plus the client secret still
  protect the code, and PKCE is dropped for Google only.
  Result (2026-12-04): **the authorize step accepts it**. On the owner's iPhone, Google
  returned a code for a request with `code_challenge_method=S256` and showed no parameter
  error. Google checks the verifier only at the token exchange, so the final answer comes with
  PR 2 and is written here then.
- Revoke: `POST https://oauth2.googleapis.com/revoke` with `token=...` in the form body (Google's
  own samples also show it in a query string; we use the body only).
- A refresh token also dies when: the user removes access, it goes unused for 6 months, or the
  account passes 100 refresh tokens for this client (the oldest dies without warning) [G1a].
  On `invalid_grant` the card shows "Gmail: sign in again" and offers Show only.

### 2.4 Microsoft (Outlook personal and work)
**Permissions (delegated) [M1][M2]:**
- `Calendars.ReadWrite`: the only delegated permission that can create events
  (`POST /me/events`), and it also reads them (`/me/calendarView`, `/me/calendars`). Supported
  for work or school and personal Microsoft accounts on the Graph pages for those calls.
  Delegated admin consent required: "No" (from the permissions reference; only read through a
  summary of that very long page, **unverified verbatim**; 13c re-checks on the consent screen).
- `offline_access`: needed to receive a refresh token on the v2 endpoint [M3].
- Not requested: `User.Read` (default in new registrations; remove it), `Calendars.ReadWrite.Shared`
  (calendars shared with the user; work accounts only). So Outlook shows the user's own
  calendars only. Recorded as a known gap.

**Registration:**
- Platform **Web**, not "Single-page application": SPA refresh tokens last 24 hours, and a `spa`
  redirect URI cannot be redeemed from a server; "90 days for all other scenarios" [M4][M5].
- Supported account types: "Any Entra ID Tenant + Personal Microsoft accounts"
  (`AzureADandPersonalMicrosoftAccount`), authority `/common` [M6].
- A Microsoft Entra tenant is required to register any app: "You won't be able to do actions
  like registering apps until you create a Microsoft Entra tenant" [M7]. The quickstart lists an
  Azure account with an active subscription as a prerequisite. **Owner cost check** in step M1.
- Client secret: at most 24 months, Microsoft recommends under 12; the value is shown once
  [M8]. We pick 12 months and put a renewal date in the owner's calendar.

**Endpoints and flow details [M5]:**
- Authorize: `https://login.microsoftonline.com/common/oauth2/v2.0/authorize`,
  `response_type=code`, `scope=offline_access https://graph.microsoft.com/Calendars.ReadWrite`,
  `code_challenge` S256 ("recommended for all application types, both public and confidential").
- Token: `POST https://login.microsoftonline.com/common/oauth2/v2.0/token` with
  `client_secret` ("required for confidential web apps") and `code_verifier`.
- **Refresh tokens rotate**: "Refresh tokens replace themselves with a fresh token upon every
  use" [M4]. The phone must save the new one every time, and only one refresh per source may run
  at once (a single in-flight promise per source plus `navigator.locks` across tabs). Two racing
  refreshes could leave the phone holding a spent token.

**Work tenant (the IT question):**
- By default users may consent to apps for permissions that do not need an admin [M10]. But:
  - "Beginning November 2020, if risk-based step-up consent is enabled, users can't consent to
    most newly registered multitenant apps that aren't publisher verified" [M11]; step-up is on by
    default, and Microsoft's recommended setting allows user consent only for verified publishers.
  - Publisher verification needs a Microsoft AI Cloud Partner Program account, an app registered
    from a work or school tenant (not a personal Microsoft account) and a verified custom domain
    [M11]. Not realistic for one person; **inference**.
  - So for a work account, Connect will almost certainly show "admin approval needed" (or error
    AADSTS90094). The fix is IT: an admin can "grant consent for the application on behalf of
    all users in the organization", or approve a request through the admin consent workflow [M12].
- **Default: work starts as Show only, or off.** The IT question for the owner to ask is in
  section 5, step W1. If IT approves the app, Connect works with no code change.

### 2.5 Where tokens live, sign-out and revocation
- Tokens go in their own IndexedDB database `zimpost-secrets` (store `accounts`), **never** in
  `pieces`, layout, config, `localStorage` or the release cache.
  - Each record: `{ source, provider, refreshEnc, accessEnc, accessExpires, iv }`. No email or
    name is stored; Settings shows "Connected".
  - Encrypted with an AES-GCM key created with `extractable: false` and kept in the same
    database. Honest limit: this stops a copied backup or export from containing usable tokens;
    it does not stop malicious script running in the page, which can use the key [B2]. The real
    guards against that are no third-party script, a strict content security policy and short
    access tokens.
  - Excluded from every export and from sync. 13b adds a test that the export output has no
    `refresh`, `access_token` or link field.
- **Sign out** (Settings > Calendars > source > Sign out), in this order:
  1. Google: `POST /api/oauth { op: "revoke", provider: "google", token }`; the Function calls
     Google's revoke endpoint with the token in the form body.
  2. Microsoft: there is no v2 revoke endpoint (the OpenID configuration lists none) [M13].
     Zimpost deletes its tokens and then shows a "Remove Zimpost's access" button that opens
     Microsoft's own page: `https://myapps.microsoft.com` for work [M14]; for personal accounts
     the Microsoft account privacy page (exact link **unverified**; 13c records it). We do not
     call `revokeSignInSessions`: it is not supported for personal accounts and it ends every
     session the user has, not only Zimpost's [M13].
  3. Delete the account record, the pending record and that source's cached events.
  4. Settings shows "Not connected" with Connect and Show only buttons.
- If revoke fails (offline), the local delete still happens and the card says "Signed out on
  this phone. To be sure, remove Zimpost in your Google account" with the link
  `https://myaccount.google.com/connections`.

### 2.6 iOS risk (first proof item of slice 13b)
From a Home Screen app, the sign-in page is outside the app's scope. Where iOS sends the
redirect back is **unverified**: if it lands in Safari rather than the installed app, the pending
`state` and `code_verifier` may be missing (WebKit says Home Screen apps are "not part of Safari"
and keep their own storage counters [S1]), or the tokens may be saved in Safari instead of the app.
- 13b starts with a spike on the owner's iPhone, from the Home Screen app: does the callback
  open inside the app, and does it find the pending record?
- If it lands in Safari: the callback page shows "Open Zimpost from your Home Screen and tap
  Connect again", and Show only stays available. A fix (for example a popup window with
  `postMessage`) is designed only after the spike shows what iOS does.
- Spike result (2026-12-04): **passed**. PR 1 shipped Settings > Calendars > "Test Google
  sign-in" and the callback page `site/oauth/`, which throws the code away. On the owner's
  iPhone, from the Home Screen app, the page reported "Inside the Zimpost app: Yes", "Started on
  this phone: Yes" and "Google answered: Yes". iOS returns the redirect into the installed app,
  and the pending `state` and `code_verifier` are found there. No popup workaround is needed;
  PR 2 goes ahead. The "Open Zimpost from your Home Screen" message stays as a guard.
- Related fact: Safari deletes script-writable storage, IndexedDB included, after seven days of
  Safari use without visiting the site; Home Screen apps have their own counter and WebKit does
  "not expect" their data to be deleted [S1]. Another reason to connect from the Home Screen app.
  Zimpost should call `navigator.storage.persist()`, which WebKit grants more readily to Home
  Screen apps [S2].

## 3. Show only: the secret ICS link

- Owner pastes the link in Settings > Calendars > source > Show only. Stored in
  `zimpost-secrets` like tokens (encrypted, never in a piece, never exported).
- Phone: `POST /api/calendar { source, mode: "show", link, from, to }` with `X-App-Key`.
  The link is in the body, never in a URL: Pages real-time logs show `request.url` [C2], and
  Workers Logs store invocation URLs when observability is on [C3].
- `functions/api/calendar.js` for Show only:
  1. Guard first (`functions/_lib/guard.js`): POST only, `X-App-Key` equals `env.APP_KEY`, JSON
     body under 8 KB, else 401 or 400 with no detail.
  2. Parse the link with `new URL()`. Allow only `https:` and the hosts
     `calendar.google.com`, `outlook.office365.com`, `outlook.live.com`. Anything else: 400.
     (Link shapes, never real values: `https://calendar.google.com/calendar/ical/<id>/<secret part>/basic.ics`,
     `https://outlook.office365.com/owa/calendar/<id>/<id>/calendar.ics`.) Slice 13 confirms the
     host list against the owner's links by having the phone report only the host.
  3. `fetch(link, { redirect: "manual" })`. On a 3xx, check the `Location` host against the same
     list, follow at most 2 hops. Timeout 10 s (AbortController). Stop reading after 2 MB.
  4. No edge cache (`cache: "no-store"`; no `caches.default`). A private calendar is not a
     public feed, and a cache keyed by URL would hold the link. The phone caches the parsed result.
  5. Parse ICS: unfold lines, `VEVENT` with `DTSTART`/`DTEND` (all-day `VALUE=DATE`, UTC `Z`,
     `TZID` with the `VTIMEZONE` or IANA name), `RRULE` (DAILY, WEEKLY with BYDAY, MONTHLY,
     YEARLY, COUNT, UNTIL, INTERVAL), `EXDATE`, `RECURRENCE-ID` overrides, `STATUS:CANCELLED`.
     Expand only inside `from` to `to` (at most 62 days), at most 500 events. Return
     `{ id, start, end, allDay, title, place, source }`; drop descriptions, attendees and
     organizer emails (not needed, and they are other people's data).
  6. Errors return a short code (`bad_link`, `not_allowed`, `fetch_failed`, `too_big`,
     `parse_failed`), never the link or the upstream body.
  7. No `console.log` of the body, the link, the token or the upstream response anywhere in
     `functions/`. A guard in `scripts/check.py` fails on `console.` in `functions/` except a
     marked allowlist.
- The card states the lag for Show only sources: "Shared links can be a few hours behind."
- Sharing a calendar later shares events, never the link (decision 5).

## 4. Threats and guards
| Threat | Guard |
|---|---|
| Token or link in a URL (history, Referer, logs) | Tokens and links travel only in POST bodies and the `Authorization` header to the provider. The only secret-ish value in a URL is the one-time auth code on `/oauth/`, removed with `history.replaceState`, page has no third-party resources and `Referrer-Policy: no-referrer`. |
| Token or link in a log | No logging of bodies or upstream responses in `functions/`; `check.py` guard on `console.` in `functions/`; errors return codes only. |
| Token or link in a commit or chat | `check.py` secrets patterns (already match Google private and Outlook published links); add Google (`ya29.`, `1//`) and Microsoft (`EwB`, `M.C`) token prefixes as patterns, **unverified prefixes**, tested in 13b with a fake value. Owner pastes values only into Cloudflare and the phone; Claude never asks for them. |
| Open proxy (decision 6) | Guard: POST only, `X-App-Key` against `env.APP_KEY`; host allowlist for ICS (3 hosts) and for API calls (`www.googleapis.com`, `graph.microsoft.com`, the two token endpoints and Google's revoke endpoint); redirect hosts re-checked; size and time caps. |
| Stolen auth code | PKCE verifier on the phone, client secret in Cloudflare, `state` check, exact redirect URI. |
| Login CSRF or a swapped account | `state` random per attempt, single use, deleted after use or after 10 minutes. |
| Malicious script in the page reads tokens | No third-party script (vendored only), content security policy `script-src 'self'`; access tokens short; non-extractable key only protects copies [B2]. Accepted residual risk, stated. |
| Refresh token reuse after theft (Microsoft rotates) | Rotation on every use [M4]; the phone always keeps the newest. Google does not rotate; revoke on sign-out. |
| Racing refresh signs the user out | One refresh per source at a time (promise plus `navigator.locks`). |
| Secrets leak through export or future sync | Separate `zimpost-secrets` database; export and sync read `pieces` only; 13b export test. |
| Phone lost | The owner removes access at Google (`myaccount.google.com/connections`) and Microsoft pages, and can rotate the client secrets and `APP_KEY` in Cloudflare. Listed in Settings > Calendars > "Lost your phone?". |
| `APP_KEY` copied from the phone | It only lets someone use our Function, which already needs their own token or link to return anything. Rotate in Cloudflare and retype on the phone. |
| Client secret expiry (Microsoft, 12 months) | Owner calendar reminder (step M6); on `invalid_client` the card says "Outlook needs a new app secret" with a pointer to the setup list. |

## 5. Owner setup list (one step per message)

Rules for the session that runs these: send one step, wait for "done", check what can be checked
without seeing a secret (for example `wrangler pages secret list` shows names only, or the
Settings screen says "Connected"), then send the next. Claude never sees, asks for or repeats a
secret, link, code or key. Screen labels can drift; if a screen differs, the session rewrites the
step from the live page before sending it.

### Slice 13 (Show only and the app key)
**K1. App key in Cloudflare.** Make a long random password in your password manager (32 characters).
Link: `https://dash.cloudflare.com/` > Workers & Pages > zimpost > Settings > Variables and Secrets > Add.
| Field | What goes in |
|---|---|
| Type | Secret |
| Variable name | `APP_KEY` |
| Value | the password from your password manager |
| Environment | Production |
Then Save. Cloudflare will not show the value again [C1]. The next deploy picks it up.

**K2. Same key on the phone.** Open Zimpost from the Home Screen > Settings > App key. Paste the same
password. Tap Save.

**S1. Gmail link (Show only).** Link: `https://calendar.google.com/calendar/r/settings`
| Where | What to do |
|---|---|
| Left list, "Settings for my calendars" | tap your calendar |
| "Integrate calendar" | find "Secret address in iCal format" and copy it |
| Zimpost > Settings > Calendars > Gmail | tap "Show only", paste, Save |
Do not paste it anywhere else, not even to Claude.

**S2. Outlook personal link (Show only).** Link: `https://outlook.live.com/calendar/0/options/calendar/SharedCalendars`
| Field | What goes in |
|---|---|
| Publish a calendar: calendar | Calendar |
| Permission | Can view all details |
| Button | Publish, then copy the ICS link |
| Zimpost > Settings > Calendars > Outlook | tap "Show only", paste, Save |

**W1. Ask IT (send this message yourself).** Suggested words:
"I use a personal calendar app called Zimpost. May I (a) publish my work calendar as an ICS link,
full details or busy only, or (b) have an admin approve the Zimpost app for Calendars.ReadWrite?
Or neither?" Then tell Claude only the answer: full, busy only, admin approved, or not allowed.

**W2. Outlook work link (only if IT said full or busy only).** Link:
`https://outlook.office.com/calendar/options/calendar/SharedCalendars`
| Field | What goes in |
|---|---|
| Publish a calendar: calendar | Calendar |
| Permission | "Can view all details" if IT said full; "Can view when I'm busy" if busy only |
| Button | Publish, then copy the ICS link |
| Zimpost > Settings > Calendars > Outlook work | tap "Show only", paste, Save |

### Slice 13b (Gmail Connect)
**G1. Make the Google project in Personal mode.** Sign in to Chrome with the Gmail account whose
calendar you want. Link: `https://console.cloud.google.com/auth/overview/personal` [G1].
| Field | What goes in |
|---|---|
| Select project | Create a new project (Google names it `personal-mode-app`) |
| Application type | Web application |
| Name | Zimpost |
| Authorized JavaScript origins | not needed (the sign-in runs through the server) |
| Authorized redirect URIs | `https://zimpost.com/oauth/` (exactly, with the slash) |
| Use this client for an AI-powered agent | leave unticked |
| I agree to the Google API Services: User Data Policy | tick |
Then Create. Google may show the Client secret only on the screen after Create: save the Client
ID and Client secret in your password manager before closing it. (Corrected 2026-12-04: the real
page has no App name or Support email field.)
If the page refuses a plain Gmail account, stop and tell Claude "Personal not allowed"; the
fallback is an External project in production (2.3).

**G2. Turn on the Calendar API.** Link: `https://console.cloud.google.com/apis/library/calendar-json.googleapis.com`
| Field | What goes in |
|---|---|
| Project (top bar) | the Zimpost project from G1 |
| Button | Enable |

**G3. Add the two calendar permissions.** Link: `https://console.cloud.google.com/auth/scopes`
| Field | What goes in |
|---|---|
| Add or remove scopes, filter | `calendar.events`, tick it |
| Filter again | `calendar.calendarlist.readonly`, tick it |
| Button | Update, then Save |

**G4. Put the client in Cloudflare.** Open `https://console.cloud.google.com/auth/clients`, open the
Zimpost client. In a second tab: `https://dash.cloudflare.com/` > Workers & Pages > zimpost >
Settings > Variables and Secrets > Add, twice:
| Type | Variable name | Value (copy from the Google tab) |
|---|---|---|
| Text | `GOOGLE_CLIENT_ID` | Client ID |
| Secret | `GOOGLE_CLIENT_SECRET` | Client secret |
Environment: Production. Save. The Client ID must be an exact copy: it ends with
`.apps.googleusercontent.com`, with no space and no quote marks. A wrong copy shows Google's
"Access blocked" page with Error 401 at the spike (seen 2026-12-04).
Cloudflare uses a new or changed variable only after a new deploy: Deployments > top Production
row > three dots > Retry deployment, then wait for Success. Do this after every change here.
Check (yes or no, no values shown): open Zimpost > Settings > Calendars. If "Test Google sign-in"
is there, the setup is ready. If not, one of the two names is missing or misspelt. The check asks
the server only whether both names are set, and needs the app key on this phone.

**G5. Connect on the phone.** Zimpost from the Home Screen > Settings > Calendars > Connect Google.
Sign in, allow. You should land back in Zimpost with "Google: connected" and your Google calendars
listed, each with its own name and colour.

**F1. A family member shares a calendar with you (done by them, once).** On their computer, signed
in to their own Google account. Link: `https://calendar.google.com/calendar/r/settings`
| Where | What to do |
|---|---|
| Left list, "Settings for my calendars" | click the calendar to share |
| "Share with specific people or groups" | Add people and groups |
| Email | your Gmail address |
| Permissions | "See all event details" (read only) or "Make changes to events" (lets Zimpost add to it) |
| Button | Send |
Then you open the email from Google and accept. In Zimpost: Settings > Calendars > "Reload from
Google". The calendar appears with its own name and colour; rename, recolour or switch it off there.

### Slice 13c (Outlook Connect)
**M1. Get a Microsoft Entra tenant.** Link: `https://entra.microsoft.com/` signed in with your
personal Microsoft account. If it says you have no tenant, it offers to create one, which may
ask you to make a free Azure account (it may ask for a card to check who you are). Stop and tell
Claude what it asks for before you agree to anything that costs money.

**M2. Register the app.** Link: `https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade` > New registration.
| Field | What goes in |
|---|---|
| Name | Zimpost |
| Supported account types | Any Entra ID Tenant + Personal Microsoft accounts |
| Redirect URI: platform | Web |
| Redirect URI: value | `https://zimpost.com/oauth/` |
Register.

**M3. Permissions.** In the Zimpost app > API permissions.
| Action | What |
|---|---|
| Add a permission > Microsoft Graph > Delegated | tick `Calendars.ReadWrite` and `offline_access` |
| `User.Read` row | Remove permission |

**M4. Make the app secret.** In the Zimpost app > Certificates & secrets > New client secret.
| Field | What goes in |
|---|---|
| Description | zimpost-pages |
| Expires | 12 months |
Add. Keep this tab open: the Value is shown only once [M8]. Go straight to M5.

**M5. Put it in Cloudflare.** `https://dash.cloudflare.com/` > Workers & Pages > zimpost > Settings >
Variables and Secrets > Add, twice:
| Type | Variable name | Value |
|---|---|---|
| Text | `MS_CLIENT_ID` | Overview page: Application (client) ID |
| Secret | `MS_CLIENT_SECRET` | the secret Value from M4 |
Environment: Production. Save, then close the Microsoft tab.

**M6. Reminder.** Add an event to your own calendar 11 months from today: "Renew Zimpost Outlook
secret (steps M4 and M5)".

**M7. Connect on the phone.** Zimpost > Settings > Calendars > Outlook > Connect. Sign in, allow.
For the work account, only after IT approved the app (W1); otherwise keep Show only.

## 6. Proposed done criteria

### Slice 13: merged calendar card (Sonnet), reaches M1
Pulls forward from slice 9 what it needs: `functions/_lib/guard.js`, `js/lib/api.js` (real
`ctx.api()`), `site/_routes.json`, and owner steps K1 and K2.
- Files: `js/widgets/calendar.js` (port of the views, form and reminders), `js/lib/calendar-sources.js`
  (core capability, Show only part), `js/screens/settings.js` (Calendars section),
  `functions/_lib/guard.js`, `functions/api/calendar.js` (Show only), `js/lib/api.js`, `check.py`
  (`console.` guard).
- Done:
  1. Own events: add, edit and delete persist in the `log` piece across reload and a simulated
     deploy; reminders show in "Coming up".
  2. Show only for Gmail and Outlook personal (and work if IT allowed) shows today and the next days
     with a colour per source, matching the Google and Outlook apps for today (allowing for the lag).
  3. One source failing (bad link) leaves the others with a small notice.
  4. `curl` to `/api/calendar` without the key returns 401; with a non-allowed host returns 400.
  5. No link in any URL, log, commit or chat: Pages preview tail during a fetch shows only
     `POST /api/calendar`; `check.py` green.
  6. Proof at 375 px and desktop on the real screen, then on the owner's iPhone with weather and
     calendar on Today.

### Slice 13b: Gmail Connect (Sonnet; Opus reviews token handling)
- Files: `site/oauth/index.html` and its script, `js/lib/secrets.js` (zimpost-secrets, encryption),
  `functions/api/oauth.js`, Google read and add in `functions/api/calendar.js`, `_headers` for `/oauth/*`.
- Done:
  1. **First**, the iOS spike (2.6) on the owner's iPhone from the Home Screen; result written
     in this file. Done 2026-12-04: passed.
  2. Google accepts PKCE for the Web client, or the fallback is recorded (2.3). The authorize
     step accepted it on 2026-12-04; the token exchange in PR 2 gives the final answer.
  3. Connect from the iPhone Home Screen app; an event added in Zimpost with "Save to: Gmail"
     appears in the Google Calendar app.
  4. After 8 days the connection still works without signing in again (proves no Testing expiry).
     Pending check: due 8 days after the owner first connects on the phone (PR 2); the date is
     written here when the owner connects.
  5. Sign out revokes at Google (the app disappears from `myaccount.google.com/connections`) and
     the `zimpost-secrets` record is gone.
  6. No token in any URL, log, commit or chat: tail log shows only `POST /api/oauth` and
     `POST /api/calendar`; export output has no token field; `check.py` token patterns tested with
     a fake value.
  7. A refused sign-in (Cancel on Google's screen) returns to Settings and offers Show only.
  8. Calendar list (owner decision, 2026-12-03): a calendar shared to the owner's Google (F1)
     shows with its own name and colour, and can be renamed, recoloured and switched off; a Show
     only calendar can be added and removed; links saved in slice 13 survive the update.
  9. "Save to" lists only writable Google calendars (`accessRole` owner or writer), by name and colour.
- Order: PR 1 ships the calendar list and the spike (callback page, Connect start, a yes or no
  setup check); the owner does G1 to G4, merges, and runs the spike on the iPhone. PR 2 ships the
  exchange, tokens, Google read and add, and Sign out, after the spike result is written in 2.6.

### Slice 13c: Outlook Connect (Sonnet; Opus reviews token handling)
- Files: Microsoft parts of `functions/api/oauth.js` and `functions/api/calendar.js`, Settings.
- Done:
  1. Personal account: an event added with "Save to: Outlook" appears in the Outlook app.
  2. Refresh rotation: after two refreshes the phone holds the newest refresh token and the
     connection still works; two refreshes started at once leave it working.
  3. Work account: either Connect works (IT approved) or the refusal ("admin approval needed")
     shows "Ask IT, or use Show only" and Show only works.
  4. Sign out deletes the tokens and opens Microsoft's remove-access page; the exact personal
     account link is recorded here.
  5. Same no-token checks as 13b.

## 7. Defaults the owner can change
| Default | Why | Change if |
|---|---|---|
| Google Personal mode | No warning screen, no 7-day expiry, no review | Someone else in the house wants Gmail Connect with the same app |
| `calendar.events` (all calendars) | Matches the Google app | Owner wants own calendars only (`calendar.events.owned`) |
| Work calendar Show only or off | Unverified apps need IT approval | IT approves the app |
| Reads through our Function | One path, simpler guards | A reason appears to keep access tokens off our server |

## 8. Open items
- IT answer (W1). Decision 10's rule still holds: full, busy only ("Busy (work)") or personal only.
- iOS redirect behaviour from the Home Screen (2.6): resolved 2026-12-04, it returns into the app.
- Google Personal mode with a plain Gmail account (G1): resolved 2026-12-04, it works.
- Google PKCE for Web clients (2.3): the authorize step accepts it; the token exchange is checked
  in PR 2.
- Microsoft: tenant cost (M1), personal account remove-access link (2.5).
- Legal or consent questions: the internal legal contact.

## 9. Sources (checked 2026-12-03)
Google
- [G1] Manage app audience, user type Personal, publishing status: https://support.google.com/cloud/answer/15549945
- [G1a] Refresh token expiration (7 days in Testing, 6 months unused, 100 per client): https://developers.google.com/identity/protocols/oauth2
- [G2] Same page as G1: 100 test users, unverified apps warning, user cap for the project's lifetime.
- [G3] Calendar API scopes: https://developers.google.com/workspace/calendar/api/auth
- [G4] events.list authorization: https://developers.google.com/workspace/calendar/api/v3/reference/events/list
- [G5] events.insert authorization: https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
- [G6] Web server flow (endpoints, access_type, prompt, revoke, redirect URI match): https://developers.google.com/identity/protocols/oauth2/web-server
- [G6b] calendarList.list authorization: https://developers.google.com/workspace/calendar/api/v3/reference/calendarList/list
- [G7] Unverified apps: https://support.google.com/cloud/answer/7454865
- [G8] When verification is not needed: https://support.google.com/cloud/answer/13464323
- [G9] PKCE for installed apps: https://developers.google.com/identity/protocols/oauth2/native-app

Microsoft
- [M1] List events and calendarView permissions: https://learn.microsoft.com/en-us/graph/api/user-list-events and https://learn.microsoft.com/en-us/graph/api/user-list-calendarview
- [M2] Create event permissions: https://learn.microsoft.com/en-us/graph/api/user-post-events ; permissions reference: https://learn.microsoft.com/en-us/graph/permissions-reference
- [M3] offline_access: https://learn.microsoft.com/en-us/entra/identity-platform/scopes-oidc
- [M4] Refresh token lifetime and rotation: https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens
- [M5] Authorization code flow (PKCE, client secret, spa redirect rule): https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
- [M6] Supported account types: https://learn.microsoft.com/en-us/entra/identity-platform/supported-accounts-validation
- [M7] Tenant needed to register apps: https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-create-new-tenant ; https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app
- [M8] Client secret lifetime: https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials
- [M9] Redirect URI rules: https://learn.microsoft.com/en-us/entra/identity-platform/reply-url
- [M10] User consent settings: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent
- [M11] Publisher verification: https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview ; step-up consent: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-risk-based-step-up-consent
- [M12] Admin consent workflow: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-admin-consent-workflow ; https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/user-admin-consent-overview
- [M13] OpenID endpoints and logout: https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc ; revokeSignInSessions: https://learn.microsoft.com/en-us/graph/api/user-revokesigninsessions
- [M14] Consent experience (myapps link): https://learn.microsoft.com/en-us/entra/identity-platform/application-consent-experience

Cloudflare, WebKit, IETF
- [C1] Pages secrets: https://developers.cloudflare.com/pages/functions/bindings/
- [C2] Pages Functions logs: https://developers.cloudflare.com/pages/functions/debugging-and-logging/
- [C3] Workers Logs: https://developers.cloudflare.com/workers/observability/logs/workers-logs/
- [C4] Pages Functions routing (`_routes.json` placement, generated from `functions/`): https://developers.cloudflare.com/pages/functions/routing/
- [S1] WebKit 7-day storage cap and Home Screen apps: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
- [S2] WebKit storage policy (persist, quotas): https://webkit.org/blog/14403/updates-to-storage-policy/
- [B1] OAuth 2.0 Security Best Current Practice (RFC 9700): https://datatracker.ietf.org/doc/html/rfc9700
- [B2] OAuth 2.0 for Browser-Based Applications: https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps
