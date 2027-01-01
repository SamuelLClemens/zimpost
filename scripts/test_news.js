// Runs with: jsc -m scripts/test_news.js (macOS, no Node). Exercises functions/api/news.js and
// functions/api/places.js with stand-ins for Request, Response, fetch and the edge cache. No real
// network request is made. Proof of the live edge cache and of GDELT needs a Pages deploy (see the PR).
import "./jsc_shims.js";
import { onRequest as news, MAX_IDS } from "../functions/api/news.js";
import { onRequest as placesFn, cleanPlace, queryFor, clean as cleanArticles } from "../functions/api/places.js";
import { FEEDS as SERVER, FEED_HOSTS, CATALOGUE_DOMAINS, RETIRED, ARCHIVE_DOMAINS } from "../functions/_lib/feeds.js";
import { FEEDS as CLIENT, OUTLETS, DEFAULT_FEEDS, chosenFeeds, outletName, liveArticles, livePlaceCache } from "../site/js/lib/news-sources.js";
import { queryFor as searchQuery } from "../functions/api/search.js";
import { cleanUrl } from "../functions/api/archive.js";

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

// The two catalogues must agree, id for id and URL for URL.
const client = Object.fromEntries(CLIENT.map((f) => [f.id, f.url]));
eq("catalogues hold the same ids and URLs", client, SERVER);
eq("every feed host is https", Object.values(SERVER).every((u) => u.startsWith("https://")), true);
eq("every outlet domain is on the place filter list", Object.values(OUTLETS).every((o) => o.domains.every((d) => CATALOGUE_DOMAINS.includes(d))), true);
eq("only the BBC feed host (bbci.co.uk) is outside the story domains", [...FEED_HOSTS].filter((h) => !CATALOGUE_DOMAINS.some((d) => h === d || h.endsWith(`.${d}`))), ["feeds.bbci.co.uk"]);

// news.js: the gate.
eq("GET is refused", (await call(news, req("GET", "k-test"))).status, 405);
eq("no key is 401", (await call(news, req("POST", ""))).status, 401);
eq("wrong key is 401", (await call(news, req("POST", "nope"))).status, 401);
eq("a missing server key is 401", (await news({ request: req("POST", "k-test"), env: {} })).status, 401);
eq("bad JSON is 400", (await call(news, req("POST", "k-test", "{x"))).status, 400);
eq("no feeds field is 400", (await ask(news, {})).status, 400);
eq("feeds that is not a list is 400", (await ask(news, { feeds: "bbc-world" })).status, 400);
eq("empty list is 400", (await ask(news, { feeds: [] })).status, 400);
eq("an unknown id is 400", (await ask(news, { feeds: ["bbc-world", "evil-site"] })).status, 400);
eq("a prototype name is 400", (await ask(news, { feeds: ["constructor"] })).status, 400);
eq("a URL in place of an id is 400", (await ask(news, { feeds: ["https://example.com/rss"] })).status, 400);
eq("a non-string id is 400", (await ask(news, { feeds: [7] })).status, 400);
const ids = Object.keys(SERVER);
eq("more than the limit is 400", (await ask(news, { feeds: ids.slice(0, MAX_IDS + 1) })).status, 400);
eq("nothing fetched for refused requests", calls.length, 0);

// news.js: a good request, the cache, and the failure modes.
const first = await ask(news, { feeds: ["bbc-world", "npr-1004", "bbc-world"] });
eq("a good request is 200 with each id once", [first.status, first.body.feeds.map((f) => f.id)], [200, ["bbc-world", "npr-1004"]]);
eq("each feed is fetched once", calls.map((c) => c.url), [SERVER["bbc-world"], SERVER["npr-1004"]]);
eq("manual redirects and a generic agent", [calls[0].init.redirect, calls[0].init.headers["user-agent"]], ["manual", "ZimpostReader/1.0"]);
eq("status and xml come back", [first.body.feeds[0].status, first.body.feeds[0].xml.startsWith("<rss>")], ["ok", true]);
const hit = await ask(news, { feeds: ["bbc-world"] });
eq("a repeat is served from the edge cache", [hit.status, hit.body.feeds[0].status, calls.length], [200, "ok", 2]);
eq("the cache key holds the feed id only", [...store.keys()].sort(), ["https://zimpost-cache.invalid/news/v1/bbc-world", "https://zimpost-cache.invalid/news/v1/npr-1004"]);

