// The gate for weather WITHOUT an app key (WX-OPEN). Only functions/api/weather.js imports this file
// (guard "open-weather" in scripts/check.py); every other route stays behind guard() and its key.
// It fails CLOSED: no D1 binding LIMITS_DB, no switch row, the switch off or any database fault means
// no answer and no outside call. The tables are in db/open-weather.sql.
// Privacy: the network address is never stored, logged or returned. Only SHA-256(random value of the
// day, day, address) is kept. It is deleted with that random value at the next keyless request or keyed
// cache miss after midnight UTC. No place or place name enters the database.
import { json } from "./guard.js";

const MAX_BODY = 512;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
export const PAUSE_MS = 60 * 1000;

// Units are the weight the provider gives a call (docs/ops.md). The provider allows 10,000 a day,
// 5,000 an hour and 600 a minute: weather without a key stops well below, so phones with a key keep room.
export const CAPS = {
  day: 6000, hour: 1200, minute: 200,
  // One network address (an IPv6 /64 counts as one).
  callerUnits: 300, callerPerDay: 600, callerPerMinute: 20, callerMissesPerHour: 30,
};

// Each statement is one atomic step. scripts/check_open_weather.py runs this exact text on SQLite.
export const SQL = {
  state: "SELECT open_on, paused_until FROM open_total WHERE id = 1",
  sweepCallers: "DELETE FROM open_caller WHERE day < ?1",
  sweepSalts: "DELETE FROM open_salt WHERE day < ?1",
  readSalt: "SELECT salt FROM open_salt WHERE day = ?1",
  addSalt: "INSERT OR IGNORE INTO open_salt (day, salt) VALUES (?1, ?2)",
  // ?1 day, ?2 digest, ?3 minute, ?4 requests a day, ?5 requests a minute. No row back: refused.
  takeRequest: "INSERT INTO open_caller (day, digest, requests, minute, minute_requests) VALUES (?1, ?2, 1, ?3, 1) " +
    "ON CONFLICT (day, digest) DO UPDATE SET requests = requests + 1, " +
    "minute_requests = (CASE WHEN minute >= ?3 THEN minute_requests ELSE 0 END) + 1, minute = MAX(minute, ?3) " +
    "WHERE requests < ?4 AND (CASE WHEN minute >= ?3 THEN minute_requests ELSE 0 END) < ?5 RETURNING requests",
  // ?1 day, ?2 digest, ?3 units, ?4 hour, ?5 units a day, ?6 misses an hour. No row back: refused.
  takeMiss: "UPDATE open_caller SET units = units + ?3, " +
    "hour_misses = (CASE WHEN hour >= ?4 THEN hour_misses ELSE 0 END) + 1, hour = MAX(hour, ?4) " +
    "WHERE day = ?1 AND digest = ?2 AND units + ?3 <= ?5 AND (CASE WHEN hour >= ?4 THEN hour_misses ELSE 0 END) < ?6 RETURNING units",
  // ?1 day, ?2 hour, ?3 minute, ?4 units, ?5 now, ?6 day cap, ?7 hour cap, ?8 minute cap. No row back: refused.
  takeTotal: "UPDATE open_total SET " +
    "day_units = (CASE WHEN day >= ?1 THEN day_units ELSE 0 END) + ?4, " +
    "hour_units = (CASE WHEN hour >= ?2 THEN hour_units ELSE 0 END) + ?4, " +
    "minute_units = (CASE WHEN minute >= ?3 THEN minute_units ELSE 0 END) + ?4, " +
    "day = MAX(day, ?1), hour = MAX(hour, ?2), minute = MAX(minute, ?3) " +
    "WHERE id = 1 AND open_on = 1 AND paused_until <= ?5 " +
    "AND (CASE WHEN day >= ?1 THEN day_units ELSE 0 END) + ?4 <= ?6 " +
    "AND (CASE WHEN hour >= ?2 THEN hour_units ELSE 0 END) + ?4 <= ?7 " +
    "AND (CASE WHEN minute >= ?3 THEN minute_units ELSE 0 END) + ?4 <= ?8 RETURNING day_units",
  // A call with the key is added to the same totals and is never refused. ?1 day, ?2 hour, ?3 minute, ?4 units.
  addKeyed: "UPDATE open_total SET " +
    "day_units = (CASE WHEN day >= ?1 THEN day_units ELSE 0 END) + ?4, " +
    "hour_units = (CASE WHEN hour >= ?2 THEN hour_units ELSE 0 END) + ?4, " +
    "minute_units = (CASE WHEN minute >= ?3 THEN minute_units ELSE 0 END) + ?4, " +
    "day = MAX(day, ?1), hour = MAX(hour, ?2), minute = MAX(minute, ?3) WHERE id = 1",
  pause: "UPDATE open_total SET paused_until = ?1 WHERE id = 1",
  // Read only after a refusal, to say whether to try again in a minute, an hour or the next day.
  readCaller: "SELECT requests, units FROM open_caller WHERE day = ?1 AND digest = ?2",
  readTotal: "SELECT day, day_units, hour, hour_units FROM open_total WHERE id = 1",
};

