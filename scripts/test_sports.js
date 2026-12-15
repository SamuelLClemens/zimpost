// Runs with: jsc -m scripts/test_sports.js (macOS, no Node). Exercises functions/api/sports.js and
// site/js/lib/sports-data.js with stand-ins for Request, Response, fetch and the edge cache. No real
// network request is made. Team names are made up. Live data was checked by hand on 2026-12-04.
import "./jsc_shims.js";
import { onRequest, validLeagues, cleanEvent, MAX_LEAGUES, HOST } from "../functions/api/sports.js";
import * as sd from "../site/js/lib/sports-data.js";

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

const mk = (h, a, hs, as, extra = {}) => ({ strHomeTeam: h, strAwayTeam: a, intHomeScore: hs, intAwayScore: as, strTimestamp: "2026-12-03T20:00:00", dateEvent: "2026-12-03", strLeagueBadge: "https://x/badge.png", intRound: "13", strSeason: "2026-2027", strLeague: "Demo League", strSport: "Soccer", ...extra });
let calls = [];
let roundless = false;
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  if (url.includes("eventspastleague")) return upRes({ events: [mk("A", "B", "1", "0", roundless ? { intRound: "0" } : {})] });
  if (url.includes("eventsnextleague")) return upRes({ events: [mk("C", "D", null, null)] });
  if (url.includes("eventsround")) return upRes({ events: [mk("A", "B", "1", "0"), mk("E", "F", "2", "2")] });
  if (url.includes("eventsday")) return upRes({ events: [mk("G", "H", "90", "88")] });
  return upRes({});
};
const env = { APP_KEY: "k-test" };

eq("GET is refused", (await call(req("GET", "k-test"))).status, 405);
eq("no key is 401", (await call(req("POST", ""))).status, 401);
eq("bad JSON is 400", (await call(req("POST", "k-test", "{x"))).status, 400);
eq("no leagues is 400", (await ask({})).status, 400);
eq("bad id is 400", (await ask({ leagues: ["12a"] })).status, 400);
eq("id with a slash is 400", (await ask({ leagues: ["1/../2"] })).status, 400);
eq("over the cap is 400", (await ask({ leagues: Array.from({ length: MAX_LEAGUES + 1 }, (_, i) => String(i + 1)) })).status, 400);
eq("nothing fetched for refused requests", calls.length, 0);
eq("valid leagues merge duplicates", validLeagues(["4328", 4328, "4387"]), ["4328", "4387"]);

const first = await ask({ leagues: ["4328"] });
const it = first.body.items[0];
eq("round results and next fixture", [first.status, it.label, it.results.length, it.fixtures.length], [200, "Round 13", 2, 1]);
eq("results are Final with scores", [it.results[0].status, it.results[0].homeScore, it.results[0].awayScore], ["Final", 1, 0]);
eq("fixture is Scheduled, no score", [it.fixtures[0].status, it.fixtures[0].homeScore], ["Scheduled", null]);
eq("no badge field is passed on", JSON.stringify(first.body).includes("badge"), false);
eq("only the score host, https", calls.every((c) => c.url.startsWith("https://" + HOST + "/")), true);
eq("test key used when no secret", calls[0].url.includes("/json/123/"), true);
eq("no league id in any cache key", [...store.keys()].some((k) => /4328/.test(k)), false);
const n = calls.length;
await ask({ leagues: ["4328"] });
eq("second request comes from the cache", calls.length, n);

store.clear(); calls = []; roundless = true;
const rl = (await ask({ leagues: ["4387"] })).body.items[0];
eq("no rounds: last two days", [rl.label, calls.filter((c) => c.url.includes("eventsday")).length, rl.results.length], ["Last two days", 2, 2]);
roundless = false;

store.clear(); calls = [];
globalThis.fetch = async () => upRes({}, 429);
eq("429 becomes rate_limited, 502", (await ask({ leagues: ["4328"] })).status, 502);
store.clear();
globalThis.fetch = async () => upRes({ events: null });
eq("empty league is not an error", (await ask({ leagues: ["4328"] })).body.items[0].results, []);
eq("score needs both sides", cleanEvent({ strHomeTeam: "A", strAwayTeam: "B", intHomeScore: "1", intAwayScore: null }).status, "Scheduled");
eq("event needs both teams", cleanEvent({ strHomeTeam: "A" }), null);

let d = sd.addLeague(sd.emptyDoc(), "4328").doc;
eq("add known league", d.leagues, ["4328"]);
eq("unknown league refused", sd.addLeague(d, "999").error, "bad");
eq("duplicate refused", sd.addLeague(d, "4328").error, "dup");
for (const id of ["4387", "4391", "4424"]) d = sd.addLeague(d, id).doc;
eq("cap of four", sd.addLeague(d, "4380").error, "full");
eq("remove keeps the others", sd.removeLeague(d, "4328").leagues, ["4387", "4391", "4424"]);
eq("normalise drops junk", sd.normalise({ leagues: ["x", "4328", "4328"] }).leagues, ["4328"]);
eq("score text", [sd.scoreText({ status: "Final", homeScore: 2, awayScore: 1 }), sd.scoreText({ status: "Scheduled" })], ["2 - 1", "vs"]);
print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error("test failures");
