// POST /api/places: recent stories about one place, for the news card (slice 9, design 7.2 and 5).
// Body { place, days }. The place is a name the owner typed in Settings; it travels in this POST body
// only. Cloudflare then asks GDELT DOC 2.0 (api.gdeltproject.org) for it, so GDELT sees the name and
// Cloudflare's address, never the phone. The query is limited to the catalogue outlets' domains and
// the answer is filtered to them again, so a wrong or widened upstream answer cannot add other sites.
// The edge cache key is a SHA-256 of the cleaned name, never the name. Nothing is logged.
// GDELT allows one request per 5 seconds and answers 429 as plain text; that is the normal busy
// case here, and it comes back as { error: "busy" } with status 429.
import { guard, json } from "../_lib/guard.js";
import { CATALOGUE_DOMAINS } from "../_lib/feeds.js";
import { fetchText, edgeCache, digest } from "../_lib/upstream.js";

export const TTL_S = 15 * 60;
const KEY = "https://zimpost-cache.invalid/places/v1/";
const HOST = "api.gdeltproject.org";
const MAX_ARTICLES = 10;

// A place name reduced to letters, digits, spaces and . , ' - (any script). Null when unusable.
export function cleanPlace(value) {
  if (typeof value !== "string" || value.length > 120) return null;
  const text = value.normalize("NFC").replace(/[^\p{L}\p{N} .,'’-]/gu, " ").replace(/\s+/g, " ").trim();
  return text.length >= 3 && text.length <= 80 ? text : null;
}

export function queryFor(place) {
  const sites = CATALOGUE_DOMAINS.map((d) => `domain:${d}`).join(" OR ");
  return `"${place.replace(/"/g, "")}" (${sites})`;
}

// Hostname is the domain or a subdomain of it.
export function onCatalogue(hostname) {
  const h = String(hostname || "").toLowerCase();
  return CATALOGUE_DOMAINS.some((d) => h === d || h.endsWith(`.${d}`));
}

// "20251204T093000Z" to an ISO time, or "".
function seen(value) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(String(value || ""));
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : "";
}

// Keeps https links on catalogue domains, drops repeats of a link or a headline.
export function clean(data, max = MAX_ARTICLES) {
  const list = data && Array.isArray(data.articles) ? data.articles : [];
  const out = [];
  const links = new Set();
  const titles = new Set();
  for (const a of list) {
    if (!a || typeof a.url !== "string" || typeof a.title !== "string") continue;
    let url;
    try { url = new URL(a.url); } catch (err) { continue; }
    if (url.protocol !== "https:" || !onCatalogue(url.hostname)) continue;
    const title = a.title.replace(/\s+/g, " ").trim().slice(0, 300);
    const t = title.toLowerCase();
    if (!title || links.has(url.href) || titles.has(t)) continue;
    links.add(url.href);
    titles.add(t);
    out.push({ title, url: url.href, host: url.hostname, seen: seen(a.seendate) });
    if (out.length >= max) break;
  }
  return out;
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const place = cleanPlace(gate.body.place);
  const days = gate.body.days === undefined ? 3 : gate.body.days;
  if (!place || !Number.isInteger(days) || days < 1 || days > 7) return json({ error: "bad_request" }, 400);
  const cache = edgeCache();
  const key = KEY + (await digest(`${place.toLowerCase()}|${days}`));
  const hit = await cache.get(key, TTL_S * 1000);
  if (hit && Array.isArray(hit.articles)) return json({ articles: hit.articles, fetchedAt: hit.fetchedAt, cached: true });
  const url = `https://${HOST}/api/v2/doc/doc?query=${encodeURIComponent(queryFor(place))}&mode=artlist&format=json&maxrecords=40&sort=datedesc&timespan=${days}d`;
  const got = await fetchText(url, (u) => u.hostname === HOST, { accept: "application/json", max: 512 * 1024 });
  if (got.error) return json({ error: "fetch_failed" }, 502);
  if (got.status === 429) return json({ error: "busy" }, 429);
  let data = null;
  // An empty 200 is how GDELT has been seen to answer "no stories" (unverified from this Mac).
  if (got.status === 200 && !got.text.trim()) data = { articles: [] };
  else { try { data = JSON.parse(got.text); } catch (err) { data = null; } }
  // GDELT answers errors and limits as plain text; that is "busy", not a failure of ours.
  if (!data) return json({ error: got.status >= 500 ? "fetch_failed" : "busy" }, got.status >= 500 ? 502 : 429);
  const articles = clean(data);
  const fetchedAt = Date.now();
  await cache.put(key, { fetchedAt, articles }, TTL_S);
  return json({ articles, fetchedAt, cached: false });
}
