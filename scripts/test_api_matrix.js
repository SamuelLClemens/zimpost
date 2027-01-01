// Runs with: jsc -m scripts/test_api_matrix.js. Every /api/* function through the same reject matrix
// (method, key, size, shape, a bad parameter), then weather, news, search, places, placepic and archive
// with a mock upstream: host allowlists, size caps, cache, and what goes back. No real request, no real key.
import { env, KEY, eq, call, ask, req, mockFetch, cacheKeys, calls, upstream, redirect, clearCache, finish } from "./test_api_env.js";
import { onRequest as calendar } from "../functions/api/calendar.js";
import { onRequest as daily } from "../functions/api/daily.js";
import { onRequest as fx } from "../functions/api/fx.js";
import { onRequest as holidays } from "../functions/api/holidays.js";
import { onRequest as news } from "../functions/api/news.js";
import { onRequest as oauth } from "../functions/api/oauth.js";
import { onRequest as pic } from "../functions/api/pic.js";
import { onRequest as placepic } from "../functions/api/placepic.js";
import { onRequest as places } from "../functions/api/places.js";
import { onRequest as search } from "../functions/api/search.js";
import { onRequest as stocks } from "../functions/api/stocks.js";
import { onRequest as weather } from "../functions/api/weather.js";
import { onRequest as archive } from "../functions/api/archive.js";
import { FEEDS } from "../functions/_lib/feeds.js";

// name, handler, a body that must be 400 (null when the function accepts an empty object).
const ALL = [
  ["calendar", calendar, {}], ["daily", daily, null], ["fx", fx, null], ["holidays", holidays, {}], ["news", news, {}],
  ["oauth", oauth, {}], ["pic", pic, {}], ["placepic", placepic, {}], ["places", places, {}], ["search", search, {}],
  ["stocks", stocks, {}], ["weather", weather, {}], ["archive", archive, {}],
];
mockFetch(() => { throw new Error("no outside call is allowed for a refused request"); });
for (const [name, fn, bad] of ALL) {
  const statuses = [
    (await call(fn, req("GET", KEY))).status,
    (await call(fn, req("POST", ""))).status,
    (await call(fn, req("POST", "wrong"))).status,
    (await call(fn, req("POST", KEY, "{nope"))).status,
    (await call(fn, req("POST", KEY, "[]"))).status,
    (await call(fn, req("POST", KEY, JSON.stringify({ pad: "x".repeat(9000) })))).status,
    (await call(fn, req("POST", KEY, "{}", { "content-length": "99999" }))).status,
  ];
  eq(`${name}: GET 405, no key 401, wrong key 401, bad JSON 400, array 400, 9 KB body 400, huge length 400`, statuses, [405, 401, 401, 400, 400, 400, 400]);
  if (bad) eq(`${name}: a body with no usable parameter is 400`, (await ask(fn, bad)).status, 400);
}
eq("no refused request reached the outside", calls.length, 0);
// WX-OPEN: weather alone answers without a key. Even with its database open and our own Origin, no other route does.
const OWN = { url: "https://zimpost.example/api/x", method: "POST", text: async () => "{}",
  headers: { get: (n) => ({ origin: "https://zimpost.example", "content-type": "application/json", "cf-connecting-ip": "203.0.113.7" })[n] ?? null } };
const yes = { open_on: 1, paused_until: 0, salt: "x", requests: 1, units: 1, day_units: 1 };
const DB = { prepare: () => ({ bind: () => ({ first: async () => yes, run: async () => ({}) }) }) };
for (const [name, fn] of ALL) {
  if (name === "weather") continue;
  clearCache(); // the refusals above already filled the per-address minute count
  eq(`${name}: no key header is 401 even with keyless weather open`, (await call(fn, OWN, { ...env, LIMITS_DB: DB })).status, 401);
}
eq("none of those reached the outside", calls.length, 0);

