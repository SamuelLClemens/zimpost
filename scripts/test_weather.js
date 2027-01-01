// Runs with: jsc -m scripts/test_weather.js (macOS) or node via check.py. Exercises functions/api/weather.js
// with stand-ins for Request, Response, fetch and the edge cache. No real network request is made.
import "./jsc_shims.js";
import { onRequest, cleanCoords, cleanName, pick, pickGeo, KINDS } from "../functions/api/weather.js";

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
globalThis.TextDecoder = class { decode(b) { let t = ""; for (let i = 0; i < b.length; i += 4096) t += String.fromCharCode(...b.subarray(i, i + 4096)); return t; } };
// A stand-in digest: not SHA-256, but it differs per input, which is what the test needs.
Object.defineProperty(globalThis, "crypto", { configurable: true, writable: true, value: { subtle: { digest: async (_a, bytes) => {
  let h = 5381; for (const b of bytes) h = ((h * 33) ^ b) >>> 0;
  return Uint8Array.from([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]).buffer;
} } } });
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) || null, put: async (r, res) => { store.set(r.url, res); } } };

let calls = [];
let reply = () => new Res("{}");
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  const r = reply(url);
  // fetchText reads a stream; give the stand-in a one-chunk reader.
  const bytes = new TextEncoder().encode(String(r.body));
  r.body = { getReader: () => { let sent = false; return { read: async () => (sent ? { done: true } : (sent = true, { done: false, value: bytes })), cancel: async () => {} }; } };
  r.headers = { get: () => "application/json" };
  return r;
};

const env = { APP_KEY: "k-test" };
const req = (method, key, body) => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => JSON.stringify(body) });
let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const call = async (r) => { const res = await onRequest({ request: r, env }); return { status: res.status, body: res.body ? JSON.parse(res.body) : null }; };
const post = (body, key = "k-test") => call(req("POST", key, body));

eq("rounds to 2 decimals", cleanCoords(13.756331, 100.501765), { lat: 13.76, lon: 100.5 });
eq("out of range refused", [cleanCoords(91, 0), cleanCoords(0, 181), cleanCoords(NaN, 0), cleanCoords("1", 2)], [null, null, null, null]);
eq("name cleaned", [cleanName("  Chiang   Mai<script> "), cleanName("x"), cleanName("a".repeat(121)), cleanName(5)], ["Chiang Mai script", null, null, null]);
eq("pick keeps named keys only", pick({ current: { a: 1 }, secret: "x", error: false }, ["current"]), { current: { a: 1 } });
eq("pick refuses an error body", pick({ error: true, reason: "x" }, ["current"]), null);
eq("geo reduced", pickGeo({ results: [{ name: "Paris", admin1: "IDF", country: "France", latitude: 48.8566, longitude: 2.3522, population: 1 }] }),
  { name: "Paris", region: "IDF", country: "France", lat: 48.86, lon: 2.35 });

eq("GET refused", (await call(req("GET", "k-test", {}))).status, 405);
eq("no key is 401", (await post({ kind: "air", lat: 1, lon: 2 }, "")).status, 401);
eq("unknown kind 400", (await post({ kind: "evil", lat: 1, lon: 2 })).status, 400);
eq("proto key 400", (await post({ kind: "__proto__", lat: 1, lon: 2 })).status, 400);
eq("bad coords 400", (await post({ kind: "forecast", lat: "x", lon: 2 })).status, 400);
eq("bad name 400", (await post({ kind: "geo", name: "" })).status, 400);
eq("nothing fetched for refused requests", calls.length, 0);

reply = () => new Res(JSON.stringify({ current: { temperature_2m: 20 }, hourly: { time: [] }, daily: { time: [] }, utc_offset_seconds: 3600, timezone: "Asia/Bangkok", generationtime_ms: 1, elevation: 9 }));
const f = await post({ kind: "forecast", lat: 13.756331, lon: 100.501765 });
eq("forecast ok, fields only", [f.status, Object.keys(f.body).sort()], [200, ["age", "cached", "current", "daily", "fetchedAt", "hourly", "timezone", "utc_offset_seconds"]]);
const u = new URL(calls[0].url);
eq("asks the fixed host with rounded place", [u.hostname, u.pathname, u.searchParams.get("latitude"), u.searchParams.get("longitude")], ["api.open-meteo.com", "/v1/forecast", "13.76", "100.5"]);
eq("four models asked", u.searchParams.get("models"), "ecmwf_ifs025,gfs_seamless,icon_seamless,ukmo_seamless");
eq("no key or app key sent upstream", /key|apikey/i.test(calls[0].url) || JSON.stringify(calls[0].init.headers).includes("k-test"), false);
const again = await post({ kind: "forecast", lat: 13.7563, lon: 100.5018 });
eq("same rounded place is a cache hit", [again.body.cached, calls.length], [true, 1]);

reply = () => new Res(JSON.stringify({ current: { us_aqi: 40 }, extra: 1 }));
eq("air host", [(await post({ kind: "air", lat: 1, lon: 2 })).status, new URL(calls[1].url).hostname], [200, "air-quality-api.open-meteo.com"]);
reply = () => new Res(JSON.stringify({ current: { wave_height: 1 }, latitude: 1, longitude: 2 }));
eq("marine host", [(await post({ kind: "marine", lat: 1, lon: 2 })).status, new URL(calls[2].url).hostname], [200, "marine-api.open-meteo.com"]);
reply = () => new Res(JSON.stringify({ results: [{ name: "Paris", latitude: 48.8566, longitude: 2.3522 }] }));
const g = await post({ kind: "geo", name: "Paris" });
eq("geo ok", [g.status, g.body.place.lat, new URL(calls[3].url).hostname], [200, 48.86, "geocoding-api.open-meteo.com"]);
reply = () => new Res(JSON.stringify({ error: true, reason: "bad" }), { status: 400 });
eq("upstream error is 502", (await post({ kind: "forecast", lat: 5, lon: 5 })).status, 502);
reply = () => new Res("x".repeat(1024 * 1024 + 10));
eq("oversize upstream is 502", (await post({ kind: "forecast", lat: 6, lon: 6 })).status, 502);
eq("only the four kinds", Object.keys(KINDS).sort(), ["air", "forecast", "marine"]);

if (failed) throw new Error(`${failed} FAILED`);
print("weather: all ok");
