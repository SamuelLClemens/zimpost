# What leaves the phone (engineering notes, 2026-12-08)

Owner rule of 2026-12-08: the device talks only to our own server. The user-facing wording of a privacy
page (audit P7) is a legal matter for the internal legal contact; this file lists the facts only.
`site/_headers` sets `connect-src 'self'`, and `scripts/check.py` (guards csp and notes) fails on any other host in
it and on a direct `fetch("https://...")`, WebSocket, beacon or EventSource in `site/js`.

## Calls from the device (all to our own origin, POST, app key in a header; weather also without one)
| Route | Body | Our server then asks |
|---|---|---|
| `/api/weather` (ZP-WXPROXY) | `kind` plus a place rounded to 2 decimals (about 1 km); for `geo`, the typed place name. A place is a town you typed, or your own position if you tapped "Add my location" (rounded on the phone first). Today asks for the forecast of up to three more saved places by itself, at most every 15 minutes each | Open-Meteo (forecast, air quality, marine, geocoding). Open-Meteo sees Cloudflare's address, never the phone. The server rounds again, fixes the query itself and returns only the fields the card reads. No key (free tier); a paid key would be a Cloudflare secret. The edge cache keeps answers under a SHA-256 key: a looked-up town name and its position for up to 24 hours, forecasts 15 minutes, air and sea 60 minutes. Without an app key (WX-OPEN, `functions/_lib/open-guard.js`) the same route answers with one model (NOAA GFS), keeps answers 60 minutes in its own cache, and keeps in the D1 database `zimpost-limits` only use counts: one total, and per address a SHA-256 digest of a random daily value and the address, deleted at the next keyless request or keyed cache miss after midnight UTC (D1 Time Travel can keep a recovery history for some days). |
| `/api/places`, `/api/news`, `/api/search` | typed place name, feed ids | GDELT and the catalogue outlets |
| `/api/calendar` | a private calendar link (a secret) | the calendar host |
| `/api/stocks`, `/api/fx`, `/api/holidays`, `/api/daily`, `/api/archive`, `/api/placepic` | tickers, a year, nothing | the named providers |
| `/api/pic` (PHOTOS-1) | the link of a NASA story on screen; never a picture address | NASA (its news feed and picture hosts). NASA sees Cloudflare's address, never the phone. The edge cache keeps the picture, or the refusal, for up to 24 hours under a SHA-256 key; nothing is logged. |
| `/api/sports` (E1) | league numbers (up to 4), nothing personal | TheSportsDB (`www.thesportsdb.com`). The request holds only the numbers of the leagues the card follows; no badges or pictures are passed on; nothing is logged. |
| `/api/oauth` (ZP-T16, found by the ZP-M4 network log) | `op` (`status` or `start`) and `provider` (`google`); nothing personal | no outside company. It returns whether the Google client is set up, and for `start` the public client id, the fixed redirect address and the scopes. The client secret is never returned; nothing is logged. |

## Other contact with an outside company (not a background call; the user acts)
- Links the user taps: outlet articles, Open-Meteo, Hebcal and exchange-rate attributions, ZimplyTax.
- News "Save a copy" opens `https://web.archive.org/save/<article link>` in a new tab (`site/js/widgets/news.js`):
  the Internet Archive sees the user's address and the article link. Listed on the owner desk; not changed here.
- Google sign-in (Settings, Calendars, Connect; the user starts it) is a full-page redirect to `accounts.google.com`
  (`site/js/lib/oauth-start.js`). The address carries the public client id, the fixed redirect address, the scopes, a
  random state and the S256 challenge of a one-time verifier; the verifier stays on the phone (`zimpost-secrets`). It
  carries no app key, no place, no calendar link and no personal value. Google sends the phone back to `/oauth/` with a
  one-time code, which the page removes from the address bar at once and, in this release, drops unused (the exchange is
  a later slice, so no Google token is stored yet).
- Cloudflare Web Analytics is injected on the production host by Cloudflare (blocked by the policy; owner step).

## Static files read by the phone (ZP-N2)
- `/data/maps/index.json` (about 220 KB, 66 KB compressed) and `/data/maps/<iso2>.json` (up to 54 KB each) are plain GET
  requests to our own origin, no key, no body, nothing about the user. The index is read once when the News screen opens;
  a country file is read when the user taps Map on a story. The matching of a story to a place runs on the phone.
  The files are Natural Earth shapes, public domain, converted once by `scripts/build-maps.py`. The service worker does
  not install them with a release (about 2.5 MB); they are fetched when needed.

## Kept in step by a guard (ZP-T16)
`scripts/check_notes.py` (guard `notes` in `scripts/check.py`) fails when a route in `functions/api/` or a `/api/<name>`
call in `site/js`, `site/oauth` or `site/tales` is not named in this file, or when this file names an `/api/<name>` that
no longer exists. The wording of a user-facing privacy page stays with the internal legal contact; none exists yet.

## The backup file (MP-7, 2026-12-30)
Making, checking or restoring a backup calls no server. The file leaves the phone only through the share sheet or a
download that the person starts. It is locked with AES-256-GCM under a key made from the person's code or phrase
(PBKDF2, SHA-256, 600,000 rounds). Without the code a reader still sees the size, the time the file system gives it,
the number of parts (one more than the number of voice recordings), the size of each part (so the size of each voice
note) and that it is a Zimpost backup. Private calendar layers are inside only when the person turns that on while
making the file, and then only under the code the app made; their PIN does not protect the file.