// weather
const WX = JSON.stringify({ current: { temperature_2m: 20 }, hourly: { time: [] }, daily: { time: [] }, utc_offset_seconds: 3600, secret_extra: "drop-me" });
clearCache(); mockFetch(() => upstream(WX));
eq("weather: an unknown kind is 400", (await ask(weather, { kind: "radar", lat: 1, lon: 2 })).status, 400);
eq("weather: a prototype name is not a kind", (await ask(weather, { kind: "constructor", lat: 1, lon: 2 })).status, 400);
eq("weather: latitude out of range is 400", (await ask(weather, { kind: "forecast", lat: 91, lon: 2 })).status, 400);
eq("weather: longitude out of range is 400", (await ask(weather, { kind: "forecast", lat: 1, lon: 181 })).status, 400);
eq("weather: coordinates as text are 400", (await ask(weather, { kind: "forecast", lat: "1", lon: "2" })).status, 400);
eq("weather: a place name of one letter is 400", (await ask(weather, { kind: "geo", name: "a" })).status, 400);
eq("weather: a place name that is not text is 400", (await ask(weather, { kind: "geo", name: 12 })).status, 400);
eq("weather: nothing fetched for those", calls.length, 0);
const w1 = await ask(weather, { kind: "forecast", lat: 13.7563, lon: 100.5018 });
const wu = new URL(calls[0].url);
eq("weather: asks only Open-Meteo, place rounded to 2 decimals", [w1.status, wu.hostname, wu.searchParams.get("latitude"), wu.searchParams.get("longitude")], [200, "api.open-meteo.com", "13.76", "100.5"]);
eq("weather: fields the app does not read are dropped", [w1.body.secret_extra, w1.body.current.temperature_2m, w1.body.cached], [undefined, 20, false]);
const w2 = await ask(weather, { kind: "forecast", lat: 13.7563, lon: 100.5018 });
eq("weather: the second ask is served from the edge cache with no new fetch", [w2.body.cached, calls.length], [true, 1]);
eq("weather: no API key is sent upstream", JSON.stringify(calls[0].init.headers).includes(KEY), false);
mockFetch(() => upstream("x".repeat(1024 * 1024 + 10), 200, {}, 65536)); clearCache();
eq("weather: an upstream answer over 1 MiB is 502", (await ask(weather, { kind: "air", lat: 5, lon: 5 })).status, 502);
mockFetch(() => upstream("not json")); clearCache();
eq("weather: an upstream answer that is not JSON is 502", (await ask(weather, { kind: "air", lat: 5, lon: 5 })).status, 502);
mockFetch(() => redirect("https://evil.example/steal")); clearCache();
eq("weather: a redirect off Open-Meteo is 502 and is not followed", [(await ask(weather, { kind: "marine", lat: 5, lon: 5 })).status, calls.length], [502, 1]);
mockFetch(() => upstream("{}", 500)); clearCache();
eq("weather: an upstream 500 is 502", (await ask(weather, { kind: "forecast", lat: 5, lon: 5 })).status, 502);

