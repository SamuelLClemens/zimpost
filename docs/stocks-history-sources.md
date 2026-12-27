# Stocks: free history sources checked (2026-12-04)

Question from the owner: can a free source give 1 day, 1 month and 1 year price history for the Stocks card, with terms that allow display in the app? Answer: no source clearly allows it. This is a legal question for the internal legal contact. Nothing was built on either source.

## Finnhub (current source)
Candles are marked Premium on https://finnhub.io/docs/api. Free plan: personal use licence, 60 calls a minute (https://finnhub.io/pricing). No free history.

## Alpha Vantage
- Terms: https://www.alphavantage.co/terms_of_service/ (a PDF, read 2026-12-04). The licence is for "personal, non-commercial use". Commercial use includes providing information to individuals other than the user, directly or indirectly. That may reach household sharing (PLAN slices 17 to 20) and any later public release. Unclear: legal question.
- Key: required, entered by the owner as a Cloudflare secret.
- Limit: 25 requests a day on the free tier (https://www.alphavantage.co/premium/). Ten picks refreshed more than twice a day would exceed it, so history would need a 12 hour cache.
- History: daily series with `outputsize=compact` (latest 100 points, about 5 months) is free. `outputsize=full` (1 year and more) and intraday (1 day) are premium (https://www.alphavantage.co/documentation/). A free key could give a 1 month chart only.

## Stooq
- A plain request to the CSV address and to the terms page returns a JavaScript proof-of-work bot check instead of data. Solving it would be bypassing bot detection, so it was not attempted. A server-side fetch from Cloudflare would meet the same check, so keyless history is not dependable.
- Terms: referenced as https://stooq.com/terms.html by third-party docs; the page could not be read, so display rights are unknown. A third-party wiki reports a low daily hit limit.

## Not usable
Twelve Data free plan: internal, non-display use only (https://twelvedata.com/pricing).

## Options for the owner
1. Ask the internal legal contact whether the Alpha Vantage personal licence covers this app now and the household sharing later. If yes, a 1 month chart (free key, 12 hour cache) is possible.
2. Pay for a plan whose terms allow display (any provider), then build 1 day, 1 month and 1 year.
3. Keep the current line drawn from readings stored on the phone (already built).
