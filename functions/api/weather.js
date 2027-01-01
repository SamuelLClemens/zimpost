// POST /api/weather: the one way the app gets weather (ZP-WXPROXY, owner rule of 2026-12-08: the device
// talks only to our own server). Body { kind, ... } with kind "geo" { name }, "forecast", "air" or "marine"
// { lat, lon }. Our server asks Open-Meteo (keyless, CC BY 4.0), so Open-Meteo sees Cloudflare's address,
// never the phone. The place is rounded to 2 decimals (about 1 km) here as well, whatever the phone sent.
// The query strings are fixed in this file; the phone chooses only a kind and a place. Only the fields the
// app reads go back. Edge cache keys are a SHA-256, never a place. Nothing is logged. There is no API key:
// the free tier needs none. A paid key would live in env (Cloudflare secret), never in a file or the phone.
// WX-OPEN: a request with no x-app-key header at all goes through openGuard (functions/_lib/open-guard.js):
// one forecast model, its own cache, daily caps. A header that is there, even empty or wrong, goes to guard().
import { guard, json } from "../_lib/guard.js";
import { fetchText, edgeCache, digest } from "../_lib/upstream.js";
import { openGuard, countKeyed, pauseOpen, limited } from "../_lib/open-guard.js";

const KEY = "https://zimpost-cache.invalid/weather/v2/";
const OPEN_KEY = "https://zimpost-cache.invalid/weather/open/v1/";
const MAX_BYTES = 1024 * 1024;
const MODELS = "ecmwf_ifs025,gfs_seamless,icon_seamless,ukmo_seamless";
const DAYS = 16;
const MINUTELY_SLOTS = 16;
// Without a key: one model, and 14 days (the provider weighs longer forecasts higher). Answers keep an hour.
const OPEN_MODEL = "gfs_seamless";
const OPEN_DAYS = 14;
const OPEN_TTL = 60 * 60;

const CURRENT = "temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m," +
  "precipitation,snowfall,is_day,wind_direction_10m,wind_gusts_10m,cloud_cover,pressure_msl,visibility,dew_point_2m";
const HOURLY = "temperature_2m,weather_code,precipitation_probability,precipitation,snowfall,wind_speed_10m," +
  "relative_humidity_2m,apparent_temperature,uv_index,wind_direction_10m,wind_gusts_10m,cloud_cover,visibility";
const DAILY = "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min," +
  "precipitation_probability_max,precipitation_sum,snowfall_sum,uv_index_max,wind_speed_10m_max,sunrise,sunset," +
  "wind_gusts_10m_max,wind_direction_10m_dominant,daylight_duration";

// host, path, ttl seconds, top-level keys that go back, and the query for a rounded place.
export const KINDS = {
  forecast: {
    host: "api.open-meteo.com", path: "/v1/forecast", ttl: 15 * 60,
    keep: ["current", "hourly", "daily", "minutely_15", "utc_offset_seconds", "timezone"],
    query: (p, models = MODELS, days = DAYS) => `${p}&current=${CURRENT}&hourly=${HOURLY}&daily=${DAILY}&minutely_15=precipitation` +
      `&forecast_minutely_15=${MINUTELY_SLOTS}&timezone=auto&forecast_days=${days}&models=${models}`,
  },
  air: {
    host: "air-quality-api.open-meteo.com", path: "/v1/air-quality", ttl: 60 * 60,
    keep: ["current"],
    query: (p) => `${p}&current=us_aqi,pm2_5&timezone=auto`,
  },
  marine: {
    host: "marine-api.open-meteo.com", path: "/v1/marine", ttl: 60 * 60,
    keep: ["current", "hourly", "daily", "utc_offset_seconds", "latitude", "longitude"],
    query: (p) => `${p}&current=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,` +
      "swell_wave_period,sea_surface_temperature,sea_level_height_msl" +
      "&hourly=wave_height,sea_level_height_msl" +
      "&daily=wave_height_max,wave_direction_dominant,wave_period_max,swell_wave_height_max" +
      "&timezone=auto&forecast_days=7",
  },
};
const GEO_HOST = "geocoding-api.open-meteo.com";
const GEO_TTL = 24 * 60 * 60;
// What one outside call weighs against the daily total (docs/ops.md): with the key, then without.
const UNITS = { forecast: 20, marine: 2, air: 1, geo: 1 };
const OPEN_UNITS = { ...UNITS, forecast: 5 };

export const round2 = (n) => Math.round(n * 100) / 100;

// A finite latitude and longitude in range, rounded to 2 decimals. Null when unusable.
export function cleanCoords(lat, lon) {
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat: round2(lat), lon: round2(lon) };
}

