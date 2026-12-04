// POST /api/search: "search all news" for the news card (slice N2, docs/news-design.md 4.3).
// Body { q, place, days }: q is the words the owner typed (2 to 6 words of 3 letters or more), place is
// an optional place name, days is 1 to 14. They travel in this POST body only; Cloudflare then asks GDELT
// DOC 2.0 for them (GDELT has no POST, so they go into its URL), so GDELT sees the words and Cloudflare's
// address, never the phone. The query is limited to the catalogue outlets' domains and the answer is
// filtered to them again. The edge cache key is a SHA-256 of the cleaned query, never the words. Nothing
// is logged. GDELT allows one request per 5 seconds; its limit comes back as { error: "busy" }, 429.
import { guard, json } from "../_lib/guard.js";
import { CATALOGUE_DOMAINS } from "../_lib/feeds.js";
import { fetchText, edgeCache, digest } from "../_lib/upstream.js";
import { cleanPlace, clean } from "./places.js";

export const TTL_S = 5 * 60;
const KEY = "https://zimpost-cache.invalid/search/v1/";
const HOST = "api.gdeltproject.org";
const MAX_ARTICLES = 20;

// Up to six words of three or more letters or digits (any script); null when nothing is usable.
export function cleanWords(value) {
  if (typeof value !== "string" || value.length > 120) return null;
  const words = value.normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter((w) => w.length >= 3).slice(0, 6);
  return words.length ? words.join(" ") : null;
}

export function queryFor(words, place) {
  const sites = CATALOGUE_DOMAINS.map((d) => `domain:${d}`).join(" OR ");
  const parts = [words, place ? `"${place.replace(/"/g, "")}"` : "", `(${sites})`].filter(Boolean);
  return parts.join(" ");
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const words = gate.body.q === undefined || gate.body.q === "" ? "" : cleanWords(gate.body.q);
  const place = gate.body.place === undefined || gate.body.place === "" ? "" : cleanPlace(gate.body.place);
  const days = gate.body.days === undefined ? 7 : gate.body.days;
  if (words === null || place === null || (!words && !place) || !Number.isInteger(days) || days < 1 || days > 14) return json({ error: "bad_request" }, 400);
  const cache = edgeCache();
  const key = KEY + (await digest(`${words.toLowerCase()}|${place.toLowerCase()}|${days}`));
  const hit = await cache.get(key, TTL_S * 1000);
  if (hit && Array.isArray(hit.articles)) return json({ articles: hit.articles, fetchedAt: hit.fetchedAt, cached: true });
  const url = `https://${HOST}/api/v2/doc/doc?query=${encodeURIComponent(queryFor(words, place))}&mode=artlist&format=json&maxrecords=60&sort=datedesc&timespan=${days}d`;
  const got = await fetchText(url, (u) => u.hostname === HOST, { accept: "application/json", max: 768 * 1024 });
  if (got.error) return json({ error: "fetch_failed" }, 502);
  if (got.status === 429) return json({ error: "busy" }, 429);
  let data = null;
  if (got.status === 200 && !got.text.trim()) data = { articles: [] };
  else { try { data = JSON.parse(got.text); } catch (err) { data = null; } }
  if (!data) return json({ error: got.status >= 500 ? "fetch_failed" : "busy" }, got.status >= 500 ? 502 : 429);
  const articles = clean(data, MAX_ARTICLES);
  const fetchedAt = Date.now();
  await cache.put(key, { fetchedAt, articles }, TTL_S);
  return json({ articles, fetchedAt, cached: false });
}
