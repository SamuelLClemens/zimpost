// Runs with: jsc -m scripts/test_open_weather.js (Node in CI). Weather without an app key (WX-OPEN):
// functions/_lib/open-guard.js and the keyless side of functions/api/weather.js, with a stand-in D1
// database and a stand-in upstream. No real request, database or key.
// The stand-in repeats each statement in JavaScript. The real SQL text is run on SQLite, also with
// many writers at once, by scripts/check_open_weather.py.
import { env, KEY, eq, call, req, upstream, mockFetch, calls, cacheKeys, clearCache, finish } from "./test_api_env.js";
import { onRequest as weather } from "../functions/api/weather.js";
import { SQL, CAPS, callerOf } from "../functions/_lib/open-guard.js";

let salts = 0;
Object.defineProperty(crypto, "getRandomValues", { configurable: true, value: (a) => { salts++; for (let i = 0; i < a.length; i++) a[i] = (salts * 31 + i) & 255; return a; } });
let clock = Date.UTC(2027, 0, 5, 12, 0, 1);
Date.now = () => clock;

const blank = () => ({ id: 1, open_on: 1, day: 0, day_units: 0, hour: 0, hour_units: 0, minute: 0, minute_units: 0, paused_until: 0 });
function fakeDb() {
  const db = { total: blank(), salt: new Map(), caller: new Map(), touched: 0, broken: false };
  const within = (have, now, n) => (have >= now ? n : 0);
  const add = (day, hour, minute, units) => {
    const t = db.total;
    t.day_units = within(t.day, day, t.day_units) + units; t.hour_units = within(t.hour, hour, t.hour_units) + units;
    t.minute_units = within(t.minute, minute, t.minute_units) + units;
    t.day = Math.max(t.day, day); t.hour = Math.max(t.hour, hour); t.minute = Math.max(t.minute, minute);
  };
  const ops = {
    state: () => db.total && { open_on: db.total.open_on, paused_until: db.total.paused_until },
    sweepCallers: (day) => { for (const [k, r] of db.caller) if (r.day < day) db.caller.delete(k); },
    sweepSalts: (day) => { for (const d of db.salt.keys()) if (d < day) db.salt.delete(d); },
    readSalt: (day) => (db.salt.has(day) ? { salt: db.salt.get(day) } : null),
    addSalt: (day, salt) => { if (!db.salt.has(day)) db.salt.set(day, salt); },
    takeRequest: (day, digest, minute, perDay, perMinute) => {
      const k = `${day}|${digest}`;
      const r = db.caller.get(k);
      if (!r) { db.caller.set(k, { day, digest, requests: 1, units: 0, minute, minute_requests: 1, hour: 0, hour_misses: 0 }); return { requests: 1 }; }
      if (!(r.requests < perDay && within(r.minute, minute, r.minute_requests) < perMinute)) return null;
      r.requests++; r.minute_requests = within(r.minute, minute, r.minute_requests) + 1; r.minute = Math.max(r.minute, minute);
      return { requests: r.requests };
    },
    takeMiss: (day, digest, units, hour, unitCap, missCap) => {
      const r = db.caller.get(`${day}|${digest}`);
      if (!r || !(r.units + units <= unitCap && within(r.hour, hour, r.hour_misses) < missCap)) return null;
      r.units += units; r.hour_misses = within(r.hour, hour, r.hour_misses) + 1; r.hour = Math.max(r.hour, hour);
      return { units: r.units };
    },
    takeTotal: (day, hour, minute, units, now, dayCap, hourCap, minuteCap) => {
      const t = db.total;
      if (!t || t.open_on !== 1 || t.paused_until > now) return null;
      if (!(within(t.day, day, t.day_units) + units <= dayCap && within(t.hour, hour, t.hour_units) + units <= hourCap &&
        within(t.minute, minute, t.minute_units) + units <= minuteCap)) return null;
      add(day, hour, minute, units);
      return { day_units: t.day_units };
    },
    addKeyed: (day, hour, minute, units) => { if (db.total) add(day, hour, minute, units); },
    readCaller: (day, digest) => db.caller.get(`${day}|${digest}`) || null,
    readTotal: () => db.total,
    pause: (until) => { if (db.total) db.total.paused_until = until; },
  };
  const byText = new Map(Object.entries(SQL).map(([name, text]) => [text, ops[name]]));
  db.prepare = (sql) => {
    const op = byText.get(sql);
    if (!op) throw new Error("unknown statement");
    return { bind: (...args) => {
      const go = async () => { db.touched++; if (db.broken) throw new Error("d1 down"); return op(...args) || null; };
      return { first: go, run: go };
    } };
  };
  return db;
}