store.clear(); calls = [];
reply = () => feedRes("", 302, { location: "https://evil.example/feed" });
const redir = await ask(news, { feeds: ["dw-top"] });
eq("a redirect to an unlisted host is refused", [redir.body.feeds[0].status, calls.length], ["not_allowed", 1]);
reply = () => feedRes("", 302, { location: "http://rss.dw.com/xml/rss-en-top" });
eq("a redirect to plain http is refused", (await ask(news, { feeds: ["dw-top"] })).body.feeds[0].status, "not_allowed");
calls = [];
let n = 0;
reply = () => (n++ === 0 ? feedRes("", 301, { location: "https://www.bbc.co.uk/x" }) : feedRes());
eq("a redirect to an unlisted host of the same outlet family is refused unless allowlisted", (await ask(news, { feeds: ["bbc-uk"] })).body.feeds[0].status, "not_allowed");
n = 0;
reply = () => (n++ === 0 ? feedRes("", 301, { location: "https://feeds.bbci.co.uk/news/uk/rss2.xml" }) : feedRes());
eq("a redirect inside the allowlist is followed", (await ask(news, { feeds: ["bbc-uk"] })).body.feeds[0].status, "ok");
reply = () => feedRes("<html>blocked</html>");
eq("an answer that is not a feed is a failure", (await ask(news, { feeds: ["abc-top"] })).body.feeds[0].status, "fetch_failed");
reply = () => feedRes("", 500);
eq("an upstream error is a failure", (await ask(news, { feeds: ["cb-all"] })).body.feeds[0].status, "fetch_failed");
reply = () => feedRes("<rss>" + "x".repeat(1024 * 1024 + 10));
eq("an answer over 1 MB is refused", (await ask(news, { feeds: ["who-news"] })).body.feeds[0].status, "too_big");
reply = () => { throw new Error("down"); };
const part = await ask(news, { feeds: ["cbc-top"] });
eq("a network error is one failed feed, not a failed request", [part.status, part.body.feeds[0].status, part.body.feeds[0].xml], [200, "fetch_failed", ""]);
eq("failures are not cached", [...store.keys()].filter((k) => k.endsWith("cbc-top")).length, 0);

// Retired publishers (owner, 2027-01-01). A phone that has not updated sends the old default list.
const OLD = ["bbc-world", "npr-1004", "dw-top", "cbc-world", "abc-top", "alj-all"];
const retiredHost = (url) => /(^|\.)(aljazeera\.com|rnz\.co\.nz)$/.test(new URL(url).hostname);
reply = () => feedRes();
calls = []; store.clear();
// A copy left in the edge cache from before the change must not come back.
store.set("https://zimpost-cache.invalid/news/v1/alj-all", new Res(JSON.stringify({ fetchedAt: Date.now(), xml: "<rss>old</rss>" })));
const old = await ask(news, { feeds: OLD });
const byFeed = Object.fromEntries((old.body.feeds || []).map((f) => [f.id, f]));
eq("retired: the old default list is still 200", old.status, 200);
eq("retired: BBC and DW stories arrive", [byFeed["bbc-world"].status, byFeed["dw-top"].status, byFeed["bbc-world"].xml.startsWith("<rss>")], ["ok", "ok", true]);
eq("retired: a retired id says so and carries no text", [byFeed["alj-all"].status, byFeed["alj-all"].xml], ["retired", ""]);
eq("retired: no call to a retired host", [calls.length, calls.some((c) => retiredHost(c.url))], [5, false]);
calls = [];
const gone = await ask(news, { feeds: RETIRED });
eq("retired: a list of only retired ids is 200 and fetches nothing", [gone.status, gone.body.feeds.map((f) => f.status), calls.length], [200, ["retired", "retired", "retired"], 0]);
eq("retired: an unknown id beside a retired one is still 400", (await ask(news, { feeds: ["alj-all", "evil-site"] })).status, 400);
eq("retired: no retired id or host is in the catalogue", [RETIRED.filter((id) => SERVER[id]), Object.values(SERVER).filter(retiredHost)], [[], []]);
const query = queryFor("Oslo") + searchQuery("flood", "");
eq("retired: domains absent from place and search queries", /aljazeera|rnz\.co/.test(query), false);
eq("retired: a saved link still gets its Archive lookup", ["https://www.rnz.co.nz/a", "https://www.aljazeera.com/b", "https://www.noaa.gov/c"].map((u) => cleanUrl(u) === u), [true, true, true]);
eq("retired: the Archive list holds the whole catalogue", CATALOGUE_DOMAINS.every((d) => ARCHIVE_DOMAINS.includes(d)), true);

