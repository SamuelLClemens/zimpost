// First gate for every /api/* function: POST only, a matching X-App-Key, a small JSON body.
// Failures return a bare status with no detail and never echo the request.
// Before all of that, a best-effort rate limit per client address (ZP-S1).
const MAX_BODY = 8 * 1024;
const LIMIT = 60; // calls per address per window with a right key; the 61st gets 429
const LIMIT_BAD = 10; // calls per address per window with a wrong or missing key
const WINDOW_MS = 60 * 1000;

function reply(status, extra) {
  return new Response(JSON.stringify({ error: status === 401 ? "unauthorized" : status === 405 ? "method" : status === 429 ? "rate_limited" : "bad_request" }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", allow: "POST", ...extra },
  });
}

function hex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

// An IPv6 host controls a whole /64, so the key is the first four groups; IPv4 is kept whole.
function bucketOf(ip) {
  const v = String(ip).trim().toLowerCase();
  if (!v.includes(":") || v.includes(".")) return v; // IPv4, or IPv4-mapped IPv6: whole
  const [head, tail] = v.split("::");
  const h = head ? head.split(":") : [];
  const t = tail === undefined ? [] : tail ? tail.split(":") : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return "v6:" + groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

// Best-effort counter per client address, in the edge Cache API. Limits of this design, all accepted:
// the cache is per data centre and a read then write is not atomic, so the real ceiling can be higher;
// a fixed window lets a client use up to twice the limit across a boundary. It only blunts floods.
// The address comes from cf-connecting-ip, which Cloudflare sets itself and overwrites on the way in.
// No other header (x-forwarded-for and the like) is trusted, because a caller can send those. With no
// such header (a local run) nothing is counted.
// Two buckets per address: a wrong or missing key counts against a strict limit, so someone sharing an
// address (mobile carrier, relay, a household) cannot use up the owner's calls without the key. The key
// comparison is the same constant-time one the gate uses next, so it adds no timing signal.
// Concurrent calls can read the same count, so a burst is only partly stopped; the Cloudflare WAF rule on
// /api/* (OWNER DESK step) is the real flood control, and this is the second layer.
// Privacy: the cache key is a SHA-256 digest of the address, the window number and the app key, never
// the address. The window number is part of the digest, so the key changes each minute and the entry
// expires with its window. The address is never logged, returned, put in a URL or sent anywhere.
// Fails open: any Cache API or digest error lets the call through, because a storage fault must not
// take the site down. Returns a Retry-After value in seconds when the call is over the limit, else 0.
async function overLimit(request, env) {
  try {
    const ip = request.headers.get("cf-connecting-ip");
    if (!ip || typeof caches === "undefined" || !caches.default) return 0;
    const good = !!(env && env.APP_KEY) && same(request.headers.get("x-app-key") || "", env.APP_KEY);
    const now = Date.now();
    const win = Math.floor(now / WINDOW_MS);
    const data = new TextEncoder().encode(`zp-rl|${(env && env.APP_KEY) || ""}|${win}|${good ? "k" : "x"}|${bucketOf(ip)}`);
    const key = new Request(`https://rate-limit.invalid/${hex(await crypto.subtle.digest("SHA-256", data))}`);
    const hit = await caches.default.match(key);
    const count = hit ? Number(await hit.text()) || 0 : 0;
    const retry = Math.max(1, Math.ceil(((win + 1) * WINDOW_MS - now) / 1000));
    if (count >= (good ? LIMIT : LIMIT_BAD)) return retry;
    await caches.default.put(key, new Response(String(count + 1), { headers: { "cache-control": `max-age=${retry}` } }));
    return 0;
  } catch (err) {
    return 0;
  }
}

// Compares two strings in time that does not depend on where they differ.
function same(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

// Returns { body } when the request may proceed, or { response } to send back at once.
export async function guard(request, env) {
  const retry = await overLimit(request, env);
  if (retry) {
    return { response: reply(429, { "retry-after": String(retry) }) };
  }
  if (request.method !== "POST") return { response: reply(405) };
  const key = request.headers.get("x-app-key") || "";
  if (!env || !env.APP_KEY || !key || !same(key, env.APP_KEY)) return { response: reply(401) };
  // A declared length over the cap is refused before the body is read; the real size is checked in bytes.
  if (Number(request.headers.get("content-length")) > MAX_BODY) return { response: reply(400) };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) return { response: reply(400) };
  try {
    const body = JSON.parse(text);
    if (typeof body !== "object" || body === null || Array.isArray(body)) return { response: reply(400) };
    return { body };
  } catch (err) {
    return { response: reply(400) };
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