const HOST = "https://zimpost.example";
const IP = "203.0.113.7";
const FORE = JSON.stringify({ current: { temperature_2m: 20 }, hourly: { time: ["a"], temperature_2m: [1] }, daily: { time: ["b"], weather_code: [3] },
  minutely_15: { time: ["c"], precipitation: [0] }, utc_offset_seconds: 0, timezone: "UTC", extra: 1 });
function ask(body, opts = {}) {
  const headers = { origin: HOST, "content-type": "application/json", "cf-connecting-ip": opts.ip || IP, ...(opts.headers || {}) };
  if (opts.key !== undefined) headers["x-app-key"] = opts.key;
  return { url: `${opts.host || HOST}/api/weather`, method: opts.method || "POST", headers: { get: (n) => (headers[n] === undefined || headers[n] === null ? null : headers[n]) },
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)) };
}
const fore = (lat = 12.34, lon = 56.78) => ({ kind: "forecast", lat, lon });
const air = (lat = 12.34) => ({ kind: "air", lat, lon: 56.78 });
const waits = [];
async function send(db, request, extra = {}) {
  const res = await weather({ request, env: { ...env, ...(db ? { LIMITS_DB: db } : {}), ...extra }, waitUntil: (p) => waits.push(p) });
  return { status: res.status, body: JSON.parse(res.body) };
}
const fresh = (reply = () => upstream(FORE)) => { clearCache(); mockFetch(reply); clock += 24 * 60 * 60 * 1000; return fakeDb(); };
const said = async (db, request) => { const r = await send(db, request); return [r.status, r.body.error]; };
const today = () => Math.floor(Date.now() / 86400000);

// ---- Fail closed ---------------------------------------------------------------
let db = fresh();
eq("no database binding: refused", await said(null, ask(fore())), [503, "weather_off"]);
db.total.open_on = 0;
eq("switch off: refused", await said(db, ask(fore())), [503, "weather_off"]);
db.total = null;
eq("no switch row: refused", await said(db, ask(fore())), [503, "weather_off"]);
db = fresh(); db.broken = true;
eq("database fault: refused", await said(db, ask(fore())), [503, "server"]);
eq("none of those made an outside call", calls.length, 0);
db = fresh();
const realPrepare = db.prepare;
db.prepare = (sql) => { if (sql === SQL.takeTotal) throw new Error("d1 down"); return realPrepare(sql); };
eq("fault at the total: refused, no outside call", [await said(db, ask(fore())), calls.length], [[503, "server"], 0]);

