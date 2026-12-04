// Fetching from the outside for /api/news and /api/places: https only, a host check on EVERY hop
// (redirects are followed by hand), one 8 second timeout for the whole fetch, a hard size cap, and
// a generic User-Agent that names no person and no project detail. Nothing here logs anything.
export const TIMEOUT_MS = 8000;
export const MAX_BYTES = 1024 * 1024;
const MAX_HOPS = 3;
const AGENT = "ZimpostReader/1.0";

// A URL that may be fetched: https, no credentials, no custom port.
export function plain(url) {
  return url.protocol === "https:" && !url.username && !url.password && !url.port;
}

async function readCapped(response, max) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return all;
}

// Decodes with the charset the server names, else UTF-8.
function decode(bytes, type) {
  const m = /charset=["']?([\w-]+)/i.exec(type || "");
  if (m) {
    try { return new TextDecoder(m[1]).decode(bytes); } catch (err) { /* unknown label: fall through */ }
  }
  return new TextDecoder().decode(bytes);
}

// Fetches `link`. `allowed(url)` is asked about the first URL and about every redirect target.
// Returns { status, text } for any answer that is not a redirect, or { error } with one of
// "not_allowed", "fetch_failed", "too_big".
export async function fetchText(link, allowed, { accept = "*/*", max = MAX_BYTES, timeout = TIMEOUT_MS, headers = null } = {}) {
  let url;
  try { url = new URL(link); } catch (err) { return { error: "not_allowed" }; }
  if (!plain(url) || !allowed(url)) return { error: "not_allowed" };
  const timer = new AbortController();
  const stop = setTimeout(() => timer.abort(), timeout);
  try {
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const res = await fetch(url.toString(), {
        redirect: "manual", signal: timer.signal, headers: { accept, "user-agent": AGENT, ...(headers || {}) },
      });
      if (res.status >= 300 && res.status < 400) {
        const where = res.headers.get("location");
        if (!where || hop === MAX_HOPS) return { error: "fetch_failed" };
        try { url = new URL(where, url); } catch (err) { return { error: "fetch_failed" }; }
        if (!plain(url) || !allowed(url)) return { error: "not_allowed" };
        continue;
      }
      if (!res.body) return { status: res.status, text: "" };
      const bytes = await readCapped(res, max);
      if (bytes === null) return { error: "too_big" };
      return { status: res.status, text: decode(bytes, res.headers.get("content-type")) };
    }
    return { error: "fetch_failed" };
  } catch (err) {
    return { error: "fetch_failed" };
  } finally {
    clearTimeout(stop);
  }
}

// SHA-256 as hex, for cache keys that must not hold what the owner typed.
export async function digest(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

// A small helper over the edge cache. Both calls swallow cache errors: a broken entry is a miss.
export function edgeCache() {
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  return {
    async get(key, ttlMs) {
      if (!cache) return null;
      try {
        const hit = await cache.match(new Request(key));
        if (!hit) return null;
        const got = await hit.json();
        return got && typeof got.fetchedAt === "number" && Date.now() - got.fetchedAt < ttlMs ? got : null;
      } catch (err) {
        return null;
      }
    },
    async put(key, value, ttlSeconds) {
      if (!cache) return;
      try {
        await cache.put(new Request(key), new Response(JSON.stringify(value), {
          headers: { "content-type": "application/json", "cache-control": `public, max-age=${ttlSeconds}` },
        }));
      } catch (err) {
        // Not cached: the next request fetches again.
      }
    },
  };
}