// news
const RSS = "<rss><channel><item><title>x</title></item></channel></rss>";
clearCache(); mockFetch(() => upstream(RSS));
eq("news: feeds that is not a list is 400", (await ask(news, { feeds: "bbc-world" })).status, 400);
eq("news: an empty list is 400", (await ask(news, { feeds: [] })).status, 400);
eq("news: 13 ids is 400", (await ask(news, { feeds: Object.keys(FEEDS).slice(0, 13) })).status, 400);
eq("news: an id that is not in the catalogue is 400", (await ask(news, { feeds: ["bbc-world", "evil"] })).status, 400);
eq("news: a prototype name is not an id", (await ask(news, { feeds: ["constructor"] })).status, 400);
eq("news: an id that is not text is 400", (await ask(news, { feeds: [7] })).status, 400);
eq("news: nothing fetched for those", calls.length, 0);
const n1 = await ask(news, { feeds: ["bbc-world", "bbc-world", "npr-1001"] });
eq("news: a repeated id is fetched once; hosts are the catalogue hosts", [n1.status, n1.body.feeds.length, calls.map((c) => new URL(c.url).hostname)], [200, 2, ["feeds.bbci.co.uk", "feeds.npr.org"]]);
eq("news: each feed answers ok with its xml", n1.body.feeds.map((f) => [f.status, f.xml === RSS]), [["ok", true], ["ok", true]]);
const n2 = await ask(news, { feeds: ["bbc-world"] });
eq("news: a feed seen within 15 minutes is not fetched again", [n2.body.feeds[0].status, calls.length], ["ok", 2]);
clearCache(); mockFetch(() => upstream("<html>login</html>"));
eq("news: a body that is not a feed is fetch_failed", (await ask(news, { feeds: ["dw-top"] })).body.feeds[0].status, "fetch_failed");
mockFetch(() => redirect("https://evil.example/x")); clearCache();
eq("news: a redirect off the feed hosts is not_allowed", (await ask(news, { feeds: ["cbc-top"] })).body.feeds[0].status, "not_allowed");
mockFetch(() => upstream("<rss>" + "x".repeat(1024 * 1024 + 10), 200, {}, 65536)); clearCache();
eq("news: a feed over 1 MiB is too_big", (await ask(news, { feeds: ["alj-all"] })).body.feeds[0].status, "too_big");

// search and places (GDELT)
const GD = JSON.stringify({ articles: [
  { url: "https://www.bbc.co.uk/news/a", title: "Floods hit Bangkok", seendate: "20261201T101500Z" },
  { url: "https://evil.example/b", title: "Off catalogue" },
  { url: "http://www.npr.org/c", title: "Plain http" },
  { url: "https://www.bbc.co.uk.evil.example/d", title: "Look-alike" },
] });
clearCache(); mockFetch(() => upstream(GD));
eq("search: words too short are 400", (await ask(search, { q: "a b" })).status, 400);
eq("search: a query that is not text is 400", (await ask(search, { q: 5 })).status, 400);
eq("search: days over 14 is 400", (await ask(search, { q: "floods", days: 15 })).status, 400);
eq("search: days that is not a whole number is 400", (await ask(search, { q: "floods", days: 2.5 })).status, 400);
eq("search: a place of two letters is 400", (await ask(search, { q: "floods", place: "ab" })).status, 400);
eq("search: nothing fetched for those", calls.length, 0);
const s1 = await ask(search, { q: "floods", place: "Bangkok", days: 3 });
const su = new URL(calls[0].url);
eq("search: asks only GDELT, limited to the catalogue sites", [su.hostname, su.searchParams.get("query").includes("domain:bbc.co.uk"), su.searchParams.get("timespan")], ["api.gdeltproject.org", true, "3d"]);
eq("search: only https catalogue stories come back", s1.body.articles.map((a) => a.url), ["https://www.bbc.co.uk/news/a"]);
eq("search: the cache key does not hold the words typed", [s1.body.cached, cacheKeys().some((k) => /floods|bangkok/i.test(k))], [false, false]);
const s2 = await ask(search, { q: "floods", place: "Bangkok", days: 3 });
eq("search: the second ask is cached with no new fetch", [s2.body.cached, calls.length], [true, 1]);
mockFetch(() => upstream("rate limited", 429)); clearCache();
eq("search: GDELT 429 is busy", [(await ask(search, { q: "floods" })).status], [429]);
mockFetch(() => redirect("https://evil.example/x")); clearCache();
eq("search: a redirect off GDELT is 502", (await ask(search, { q: "floods" })).status, 502);
mockFetch(() => upstream("x".repeat(768 * 1024 + 10), 200, {}, 65536)); clearCache();
eq("search: an answer over 768 KB is 502", (await ask(search, { q: "floods" })).status, 502);
mockFetch(() => upstream(GD)); clearCache();
eq("places: no place is 400", (await ask(places, { days: 3 })).status, 400);
eq("places: days over 7 is 400", (await ask(places, { place: "Bangkok", days: 8 })).status, 400);
const p1 = await ask(places, { place: "Bangkok" });
eq("places: GDELT host only, catalogue stories only", [new URL(calls[0].url).hostname, p1.body.articles.length], ["api.gdeltproject.org", 1]);
mockFetch(() => redirect("https://evil.example/x")); clearCache();
eq("places: a redirect off GDELT is 502", (await ask(places, { place: "Bangkok" })).status, 502);

