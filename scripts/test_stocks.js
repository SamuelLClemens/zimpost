// Runs with: jsc -m scripts/test_stocks.js (macOS, no Node). Exercises functions/api/stocks.js and
// site/js/lib/stocks-data.js with stand-ins for Request, Response, fetch and the edge cache. No real
// network request is made. Symbols here are made up. Live prices were NOT compared with the source.
import "./jsc_shims.js";
import { onRequest, validSymbols, cleanQuote, cleanRatings, MAX_SYMBOLS, validQuery, cleanMatches, MAX_MATCHES } from "../functions/api/stocks.js";
import * as sd from "../site/js/lib/stocks-data.js";

class Res {
  constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; this.ok = this.status < 300; this.headers = { get: () => null }; }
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
// defineProperty, not assignment: Node exposes crypto through a getter that an assignment cannot replace.
Object.defineProperty(globalThis, "crypto", { configurable: true, writable: true, value: { subtle: { digest: async (_a, bytes) => {
  let h = 5381; for (const b of bytes) h = ((h * 33) ^ b) >>> 0;
  return Uint8Array.from([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]).buffer;
} } } });
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) || null, put: async (r, res) => { store.set(r.url, res); } } };
const bodyOf = (text) => { let sent = false; return { getReader: () => ({ read: async () => (sent ? { done: true } : (sent = true, { done: false, value: Uint8Array.from(text, (c) => c.charCodeAt(0) & 255) })), cancel: async () => {} }) }; };
const upRes = (obj, status = 200) => { const t = JSON.stringify(obj); const r = new Res(t, { status }); r.body = bodyOf(t); r.headers = { get: () => "application/json" }; return r; };

const QUOTE = { c: 12.5, d: 0.5, dp: 4.17, h: 13, l: 12, o: 12.1, pc: 12, t: 1764720000 };
const METRIC = { metric: { "52WeekHigh": 20, "52WeekLow": 8, "10DayAverageTradingVolume": 3.2, marketCapitalization: 2500 } };
const RATINGS = [{ period: "2026-12-01", strongBuy: 4, buy: 6, hold: 3, sell: 0, strongSell: 1, symbol: "DEMO" }];
let calls = [];
let reply = (url) => (url.includes("/quote") ? upRes(QUOTE) : url.includes("/stock/metric") ? upRes(METRIC) : upRes(RATINGS));
globalThis.fetch = async (url, init) => { calls.push({ url, init }); return reply(url); };

const env = { APP_KEY: "k-test", FINNHUB_KEY: "fh-test-token" };
const req = (method, key, body = "{}") => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => body });
let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const call = async (r, e = env) => { const res = await onRequest({ request: r, env: e }); return { status: res.status, body: res.body ? JSON.parse(res.body) : null }; };
const ask = (body, e = env, key = "k-test") => call(req("POST", key, JSON.stringify(body)), e);

eq("GET is refused", (await call(req("GET", "k-test"))).status, 405);
eq("no key is 401", (await call(req("POST", ""))).status, 401);
eq("wrong key is 401", (await call(req("POST", "nope"))).status, 401);
eq("bad JSON is 400", (await call(req("POST", "k-test", "{x"))).status, 400);
eq("no symbols is 400", (await ask({})).status, 400);
eq("bad symbol is 400", (await ask({ symbols: ["ok", "a b"] })).status, 400);
eq("symbol with a slash is 400", (await ask({ symbols: ["A/B"] })).status, 400);
eq("over the cap is 400", (await ask({ symbols: Array.from({ length: MAX_SYMBOLS + 1 }, (_, i) => `S${i}`) })).status, 400);
eq("nothing fetched for refused requests", calls.length, 0);

const off = await ask({ symbols: ["DEMO"] }, { APP_KEY: "k-test" });
eq("no source key: not_configured, 503", [off.status, off.body.error], [503, "not_configured"]);
eq("no source key: zero fetches", calls.length, 0);