// The saved list, as the card and the screen read it.
eq("new defaults keep no retired id", DEFAULT_FEEDS.every((id) => SERVER[id]), true);
eq("NOAA is a default and shows headlines only", [DEFAULT_FEEDS.includes("noaa-news"), OUTLETS.noaa.headlinesOnly], [true, true]);
eq("chosen: no saved list gives the defaults", chosenFeeds(undefined), DEFAULT_FEEDS);
eq("chosen: the old default list gives the new one", chosenFeeds(OLD), DEFAULT_FEEDS);
eq("chosen: the old default in another order too", chosenFeeds([...OLD].reverse()), DEFAULT_FEEDS);
eq("chosen: a mixed list keeps only what the person chose", chosenFeeds(["bbc-tech", "rnz-world", "npr-1019"]), ["bbc-tech", "npr-1019"]);
eq("chosen: all retired gives the defaults, not an empty screen", chosenFeeds(["alj-all", "rnz-national"]), DEFAULT_FEEDS);
const many = [...Object.keys(SERVER).slice(0, 21), ...RETIRED];
eq("chosen: 24 saved feeds lose only the retired three", chosenFeeds(many), Object.keys(SERVER).slice(0, 21));
const mine = ["bbc-tech", "alj-all"];
chosenFeeds(mine);
eq("chosen: the saved list is not rewritten", mine, ["bbc-tech", "alj-all"]);
eq("hidden retired outlets keep their names", [outletName("alj"), outletName("rnz"), outletName("bbc")], ["Al Jazeera English", "RNZ", "BBC News"]);

// Place stories kept on the phone.
const bbc = { title: "a", url: "https://www.bbc.com/a", host: "www.bbc.com" };
const rnz = { title: "b", url: "https://www.rnz.co.nz/b", host: "www.rnz.co.nz" };
eq("kept results lose retired outlets", liveArticles([bbc, rnz, null]), [bbc]);
eq("kept place stories: partly retired is asked again, all retired is forgotten, the rest stays",
  livePlaceCache({ a: { at: 5, articles: [bbc, rnz] }, b: { at: 5, articles: [rnz] }, c: { at: 5, articles: [] }, d: { at: 5, articles: [bbc] } }),
  { a: { at: 0, articles: [bbc] }, c: { at: 5, articles: [] }, d: { at: 5, articles: [bbc] } });
eq("no kept place stories is empty", livePlaceCache(undefined), {});

