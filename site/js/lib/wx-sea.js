// Sea and tides, ported from Mekonging: waves, swell, water temperature and the modelled sea level
// that high and low water are read from. Open-Meteo Marine API (CC BY 4.0, no key, CORS open).
// Only the rounded latitude and longitude leave the device, as for the forecast.
//
// An inland point is a real answer, not a failure: the API returns the nearest grid cell with every
// value null. That answer is kept as { none: true }, so an inland place shows no sea card and is
// asked again only when the reading goes stale.
import { esc } from "./dom.js";
import { where, getJson, cityNowIso } from "./weather.js";
import { compass } from "./wx-ui.js";
import { wxAgo, wxTime } from "./wx-sky.js";

const MARINE = "https://marine-api.open-meteo.com/v1/marine";
export const SEA_FRESH_MS = 60 * 60 * 1000;

const col = (o, k, i) => (o && o[k] ? o[k][i] : null);

// Returns the record, { none: true } for an inland point, or throws when the call fails.
export async function fetchMarine(place) {
  const url = `${MARINE}?${where(place)}` +
    "&current=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period," +
    "sea_surface_temperature,sea_level_height_msl" +
    "&hourly=wave_height,sea_level_height_msl" +
    "&daily=wave_height_max,wave_direction_dominant,wave_period_max,swell_wave_height_max" +
    "&timezone=auto&forecast_days=7";
  const d = await getJson(url);
  const c = d && d.current;
  if (c && c.wave_height != null) {
    const H = d.hourly || {};
    const D = d.daily || {};
    return {
      fetchedAt: Date.now(), utcOffset: d.utc_offset_seconds || 0,
      waveHeight: c.wave_height, wavePeriod: c.wave_period, waveDir: c.wave_direction,
      swellHeight: c.swell_wave_height, swellPeriod: c.swell_wave_period, swellDir: c.swell_wave_direction,
      seaTemp: c.sea_surface_temperature, seaLevel: c.sea_level_height_msl,
      cell: d.latitude != null && d.longitude != null ? { lat: d.latitude, lon: d.longitude } : null,
      hourly: (H.time || []).map((t, i) => ({ t, wh: col(H, "wave_height", i), sl: col(H, "sea_level_height_msl", i) })),
      daily: (D.time || []).map((date, i) => ({
        date, whMax: col(D, "wave_height_max", i), wdDom: col(D, "wave_direction_dominant", i),
        wpMax: col(D, "wave_period_max", i), swMax: col(D, "swell_wave_height_max", i),
      })),
    };
  }
  // A well-formed answer with no sea values is an inland point. An error body has no "current".
  if (c && d.error == null) return { fetchedAt: Date.now(), none: true };
  throw new Error("marine failed");
}

// Wave height for swimming: [label, class]. "on" reads as fine, "off" as take care.
export function waveDesc(m) {
  if (m == null) return null;
  if (m < 0.3) return ["glassy calm", "on"];
  if (m < 0.6) return ["calm", "on"];
  if (m < 1.25) return ["moderate, take care", "off"];
  if (m < 2.5) return ["rough, strong swimmers only", "off"];
  return ["very rough, stay out of the water", "off"];
}

function shiftIso(iso, minutes) {
  const d = new Date(iso.length === 16 ? `${iso}:00Z` : `${iso}Z`);
  if (isNaN(d)) return iso;
  d.setTime(d.getTime() + Math.round(minutes) * 60000);
  return d.toISOString().slice(0, 16);
}

// High and low water from the hourly sea level. Each turn is refined with a parabola through it and
// its two neighbours, which recovers the time to within a few minutes of the model's curve.
export function tideTurns(hourly) {
  const pts = (hourly || []).filter((x) => x && x.t && x.sl != null);
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1].sl;
    const b = pts[i].sl;
    const c = pts[i + 1].sl;
    const high = b > a && b >= c;
    if (!high && !(b < a && b <= c)) continue;
    const den = a - 2 * b + c;
    const off = den ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den)) : 0; // hours from pts[i]
    out.push({ type: high ? "high" : "low", t: shiftIso(pts[i].t, off * 60), h: b - 0.25 * (a - c) * off });
  }
  // A few centimetres of wobble around slack water is not a real high and low: drop such pairs.
  for (let i = 0; i < out.length - 1;) {
    if (Math.abs(out[i].h - out[i + 1].h) < 0.05) out.splice(i, 2);
    else i += 1;
  }
  return out;
}