const windows = (now) => ({ day: Math.floor(now / DAY_MS), hour: Math.floor(now / HOUR_MS), minute: Math.floor(now / MINUTE_MS) });
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const refuse = (error, status) => ({ response: json({ error }, status) });
// A limit: which one it is, never how much is left. retry is "minute", "hour" or "day".
export const limited = (error, status, retry) => json({ error, retry }, status);
const run = (db, sql, ...args) => db.prepare(sql).bind(...args).run();
const first = (db, sql, ...args) => db.prepare(sql).bind(...args).first();

// An IPv6 host controls a whole /64, so the first four groups count as one caller; IPv4 is kept whole.
export function callerOf(ip) {
  const v = String(ip).trim().toLowerCase();
  if (!v.includes(":") || v.includes(".")) return v;
  const [head, tail] = v.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return "v6:" + groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

async function sweep(db, day) {
  await run(db, SQL.sweepCallers, day);
  await run(db, SQL.sweepSalts, day);
}

// The random value of today, made on the first request of the day.
async function saltFor(db, day) {
  const have = await first(db, SQL.readSalt, day);
  if (have) return have.salt;
  await run(db, SQL.addSalt, day, hex(crypto.getRandomValues(new Uint8Array(16))));
  return (await first(db, SQL.readSalt, day)).salt;
}

async function digestOf(text) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}

// A browser on our own page sends these. They stop other websites, not scripts: the caps stop scripts.
function fromOurPage(request) {
  const own = new URL(request.url);
  if (own.hostname.endsWith(".pages.dev")) return false; // previews never open this door
  if (request.headers.get("origin") !== own.origin) return false;
  const site = request.headers.get("sec-fetch-site");
  return site === null || site === "same-origin";
}

async function readBody(request) {
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get("content-type") || "")) return null;
  if (Number(request.headers.get("content-length")) > MAX_BODY) return null;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY) return null;
    const body = JSON.parse(text);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? body : null;
  } catch (err) {
    return null;
  }
}

// Returns { response } to send back at once, or { body, take }. take(units) is asked before each outside
// call: null means go ahead, else the response to send. Units are never given back.
export async function openGuard(request, env) {
  const db = env && env.LIMITS_DB;
  if (!db) return refuse("weather_off", 503);
  if (request.method !== "POST") return refuse("method", 405);
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip || !fromOurPage(request)) return refuse("forbidden", 403);
  const body = await readBody(request);
  if (!body) return refuse("bad_request", 400);
  const now = Date.now();
  const w = windows(now);
  let digest;
  try {
    await sweep(db, w.day); // first, so old days go even while the switch is off
    const state = await first(db, SQL.state);
    if (!state || state.open_on !== 1) return refuse("weather_off", 503);
    if (state.paused_until > now) return { response: limited("weather_full", 503, "minute") };
    digest = await digestOf(`${await saltFor(db, w.day)}|${w.day}|${callerOf(ip)}`);
    if (!(await first(db, SQL.takeRequest, w.day, digest, w.minute, CAPS.callerPerDay, CAPS.callerPerMinute))) {
      const used = await first(db, SQL.readCaller, w.day, digest);
      return { response: limited("rate_limited", 429, used && used.requests >= CAPS.callerPerDay ? "day" : "minute") };
    }
  } catch (err) {
    return refuse("server", 503);
  }
  const take = async (units) => {
    try {
      const at = Date.now();
      const t = windows(at);
      if (!(await first(db, SQL.takeMiss, w.day, digest, units, t.hour, CAPS.callerUnits, CAPS.callerMissesPerHour))) {
        const used = await first(db, SQL.readCaller, w.day, digest);
        return limited("rate_limited", 429, used && used.units + units > CAPS.callerUnits ? "day" : "hour");
      }
      if (!(await first(db, SQL.takeTotal, t.day, t.hour, t.minute, units, at, CAPS.day, CAPS.hour, CAPS.minute))) {
        const sum = await first(db, SQL.readTotal);
        const day = sum && sum.day >= t.day && sum.day_units + units > CAPS.day;
        const hour = sum && sum.hour >= t.hour && sum.hour_units + units > CAPS.hour;
        return limited("weather_full", 503, day ? "day" : hour ? "hour" : "minute");
      }
      return null;
    } catch (err) {
      return json({ error: "server" }, 503);
    }
  };
  return { body, take };
}

// Adds a call made with the key to the totals, and clears old days. A fault here never touches that call.
export async function countKeyed(db, units) {
  try {
    const t = windows(Date.now());
    await sweep(db, t.day);
    await run(db, SQL.addKeyed, t.day, t.hour, t.minute, units);
  } catch (err) {
    // The total is short by this call; the call itself goes on.
  }
}

// The provider said 429: weather without a key rests for a minute.
export async function pauseOpen(db) {
  try {
    await run(db, SQL.pause, Date.now() + PAUSE_MS);
  } catch (err) {
    // No pause recorded; the caps still hold.
  }
}