// places.js
reply = () => feedRes("{}");
const pcall = (body, key = "k-test") => ask(placesFn, body, key);
calls = []; store.clear();
eq("places: GET is refused", (await call(placesFn, req("GET", "k-test"))).status, 405);
eq("places: no key is 401", (await pcall({ place: "Tel Aviv" }, "")).status, 401);
eq("places: no place is 400", (await pcall({})).status, 400);
eq("places: a short place is 400", (await pcall({ place: "ab" })).status, 400);
eq("places: a non-string place is 400", (await pcall({ place: 5 })).status, 400);
eq("places: days over 7 is 400", (await pcall({ place: "Tel Aviv", days: 8 })).status, 400);
eq("places: fractional days is 400", (await pcall({ place: "Tel Aviv", days: 1.5 })).status, 400);
eq("places: nothing fetched for refused requests", calls.length, 0);
eq("cleanPlace strips quotes and operators", cleanPlace('Tel  Aviv" OR (domain:evil.com)'), "Tel Aviv OR domain evil.com");
eq("cleanPlace keeps other scripts", cleanPlace("תל אביב"), "תל אביב");
eq("cleanPlace refuses an empty result", cleanPlace('"" ()'), null);
eq("the query is the place plus catalogue domains only", queryFor("Tel Aviv").startsWith('"Tel Aviv" (domain:abc.net.au OR '), true);

const gdelt = { articles: [
  { url: "https://www.bbc.com/news/a", title: "Flood in  Tel Aviv", seendate: "20251204T093000Z", domain: "bbc.com" },
  { url: "https://www.bbc.com/news/a", title: "Same link again", seendate: "20251204T093000Z" },
  { url: "http://www.bbc.com/news/plain", title: "Plain http", seendate: "20251204T093000Z" },
  { url: "https://evil.example/bbc.com", title: "Wrong host", seendate: "20251204T093000Z" },
  { url: "https://notbbc.com/x", title: "Look alike", seendate: "20251204T093000Z" },
  { url: "https://www.dw.com/en/b", title: "flood in tel aviv", seendate: "bad" },
  { url: "https://www.dw.com/en/c", title: "Port reopens", seendate: "20251203T010203Z" },
  { title: "No link" }, null,
] };
eq("cleanArticles keeps catalogue https links, once", cleanArticles(gdelt).map((a) => [a.title, a.host]), [["Flood in Tel Aviv", "www.bbc.com"], ["Port reopens", "www.dw.com"]]);
eq("cleanArticles converts the time", cleanArticles(gdelt)[0].seen, "2025-12-04T09:30:00Z");

calls = []; store.clear();
reply = () => feedRes(JSON.stringify(gdelt), 200, { "content-type": "application/json" });
const p1 = await pcall({ place: "Tel Aviv", days: 2 });
eq("places: a good request is 200 with clean articles", [p1.status, p1.body.articles.length, p1.body.cached], [200, 2, false]);
const u = new URL(calls[0].url);
eq("places: asks GDELT only, https", [u.protocol, u.hostname, calls.length], ["https:", "api.gdeltproject.org", 1]);
eq("places: timespan follows days", u.searchParams.get("timespan"), "2d");
const p2 = await pcall({ place: "tel  aviv", days: 2 });
eq("places: a repeat (any spacing or case) is served from the cache", [p2.body.cached, calls.length], [true, 1]);
eq("places: the cache key never holds the place name", [...store.keys()].every((k) => !/tel|aviv/i.test(k)), true);
eq("places: the cache key is under the places prefix", [...store.keys()].every((k) => k.startsWith("https://zimpost-cache.invalid/places/v2/")), true);
store.clear();
reply = () => feedRes("Please limit requests to one every 5 seconds.", 429);
const busy = await pcall({ place: "Tel Aviv" });
eq("places: GDELT 429 is busy", [busy.status, busy.body.error], [429, "busy"]);
reply = () => feedRes("Please limit requests to one every 5 seconds.", 200);
eq("places: plain text with 200 is busy", (await pcall({ place: "Tel Aviv" })).body.error, "busy");
reply = () => feedRes("", 200);
eq("places: an empty answer is no stories", [(await pcall({ place: "Oslo" })).body.articles], [[]]);
reply = () => feedRes("oops", 500);
eq("places: a server error is 502", (await pcall({ place: "Lisbon" })).status, 502);
eq("places: busy is not cached", [...store.keys()].length, 1);

print(failed === 0 ? "all ok" : `${failed} FAILED`);
if (failed) throw new Error("test_news failed");
