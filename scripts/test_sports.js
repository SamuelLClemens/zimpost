// Runs with: jsc -m scripts/test_sports.js (macOS, no Node). Exercises functions/api/sports.js and
// site/js/lib/sports-data.js with stand-ins for Request, Response, fetch and the edge cache. No real
// network request is made. Team names are made up. Live data was checked by hand on 2026-12-04.
import "./jsc_shims.js";
import { onRequest, validLeagues, cleanEvent, MAX_LEAGUES, HOST } from "../functions/api/sports.js";
import * as sd from "../site/js/lib/sports-data.js";
import * as ta from "../site/js/lib/team-art.js";
import * as nfl from "../site/js/art/nfl.js";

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

// Source refuses after a good answer: the last good rows are served, not an error.
store.clear(); calls = [];
globalThis.fetch = async (url) => (url.includes("eventspastleague") ? upRes({ events: [mk("A", "B", "1", "0")] }) : url.includes("eventsnextleague") ? upRes({ events: [mk("C", "D", null, null)] }) : upRes({ events: [mk("A", "B", "1", "0")] }));
await ask({ leagues: ["4328"] });
for (const [k, v] of store) { const o = JSON.parse(v.body); o.fetchedAt -= 3 * 60 * 60 * 1000; store.set(k, new Res(JSON.stringify(o), { status: 200 })); }
globalThis.fetch = async () => upRes({}, 429);
const stale = await ask({ leagues: ["4328"] });
eq("429 after a good answer serves the old rows", [stale.status, stale.body.items[0].results.length, stale.body.items[0].error || null], [200, 1, null]);

// One league refused, one fine: the answer holds both, the failed one carries its error.
store.clear(); calls = [];
globalThis.fetch = async (url) => {
  calls.push(url);
  if (url.includes("id=4335") || url.includes("l=4335")) return upRes({}, 429);
  if (url.includes("eventspastleague")) return upRes({ events: [mk("A", "B", "1", "0")] });
  if (url.includes("eventsnextleague")) return upRes({ events: [mk("C", "D", null, null)] });
  return upRes({ events: [mk("A", "B", "1", "0")] });
};
const part = await ask({ leagues: ["4328", "4335", "4387"] });
eq("partial answer is 200 with per-league errors", [part.status, part.body.items.map((i) => i.error || "ok")], [200, ["ok", "rate_limited", "rate_limited"]]);
eq("no upstream call after the first 429", calls.filter((u) => u.includes("id=4387") || u.includes("l=4387")).length, 0);
store.clear();
globalThis.fetch = async () => upRes({}, 429);
eq("nothing readable and rate limited is still 502", (await ask({ leagues: ["4328", "4335"] })).status, 502);

// The collapsed card shows the newest final score.
const fin = { status: "Final", homeScore: 2, awayScore: 1, home: "Northgate", away: "Riverside" };
eq("headline shows a score", sd.headline(["4328"], [{ league: "4328", results: [fin] }], 1), "Northgate 2 - 1 Riverside");
eq("headline counts the others", sd.headline(["4328", "4387"], [{ league: "4328", results: [fin] }], 1), "Northgate 2 - 1 Riverside +1 more");
eq("headline skips a failed league", sd.headline(["4328", "4387"], [{ league: "4328", error: "x" }, { league: "4387", results: [fin] }], 1), "Northgate 2 - 1 Riverside +1 more");
eq("headline with nothing yet", sd.headline(["4328"], [], 0), "1 league, no scores yet");
eq("headline with no leagues", sd.headline([], [], 0), "No leagues yet");

