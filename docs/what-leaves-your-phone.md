# What leaves the phone (engineering notes, 2026-12-08)

Owner rule of 2026-12-08: the device talks only to our own server. The user-facing wording of a privacy
page (audit P7) is a legal matter for Omer Hanegbi or Omri Siri; this file lists the facts only.
`site/_headers` sets `connect-src 'self'`, and `scripts/check.py` (guard csp) fails on any other host in
it and on a direct `fetch("https://...")`, WebSocket, beacon or EventSource in `site/js`.

## Calls from the device (all to our own origin, POST, app key in a header)
| Route | Body | Our server then asks |
|---|---|---|
| `/api/weather` (ZP-WXPROXY) | `kind` plus a place rounded to 2 decimals (about 1 km); for `geo`, the typed place name | Open-Meteo (forecast, air quality, marine, geocoding). Open-Meteo sees Cloudflare's address, never the phone. The server rounds again, fixes the query itself and returns only the fields the card reads. No key (free tier); a paid key would be a Cloudflare secret. |
| `/api/places`, `/api/news`, `/api/search` | typed place name, feed ids | GDELT and the catalogue outlets |
| `/api/calendar` | a private calendar link (a secret) | the calendar host |
| `/api/stocks`, `/api/fx`, `/api/holidays`, `/api/daily`, `/api/archive`, `/api/placepic` | tickers, a year, nothing | the named providers |

## Other contact with an outside company (not a background call; the user acts)
- Links the user taps: outlet articles, Open-Meteo, Hebcal and exchange-rate attributions, ZimplyTax.
- News "Save a copy" opens `https://web.archive.org/save/<article link>` in a new tab (`site/js/widgets/news.js`):
  the Internet Archive sees the user's address and the article link. Listed on the owner desk; not changed here.
- Google sign-in is a full-page redirect to `accounts.google.com` (OAuth, user starts it).
- Cloudflare Web Analytics is injected on the production host by Cloudflare (blocked by the policy; owner step).