// ---- Origin and shape ------------------------------------------------------------
db = fresh();
const refused = [
  ["GET", ask(fore(), { method: "GET" }), 405],
  ["no Origin", ask(fore(), { headers: { origin: null } }), 403],
  ["another site", ask(fore(), { headers: { origin: "https://evil.example" } }), 403],
  ["look-alike origin", ask(fore(), { headers: { origin: `${HOST}.evil.example` } }), 403],
  ["cross-site fetch", ask(fore(), { headers: { "sec-fetch-site": "cross-site" } }), 403],
  ["same-site fetch", ask(fore(), { headers: { "sec-fetch-site": "same-site" } }), 403],
  ["a preview address", ask(fore(), { host: "https://x.zimpost.pages.dev", headers: { origin: "https://x.zimpost.pages.dev" } }), 403],
  ["no address", ask(fore(), { headers: { "cf-connecting-ip": null } }), 403],
  ["not JSON type", ask(fore(), { headers: { "content-type": "text/plain" } }), 400],
  ["bad JSON", ask("{nope"), 400],
  ["an array", ask("[]"), 400],
  ["over 512 bytes", ask({ ...fore(), pad: "x".repeat(600) }), 400],
  ["declared too long", ask(fore(), { headers: { "content-length": "9999" } }), 400],
];
for (const [label, request, status] of refused) eq(`refused: ${label}`, (await send(db, request)).status, status);
eq("refused requests touch neither database nor provider", [db.touched, calls.length], [0, 0]);
eq("our own page with Sec-Fetch-Site is let in", (await send(db, ask(fore(), { headers: { "sec-fetch-site": "same-origin" } }))).status, 200);

// ---- A header that is there goes to the keyed gate -------------------------------
db = fresh();
eq("empty key header: 401", await said(db, ask(fore(), { key: "" })), [401, "unauthorized"]);
eq("wrong key: 401", await said(db, ask(fore(), { key: "wrong" })), [401, "unauthorized"]);
eq("neither reaches database or provider", [db.touched, calls.length], [0, 0]);

// ---- A good keyless call ---------------------------------------------------------
db = fresh();
const one = await send(db, ask(fore(12.3456, 56.789)));
const u = new URL(calls[0].url);
eq("keyless forecast: one model, 14 days, place rounded to about 1 km", [one.status, u.searchParams.get("models"), u.searchParams.get("forecast_days"), u.searchParams.get("latitude"), u.searchParams.get("longitude")],
  [200, "gfs_seamless", "14", "12.35", "56.79"]);
eq("keyless forecast: series carry the model name, as the phone reads them", [Object.keys(one.body.hourly), Object.keys(one.body.daily), Object.keys(one.body.minutely_15)],
  [["time", "temperature_2m_gfs_seamless"], ["time", "weather_code_gfs_seamless"], ["time", "precipitation_gfs_seamless"]]);
eq("keyless reply: age, no cached mark, no extra field", [one.body.age, "cached" in one.body, "extra" in one.body], [0, false, false]);
eq("keyless forecast costs 5 units", db.total.day_units, 5);
clock += 59 * 60 * 1000;
const two = await send(db, ask(fore(12.35, 56.79)));
eq("within an hour: from the cache, no outside call, no units, no cached mark", [two.status, two.body.age, "cached" in two.body, calls.length, db.total.day_units], [200, 59 * 60 * 1000, false, 1, 5]);
clock += 2 * 60 * 1000;
await send(db, ask(fore(12.35, 56.79)));
eq("after an hour: fetched again", calls.length, 2);

// ---- Separate caches, keyed path unchanged ----------------------------------------
db = fresh();
const keyed = await send(db, ask(fore(), { key: KEY }));
await Promise.all(waits);
const ku = new URL(calls[0].url);
eq("keyed: four models, 16 days, cached mark, plain names", [keyed.status, ku.searchParams.get("models"), ku.searchParams.get("forecast_days"), keyed.body.cached, Object.keys(keyed.body.hourly)],
  [200, "ecmwf_ifs025,gfs_seamless,icon_seamless,ukmo_seamless", "16", false, ["time", "temperature_2m"]]);