let d = sd.addLeague(sd.emptyDoc(), "4328").doc;
eq("add known league", d.leagues, ["4328"]);
eq("unknown league refused", sd.addLeague(d, "999").error, "bad");
eq("duplicate refused", sd.addLeague(d, "4328").error, "dup");
for (const id of ["4387", "4391", "4424"]) d = sd.addLeague(d, id).doc;
eq("cap of four", sd.addLeague(d, "4380").error, "full");
eq("remove keeps the others", sd.removeLeague(d, "4328").leagues, ["4387", "4391", "4424"]);
eq("normalise drops junk", sd.normalise({ leagues: ["x", "4328", "4328"] }).leagues, ["4328"]);
eq("score text", [sd.scoreText({ status: "Final", homeScore: 2, awayScore: 1 }), sd.scoreText({ status: "Scheduled" })], ["2 - 1", "vs"]);
// DS-2C: short names and a steady colour per team.
eq("club letters dropped", [sd.shortName("Arsenal FC", "4328"), sd.shortName("AFC Bournemouth", "4328")], ["Arsenal", "Bournemouth"]);
eq("long city names shortened", [sd.shortName("Manchester United", "4328"), sd.shortName("Tottenham Hotspur", "4328")], ["Man United", "Tottenham"]);
eq("American leagues use the nickname", [sd.shortName("Los Angeles Lakers", "4387"), sd.shortName("Boston Red Sox", "4424")], ["Lakers", "Red Sox"]);
eq("nothing left keeps the name", sd.shortName("FC", "4328"), "FC");
eq("a colour is steady and in range", [sd.teamColour("Northgate") === sd.teamColour("Northgate"), sd.teamColour("Northgate") < sd.TEAM_COLOURS, sd.teamColour("") >= 0], [true, true, true]);
eq("scores older than a day are old", [sd.isOld(1, 90000000), sd.isOld(1, 2), sd.isOld(0, 90000000)], [true, false, false]);
// Team art: one drawing per club, none for anyone else, nothing the page policy refuses.
const clubs = ta.DRAWINGS.map((d) => d[0]);
eq("20 clubs, each with its own drawing", [clubs.length, new Set(clubs).size, new Set(ta.DRAWINGS.map((d) => d[2])).size], [20, 20, 20]);
eq("every club is found by its full and short name", clubs.filter((n) => !ta.art("4328", n, 0) || !ta.art("4328", sd.shortName(n, "4328"), 0)), []);
eq("source spellings are found", ["AFC Bournemouth", "Brighton & Hove Albion", "Brighton", "Arsenal FC"].filter((n) => !ta.art("4328", n, 0)), []);
eq("an unknown team or another league has none", [ta.art("4328", "Northgate United", 0), ta.art("4335", "Arsenal", 0), ta.art("4328", "", 0), ta.art("4328", "constructor", 0)], ["", "", "", ""]);
eq("shapes only: no style, handler, link, script or text", ta.DRAWINGS.filter((d) => /style=|\son[a-z]+=|href|<script|<text|<image|url\(/i.test(d[2])).map((d) => d[0]), []);
eq("the one switch is on or off", typeof sd.TEAM_ART, "boolean");
// NFL: 32 helmets. The names are the ones TheSportsDB sent for league 4391 on 2027-01-02.
const NFL = ["Arizona Cardinals", "Atlanta Falcons", "Baltimore Ravens", "Buffalo Bills", "Carolina Panthers", "Chicago Bears", "Cincinnati Bengals", "Cleveland Browns", "Dallas Cowboys", "Denver Broncos", "Detroit Lions", "Green Bay Packers", "Houston Texans", "Indianapolis Colts", "Jacksonville Jaguars", "Kansas City Chiefs", "Las Vegas Raiders", "Los Angeles Chargers", "Los Angeles Rams", "Miami Dolphins", "Minnesota Vikings", "New England Patriots", "New Orleans Saints", "New York Giants", "New York Jets", "Philadelphia Eagles", "Pittsburgh Steelers", "San Francisco 49ers", "Seattle Seahawks", "Tampa Bay Buccaneers", "Tennessee Titans", "Washington Commanders"];
eq("32 teams, no two helmets alike", [nfl.DRAWINGS.map((d) => d[0]), new Set(nfl.DRAWINGS.map((d) => nfl.helmet(d))).size], [NFL, 32]);
eq("a letter is the initial of the team name", nfl.DRAWINGS.filter((d) => d[1].startsWith("letter ") && d[1].slice(7) !== d[0].split(" ").pop()[0]).map((d) => d[0]), []);
eq("no NFL drawing before its file is loaded", ta.art("4391", "Chicago Bears", 0), "");
const loads = ta.load(["4328", "4391", "constructor"]);
loads.then(() => {
  eq("every NFL team has a helmet", NFL.filter((n) => !ta.art("4391", n, 0).includes("spt-helmet")), []);
  eq("an unknown NFL team or an English club there has none", [ta.art("4391", "Northgate", 0), ta.art("4391", "Arsenal", 0)], ["", ""]);
  eq("no style, handler, link, script, text, id or gradient", NFL.filter((n) => /style=|\son[a-z]+=|href|<script|<text|<image|url\(|\sid=|Gradient|undefined|%/i.test(ta.art("4391", n, 0))), []);
});
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
eq("the helmet outline shows on the light and the dark card (3:1)", [ratio(nfl.EDGE, "#FFFFFF") >= 3, ratio(nfl.EDGE, "#1A2133") >= 3], [true, true]);
eq("each emblem shows on its shell (3:1)", nfl.DRAWINGS.filter((d) => ratio(d[5], d[2]) < 3).map((d) => [d[0], ratio(d[5], d[2]).toFixed(2)]), []);
await loads;
print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error("test failures");
