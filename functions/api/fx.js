// POST /api/fx: currency rates for the budget card (slice 15). Fetches the keyless open access
// endpoint of ExchangeRate-API (open.er-api.com, base USD), keeps the answer at the edge for 12
// hours, and returns only base, date and rates. The body carries nothing personal; the app key
// gate is the same as every /api/* function. Rates update upstream once a day.
// Attribution "Rates By Exchange Rate API" is shown in the card, per the provider's terms.
import { guard, json } from "../_lib/guard.js";

export const SOURCE = "https://open.er-api.com/v6/latest/USD";
export const TTL_S = 12 * 60 * 60;
const CACHE_KEY = "https://zimpost-cache.invalid/fx/v1/usd";
const TIMEOUT_MS = 8000;
const MAX_TEXT = 64 * 1024;

// Keeps finite, positive rates for three-letter codes; refuses an answer without USD = 1.
export function clean(data) {
  if (!data || data.result !== "success" || data.base_code !== "USD" || typeof data.rates !== "object" || !data.rates) return null;
  const rates = {};
  for (const [code, v] of Object.entries(data.rates)) {
    if (/^[A-Z]{3}$/.test(code) && typeof v === "number" && Number.isFinite(v) && v > 0) rates[code] = v;
  }
  if (rates.USD !== 1) return null;
  const unix = (n) => (typeof n === "number" && Number.isFinite(n) ? n * 1000 : null);
  return { base: "USD", updated: unix(data.time_last_update_unix), next: unix(data.time_next_update_unix), rates };
}

async function upstream() {
  const timer = new AbortController();
  const stop = setTimeout(() => timer.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(SOURCE, {
      signal: timer.signal, headers: { accept: "application/json" }, cf: { cacheTtl: TTL_S, cacheEverything: true },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > MAX_TEXT) return null;
    return clean(JSON.parse(text));
  } catch (err) {
    return null;
  } finally {
    clearTimeout(stop);
  }
}

export async function onRequest({ request, env, waitUntil }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request(CACHE_KEY);
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) {
        const got = await hit.json();
        if (got && got.fetched && Date.now() - got.fetched < TTL_S * 1000) return json({ ...got, cached: true });
      }
    } catch (err) {
      // A broken cache entry is refetched below.
    }
  }
  const fresh = await upstream();
  if (!fresh) return json({ error: "fetch_failed" }, 502);
  const body = { ...fresh, fetched: Date.now(), source: "open.er-api.com" };
  if (cache) {
    const put = cache.put(key, new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json", "cache-control": `public, max-age=${TTL_S}` },
    })).catch(() => {});
    if (typeof waitUntil === "function") waitUntil(put); else await put;
  }
  return json({ ...body, cached: false });
}