eq("keyed: counted in the total as 20 units", db.total.day_units, 20);
const probe = await send(db, ask(fore()));
eq("keyless does not see the keyed cache", [probe.status, "cached" in probe.body, calls.length], [200, false, 2]);
db.total.open_on = 0; db.total.day_units = CAPS.day;
const over = await send(db, ask(fore(1, 1), { key: KEY }));
eq("keyed: never refused, switch off and total full", [over.status, calls.length], [200, 3]);
db.broken = true;
eq("keyed: a database fault changes nothing", (await send(db, ask(fore(2, 2), { key: KEY }))).status, 200);
eq("keyed: no database, as before", (await send(null, ask(fore(3, 3), { key: KEY }))).status, 200);

// ---- Only weather ----------------------------------------------------------------
db = fresh();
eq("an unknown kind is refused, no outside call, no units", [(await send(db, ask({ kind: "radar" }))).status, calls.length, db.total.day_units], [400, 0, 0]);

// ---- Limits per address ------------------------------------------------------------
db = fresh();
await send(db, ask(air()));
for (let i = 1; i < CAPS.callerPerMinute; i++) await send(db, ask(air()));
eq("the 21st request in a minute is refused", await said(db, ask(air())), [429, "rate_limited"]);
eq("another address is not", (await send(db, ask(air(), { ip: "203.0.113.8" }))).status, 200);
clock += 60 * 1000;
eq("the next minute it is let in", (await send(db, ask(air()))).status, 200);
db = fresh();
for (let i = 0; i < CAPS.callerMissesPerHour; i++) { if (i % 10 === 0) clock += 60 * 1000; await send(db, ask(air(i / 10))); }
eq("30 misses in an hour go out", calls.length, 30);
eq("the 31st miss is refused", [await said(db, ask(air(50))), calls.length], [[429, "rate_limited"], 30]);
db = fresh();
await send(db, ask(air()));
[...db.caller.values()][0].units = CAPS.callerUnits - 4;
eq("an address stops at 300 units a day", await said(db, ask(fore(1, 1))), [429, "rate_limited"]);
eq("the same /64 is one caller", [callerOf("2001:db8:1:2:aaaa::1"), callerOf("2001:db8:1:2:bbbb::9")], ["v6:2001:db8:1:2", "v6:2001:db8:1:2"]);

// ---- The total for everyone --------------------------------------------------------
const totals = async (set) => { const d = fresh(); Object.assign(d.total, { day: today(), hour: Math.floor(Date.now() / 3600000), minute: Math.floor(Date.now() / 60000) }, set); return [d, await said(d, ask(fore())), calls.length]; };
eq("day full: no outside call", (await totals({ day_units: CAPS.day - 4 })).slice(1), [[503, "weather_full"], 0]);
eq("hour full: no outside call", (await totals({ hour_units: CAPS.hour - 4 })).slice(1), [[503, "weather_full"], 0]);
eq("minute full: no outside call", (await totals({ minute_units: CAPS.minute - 4 })).slice(1), [[503, "weather_full"], 0]);
db = fresh();
Object.assign(db.total, { day: today(), day_units: CAPS.day - 23 });
const many = await Promise.all(Array.from({ length: 50 }, (_, i) => send(db, ask(fore(i / 10, 1), { ip: `198.51.100.${i}` }))));
eq("50 misses at once never pass the cap", [calls.length, many.filter((r) => r.status === 200).length, db.total.day_units <= CAPS.day], [4, 4, true]);
db = fresh();
db.total.day = today(); db.total.day_units = CAPS.day - 10;
await send(db, ask(fore(), { key: KEY }));
await Promise.all(waits);
eq("keyed calls use up the total, so keyless stops first", await said(db, ask(fore(7, 7))), [503, "weather_full"]);