// placepic
mockFetch(() => upstream("{}")); clearCache();
eq("placepic: a one-letter place is 400", (await ask(placepic, { place: "a" })).status, 400);
eq("placepic: a place that is not text is 400", (await ask(placepic, { place: ["x"] })).status, 400);
eq("placepic: nothing fetched for those", calls.length, 0);
mockFetch(() => redirect("https://evil.example/x")); clearCache();
eq("placepic: a redirect off Wikimedia Commons is 502", [(await ask(placepic, { place: "Bangkok" })).status, new URL(calls[0].url).hostname], [502, "commons.wikimedia.org"]);

// archive
const WB = JSON.stringify({ archived_snapshots: { closest: { available: true, url: "http://web.archive.org/web/20261203054500/https://www.bbc.co.uk/news/1", timestamp: "20261203054500" } } });
mockFetch(() => upstream(WB));
eq("archive: a host off the catalogue is 400", (await ask(archive, { url: "https://example.com/a" })).status, 400);
eq("archive: a look-alike host is 400", (await ask(archive, { url: "https://bbc.co.uk.evil.example/a" })).status, 400);
eq("archive: an address over 500 characters is 400", (await ask(archive, { url: "https://www.bbc.co.uk/" + "a".repeat(500) })).status, 400);
eq("archive: nothing fetched for those", calls.length, 0);
eq("archive: asks only archive.org", [(await ask(archive, { url: "https://www.bbc.co.uk/news/1" })).body.found, new URL(calls[0].url).hostname], [true, "archive.org"]);
mockFetch(() => redirect("https://evil.example/x"));
eq("archive: a redirect off archive.org is 502", (await ask(archive, { url: "https://www.bbc.co.uk/news/1" })).status, 502);
mockFetch(() => upstream("x".repeat(64 * 1024 + 10), 200, {}, 8192));
eq("archive: an answer over 64 KB is 502", (await ask(archive, { url: "https://www.bbc.co.uk/news/1" })).status, 502);

// oauth: the secret never goes back
const full = { APP_KEY: KEY, GOOGLE_CLIENT_ID: "id-not-real", GOOGLE_CLIENT_SECRET: "secret-not-real" };
const o = await call(oauth, req("POST", KEY, { op: "start", provider: "google" }), full);
eq("oauth: start returns the public values and never the secret", [o.status, JSON.stringify(o.body).includes("secret-not-real")], [200, false]);
eq("oauth: start for another provider is 400", (await call(oauth, req("POST", KEY, { op: "start", provider: "other" }), full)).status, 400);
eq("oauth: start with no client set up is 503", (await ask(oauth, { op: "start", provider: "google" })).status, 503);
eq("oauth: an unknown op is 400", (await ask(oauth, { op: "exchange" })).status, 400);

// stocks: a missing provider key is refused before any call
mockFetch(() => upstream("{}"));
eq("stocks: with no provider key a valid request is 503 and nothing is fetched", [(await ask(stocks, { symbols: ["AAPL"] })).status, calls.length], [503, 0]);
eq("stocks: 11 symbols is 400", (await ask(stocks, { symbols: Array(11).fill("AAPL") })).status, 400);
finish("api matrix");
