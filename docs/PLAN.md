# My Day: plan

Kickoff: 2026-11-30 (Opus). One of four active projects (with Better Volunteer, Mekong,
Nomadic Almanac). A later idea reuses it: an old tablet on the kitchen wall showing the
dashboard.

## 1. Goal
One beautiful phone screen the owner opens every morning: weather, news for the places
they care about, and today's calendar, with little scrolling. Installed on the iPhone Home
Screen and always up to date. Later it grows into rich news (images, maps, context and
history), stocks, a daily "learn one thing", notes, a kitchen-wall view and boards for
other people.

**Milestone 1** (the brief's done criterion, widened 2026-12-02): weather, news, today's
calendar and stocks on one screen, installed on the owner's iPhone Home Screen from
zimpost.com, updating itself. Reached at the end of slice 3b.

## 2. Interview answers (2026-11-30)
Categories only. The actual places, city, tickers and calendar links are personal and are
typed on the phone in Settings, never stored in this public-safe repo.

| Topic | Answer |
|---|---|
| News places | Home city + country, other places the owner cares about, world headlines; mix left to Claude. |
| News style | More images and maps; context and history where needed; news about places that are not often covered. |
| Context source | Both: free Wikipedia background and free AI notes. |
| Calendar | Google Calendar (personal) and Outlook (work). |
| Phone | iPhone. |
| Look and feel | Sleek, beautiful, fun to look at, not much scrolling. |
| Stocks | A few companies the owner picks plus big market numbers (S&P 500, Nasdaq). |
| Teachings | "Learn one thing": a small lesson or fact each day. |
| Cloudflare | Owner has an account. |
| Weather place | Defaulted (not asked): a city the owner types. No phone location. |

## 3. Out of scope for v1 (Milestone 1)
Teachings, notes, maps, AI notes, tablet layout, other people's boards,
sharing, push notifications, accounts or logins for other people, analytics of any kind.

## 4. Decisions (with reasons)
1. **Static plain-JS PWA, no build step** (kickoff default). Nothing to compile; any session
   can read any file. No Node on the owner's Mac.
2. **Cloudflare Pages + Pages Functions** instead of GitHub Pages. The owner has Cloudflare;
   Pages deploys from GitHub on push with no local tooling; the repo can stay private;
   `functions/api/*` runs on the same origin, so no CORS proxy domain; secrets live in
   Pages settings; Workers AI is available as a binding (free AI, no key in code).
   The Pages output directory is `site/`, so `CLAUDE.md`, `docs/` and `scripts/` are never
   published; `functions/` stays at the repo root, where Pages expects it.
3. **Brief's slice 1 split into slices 1-3.** Weather + install + self-update, then news,
   then calendar. Each is one session. The first slice needs no server code or key.
4. **Personal values on the device only.** A typed city, places, tickers and the calendar
   link live in `localStorage` via `js/lib/store.js`. They reach `/api/*` in POST bodies,
   never query strings (query strings end up in logs).
5. **The calendar link is a password.** Google's "secret address in iCal format" gives full
   read access to the calendar. The owner pastes it into the app's Settings on the phone;
   it is never pasted into chat, committed, or logged. The function fetches it server-side.
6. **`/api/*` is not an open proxy.** Host allowlist; an `X-App-Key` header checked against
   the `APP_KEY` Pages secret (the owner types the key once in Settings on the phone);
   request bodies are never logged; public feeds are edge-cached.
7. **Update delivery for iOS.** No install prompt exists on iPhone; the owner adds the app
   with Share, then Add to Home Screen. Updates: on `visibilitychange` to visible, call
   `registration.update()` and fetch `asset-manifest.json` with `cache: "no-store"`. A new
   service worker takes over on the next safe moment (no unsaved input); otherwise an
   "Update ready" chip appears. A version line is always visible.
8. **Fixed start address.** `start_url` is `./` on the Pages production address. Any future
   move gets a redirect from the old address, recorded here. Pages deploys `main` to the
   production address and `feat/*` branches to preview addresses only, so the Home Screen
   app is installed from production, and shipping to the phone needs a merge to `main`
   that the owner approves.
9. **Weather from a typed city**, geocoded by Open-Meteo. Phone location would be new data
   collection and needs the owner's decision first.
10. **Work and personal calendars as one list, in slice 3** (owner, 2026-12-01). The app
    reads the Google and Outlook links and merges today's events, with a colour mark per
    source. Precondition: the owner confirms with their work IT team that publishing the
    work calendar is allowed. If only busy times are allowed, Outlook publishes
    availability only and the app shows "Busy (work)". If it is not allowed, slice 3 ships
    Google only and the work calendar waits.
11. **One-screen layout.** Weather strip at the top, today's events as a compact list, news
    as swipeable image cards (horizontal), so the main screen fits a 375x812 iPhone
    without vertical scrolling for the first view.
12. **Guards from the first commit** (see `scripts/check.py`): parse, size, bytes, a
    manifest check that compares the full rebuilt map (new, changed and deleted files), and
    a secrets check (organisation security rule: no keys or private links committed).
13. **zimpost.com is the production address** (owner, 2026-12-02). The owner owns the
    domain and it is already on Cloudflare, so Pages adds it as a custom domain with DNS
    created automatically. It is attached in slice 1, before any install, so the Home
    Screen app is installed from `https://zimpost.com/` and `start_url` never needs a
    redirect from a `pages.dev` address. `feat/*` previews stay on `pages.dev`.
14. **The BetterVolunteer test site does not live on zimpost.com** (owner, 2026-12-02).
    BV is a Django app on Cloud Run (`BetterVolunteer/CLAUDE.md`), so Pages cannot serve
    it. A `zimpost.com/bv` path would need a Worker proxy plus Django path-prefix changes,
    and this app's service worker (scope `/`) would also claim that path. Chosen:
    `test.bettervolunteer.org`, a subdomain in BV's own Cloudflare zone, mapped to a
    Cloud Run service. The work belongs to the BetterVolunteer project (`docs/OPS.md`,
    `docs/GO-LIVE.md`), not to My Day. Nothing in this repo changes for it.
15. **Stocks move into Milestone 1** (owner, 2026-12-02), as slice 3b.

## 5. Sources
Verify terms, limits and response shape at the start of the slice that uses each one.

| Source | Use | Link | Key | Notes |
|---|---|---|---|---|
| Open-Meteo forecast | Weather | https://open-meteo.com/en/docs | None | CORS open; attribution (CC BY 4.0); refresh every 30 min. |
| Open-Meteo geocoding | City to lat/lon | https://open-meteo.com/en/docs/geocoding-api | None | Run once when the city is set. |
| Google News RSS | Home, country, world headlines | https://news.google.com/rss | None | No CORS: fetched by `/api/news`. Few images. |
| GDELT DOC 2.0 API | Under-covered places, images | https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/ | None | Article lists with a social image; updates every 15 min. Via `/api/news`. |
| Wikipedia REST summary | Place and topic background | https://en.wikipedia.org/api/rest_v1/ | None | CC BY-SA: keep attribution and link. |
| Wikimedia featured feed | "Learn one thing" | https://api.wikimedia.org/wiki/Feed_API | None | Featured article, "on this day". Public-domain or CC text only (no copyrighted quotes). |
| Workers AI | "Why this matters" notes | https://developers.cloudflare.com/workers-ai/ | Binding | Free daily allocation; check the current limit at slice 5. Cache every note. |
| Google Calendar secret iCal | Today's events | https://support.google.com/calendar/answer/37648 | The link itself | Treat as a secret (decision 5). Via `/api/calendar`. |
| Outlook published ICS | Work events | https://support.microsoft.com/office/publish-your-calendar-in-outlook-on-the-web | The link itself | Slice 3, after the employer policy check. Treat as a secret. |
| OpenStreetMap tiles + Leaflet | News maps | https://operations.osmfoundation.org/policies/tiles/ | None | Leaflet vendored in `js/vendor/`; attribution; light personal use only. |
| Stock quotes | Picks + indexes | Decide at slice 6 (Finnhub free tier or Stooq CSV) | Maybe | A key, if any, is a Pages secret. |

## 6. Design tokens (decided now; `css/tokens.css` in slice 1)
Sleek and fun: deep calm base, one bright accent per section, big numbers, soft depth.
Follows the phone's light or dark mode.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F6F4EF` | `#0F1420` |
| `--surface` | `#FFFFFF` | `#1A2133` |
| `--text` | `#1B1F2A` | `#EEF1F7` |
| `--muted` | `#5D6475` | `#9AA3B8` |
| `--accent-weather` | `#F2A93B` | `#FFC15E` |
| `--accent-calendar` | `#2E9E6B` | `#4CD39A` |
| `--accent-news` | `#3B6FE0` | `#7AA2FF` |

- Type: system stack (`-apple-system, system-ui, sans-serif`). Scale 13 / 15 / 17 / 22 / 34 / 56 px
  (56 for the temperature).
- Spacing 4 / 8 / 12 / 16 / 24 / 32 px. Radius 12 px cards, 20 px hero. Side gutter 16 px.
- Motion: gentle (150-250 ms), off when `prefers-reduced-motion`.
- Weather icons: inline SVG drawn in the repo (no icon CDN).

## 7. Accounts and owner steps
- GitHub: create a **private** repo `myday` and push `main` (slice 1; Claude asks first).
- Cloudflare Pages: connect the repo; production branch `main`; build command none; output
  directory `site` (slice 1, owner clicks, one step per message).
- Custom domain: in the Pages project, Custom domains, add `zimpost.com` (slice 1, before
  installing on the phone). The domain is already in the owner's Cloudflare account, so
  DNS is created automatically. Optional: `www.zimpost.com` redirecting to the apex.
- Merges to `main` that ship to the phone: owner approves each one (slice 1 has two).
- `APP_KEY` Pages secret and the same key in phone Settings (slice 2, owner types it).
- Google Calendar secret iCal link pasted into phone Settings (slice 3, owner only).
- Before slice 3: ask the work IT team whether publishing the work calendar is allowed
  (full details, busy times only, or not at all).
- Outlook published calendar link pasted into phone Settings (slice 3, owner only, if
  allowed).
- Workers AI binding `AI` on the Pages project (slice 5, owner clicks).

## 8. Slice roadmap
Each slice: one session on a `feat/<n>-<name>` branch, guards green, done criterion shown on
the real screen (375px headless Chrome screenshot, plus the iPhone where stated), then
`/handoff`. File paths for the phone app are inside `site/`; `functions/` is at the root.

### Slice 1: installable shell, weather, self-update
- Goal: the app installs on the iPhone Home Screen, shows today's weather for a typed city,
  and picks up a new deploy on its own.
- Files: `index.html`, `manifest.webmanifest`, `icons/`, `sw.js`, `js/app.js`,
  `js/screens/today.js`, `js/screens/settings.js`, `js/lib/store.js`, `js/lib/update.js`,
  `css/tokens.css`, `css/app.css`, `asset-manifest.json` (all in `site/`).
- Read also: section 6 (tokens) and decisions 4, 7 and 8 (store, update delivery, start
  address and production deploys).
- Owner steps: private GitHub repo, Cloudflare Pages connection (section 7); approve the
  merge that ships the shell to `main`; approve a second small merge that proves the app
  updates itself.
- Done: installed from the production address, the iPhone Home Screen app shows weather for
  the owner's city and a version line; after the second merge deploys, returning to the
  app shows the new version without reinstalling. Production address is `https://zimpost.com/` (decision 13), confirmed in section 9.
- Verify: guards; headless Chrome at 375px and desktop on the preview address; owner's phone
  shows version A, second merge deploys, owner reopens the app, version line shows B.

### Slice 2: news for chosen places
- Goal: swipeable news cards for home city, country, other places and world.
- Files: `functions/api/news.js`, `functions/_lib/guard.js` (allowlist, app key),
  `js/screens/today.js` (news section), `js/lib/api.js`, Settings for places and app key.
- Owner step: set `APP_KEY` secret and type it in Settings.
- Done: real headlines for each chosen place on the phone; a request without the key gets
  401; no personal value appears in any URL.
- Verify: guards; Pages preview deploy; curl without key returns 401; screenshot at 375px.

### Slice 3: today's calendar, work and personal as one list
- Goal: today's Google (personal) and Outlook (work) events merged into one list on the
  main screen, sorted by time, with a colour mark per source (decision 10).
- Read also: decisions 5, 6 and 10.
- Precondition: the owner's answer from the work IT team. "Busy times only" shows
  "Busy (work)" blocks; "not allowed" ships Google only.
- Files: `functions/api/calendar.js` (fetch each link from the POST body, parse ICS
  including all-day and recurring events and time zones, return today's events tagged by
  source), `js/screens/today.js` (calendar section), Settings fields for both links.
- Done: the main screen on the iPhone shows weather, news and today's events from both
  calendars in one view; one calendar failing still shows the other with a small notice;
  Milestone 1 now ends at slice 3b.
- Verify: guards; compare the app's list with the Google Calendar and Outlook apps for
  today; screenshot at 375px; no calendar link appears in any URL or log.

### Slice 3b: stocks (Milestone 1)
- Goal: the owner's picks and the big market numbers (S&P 500, Nasdaq) as a compact strip
  on the main screen. This is the former slice 6, pulled forward (decision 15).
- Files: `functions/api/stocks.js`, `js/screens/today.js` (strip), Settings for tickers.
- Read also: section 5 (stock quotes row), decisions 4 and 6.
- First step of the session: choose the source (Finnhub free tier or Stooq CSV), check its
  terms, delay and limits, and record the choice in section 5. Any key is a Pages secret.
- Done: the iPhone Home Screen app shows weather, news, today's events and stocks in one
  view; prices carry the day's change and say when they were last updated and whether
  delayed; tickers are typed on the phone and appear in no URL, log or commit; Milestone 1
  reached.
- Verify: guards; compare prices with the source site; screenshot at 375px.

### Slice 4: rich news (images, maps, under-covered places)
- Goal: image on each card where available; a small map for the story's place; a feed of
  places that are rarely covered (GDELT).
- Files: `functions/api/news.js` (GDELT), `js/vendor/leaflet/`, `js/lib/map.js`,
  `js/screens/story.js`.
- Done: cards show images; tapping a card opens a story view with a map; broken images or
  tiles fall back cleanly.

### Slice 5: context and history
- Goal: Wikipedia background for the story's place or topic, plus a short AI "why this
  matters" note from Workers AI, both cached.
- Files: `functions/api/context.js`, `js/screens/story.js`.
- Owner step: add the `AI` binding.
- Done: a story shows a Wikipedia summary with attribution and a labelled AI note; a
  repeat view is served from cache.

### Slice 6: (moved)
- Stocks moved to slice 3b on 2026-12-02. Number 6 is kept unchanged.

### Slice 7: learn one thing (teachings)
- Goal: one small lesson or fact a day from the Wikimedia feed, with attribution.
- Files: `js/screens/learn.js`, `js/screens/today.js` (teaser card).
- Done: a new item each day; tapping opens the full item.

### Slice 8: notes
- Goal: quick notes on the device, never lost by an update.
- Files: `js/screens/notes.js`, `js/lib/store.js` (schema v2 migration). Notes stay on the
  device; syncing them anywhere is a data decision for the owner.
- Done: notes survive an update and a reload; no automatic reload while a note is unsaved.

### Slice 9: (moved)
- The work calendar moved into slice 3 on 2026-12-01. Numbers 10-12 are kept unchanged.

### Slice 10: kitchen-wall tablet view
- Goal: a landscape layout that scales past phone width, readable from across the room,
  with a keep-awake-friendly dark mode.

### Slice 11: boards for other people
- Precondition: owner's data decision (who, what is stored, where). Planning session first.

### Slice 12: sharing chosen parts
- Precondition: owner's data decision (what is shared, with whom, how it is revoked).
  Planning session first.

## 9. Start addresses (for redirects)
- Planned production address: `https://zimpost.com/` (decision 13). Confirm it here in slice 1.
- `*.pages.dev` addresses are previews only and never installed on the Home Screen.
