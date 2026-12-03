// Runs with: jsc -m scripts/test_fx.js (macOS, no Node). Exercises functions/api/fx.js with stand-ins
// for Request, Response, fetch and the edge cache. No real network request is made.
// Proof of the live 12 hour edge cache needs two requests against a Pages deploy (see the PR).
import { onRequest, clean, TTL_S, SOURCE } from "../functions/api/fx.js";

class Res {
  constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; this.headers = new Map(Object.entries((init && init.headers) || {})); this.ok = this.status < 300; }
  async text() { return String(this.body); }
  async json() { return JSON.parse(String(this.body)); }
}
globalThis.Response = Res;
globalThis.Request = class { constructor(url) { this.url = url; } };
globalThis.AbortController = class { constructor() { this.signal = {}; } abort() {} };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
if (typeof TextEncoder === "undefined") {
  globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
}
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) || null, put: async (r, res) => { store.set(r.url, res); } } };

const good = { result: "success", base_code: "USD", time_last_update_unix: 1764720000, time_next_update_unix: 1764806400,
  rates: { USD: 1, EUR: 0.86, ILS: 3.27, JPY: 155.2, BAD: "x", lower: 2, NEG: -1 } };
let calls = [];
let reply = () => new Res(JSON.stringify(good));
globalThis.fetch = async (url, init) => { calls.push({ url, init }); return reply(); };

const env = { APP_KEY: "k-test" };
const req = (method, key, body = "{}") => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => body });
let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const call = async (r) => { const res = await onRequest({ request: r, env }); return { status: res.status, body: res.body ? JSON.parse(res.body) : null, headers: res.headers }; };

eq("GET is refused", (await call(req("GET", "k-test"))).status, 405);
eq("no key is 401", (await call(req("POST", ""))).status, 401);
eq("wrong key is 401", (await call(req("POST", "nope"))).status, 401);
eq("bad JSON is 400", (await call(req("POST", "k-test", "{x"))).status, 400);
eq("nothing fetched for refused requests", calls.length, 0);

const first = await call(req("POST", "k-test"));
eq("first request fetches", [first.status, first.body.cached, calls.length], [200, false, 1]);
eq("asks the source", calls[0].url, SOURCE);
eq("edge cache TTL is 12 h", calls[0].init.cf, { cacheTtl: 43200, cacheEverything: true });
eq("only clean rates", first.body.rates, { USD: 1, EUR: 0.86, ILS: 3.27, JPY: 155.2 });
eq("dates in ms", [first.body.updated, first.body.next], [1764720000000, 1764806400000]);
eq("answer to the phone is not cached by the browser", first.headers.get("cache-control"), "no-store");
const entry = store.get("https://zimpost-cache.invalid/fx/v1/usd");
eq("edge entry kept 12 h", entry && entry.headers.get("cache-control"), `public, max-age=${TTL_S}`);

const second = await call(req("POST", "k-test"));
eq("second request is served from the edge cache", [second.status, second.body.cached, calls.length], [200, true, 1]);

// An entry older than 12 h is refetched even if the cache still returns it.
const old = JSON.parse(entry.body);
old.fetched = Date.now() - (TTL_S * 1000 + 1000);
store.set("https://zimpost-cache.invalid/fx/v1/usd", new Res(JSON.stringify(old)));
const third = await call(req("POST", "k-test"));
eq("stale entry is refetched", [third.body.cached, calls.length], [false, 2]);

store.clear();
reply = () => new Res("oops", { status: 500 });
eq("upstream failure is 502", (await call(req("POST", "k-test"))).status, 502);
reply = () => new Res(JSON.stringify({ ...good, rates: { EUR: 0.9 } }));
eq("an answer without USD = 1 is refused", (await call(req("POST", "k-test"))).status, 502);
eq("clean refuses an error result", clean({ result: "error" }), null);

if (failed) throw new Error(`${failed} failed`);
print("all passed");