const first = await ask({ symbols: ["demo", "DEMO", "TEST.B"] });
eq("first request ok, duplicates merged", [first.status, first.body.items.map((i) => i.symbol)], [200, ["DEMO", "TEST.B"]]);
eq("quote fields", [first.body.items[0].price, first.body.items[0].change, first.body.items[0].pct], [12.5, 0.5, 4.17]);
eq("quote only without detail", [calls.length, first.body.items[0].ratings === undefined], [2, true]);
eq("token in the header", calls[0].init.headers["X-Finnhub-Token"], "fh-test-token");
eq("token absent from every URL", calls.some((c) => c.url.includes("fh-test-token") || /token=/i.test(c.url)), false);
eq("only finnhub.io, https", calls.every((c) => c.url.startsWith("https://finnhub.io/")), true);
eq("no ticker in any cache key", [...store.keys()].some((k) => /DEMO|TEST/i.test(k)), false);

const again = await ask({ symbols: ["DEMO"] });
eq("second request comes from the cache", [again.body.items[0].price, calls.length], [12.5, 2]);

calls = [];
const det = await ask({ symbols: ["DEMO"], detail: true });
const it = det.body.items[0];
eq("detail adds 52 week and volume", [it.hi52, it.lo52, it.avgVol], [20, 8, 3.2]);
eq("detail adds the provider's counts with provider and period", [it.ratings.provider, it.ratings.period, it.ratings.rows.map((r) => r.n)], ["Finnhub", "2026-12-01", [4, 6, 3, 0, 1]]);

store.clear();
calls = [];
reply = () => upRes({ c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0, t: 0 });
eq("unknown symbol: no_data, not a zero price", (await ask({ symbols: ["NOPE"] })).body.items, [{ symbol: "NOPE", error: "no_data" }]);
reply = () => upRes({ junk: true });
eq("junk from the source: no_data", (await ask({ symbols: ["NOPE"] })).body.items[0].error, "no_data");
reply = () => upRes({}, 429);
eq("429 is rate_limited", (await ask({ symbols: ["NOPE"] })).body.error, "rate_limited");
reply = () => upRes({}, 403);
eq("403 is source_refused", (await ask({ symbols: ["NOPE"] })).body.error, "source_refused");
reply = () => upRes({}, 500);
eq("500 gives a per-item error", (await ask({ symbols: ["NOPE"] })).body.items[0].error, "fetch_failed");

eq("validSymbols trims and upper-cases", validSymbols([" ab "]), ["AB"]);
eq("cleanQuote refuses NaN", cleanQuote({ c: NaN }), null);
eq("cleanRatings refuses an empty set", cleanRatings([{ period: "2026-12-01" }]), null);

const cleanMetricCap = () => det.body.items[0].cap;
// Client helpers
let d = sd.emptyDoc();
eq("add a pick", sd.addPick(d, " demo ").doc.picks, ["DEMO"]);
d = sd.addPick(d, "demo").doc;
eq("duplicate refused", sd.addPick(d, "DEMO").error, "dup");
eq("bad symbol refused", sd.addPick(d, "a b").error, "bad");
let full = d;
for (let i = 0; i < 12; i++) full = (sd.addPick(full, `S${i}`).doc) || full;
eq("list holds at most 10", full.picks.length, sd.MAX_PICKS);
d = sd.recordDay(d, [{ symbol: "DEMO", price: 10 }], "2026-12-01");
d = sd.recordDay(d, [{ symbol: "DEMO", price: 11 }], "2026-12-01");
d = sd.recordDay(d, [{ symbol: "DEMO", price: 12 }], "2026-12-02");
eq("one reading a day, last wins", d.days.DEMO, [["2026-12-01", 11], ["2026-12-02", 12]]);
eq("no line under three days", sd.historySvg(d.days.DEMO), "");
d = sd.recordDay(d, [{ symbol: "DEMO", price: 9 }], "2026-12-03");
eq("a line from three days", sd.historySvg(d.days.DEMO).startsWith("<svg"), true);
// The day is the quote's own trade day (2026-12-04 21:00 UTC), not the phone's day.
const tDay = sd.recordDay(sd.addPick({ picks: [], days: {} }, "DEMO").doc, [{ symbol: "DEMO", price: 5, t: Date.UTC(2026, 11, 4, 21) / 1000 }], "2026-12-05");
eq("reading keeps the market day", tDay.days.DEMO, [["2026-12-04", 5]]);
eq("remove drops the readings", sd.removePick(d, "DEMO").days, {});
eq("change text", sd.fmtChange({ change: -0.5, pct: -1.25 }), { text: "-0.50 (-1.25%)", dir: "down" });
eq("change n/a", sd.fmtChange({}).dir, "flat");
eq("range bar needs a range", sd.rangeSvg({ low: 1, high: 1, price: 1 }), "");
eq("ratings rows scale to the largest", sd.ratingsRows({ rows: [{ label: "A", n: 2 }, { label: "B", n: 4 }] }).map((r) => r.w), [50, 100]);