// A place name reduced to letters, digits, spaces and . , ' - (any script). Null when unusable.
export function cleanName(value) {
  if (typeof value !== "string" || value.length > 120) return null;
  const text = value.normalize("NFC").replace(/[^\p{L}\p{N} .,'’-]/gu, " ").replace(/\s+/g, " ").trim();
  return text.length >= 2 && text.length <= 80 ? text : null;
}

// Keeps only the named top-level keys, and only objects or numbers (never a string from upstream except in them).
export function pick(data, keys) {
  if (!data || typeof data !== "object" || Array.isArray(data) || data.error) return null;
  const out = {};
  for (const k of keys) if (data[k] !== undefined) out[k] = data[k];
  return out;
}

// The first geocoding hit as the fields the app stores, or null.
export function pickGeo(data) {
  const hit = data && Array.isArray(data.results) ? data.results[0] : null;
  if (!hit || typeof hit.name !== "string" || typeof hit.latitude !== "number" || typeof hit.longitude !== "number") return null;
  const text = (v) => (typeof v === "string" ? v.slice(0, 80) : "");
  const c = cleanCoords(hit.latitude, hit.longitude);
  if (!c) return null;
  return { name: hit.name.slice(0, 80), region: text(hit.admin1), country: text(hit.country), lat: c.lat, lon: c.lon };
}

// With one model the provider leaves the model's name off the series. The phone reads the named form.
export function named(data, model) {
  for (const block of ["hourly", "daily", "minutely_15"]) {
    if (!data[block]) continue;
    data[block] = Object.fromEntries(Object.entries(data[block]).map(([k, v]) => [k === "time" || k.endsWith(`_${model}`) ? k : `${k}_${model}`, v]));
  }
  return data;
}

export async function onRequest({ request, env, waitUntil }) {
  const open = request.headers.get("x-app-key") === null;
  const gate = open ? await openGuard(request, env) : await guard(request, env);
  if (gate.response) return gate.response;
  const { kind } = gate.body;
  let host, url, ttl, shape, ident;
  if (kind === "geo") {
    const name = cleanName(gate.body.name);
    if (!name) return json({ error: "bad_request" }, 400);
    host = GEO_HOST; ttl = GEO_TTL; ident = `geo|${name.toLowerCase()}`;
    url = `https://${host}/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
    shape = (d) => ({ place: pickGeo(d) });
  } else if (typeof kind === "string" && Object.prototype.hasOwnProperty.call(KINDS, kind)) {
    const c = cleanCoords(gate.body.lat, gate.body.lon);
    if (!c) return json({ error: "bad_request" }, 400);
    const spec = KINDS[kind];
    const one = open && kind === "forecast";
    host = spec.host; ttl = open ? OPEN_TTL : spec.ttl; ident = `${kind}|${c.lat},${c.lon}`;
    url = `https://${host}${spec.path}?latitude=${c.lat}&longitude=${c.lon}&${(one ? spec.query("", OPEN_MODEL, OPEN_DAYS) : spec.query("")).slice(1)}`;
    shape = (d) => { const out = pick(d, spec.keep); return one && out ? named(out, OPEN_MODEL) : out; };
  } else {
    return json({ error: "bad_request" }, 400);
  }
  const cache = edgeCache();
  // Two caches: an answer never tells a caller without the key what a phone with the key has asked for,
  // so it carries no "cached" mark either.
  const key = (open ? OPEN_KEY : KEY) + (await digest(ident));
  const mark = (cached) => (open ? {} : { cached });
  const hit = await cache.get(key, ttl * 1000);
  if (hit && hit.data) return json({ ...hit.data, fetchedAt: hit.fetchedAt, age: Date.now() - hit.fetchedAt, ...mark(true) });
  if (open) {
    const refused = await gate.take(OPEN_UNITS[kind]);
    if (refused) return refused;
  } else if (env.LIMITS_DB) {
    const counted = countKeyed(env.LIMITS_DB, UNITS[kind]);
    if (waitUntil) waitUntil(counted); else await counted;
  }
  const got = await fetchText(url, (u) => u.hostname === host, { accept: "application/json", max: MAX_BYTES });
  if (got.status === 429 && env.LIMITS_DB) {
    await pauseOpen(env.LIMITS_DB);
    if (open) return limited("weather_full", 503, "minute");
  }
  if (got.error || got.status !== 200) return json({ error: "fetch_failed" }, 502);
  let data = null;
  try { data = shape(JSON.parse(got.text)); } catch (err) { data = null; }
  if (!data) return json({ error: "fetch_failed" }, 502);
  const fetchedAt = Date.now();
  await cache.put(key, { data, fetchedAt }, ttl);
  return json({ ...data, fetchedAt, age: 0, ...mark(false) });
}
