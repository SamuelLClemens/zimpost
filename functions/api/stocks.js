// POST /api/stocks: quotes, a few key figures and third-party analyst ratings for the Stocks card
// (slices 11 and 12). Source: Finnhub free plan (personal use licence, 60 calls a minute; Quote,
// Basic Financials and Recommendation Trends are free endpoints, Candles are Premium, checked on
// finnhub.io/docs/api and /pricing on 2026-12-04). The key is the Pages secret FINNHUB_KEY, sent in
// the X-Finnhub-Token header, never in a URL. Tickers come in the POST body only; the cache key holds
// a SHA-256 of the ticker, so no ticker is written into a cache URL. Nothing is logged.
// Body: { symbols: ["ABC", ...], detail: true|false }. At most 10 symbols.
// Or body: { search: "company name" } for the name search: Finnhub Symbol Lookup (/api/v1/search),
// answered as { matches: [{ symbol, name, type }] }. The typed text is cached under its SHA-256 too.
// NOT YET CHECKED LIVE: that Symbol Lookup is on the free plan. A refusal answers "source_refused"
// and the card falls back to a typed symbol.
import { guard, json } from "../_lib/guard.js";
import { fetchText, digest, edgeCache } from "../_lib/upstream.js";

export const HOST = "finnhub.io";
export const MAX_SYMBOLS = 10;
export const QUOTE_TTL_S = 60;
export const DETAIL_TTL_S = 12 * 60 * 60;
const SYMBOL = /^[A-Z0-9][A-Z0-9.-]{0,9}$/;
export const SEARCH_TTL_S = 24 * 60 * 60;
export const MAX_MATCHES = 8;
const QUERY = /^[\p{L}\p{N}][\p{L}\p{N} .&'-]{0,39}$/u;
const allowed = (url) => url.hostname === HOST;
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function validSymbols(list) {
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_SYMBOLS) return null;
  const out = [];
  for (const raw of list) {
    const s = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (!SYMBOL.test(s)) return null;
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

export function validQuery(text) {
  const q = typeof text === "string" ? text.trim().replace(/\s+/g, " ") : "";
  return QUERY.test(q) ? q : "";
}

// Keeps only symbols the card can add, drops repeats, and lists plain symbols before ones with an
// exchange suffix. The order inside each group is the provider's own.
export function cleanMatches(data) {
  const list = data && Array.isArray(data.result) ? data.result : [];
  const out = [];
  for (const r of list) {
    const symbol = r && typeof r.symbol === "string" ? r.symbol.toUpperCase() : "";
    const name = r && typeof r.description === "string" ? r.description.trim().slice(0, 80) : "";
    if (!SYMBOL.test(symbol) || !name || out.some((m) => m.symbol === symbol)) continue;
    out.push({ symbol, name, type: typeof r.type === "string" ? r.type.slice(0, 24) : "" });
  }
  out.sort((a, b) => Number(a.symbol.includes(".")) - Number(b.symbol.includes(".")));
  return out.slice(0, MAX_MATCHES);
}

// Finnhub answers zeros for an unknown ticker; that is "no data", not a price of 0.
export function cleanQuote(q) {
  if (!q || typeof q !== "object") return null;
  const c = num(q.c);
  if (c === null || c <= 0) return null;
  return { price: c, change: num(q.d), pct: num(q.dp), high: num(q.h), low: num(q.l), open: num(q.o), prev: num(q.pc), t: num(q.t) };
}

export function cleanMetric(m) {
  const x = m && typeof m === "object" && m.metric && typeof m.metric === "object" ? m.metric : null;
  if (!x) return null;
  return { hi52: num(x["52WeekHigh"]), lo52: num(x["52WeekLow"]), avgVol: num(x["10DayAverageTradingVolume"]), cap: num(x.marketCapitalization) };
}

// The provider's own category names are kept as labels, so the card shows them as quoted data.
const LABELS = [["strongBuy", "Strong Buy"], ["buy", "Buy"], ["hold", "Hold"], ["sell", "Sell"], ["strongSell", "Strong Sell"]];
export function cleanRatings(list) {
  const r = Array.isArray(list) ? list[0] : null;
  if (!r || typeof r !== "object" || typeof r.period !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.period)) return null;
  const rows = LABELS.map(([key, label]) => ({ label, n: Number.isInteger(r[key]) && r[key] >= 0 ? r[key] : 0 }));
  if (!rows.some((x) => x.n > 0)) return null;
  return { provider: "Finnhub", period: r.period, rows };
}

async function pull(cache, kind, symbol, ttlS, path, clean, key) {
  const id = `https://zimpost-cache.invalid/stocks/v1/${kind}/${await digest(symbol)}`;
  const hit = await cache.get(id, ttlS * 1000);
  if (hit) return { value: hit.value, fetchedAt: hit.fetchedAt };
  const res = await fetchText(`https://${HOST}${path}${encodeURIComponent(symbol)}`, allowed, {
    accept: "application/json", max: 256 * 1024, headers: { "X-Finnhub-Token": key },
  });
  if (res.error) return { error: "fetch_failed" };
  if (res.status === 429) return { error: "rate_limited" };
  if (res.status === 401 || res.status === 403) return { error: "source_refused" };
  if (res.status !== 200) return { error: "fetch_failed" };
  let value = null;
  try { value = clean(JSON.parse(res.text)); } catch (err) { value = null; }
  if (!value) return { value: null, fetchedAt: Date.now() };
  const fetchedAt = Date.now();
  await cache.put(id, { value, fetchedAt }, ttlS);
  return { value, fetchedAt };
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  if (typeof gate.body.search === "string") {
    const q = validQuery(gate.body.search);
    if (!q) return json({ error: "bad_request" }, 400);
    if (!env.FINNHUB_KEY) return json({ error: "not_configured" }, 503);
    const found = await pull(edgeCache(), "s", q.toLowerCase(), SEARCH_TTL_S, "/api/v1/search?q=", cleanMatches, env.FINNHUB_KEY);
    if (found.error) return json({ error: found.error }, 502);
    return json({ provider: "Finnhub", matches: found.value || [] });
  }
  const symbols = validSymbols(gate.body.symbols);
  if (!symbols) return json({ error: "bad_request" }, 400);
  if (!env.FINNHUB_KEY) return json({ error: "not_configured" }, 503);
  const detail = gate.body.detail === true;
  const cache = edgeCache();
  const key = env.FINNHUB_KEY;
  const items = [];
  let fetchedAt = Date.now();
  for (const symbol of symbols) {
    const quote = await pull(cache, "q", symbol, QUOTE_TTL_S, "/api/v1/quote?symbol=", cleanQuote, key);
    if (quote.error === "rate_limited" || quote.error === "source_refused") return json({ error: quote.error }, 502);
    if (quote.error) { items.push({ symbol, error: "fetch_failed" }); continue; }
    if (!quote.value) { items.push({ symbol, error: "no_data" }); continue; }
    fetchedAt = Math.min(fetchedAt, quote.fetchedAt);
    const item = { symbol, ...quote.value, age: Date.now() - quote.fetchedAt };
    if (detail) {
      const metric = await pull(cache, "m", symbol, DETAIL_TTL_S, "/api/v1/stock/metric?metric=all&symbol=", cleanMetric, key);
      const ratings = await pull(cache, "r", symbol, DETAIL_TTL_S, "/api/v1/stock/recommendation?symbol=", cleanRatings, key);
      if (metric.value) Object.assign(item, metric.value);
      if (ratings.value) item.ratings = ratings.value;
    }
    items.push(item);
  }
  return json({ provider: "Finnhub", delayed: true, fetchedAt, age: Date.now() - fetchedAt, items });
}
