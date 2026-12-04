// Runs with: jsc -m scripts/test_archive.js (macOS, no Node). Exercises functions/api/archive.js with stand-ins
// for Request, Response and fetch. No real network request is made. The live Wayback answer needs a Pages deploy.
import "./jsc_shims.js";
import { onRequest as archive, cleanUrl, cleanAnswer } from "../functions/api/archive.js";

class Headers_ {
  constructor(init) { this.m = new Map(Object.entries(init || {}).map(([k, v]) => [k.toLowerCase(), v])); }
  get(n) { const v = this.m.get(String(n).toLowerCase()); return v === undefined ? null : v; }
  entries() { return this.m.entries(); }
}
class Res {
  constructor(body, init) {
    this.body = body; this.status = (init && init.status) || 200; this.ok = this.status < 300;
    this.headers = new Headers_((init && init.headers) || {});
  }
  async text() { return String(this.body); }
  async json() { return JSON.parse(String(this.body)); }
}
globalThis.Response = Res;
globalThis.Request = class { constructor(url) { this.url = url; } };
globalThis.AbortController = class { constructor() { this.signal = {}; } abort() {} };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.TextDecoder = class { decode(b) { return String.fromCharCode(...b); } };
globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
// A stand-in digest: not SHA-256, but it hides the text and differs per input, which is what the test needs.
// defineProperty, not assignment: Node exposes crypto through a getter that an assignment cannot replace.
Object.defineProperty(globalThis, "crypto", { configurable: true, writable: true, value: { subtle: { digest: async (_a, bytes) => {
  let h = 5381; for (const b of bytes) h = ((h * 33) ^ b) >>> 0;
  return Uint8Array.from([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]).buffer;
} } } });
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) || null, put: async (r, res) => { store.set(r.url, res); } } };

// A body that reads in one chunk, like a fetch Response.
const bodyOf = (text) => { let sent = false; return { getReader: () => ({ read: async () => (sent ? { done: true } : (sent = true, { done: false, value: Uint8Array.from(text, (c) => c.charCodeAt(0) & 255) })), cancel: async () => {} }) }; };
const feedRes = (text = "<rss><channel><item><title>x</title></item></channel></rss>", status = 200, headers = {}) => {
  const r = new Res(text, { status, headers }); r.body = bodyOf(text); return r;
};
let calls = [];
let reply = () => feedRes();
globalThis.fetch = async (url, init) => { calls.push({ url, init }); return reply(url); };

const env = { APP_KEY: "k-test" };
const req = (method, key, body = "{}") => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => body });
let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const call = async (fn, r) => { const res = await fn({ request: r, env }); return { status: res.status, body: res.body ? JSON.parse(res.body) : null }; };
const ask = (fn, body, key = "k-test") => call(fn, req("POST", key, JSON.stringify(body)));


const WB = (url = "http://web.archive.org/web/20261203054500/https://www.bbc.co.uk/news/world-1", ts = "20261203054500") => JSON.stringify({ archived_snapshots: { closest: { available: true, url, timestamp: ts, status: "200" } } });
eq("GET is refused", (await call(archive, req("GET", "k-test"))).status, 405);
eq("no key is 401", (await call(archive, req("POST", ""))).status, 401);
eq("no url is 400", (await ask(archive, {})).status, 400);
eq("a url that is not a string is 400", (await ask(archive, { url: 5 })).status, 400);
eq("http is refused", (await ask(archive, { url: "http://www.bbc.co.uk/news/1" })).status, 400);
eq("a host off the catalogue is refused", (await ask(archive, { url: "https://example.com/a" })).status, 400);
eq("a look-alike host is refused", (await ask(archive, { url: "https://bbc.co.uk.evil.example/a" })).status, 400);
eq("credentials in the url are refused", (await ask(archive, { url: "https://user:pw@www.bbc.co.uk/a" })).status, 400);
eq("cleanUrl keeps a catalogue address", cleanUrl("https://www.bbc.co.uk/news/world-1"), "https://www.bbc.co.uk/news/world-1");
calls = [];
reply = () => feedRes(WB());
const ok = await ask(archive, { url: "https://www.bbc.co.uk/news/world-1" });
eq("a copy is found", ok.body, { found: true, url: "https://web.archive.org/web/20261203054500/https://www.bbc.co.uk/news/world-1", at: "2026-12-03T05:45:00Z" });
eq("one request goes out, to archive.org only", [calls.length, new URL(calls[0].url).hostname], [1, "archive.org"]);
eq("the story address is in the Archive URL, not in the request body", calls[0].init && calls[0].init.body === undefined, true);
reply = () => feedRes("{}");
eq("an empty answer means none", (await ask(archive, { url: "https://www.bbc.co.uk/news/world-1" })).body, { found: false });
reply = () => feedRes(WB("https://evil.example/x"));
eq("a copy address off archive.org is dropped", (await ask(archive, { url: "https://www.bbc.co.uk/news/world-1" })).body, { found: false });
reply = () => feedRes("nope", 429);
eq("rate limit is 429 busy", [(await ask(archive, { url: "https://www.bbc.co.uk/news/world-1" })).status], [429]);
reply = () => feedRes("not json");
eq("bad JSON is 502", (await ask(archive, { url: "https://www.bbc.co.uk/news/world-1" })).status, 502);
eq("cleanAnswer without a timestamp keeps the copy", cleanAnswer(JSON.parse(WB(undefined, ""))).at, null);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