eq("market cap from the metric", cleanMetricCap(), 2500);
eq("sma needs N readings", sd.sma([["a", 1], ["b", 2]], 5), null);
eq("sma above", sd.sma([["a", 1], ["b", 2], ["c", 6]], 3), { n: 3, avg: 3, last: 6, side: "above" });
eq("sma below", sd.sma([["a", 5], ["b", 4], ["c", 3]], 3).side, "below");
eq("indicator choices are fixed", [sd.setIndicator(sd.emptyDoc(), 20).sma, sd.setIndicator(sd.emptyDoc(), 7).sma], [20, 0]);
eq("cap text", [sd.fmtCap(2500), sd.fmtCap(250000), sd.fmtCap(null)], ["2.5 billion", "250.0 billion", "n/a"]);

// Name search. Company names and symbols here are made up.
const LOOKUP = { count: 5, result: [
  { description: "DEMO CORP LONDON", displaySymbol: "DEMO.L", symbol: "DEMO.L", type: "Common Stock" },
  { description: "DEMO CORP", displaySymbol: "DEMO", symbol: "demo", type: "Common Stock" },
  { description: "DEMO CORP", displaySymbol: "DEMO", symbol: "DEMO", type: "Common Stock" },
  { description: "", displaySymbol: "NONAME", symbol: "NONAME", type: "" },
  { description: "BAD SYMBOL", displaySymbol: "A B", symbol: "A B/C", type: "" },
] };
eq("query is trimmed and squeezed", validQuery("  demo   corp "), "demo corp");
eq("query refuses a slash, an empty text and a long text", [validQuery("a/b"), validQuery("  "), validQuery("x".repeat(41))], ["", "", ""]);
eq("matches: valid only, no repeats, plain symbols first", cleanMatches(LOOKUP), [{ symbol: "DEMO", name: "DEMO CORP", type: "Common Stock" }, { symbol: "DEMO.L", name: "DEMO CORP LONDON", type: "Common Stock" }]);
eq("matches are capped", cleanMatches({ result: Array.from({ length: 30 }, (_, i) => ({ symbol: `S${i}`, description: `Co ${i}` })) }).length, MAX_MATCHES);
eq("matches from junk", cleanMatches(null), []);
store.clear();
calls = [];
const before = reply;
reply = (url) => (url.includes("/search?q=") ? upRes(LOOKUP) : before(url));
eq("bad search text is 400", (await ask({ search: "<script>" })).status, 400);
eq("search without the source key is 503", (await ask({ search: "demo" }, { APP_KEY: "k-test" })).status, 503);
eq("nothing fetched for refused searches", calls.length, 0);
const s1 = await ask({ search: "Demo Corp" });
eq("search answers matches", [s1.status, s1.body.matches.length, s1.body.matches[0].symbol], [200, 2, "DEMO"]);
eq("search goes to the allowed host with the key in a header", [calls.length, calls[0].url.startsWith("https://finnhub.io/api/v1/search?q=demo%20corp"), calls[0].url.includes("fh-test-token")], [1, true, false]);
eq("the cache address does not hold the typed text", [...store.keys()].some((k) => /demo/i.test(k)), false);
await ask({ search: "demo  corp" });
eq("the same search is served from the cache", calls.length, 1);
reply = () => upRes({}, 403);
const s2 = await ask({ search: "other" });
eq("a refused search is 502 source_refused", [s2.status, s2.body.error], [502, "source_refused"]);
reply = before;
const named = sd.addPick(sd.emptyDoc(), "demo", " Demo Corp ").doc;
eq("a pick keeps its company name", named.names, { DEMO: "Demo Corp" });
eq("names survive normalise only for picks", sd.normalise({ picks: ["DEMO"], names: { DEMO: "Demo Corp", GONE: "x" } }).names, { DEMO: "Demo Corp" });
eq("remove drops the name", sd.removePick(named, "DEMO").names, {});
eq("an old doc without names still loads", sd.normalise({ picks: ["DEMO"] }).names, {});
print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error("test failures");