// ---- What a limit says about when to come back -----------------------------------
const when = async (d, request) => { const r = await send(d, request); return [r.body.error, r.body.retry]; };
db = fresh();
for (let i = 0; i < CAPS.callerPerMinute; i++) await send(db, ask(air()));
eq("too many a minute: a minute", await when(db, ask(air())), ["rate_limited", "minute"]);
[...db.caller.values()][0].requests = CAPS.callerPerDay;
eq("too many a day: the next day", await when(db, ask(air())), ["rate_limited", "day"]);
db = fresh();
await send(db, ask(air()));
Object.assign([...db.caller.values()][0], { hour: Math.floor(Date.now() / 3600000), hour_misses: CAPS.callerMissesPerHour });
eq("too many misses: an hour", await when(db, ask(air(1))), ["rate_limited", "hour"]);
[...db.caller.values()][0].units = CAPS.callerUnits;
eq("own units used up: the next day", await when(db, ask(air(2))), ["rate_limited", "day"]);
for (const [set, retry] of [[{ day_units: CAPS.day }, "day"], [{ hour_units: CAPS.hour }, "hour"], [{ minute_units: CAPS.minute }, "minute"]]) {
  const d = fresh();
  Object.assign(d.total, { day: today(), hour: Math.floor(Date.now() / 3600000), minute: Math.floor(Date.now() / 60000) }, set);
  eq(`total full: ${retry}`, await when(d, ask(fore())), ["weather_full", retry]);
}
db = fresh(() => upstream("slow down", 429));
eq("provider 429: a minute", await when(db, ask(fore())), ["weather_full", "minute"]);
eq("and while resting: a minute", await when(db, ask(fore(1, 1))), ["weather_full", "minute"]);

// ---- The provider says 429 ----------------------------------------------------------
db = fresh(() => upstream("slow down", 429));
eq("provider 429: weather is busy", await said(db, ask(fore())), [503, "weather_full"]);
eq("and keyless rests for a minute", [await said(db, ask(fore(1, 1))), calls.length], [[503, "weather_full"], 1]);
eq("keyed answer to a 429 is as before", await said(db, ask(fore(2, 2), { key: KEY })), [502, "fetch_failed"]);
clock += 61 * 1000;
mockFetch(() => upstream(FORE));
eq("after the minute it goes on", (await send(db, ask(fore(3, 3)))).status, 200);

// ---- What is kept, and for how long ---------------------------------------------------
db = fresh();
await send(db, ask({ kind: "forecast", lat: 47.11, lon: 8.15 }));
mockFetch(() => upstream(JSON.stringify({ results: [{ name: "Sampleville", latitude: 47.11, longitude: 8.15 }] })));
const geo = await send(db, ask({ kind: "geo", name: "Sampleville" }));
const kept = JSON.stringify([db.total, [...db.salt], [...db.caller.values()]]);
eq("the database holds no address and no place", [IP, "47.11", "8.15", "Sampleville"].filter((s) => kept.includes(s)), []);
eq("cache keys hold no address and no place", cacheKeys().filter((k) => /47\.11|8\.15|Sampleville|sampleville|203\.0/.test(k)), []);
eq("the reply holds no address", [geo.status, JSON.stringify(geo.body).includes(IP)], [200, false]);
const before = { salt: [...db.salt.values()][0], digest: [...db.caller.values()][0].digest };
clock += 24 * 60 * 60 * 1000;
await send(db, ask(air()));
eq("next day: the old random value and rows are gone", [db.salt.size, db.caller.size, [...db.salt.values()][0] === before.salt, [...db.caller.values()][0].digest === before.digest], [1, 1, false, false]);
clock += 24 * 60 * 60 * 1000;
await send(db, ask(air(9), { key: KEY }));
await Promise.all(waits);
eq("a keyed call also clears old days", [db.salt.size, db.caller.size], [0, 0]);

db = fresh();
await send(db, ask(air()));
db.total.open_on = 0;
clock += 24 * 60 * 60 * 1000;
await send(db, ask(air()));
eq("switched off, old days are still cleared", [db.salt.size, db.caller.size], [0, 0]);

// A request without a header reaches no other route: test_api_matrix.js and check_open_weather.py.
eq("the keyed test env still works", (await call(weather, req("POST", KEY, "{}"))).status, 400);
finish("open weather");