function distKm(a, b) {
  const R = 6371;
  const r = (d) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

const shortDay = (date) => new Date(`${date}T00:00`).toLocaleDateString(undefined, { weekday: "short" });

function tideWhen(iso, nowIso) {
  return iso.slice(0, 10) === nowIso.slice(0, 10) ? wxTime(iso) : `${shortDay(iso.slice(0, 10))} ${wxTime(iso)}`;
}

// The card's HTML, or "" when there is no sea reading for this place.
export function seaSection(rec, place, fmt) {
  if (!rec || rec.none || rec.waveHeight == null) return "";
  const wd = waveDesc(rec.waveHeight);
  const wdir = compass(rec.waveDir);
  let html = `<p class="wx-sea-line ${wd ? wd[1] : ""}"><span class="wx-dot" aria-hidden="true"></span>` +
    // One span for the words, so a tappable unit stays inline instead of becoming its own flex item.
    `<span>Waves ${esc(fmt.height(rec.waveHeight))}${wdir ? ` from ${wdir}` : ""}` +
    `${rec.wavePeriod != null ? `, every ${Math.round(rec.wavePeriod)} s` : ""}${wd ? `: ${esc(wd[0])}` : ""}</span></p>`;
  const sub = [];
  if (rec.swellHeight != null) {
    const sdir = compass(rec.swellDir);
    sub.push(`Swell ${fmt.height(rec.swellHeight)}${sdir ? ` from ${sdir}` : ""}${rec.swellPeriod != null ? `, ${Math.round(rec.swellPeriod)} s` : ""}`);
  }
  if (rec.seaTemp != null) sub.push(`Water ${fmt.temp(rec.seaTemp)}`);
  if (sub.length) html += `<p class="wx-muted wx-sea-sub">${esc(sub.join(" · "))}</p>`;

  const nowIso = cityNowIso(rec.utcOffset);
  const next = tideTurns(rec.hourly).filter((x) => x.t > nowIso).slice(0, 4);
  if (next.length) {
    const up = next[0].type === "high";
    html += `<div class="wx-now-div"></div>
      <p class="wx-tide-now">Tide ${up ? "rising" : "falling"} · ${up ? "high" : "low"} water ${esc(tideWhen(next[0].t, nowIso))}</p>
      <div class="wx-tides">${next.map((x) => `<div class="wx-tide ${x.type}">
        <span class="wx-tide-ic" aria-hidden="true">${x.type === "high" ? "▲" : "▼"}</span>
        <span class="wx-tide-lbl">${x.type === "high" ? "High" : "Low"}</span>
        <span class="wx-tide-t">${esc(tideWhen(x.t, nowIso))}</span>
        <span class="wx-tide-h">${esc(fmt.height(x.h))}</span></div>`).join("")}</div>`;
  }

  const days = (rec.daily || []).filter((d) => d.whMax != null).slice(0, 7);
  if (days.length > 1) {
    html += `<div class="wx-now-div"></div><p class="wx-sea-days-h">Highest waves by day</p>
      <div class="wx-sea-days">${days.map((d) => {
        const dd = waveDesc(d.whMax);
        return `<div class="wx-sea-day ${dd ? dd[1] : ""}"${dd ? ` title="${esc(dd[0])}"` : ""}>` +
          `<span class="wx-sea-day-d">${esc(shortDay(d.date))}</span><span class="wx-sea-day-v">${esc(fmt.height(d.whMax))}</span></div>`;
      }).join("")}</div>`;
  }

  // The model's grid point can sit well offshore, and its tides come from a global model: both are said.
  const foot = [];
  const km = rec.cell ? distKm(place, rec.cell) : null;
  if (km != null && km >= 3) foot.push(`Sea model point about ${fmt.dist(km * 1000)} offshore`);
  if (next.length) foot.push("tides are modelled, not for navigation");
  foot.push(`updated ${wxAgo(rec.fetchedAt)}`);
  const line = foot.join(" · ");
  return `<h3 class="wx-h">🌊 Sea &amp; tides</h3>${html}
    <p class="wx-muted wx-small wx-sea-foot">${esc(line.charAt(0).toUpperCase() + line.slice(1))}</p>`;
}
