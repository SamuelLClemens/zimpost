# Stocks: free data research and plan (slice ZP-STOCKS, 2026-12-08)

Status: research and plan only. Nothing was built, no account or key was created. This is a factual
summary of provider pages, not financial or legal advice. Terms are quoted from each provider's own page;
how a term applies to Zimpost is a legal question for Omer Hanegbi or Omri Siri.

Owner decision, 2026-12-08 (owner decision, not reviewed by a lawyer): "add as much as you can that is free
and add a disclaimer if needed, it is for personal use and not instead of an official site. it is more like
the sports chip if it for watching scores and seeing what ever else we can for free".

Evidence rule used here: a fact about the world needs 3 independent sources. Provider limits and terms exist
on one page only (the provider's own), so each is cited from that page and labelled "1 source (provider)".
Anything not read is UNCONFIRMED. Pages were read on 2026-12-08 unless a date is given.

## 1. What the card shows today, and where each value comes from

One card, up to 10 picks (`MAX_PICKS`). Tickers are typed or picked by name on the phone and stored in the card's
doc piece on the device; they travel in a POST body, never an address. Code: `functions/api/stocks.js`,
`site/js/widgets/stocks.js`, `site/js/lib/stocks-data.js`.

| Value on the card | Where it comes from |
|---|---|
| Price, day change in money and percent, open, day high and low, previous close | Finnhub `quote` (`c d dp o h l pc`), server cache 60 s |
| 52-week high and low, 10-day average volume, market cap | Finnhub `stock/metric`, server cache 12 h, detail view only |
| Analyst rating counts (Strong Buy to Strong Sell, with provider and period) | Finnhub `stock/recommendation`, cache 12 h. Shown as the provider's figures |
| Matching companies when typing a name | Finnhub `search` (NOT YET CHECKED LIVE that it is on the free plan; a refusal falls back to a typed symbol) |
| The history line | Not from a provider. Drawn from one closing reading per day kept on the phone (up to 400 days); shown after 3 days |
| The "indicator" line | A moving average (5, 10, 20 or 50 days) the owner chooses, computed on the phone from those same readings |
| Disclaimer line | `DISCLAIMER = "Information only, may be delayed."` in `widgets/stocks.js` |

Key: Pages secret `FINNHUB_KEY`, sent in a header, never in a URL; nothing is logged; the cache key holds a hash
of the ticker. Finnhub candles (history) are Premium, which is why the line is drawn from phone readings
(`docs/stocks-history-sources.md`, 2026-12-04).

## 2. Free sources

Columns: what the free plan gives; limits; what the provider's own terms say. "Display" means showing values
to a person in an app.

### 2.1 Finnhub (current source)
- Free plan gives: quote, basic financials, recommendation trends (confirmed 2026-12-04, `docs/PLAN.md` section 11).
  Company news, market news, company profile, forex rates, crypto, earnings calendar, symbol search: UNCONFIRMED
  as free. The pricing page (https://finnhub.io/pricing) returned no plan text on 2026-12-08 (script-rendered).
- Limits: 60 calls a minute on the free plan (2026-12-04 reading); the terms add a hard cap: "There is a 30 API
  calls/second limit on top of all plan's limit". Per-day limit UNCONFIRMED.
- Delay: the terms are silent. Real-time or delayed status of the free quote: UNCONFIRMED.
- Terms (https://finnhub.io/terms-of-service): "All plan listed on Finnhub website is strictly for personal use
  unless explicitly stated otherwise." And: "You hereby agree to not redistribute or share access to data or
  derived results from the data obtained from Finnhub with anyone or any 3rd party without written approval from
  Finnhub." The second clause is the one to put to counsel before household sharing (slices 17 to 20) or any
  public release. No attribution requirement was found. No warranty of accuracy.
- Sources for the limit: 1 (provider). Label: provider-stated.

### 2.2 Twelve Data (Basic)
- Free plan gives: quote, price, time series (history), forex and crypto rates, technical indicators.
  Symbol search by name: UNCONFIRMED. Profile, dividends, earnings, fundamentals, market movers: not on Basic.
- Limits: "API requests: 8 (800 a day)"; 1 credit per symbol for time series.
- Terms (https://twelvedata.com/pricing, https://twelvedata.com/terms): Basic is "licensed for personal or
  internal use: the data stays with you or your own company" and labelled "Internal non-display usage". Terms
  2.2(e): external display needs "a Redistribution Rights Add-On or separate written agreement". Caching limits
  are in documentation not read: UNCONFIRMED.
- Reading: usable for the owner's own phone only if "personal use" covers display to the owner. Counsel question.

### 2.3 Massive (formerly Polygon.io), Stocks Basic
- Free plan gives: end-of-day data, 2 years of history, reference data, corporate actions, minute aggregates,
  technical indicators. No snapshot, trades, quotes or financials. Forex, crypto, indices have separate plans:
  UNCONFIRMED.
- Limits: "API calls 5 / min" (https://massive.com/stocks). The pricing page did not render plan cards.
- Terms: individual terms (https://massive.com/legal/individuals-terms-of-service) say access is "solely for your
  own personal, non-commercial, and non-business purposes" and allow you to "build and run your own personal
  applications and analyses". The stocks FAQ: "For brokerage, redistribution, customer-facing display, or 200+
  users, you'll need a Business plan." The Market Data Terms (the data licence itself) were NOT read:
  UNCONFIRMED.
- Reading: the best fit for history, and the most explicit personal-app wording of all sources read.

### 2.4 Alpha Vantage
- Free plan gives: daily series `compact` (latest 100 points, about 5 months); the quote endpoint, symbol search
  and market status carry no Premium label (free status inferred). Full history, intraday, realtime bulk quotes,
  index data: premium. News sentiment, company overview, top gainers and losers, currency rate: UNCONFIRMED.
- Limits: "25 API requests per day" (https://www.alphavantage.co/support/#api-key). Per-minute limit UNCONFIRMED.
- Terms (https://www.alphavantage.co/terms_of_service/, a PDF): not readable in this run. The reading of
  2026-12-04 in `docs/stocks-history-sources.md` said the licence is for "personal, non-commercial use" and that
  providing information to others may be commercial use. Documentation: realtime data "for your personal use".
- Reading: too few calls (25 a day) to carry 10 picks; a fallback for one or two symbols only.

### 2.5 Tiingo (Starter)
- Free plan gives: 500 symbols a month, 50 requests an hour, 1,000 a day, 30+ years of price history.
- Terms (https://www.tiingo.com/about/pricing, https://www.tiingo.com/tos): "Internal Use Only"; "you may not
  display or share the data with another person or organization"; ToS 1.6(a): Starter data may not be kept in
  "persistent or durable storage". Reading: not usable, since the card stores readings and shows them. NOT RECOMMENDED.

### 2.6 Financial Modeling Prep and Stooq
- FMP: the site refused automated reads (HTTP 403): everything UNCONFIRMED.
- Stooq: the page returned an empty body to an automated read (a bot check was seen on 2026-12-04); not bypassed.
  Everything UNCONFIRMED. Neither is used.

### 2.7 Keyless and public sources (no stock quotes, but richer card)
| Source | Gives | Limits | Terms |
|---|---|---|---|
| Frankfurter, https://frankfurter.dev | Currency reference rates from central banks, daily history back to 1948. Not live quotes | "There are no quotas. Requests are rate-limited to prevent abuse"; no key; no SLA ("fine for production use if you cache responses") | Free use, attribution optional ("No, but it's appreciated"). Rates "can be late, missing, or revised". The ECB endpoint is under ECB terms: cite the ECB, "for information purposes only" |
| SEC EDGAR, https://www.sec.gov/search-filings/edgar-application-programming-interfaces | Filing list and company facts (filed financial figures) for US companies. No prices | "no more than 10 requests per second"; no key; a declared User-Agent is required | "free to access and reuse". Server-side only (no browser CORS) |
| CoinGecko Demo, https://www.coingecko.com/en/api/pricing | Crypto prices, 1 year daily history | 10,000 calls a month, 100 a minute; free key | Attribution required ("Powered by Coingecko"); caching discouraged, refresh at least every 24 h; Demo commercial status UNCONFIRMED |
| FRED, https://fred.stlouisfed.org/docs/api/fred/ | Economic series (rates, inflation) | Not published on pages read; free key | Mandatory notice "not endorsed or certified by the Federal Reserve Bank of St. Louis"; third-party series need the owner's permission beyond personal use |
| Yahoo Finance | No official free public API was found (the generic developer terms do not mention Finance). Not used | | UNCONFIRMED |

The Budget card already uses `open.er-api.com` for currencies (`functions/api/fx.js`, attribution shown).
Reuse that function for the Stocks card; Frankfurter is the second source if it fails.

Market indexes: no free index feed was confirmed (Alpha Vantage index data is premium; Finnhub index quotes
UNCONFIRMED). Index ETF symbols (for example one tracking a broad US index) are ordinary quotes and work with
every quote source above; the card must label them as funds, not as the index.

## 3. Recommended set (free sources only)

All calls go from the phone to the app's own `/api/*` only; the server calls the provider. Keys are Pages
secrets (`env.*`), never in the client, a URL, a log or a commit. Each new provider host needs an allowlist
entry in `functions/_lib/upstream.js` and a test, as for Finnhub.

| Part of the card | Primary | Fallback if down or over limit |
|---|---|---|
| Price, day change, range | Finnhub quote (today) | Twelve Data quote, then the last cached value with its "as of" time and the words "last known" |
| Name search | Finnhub search, if the free plan allows it (check live) | Typed symbol (works today) |
| Key figures, 52 weeks, volume, cap | Finnhub metric (today) | Hide the row; show nothing rather than a guess |
| History: 1 month and 1 year line | Massive daily bars (2 years), fetched once per pick and cached 24 h at the edge | Twelve Data time series; then Alpha Vantage compact (about 5 months); then the phone-kept line (today) |
| Analyst consensus | Finnhub recommendation (today), with provider and date | Hide the block |
| Company facts and filings | SEC EDGAR submissions and company facts, cached 24 h; link to the filing | Hide the block |
| Currencies | Existing `/api/fx` (open.er-api.com) | Frankfurter |
| Crypto (optional) | CoinGecko Demo, cached 5 min, "Powered by Coingecko" shown | Hide the row |
| News per company | UNCONFIRMED free (Finnhub company news): check on the free plan first | Link to the existing News card search |

Rules for the fallback: the server tries sources in order, stops at the first answer, and reports the source
name and "as of" time in the response. A rate-limited answer (HTTP 429) skips that source for 60 s. The card
shows the source name on every group of figures. No source that stores or redistributes a value to another
person (see Finnhub clause above) is used for sharing until counsel answers.

Not recommended: Tiingo (no display, no storage), FMP and Stooq (unreadable), Yahoo (no official API).

## 4. Disclaimer: DRAFT, for the owner to approve

Draft line (replaces "Information only, may be delayed."):

> Information only. For personal use, not an official source, and may be delayed or wrong. Check the provider
> before you act on it.

Shorter alternative: "Information only, personal use, not an official source, may be delayed." The card keeps
the existing rule: no buy, sell or hold call of its own, no ranking, no affiliate links (`scripts/check_advice.py`).
This draft is wording only: it is not financial or legal advice and was not reviewed by counsel.

## 5. The tips file

`docs/stocks-tips-DRAFT.json` holds six short general-education tips (index fund, P/E ratio, market cap,
diversification, delayed quotes, moving average). Status in the file: "WAITING FOR LEGAL REVIEW (Omer Hanegbi or
Omri Siri)". It sits outside `site/` and no code reads it. HELD: it is not shipped by any slice here. If the owner
chooses to show it, that is a separate slice after the answer.

## 6. Build slices (ZP-ST1 onward; backlog copy in `docs/PLAN.md`)

Start rule: ZP-ST2 onward change `functions/api/stocks.js`, `functions/_lib/upstream.js` and, for new
secrets, the secret store area. They start after ZP-P3 (PR 99) is merged, which it is as of this file, and after
the other open server and CI slices of the week merge. They are stacked, one at a time, not parallel.

| Slice | What | Done line | Model |
|---|---|---|---|
| ZP-ST1 | Show the approved disclaimer and a "Data from Finnhub" source line on the card (client only) | Both lines are visible at 375 px and 1440 px, `check_advice.py` passes | Sonnet, medium |
| ZP-ST2 | Server: source name and "as of" in every response; last-known value kept when Finnhub fails or is rate-limited | Test shows a 429 and a 500 each return the cached value labelled "last known" | Sonnet, medium |
| ZP-ST3 | Check live what the Finnhub free key allows (search, company news, profile, forex); record it in this file | Each endpoint listed free or refused with the date; owner supplies the key, Claude never sees it | Haiku, low |
| ZP-ST4 | Currencies row on the card from `/api/fx`, Frankfurter as fallback | Two rates show with source and date; fallback tested with the first source failing | Sonnet, medium |
| ZP-ST5 | History: add the Massive daily bars (needs the owner's free key as a Pages secret and counsel's view of its Market Data Terms) with Twelve Data fallback; 1 month and 1 year line | A pick shows a 1 year line on first add, calls stay under 5 a minute | Sonnet, medium |
| ZP-ST6 | Company facts and recent filings from SEC EDGAR (declared User-Agent, 24 h cache) | A US pick shows latest revenue and the last three filings with links | Sonnet, medium |
| ZP-ST7 | Company news per pick (only if ST3 shows it free) | Three headlines with provider and time | Sonnet, medium |
| ZP-ST8 | Optional crypto row from CoinGecko with the required attribution | Row shows "Powered by Coingecko"; calls stay under 100 a minute | Sonnet, medium |
| ZP-ST9 | Show the tips file (HELD) | Only after Omer Hanegbi or Omri Siri answer in writing | Sonnet, medium |

## 7. Choices for the owner

Written to the owner desk file (`reports/owner-desk-2026-12-08.md`, section "ZP-STOCKS").

## Source list (read 2026-12-08)
- https://finnhub.io/terms-of-service, https://finnhub.io/pricing (no plan text rendered)
- https://twelvedata.com/pricing, https://twelvedata.com/terms
- https://massive.com/stocks, https://massive.com/legal/individuals-terms-of-service
- https://www.alphavantage.co/support/#api-key, https://www.alphavantage.co/premium/, https://www.alphavantage.co/documentation/
- https://www.tiingo.com/about/pricing, https://www.tiingo.com/tos
- https://frankfurter.dev, https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
- https://www.sec.gov/search-filings/edgar-application-programming-interfaces, https://www.sec.gov/os/webmaster-faq#developers
- https://fred.stlouisfed.org/docs/api/terms_of_use.html
- https://www.coingecko.com/en/api/pricing, https://www.coingecko.com/en/api_terms
- Earlier readings: `docs/stocks-history-sources.md` (2026-12-04), `docs/PLAN.md` section 11.
