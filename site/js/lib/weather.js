// Open-Meteo (CC BY 4.0, no key, CORS open). Called straight from the phone.
// Only a rounded latitude and longitude (about 1 km) leave the device; no name goes to the forecast call.
// Ported from Mekonging: four forecast models are fetched in one call and averaged per hour and per day,
// and each model is kept so the card can show one source on its own.
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
export const FRESH_MS = 15 * 60 * 1000;
const AIR_FRESH_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10000;
const DAYS = 16; // as Mekonging: the list shows ten, the spare days keep an older reading full
// Rain in the next hour or two (wx-rain.js). Without forecast_minutely_15 the reply holds 1536 slots
// (about 150 KB for four models); 16 slots (four hours) is about 3 KB and covers the strip with spare.
const MINUTELY_SLOTS = 16;

const round = (n) => Math.round(n * 100) / 100;

export async function findPlace(name) {
  const url = `${GEO}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("lookup failed");
  const json = await res.json();
  const hit = json.results && json.results[0];
  if (!hit) return null;
  return { name: hit.name, region: hit.admin1 || "", country: hit.country || "", lat: round(hit.latitude), lon: round(hit.longitude) };
}

// Data is fetched in metric and converted for display, so the key holds no units.
// "v2" keeps the slice 3 reading (a different shape) from ever being painted.
export function weatherKey(place) {
  return `v2:${round(place.lat)},${round(place.lon)}`;
}

export const WX_MODELS = ["ecmwf_ifs025", "gfs_seamless", "icon_seamless", "ukmo_seamless"];
export const WX_MODEL_LABELS = {
  ecmwf_ifs025: "ECMWF",
  gfs_seamless: "NOAA GFS",
  icon_seamless: "DWD ICON",
  ukmo_seamless: "UK Met Office",
};

// WMO weather codes: label and emoji, as Mekonging shows them.
const WMO = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
  56: ["Freezing drizzle", "🌧️"], 57: ["Freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"], 67: ["Freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"], 77: ["Snow grains", "🌨️"],
  80: ["Light showers", "🌦️"], 81: ["Showers", "🌧️"], 82: ["Violent showers", "⛈️"],
  85: ["Snow showers", "🌨️"], 86: ["Snow showers", "🌨️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm, hail", "⛈️"], 99: ["Thunderstorm, hail", "⛈️"],
};

export function wmo(code) {
  return WMO[code] || ["Unknown", "🌡️"];
}

// WMO weather codes grouped into a short label and an icon name (used for the folded summary).
export function describe(code, day) {
  if (code === 0) return { label: day ? "Clear" : "Clear night", icon: day ? "sun" : "moon" };
  if (code <= 2) return { label: "Partly cloudy", icon: "partly" };
  if (code === 3) return { label: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "fog" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "rain" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: "Rain", icon: "rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Snow", icon: "snow" };
  if (code >= 95) return { label: "Thunderstorm", icon: "storm" };
  return { label: "Cloudy", icon: "cloud" };
}

// ---- Ensemble helpers --------------------------------------------------------

const WHOLE_FIELDS = new Set([
  "precipitation_probability", "precipitation_probability_max", "relative_humidity_2m",
  "cloud_cover", "wind_direction_10m", "wind_direction_10m_dominant",
]);

// The value of one field at index i, combined across the models that have it.
// kind "mode" picks the most common value (weather codes); "circular" averages angles.
function ensembleAt(O, field, i, kind) {
  const vals = [];
  for (const m of WX_MODELS) {
    const arr = O[`${field}_${m}`];
    const v = arr ? arr[i] : null;
    if (v != null) vals.push(v);
  }
  if (!vals.length) return { v: null, n: 0 };
  if (kind === "mode") {
    const counts = new Map();
    vals.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
    let best = vals[0];
    let bestN = 0;
    for (const v of vals) {
      const n = counts.get(v);
      if (n > bestN) { bestN = n; best = v; }
    }
    return { v: best, n: vals.length };
  }
  if (kind === "circular") {
    let sx = 0;
    let sy = 0;
    vals.forEach((deg) => {
      const r = (deg * Math.PI) / 180;
      sx += Math.cos(r);
      sy += Math.sin(r);
    });
    return { v: Math.round(((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360) % 360, n: vals.length };
  }
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return { v: WHOLE_FIELDS.has(field) ? Math.round(mean) : Math.round(mean * 100) / 100, n: vals.length };
}

function firstAt(O, field, i) {
  for (const m of WX_MODELS) {
    const arr = O[`${field}_${m}`];
    if (arr && arr[i] != null) return arr[i];
  }
  return null;
}

function modelAt(O, field, i, m) {
  const arr = O[`${field}_${m}`];
  const v = arr ? arr[i] : null;
  return v == null ? null : v;
}

function bySourceDaily(D, i) {
  const out = {};
  for (const m of WX_MODELS) {
    const code = modelAt(D, "weather_code", i, m);
    if (code == null) continue;
    out[m] = {
      code,
      tmax: modelAt(D, "temperature_2m_max", i, m),
      tmin: modelAt(D, "temperature_2m_min", i, m),
      appMax: modelAt(D, "apparent_temperature_max", i, m),
      appMin: modelAt(D, "apparent_temperature_min", i, m),
      rainProb: modelAt(D, "precipitation_probability_max", i, m),
      precip: modelAt(D, "precipitation_sum", i, m),
      snow: modelAt(D, "snowfall_sum", i, m),
      uv: modelAt(D, "uv_index_max", i, m),
      windMax: modelAt(D, "wind_speed_10m_max", i, m),
      gustMax: modelAt(D, "wind_gusts_10m_max", i, m),
      windDir: modelAt(D, "wind_direction_10m_dominant", i, m),
    };
  }
  return out;
}

function bySourceHourly(H, i) {
  const out = {};
  for (const m of WX_MODELS) {
    const code = modelAt(H, "weather_code", i, m);
    if (code == null) continue;
    out[m] = {
      code,
      temp: modelAt(H, "temperature_2m", i, m),
      pp: modelAt(H, "precipitation_probability", i, m),
      precip: modelAt(H, "precipitation", i, m),
      snow: modelAt(H, "snowfall", i, m),
      wind: modelAt(H, "wind_speed_10m", i, m),
      hum: modelAt(H, "relative_humidity_2m", i, m),
      app: modelAt(H, "apparent_temperature", i, m),
      uv: modelAt(H, "uv_index", i, m),
      wdir: modelAt(H, "wind_direction_10m", i, m),
      gust: modelAt(H, "wind_gusts_10m", i, m),
      cloud: modelAt(H, "cloud_cover", i, m),
      vis: modelAt(H, "visibility", i, m),
    };
  }
  return out;
}

// One model's values over the average, or the average marked as a fallback when that model has no data.
export function sourceDay(day, source) {
  if (!day || !source || source === "average") return day;
  const m = day.bySource && day.bySource[source];
  if (!m || m.code == null) return { ...day, source, fallback: true };
  return { ...day, ...m, source, fallback: false };
}

export function sourceHour(hour, source) {
  if (!hour || !source || source === "average") return hour;
  const m = hour.bySource && hour.bySource[source];
  if (!m || m.code == null) return { ...hour, source, fallback: true };
  return { ...hour, ...m, source, fallback: false };
}

// ---- Fetch ---------------------------------------------------------------------

export async function getJson(url) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const CURRENT = "temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m," +
  "precipitation,snowfall,is_day,wind_direction_10m,wind_gusts_10m,cloud_cover,pressure_msl,visibility,dew_point_2m";
const HOURLY = "temperature_2m,weather_code,precipitation_probability,precipitation,snowfall,wind_speed_10m," +
  "relative_humidity_2m,apparent_temperature,uv_index,wind_direction_10m,wind_gusts_10m,cloud_cover,visibility";
const DAILY = "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min," +
  "precipitation_probability_max,precipitation_sum,snowfall_sum,uv_index_max,wind_speed_10m_max,sunrise,sunset," +
  "wind_gusts_10m_max,wind_direction_10m_dominant,daylight_duration";

export function where(place) {
  return `latitude=${round(place.lat)}&longitude=${round(place.lon)}`;
}

// Turns the raw multi-model reply into the record the card stores and paints.
export function processForecast(d, now = Date.now()) {
  const C = d.current || {};
  const current = {
    temp: C.temperature_2m, apparent: C.apparent_temperature, code: C.weather_code,
    humidity: C.relative_humidity_2m, wind: C.wind_speed_10m, precip: C.precipitation,
    snow: C.snowfall, isDay: C.is_day === 1, windDir: C.wind_direction_10m, gust: C.wind_gusts_10m,
    cloud: C.cloud_cover, pressure: C.pressure_msl, vis: C.visibility, dew: C.dew_point_2m,
  };
  const D = d.daily || {};
  const daily = (D.time || []).slice(0, DAYS).map((date, i) => {
    const code = ensembleAt(D, "weather_code", i, "mode");
    const e = (f) => ensembleAt(D, f, i).v;
    return {
      date, code: code.v, models: code.n,
      tmax: e("temperature_2m_max"), tmin: e("temperature_2m_min"),
      appMax: e("apparent_temperature_max"), appMin: e("apparent_temperature_min"),
      rainProb: e("precipitation_probability_max"), precip: e("precipitation_sum"),
      snow: e("snowfall_sum"), uv: e("uv_index_max"), windMax: e("wind_speed_10m_max"),
      sunrise: firstAt(D, "sunrise", i), sunset: firstAt(D, "sunset", i),
      gustMax: e("wind_gusts_10m_max"),
      windDir: ensembleAt(D, "wind_direction_10m_dominant", i, "circular").v,
      daylight: e("daylight_duration"),
      bySource: bySourceDaily(D, i),
    };
  });
  const H = d.hourly || {};
  const lastDay = daily.length ? daily[daily.length - 1].date : "";
  const hourly = [];
  (H.time || []).forEach((t, i) => {
    if (lastDay && t.slice(0, 10) > lastDay) return;
    const code = ensembleAt(H, "weather_code", i, "mode");
    const e = (f) => ensembleAt(H, f, i).v;
    hourly.push({
      t, code: code.v, models: code.n,
      temp: e("temperature_2m"), pp: e("precipitation_probability"), precip: e("precipitation"),
      snow: e("snowfall"), wind: e("wind_speed_10m"), hum: e("relative_humidity_2m"),
      app: e("apparent_temperature"), uv: e("uv_index"),
      wdir: ensembleAt(H, "wind_direction_10m", i, "circular").v,
      gust: e("wind_gusts_10m"), cloud: e("cloud_cover"), vis: e("visibility"),
      bySource: bySourceHourly(H, i),
    });
  });
  return { fetchedAt: now, utcOffset: d.utc_offset_seconds || 0, current, daily, hourly, minutely: minutelyOf(d) };
}

// The 15-minute rain, kept per model so wx-rain.js can pick the one with real 15-minute detail.
// Slot labels are the END of their period. null when the reply has none (an older cached record).
function minutelyOf(d) {
  const M = d.minutely_15;
  if (!M || !Array.isArray(M.time) || !M.time.length) return null;
  const p = {};
  WX_MODELS.forEach((m) => {
    if (Array.isArray(M[`precipitation_${m}`])) p[m] = M[`precipitation_${m}`];
  });
  if (!Object.keys(p).length && Array.isArray(M.precipitation)) p.single = M.precipitation;
  return Object.keys(p).length ? { t: M.time, p } : null;
}

export async function fetchForecast(place) {
  const url = `${FORECAST}?${where(place)}&current=${CURRENT}&hourly=${HOURLY}&daily=${DAILY}` +
    `&minutely_15=precipitation&forecast_minutely_15=${MINUTELY_SLOTS}` +
    `&timezone=auto&forecast_days=${DAYS}&models=${WX_MODELS.join(",")}`;
  return processForecast(await getJson(url));
}

export async function fetchAir(place) {
  const j = await getJson(`${AIR}?${where(place)}&current=us_aqi,pm2_5&timezone=auto`);
  const c = j.current || {};
  return { fetchedAt: Date.now(), aqi: c.us_aqi, pm25: c.pm2_5 };
}

// Fetches what is stale. Air quality failing never fails the card; the forecast failing throws.
// Returns { rec, air, changed }.
export async function loadWeather(place, cached, force = false) {
  const now = Date.now();
  const recFresh = !force && cached && cached.rec && now - cached.rec.fetchedAt < FRESH_MS;
  const airFresh = !force && cached && cached.air && now - cached.air.fetchedAt < AIR_FRESH_MS;
  if (recFresh && airFresh) return { rec: cached.rec, air: cached.air, changed: false };
  const [w, a] = await Promise.allSettled([
    recFresh ? Promise.resolve(cached.rec) : fetchForecast(place),
    airFresh ? Promise.resolve(cached.air) : fetchAir(place),
  ]);
  const air = a.status === "fulfilled" ? a.value : (cached && cached.air) || null;
  if (w.status !== "fulfilled") {
    const err = new Error("forecast failed");
    err.air = air;
    throw err;
  }
  return { rec: w.value, air, changed: true };
}

// ---- Time --------------------------------------------------------------------

// The place's local wall-clock time, as an ISO string without a zone.
export function cityNowIso(utcOffset) {
  return new Date(Date.now() + (utcOffset || 0) * 1000).toISOString().slice(0, 16);
}

// Drops past days and hours. When the reading is an hour old or more, the "now" values come
// from the forecast for this hour instead of the old live reading.
export function asOfNow(rec) {
  if (!rec || !rec.daily || !rec.daily.length) return null;
  const nowIso = cityNowIso(rec.utcOffset);
  const today = nowIso.slice(0, 10);
  const stale = Date.now() - rec.fetchedAt >= 60 * 60 * 1000;
  if (!stale && rec.daily[0].date >= today) return rec;
  const daily = rec.daily.filter((d) => d.date >= today);
  if (!daily.length) return null;
  const hourly = (rec.hourly || []).filter((x) => x.t.slice(0, 10) >= today);
  let current = rec.current;
  if (stale) {
    const hourIso = `${nowIso.slice(0, 13)}:00`;
    const x = hourly.find((h) => h.t >= hourIso);
    if (x) {
      current = {
        temp: x.temp, apparent: x.app, code: x.code, humidity: x.hum == null ? null : Math.round(x.hum),
        wind: x.wind, precip: x.precip, snow: x.snow, windDir: x.wdir, gust: x.gust,
        cloud: x.cloud == null ? null : Math.round(x.cloud), vis: x.vis, isDay: rec.current && rec.current.isDay,
        fromForecast: true, forHour: x.t,
      };
    }
  }
  return { ...rec, daily, hourly, current };
}
