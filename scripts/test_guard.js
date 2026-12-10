// Runs with: jsc -m scripts/test_guard.js. The best-effort rate limit in functions/_lib/guard.js (ZP-S1),
// on the mock environment. Fake addresses from the documentation ranges only; no real request.
import { env, KEY, eq, req, clearCache, cacheKeys, finish } from "./test_api_env.js";
import { guard } from "../functions/_lib/guard.js";

const A = "203.0.113.7", B = "203.0.113.8";
const from = (ip, key = KEY, extra = {}) => req("POST", key, "{}", ip ? { "cf-connecting-ip": ip, ...extra } : extra);
const status = async (request, e = env) => { const r = await guard(request, e); return r.response ? r.response.status : 200; };
const realNow = Date.now;
let clock = 1_700_000_000_000;
Date.now = () => clock;

let early = 0;
for (let i = 1; i <= 60; i++) if (await status(from(A)) !== 200) early = i;
eq("calls 1 to 60 in a minute all pass", early, 0);
const over = await guard(from(A), env);
eq("the 61st call in a minute is 429", over.response.status, 429);
eq("429 carries Retry-After in seconds, 1 to 60", [Number(over.response.headers.get("retry-after")) >= 1, Number(over.response.headers.get("retry-after")) <= 60], [true, true]);
eq("429 body is a bare code", JSON.parse(over.response.body).error, "rate_limited");
eq("a wrong key has its own bucket, so it is not 429 yet", await status(from(A, "wrong")), 401);
let bad = 0; for (let i = 0; i < 12; i++) if (await status(from(A, "wrong")) === 429) bad++;
eq("a wrong key is limited to 10 a minute (the 11th of 13 on)", bad, 3);
eq("wrong-key calls did not touch the right-key count", await status(from(A)), 429);
eq("a different address is not limited", await status(from(B)), 200);
eq("the cache key never holds the address", cacheKeys().some((k) => k.includes(A) || k.includes(B)), false);
eq("a spoofed x-forwarded-for does not move the count", await status(from(A, KEY, { "x-forwarded-for": "198.51.100.1" })), 429);
eq("with no cf-connecting-ip nothing is counted, x-forwarded-for is ignored (local runs only)", await status(from(null, KEY, { "x-forwarded-for": "198.51.100.2" })), 200);
clock += 60 * 1000;
eq("the count starts again in the next minute", await status(from(A)), 200);

// IPv6: one /64 is one bucket, however it is written.
clearCache();
const v6 = ["2001:db8:1:2::1", "2001:0db8:0001:0002:ffff:0:0:9", "2001:DB8:1:2:abcd::"];
let last = 200; for (let i = 0; i < 61; i++) last = await status(from(v6[i % 3]));
eq("three spellings and hosts of one /64 share a count (61st is 429)", last, 429);
eq("another /64 is a different bucket", await status(from("2001:db8:1:3::1")), 200);

// Existing answers are unchanged for a caller under the limit.
clearCache();
eq("under the limit a wrong key is still 401", await status(from(A, "wrong")), 401);
eq("under the limit a good call still returns the body", (await guard(from(A), env)).body, {});
eq("under the limit a GET is still 405", await status({ ...req("GET", KEY), headers: { get: (n) => (n === "cf-connecting-ip" ? A : null) } }), 405);

// Fails open: a storage fault must not take the site down.
const saved = globalThis.caches;
globalThis.caches = { default: { match: async () => { throw new Error("cache down"); }, put: async () => { throw new Error("cache down"); } } };
for (let i = 0; i < 70; i++) if (await status(from(A)) !== 200) eq("a Cache API fault lets every call through", i, "all");
eq("a Cache API fault lets call 71 through", await status(from(A)), 200);
globalThis.caches = { default: { match: async () => null, put: async () => { throw new Error("full"); } } };
eq("a failed write lets the call through", await status(from(A)), 200);
globalThis.caches = saved;
Date.now = realNow;
finish("rate limit");
