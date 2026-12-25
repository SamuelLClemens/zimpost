# Zimpost competitor research (2026-12-02)

Source: three search-based sweeps. Items marked ESTIMATED come from memory or thin sources (fewer
than 3 sources); spot-check before relying on them. The per-fact source register, with links and
spot-check results for every shipped fact, is `docs/sources-register.md`. No legal advice: contract or legal questions go to the
owner's named internal contacts.

## Lessons from dashboards and briefing products
- Owners abandon products: iGoogle (closed 2013), Artifact (closed 2024), Netvibes consumer
  (reported 2025, ESTIMATED). Zimpost answer: open data, export, no platform dependence.
- Paywalling basics drives churn (Momentum, Widgetsmith). Zimpost: no paywall, no ads.
- Updates that reset layouts anger users (Widgetsmith). Zimpost: layouts never reset.
- Stale, spammy or irrelevant algorithmic feeds (Discover). Zimpost: only what the user chose.
- Unread-pile guilt (Feedly). Zimpost: a bounded "done for today" feed.
- Setup effort before value (Start.me). Zimpost: short quiz plus working defaults.
- Praised: categories/tabs, opens as the home screen, summaries that show sources (Particle),
  drag-and-drop editing (Homarr), exportable config (Homepage), generous free tier.
- Phone-first layout (inference): single column of collapsible cards, long-press reorder,
  presets from the quiz, a "today" summary on top, layout export/import.

## Calendar, notes, lists, expenses
- Merge calendars by secret ICS links (low setup, read-only, bearer secret, refresh up to
  hours; employer tenants may hide the publish option) or by OAuth (Google Calendar API,
  Microsoft Graph delegated Calendars.Read; high setup, token storage, tenant consent
  policy may block). Plan: ICS first through a Pages Function proxy; OAuth only where blocked.
- Storage: device storage as source of truth; optional sync of one encrypted JSON blob per
  widget (WebCrypto PBKDF2 + AES-GCM) in Cloudflare KV; export/import as backup.
  iOS may evict storage for sites unused about 7 days; Home Screen installs generally exempt
  (ESTIMATED).
- Most praised (ESTIMATED): quick capture, natural-language entry, one agenda across
  accounts, offline, shared lists, one-tap logging, export, local-first privacy.
- Common complaints (ESTIMATED): subscription creep, sync conflicts, clutter, lock-in,
  no cross-account merge.

## Stocks, advice, news context, weather, data sources
- Advice: show only source-attributed third-party analyst consensus ("as of" date, provider
  named) and user-configured mechanical indicators labelled "indicator". No own buy/sell
  call, no personalised recommendation, no ranking of picks, no affiliate links. Visible
  "information only, may be delayed" line. Sole-viewer personal use is low risk; any public
  release, money, or EU users needs a lawyer (owner's named legal contacts).
- Quotes: Finnhub free (60 calls/min) via a Pages Function with caching; verify free-plan
  quote coverage and display licence first. Avoid Twelve Data (internal non-display use) and
  unofficial Yahoo. Analyst ratings: Finnhub recommendation trends if the free key returns 200.
- News: GDELT DOC API (clear free terms, place queries) plus publisher RSS. Avoid NewsAPI
  (no production use on free plan); Google News RSS is risky.
- Place context: Wikipedia/Wikidata REST, cached, descriptive User-Agent, CC BY-SA credit.
  Pattern to copy: Kagi News timeline plus context block per story.
- Weather: Open-Meteo (free for non-commercial, CC BY 4.0, limits per IP); MET Norway fallback.
- Maps: OSM raster tiles for light interactive use only, with attribution.
- All keys server-side in Pages Functions; cache to stay inside every limit.

## Owner-added requirement (2026-12-02)
Sharing like Lego: household members can be looped into any or all pieces, or have their own
spaces, with pieces visible to others inside one shared Zimpost structure.
