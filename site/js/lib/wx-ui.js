// Weather card pieces ported from Mekonging's weather-ui: units, the 24-hour ring, the hour detail,
// the forecast calendar and the segmented switches. Returns HTML strings; the widget wires the events.
// Colours come only from tokens: each cell carries a class per metric and a --p (0 to 100) that
// css/weather.css mixes between token colours. Every cell also prints its value, so colour is never the only cue.
import { esc } from "./dom.js";
import { wmo, cityNowIso, phoneIso, WX_MODELS, WX_MODEL_LABELS } from "./weather.js";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const NA = "N/A";

// Display units. Data is metric. Takes the per-family choice from lib/units.js
// ({ temp, wind, pres, len }) or, as before, "c" or "f" for every family at once.
export function makeFmt(units) {
  const all = units && typeof units === "object" ? units : null;
  const imp = all ? all.temp === "f" : units === "f";
  const mph = all ? all.wind === "mph" : imp;
  const inHg = all ? all.pres === "inHg" : imp;
  const feet = all ? all.len === "imp" : imp;
  const fmt = {
    imperial: imp,
    deg: imp ? "°F" : "°C",
    num(c) {
      return Math.round(imp ? (c * 9) / 5 + 32 : c);
    },
    temp(c) {
      return c == null ? NA : `${fmt.num(c)}${fmt.deg}`;
    },
    wind(kmh) {
      return kmh == null ? NA : mph ? `${Math.round(kmh * 0.621371)} mph` : `${Math.round(kmh)} km/h`;
    },
    precip(mm) {
      return mm == null ? NA : feet ? `${(mm / 25.4).toFixed(2)} in` : `${mm % 1 === 0 ? mm : mm.toFixed(1)} mm`;
    },
    snow(cm) {
      return cm == null ? NA : feet ? `${(cm / 2.54).toFixed(2)} in` : `${cm % 1 === 0 ? cm : cm.toFixed(1)} cm`;
    },
    dist(m) {
      if (m == null) return NA;
      const v = feet ? m / 1609.344 : m / 1000;
      return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${feet ? "mi" : "km"}`;
    },
    pressure(hpa) {
      return hpa == null ? NA : inHg ? `${(hpa * 0.02953).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`;
    },
    height(m) {
      return m == null ? NA : feet ? `${(m * 3.28084).toFixed(1)} ft` : `${m.toFixed(1)} m`;
    },
    pct(v) {
      return v == null ? NA : `${Math.round(v)}%`;
    },
  };
  return fmt;
}

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function compass(deg) {
  return deg == null ? "" : POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

// "8pm", "noon", or "8:30pm" for a town half an hour off. Reads an ISO wall-clock string without a time zone.
function fmtClock(iso) {
  const h = Number(iso.slice(11, 13));
  const m = iso.slice(14, 16);
  if (m === "00" && h % 12 === 0) return h ? "noon" : "12am";
  return `${h % 12 || 12}${m === "00" ? "" : `:${m}`}${h < 12 ? "am" : "pm"}`;
}

// ---- Metrics -------------------------------------------------------------------

function hourlyAvg(rec, date, pick) {
  const vals = (rec.hourly || []).filter((x) => x.t.slice(0, 10) === date).map(pick).filter((v) => v != null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

const METRICS = {
  temp: { icon: "🌡", label: "Temp", hourly: (x) => x.temp, daily: (d) => d.tmax, fmt: (f, v) => f.temp(v) },
  rain: { icon: "💧", label: "Rain", hourly: (x) => x.pp, daily: (d) => d.rainProb, fmt: (f, v) => f.pct(v) },
  hum: { icon: "💦", label: "Humid", long: "Humidity", hourly: (x) => x.hum, daily: null, fmt: (f, v) => f.pct(v) },
  uv: { icon: "☀", label: "UV", hourly: (x) => x.uv, daily: (d) => d.uv, fmt: (f, v) => (v == null ? NA : String(Math.round(v))) },
  feels: { icon: "🥵", label: "Feels", hourly: (x) => x.app, daily: (d) => d.appMax, fmt: (f, v) => f.temp(v) },
  wind: { icon: "💨", label: "Wind", hourly: (x) => x.wind, daily: (d) => d.windMax, fmt: (f, v) => f.wind(v) },
};

function dailyValue(rec, metric, d) {
  const m = METRICS[metric];
  return m.daily ? m.daily(d) : hourlyAvg(rec, d.date, m.hourly);
}

// The class and the 0 to 100 position used by css/weather.css to colour a cell.
// Like Mekonging: rain and humidity sit on a fixed 0 to 100 scale; temperature and wind spread
// across the range of the values on screen, so a 27 to 30 degree day still shows its warm hours.
export function range(metric, vals) {
  if (metric === "rain" || metric === "hum") return [0, 100];
  const xs = vals.filter((v) => v != null);
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 1];
}

export function shade(metric, v, lo = 0, hi = 100) {
  if (v == null) return { cls: "m-none", p: 0 };
  if (metric === "uv") {
    const band = v < 2 ? 0 : v < 5 ? 1 : v < 7 ? 2 : v < 10 ? 3 : 4;
    return { cls: `m-uv uv${band}`, p: 0 };
  }
  const p = Math.round((hi > lo ? clamp((v - lo) / (hi - lo), 0, 1) : 0.5) * 100);
  if (metric === "temp" || metric === "feels") return { cls: "m-temp", p };
  if (metric === "wind") return { cls: "m-wind", p };
  return { cls: "m-wet", p };
}

function shadeAttr(metric, v, base, lo, hi) {
  const s = shade(metric, v, lo, hi);
  return `class="${base} ${s.cls}" data-css="--p:${s.p}"`;
}

// ---- Segmented switches ------------------------------------------------------

export function metricSeg(selected) {
  const btns = Object.entries(METRICS).map(([key, m]) =>
    `<button type="button" class="wx-seg" data-metric="${key}" aria-pressed="${key === selected}" aria-label="Colour the forecast by ${esc(m.long || m.label)}">` +
    `<span class="wx-seg-ic" aria-hidden="true">${m.icon}</span><span class="wx-seg-lbl">${esc(m.label)}</span></button>`).join("");
  return `<div class="wx-metric-seg" role="group" aria-label="Colour the forecast by">${btns}</div>`;
}

const SOURCE_SHORT = { average: "Avg", ecmwf_ifs025: "ECMWF", gfs_seamless: "GFS", icon_seamless: "ICON", ukmo_seamless: "UKMO" };

export function sourceSeg(selected) {
  const keys = ["average", ...WX_MODELS];
  const btns = keys.map((key) => {
    const label = key === "average" ? "Show the multi-model average" : `Show ${WX_MODEL_LABELS[key]}`;
    return `<button type="button" class="wx-seg" data-source="${key}" aria-pressed="${key === selected}" aria-label="${esc(label)}">` +
      `<span class="wx-seg-lbl">${SOURCE_SHORT[key]}</span></button>`;
  }).join("");
  return `<div class="wx-source-seg" role="group" aria-label="Which forecast source to trust">${btns}</div>`;
}

// ---- 24-hour ring -----------------------------------------------------------

export function next24h(rec) {
  const hourly = rec.hourly || [];
  const from = `${cityNowIso(rec.utcOffset).slice(0, 13)}:00`;
  const i = hourly.findIndex((x) => x.t >= from);
  // `local` is the hour on this phone's clock, which is what the ring and the detail write.
  return i < 0 ? [] : hourly.slice(i, i + 24).map((x) => ({ ...x, local: phoneIso(x.t, rec.utcOffset) }));
}

function arcWedge(cx, cy, rIn, rOut, a0, a1) {
  const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [xo0, yo0] = P(rOut, a0).map((n) => n.toFixed(1));
  const [xo1, yo1] = P(rOut, a1).map((n) => n.toFixed(1));
  const [xi1, yi1] = P(rIn, a1).map((n) => n.toFixed(1));
  const [xi0, yi0] = P(rIn, a0).map((n) => n.toFixed(1));
  return `M${xo0},${yo0} A${rOut},${rOut} 0 ${large} 1 ${xo1},${yo1} L${xi1},${yi1} A${rIn},${rIn} 0 ${large} 0 ${xi0},${yi0} Z`;
}

export function ringSvg(hours, metric, sel, fmt, placeName) {
  const m = METRICS[metric];
  const cx = 140;
  const cy = 140;
  const rOut = 106;
  const rIn = 66;
  const gap = 0.01;
  const step = (Math.PI * 2) / 24;
  const start = -Math.PI / 2;
  const [lo, hi] = range(metric, hours.map(m.hourly));
  let out = "";
  hours.forEach((x, i) => {
    const v = m.hourly(x);
    const a0 = start + i * step + gap;
    const a1 = start + (i + 1) * step - gap;
    const clock = fmtClock(x.local);
    const s = shade(metric, v, lo, hi);
    out += `<path class="wx-wedge ${s.cls}${i === sel ? " wx-wedge-sel" : ""}" data-css="--p:${s.p}" data-i="${i}" ` +
      `d="${arcWedge(cx, cy, rIn, rOut, a0, a1)}"><title>${esc(clock)}: ${esc(m.fmt(fmt, v))}</title></path>`;
    if (i % 3 === 0) {
      const a = start + i * step;
      const t0 = [cx + (rOut + 2) * Math.cos(a), cy + (rOut + 2) * Math.sin(a)];
      const t1 = [cx + (rOut + 7) * Math.cos(a), cy + (rOut + 7) * Math.sin(a)];
      const lx = cx + (rOut + 13) * Math.cos(a);
      const ly = cy + (rOut + 13) * Math.sin(a) + 4;
      // Labels at the sides grow outward, so a long one ("8:30am", a half-hour town) stays off the wedges.
      const anchor = Math.cos(a) > 0.3 ? "start" : Math.cos(a) < -0.3 ? "end" : "middle";
      out += `<line class="wx-ring-tick" x1="${t0[0].toFixed(1)}" y1="${t0[1].toFixed(1)}" x2="${t1[0].toFixed(1)}" y2="${t1[1].toFixed(1)}"/>`;
      out += `<text class="wx-ring-lbl${i === 0 ? " wx-ring-lbl-now" : ""}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}">${esc(clock)}</text>`;
    }
  });
  const pick = sel == null ? 0 : sel;
  const x = hours[pick];
  const val = x ? m.fmt(fmt, m.hourly(x)) : NA;
  const when = sel == null ? "now" : fmtClock(x.local);
  return `<svg class="wx-ring" viewBox="0 0 280 280" role="img" aria-label="Next 24 hours, ${esc(m.long || m.label)}">` +
    out +
    `<circle class="wx-ring-now" cx="${cx}" cy="${(cy - rOut - 3).toFixed(1)}" r="3.4"/>` +
    `<text class="wx-ring-val" x="${cx}" y="${cy - 6}" text-anchor="middle">${esc(val)}</text>` +
    `<text class="wx-ring-sub" x="${cx}" y="${cy + 15}" text-anchor="middle">${esc(placeName)}</text>` +
    `<text class="wx-ring-sub2" x="${cx}" y="${cy + 32}" text-anchor="middle">${esc(when)}</text></svg>`;
}

// ---- Hour detail ---------------------------------------------------------------

function row(lbl, val) {
  return `<div class="wx-detail-row"><span class="wx-detail-lbl">${lbl}</span><span class="wx-detail-val">${esc(val)}</span></div>`;
}

export function hourDetail(x, fmt) {
  const [label, emo] = wmo(x.code);
  let rows = "";
  rows += row("🌡 Temp", fmt.temp(x.temp));
  rows += row("🥵 Feels", fmt.temp(x.app));
  rows += row("💧 Rain chance", fmt.pct(x.pp));
  rows += row("🌧 Rainfall", fmt.precip(x.precip));
  if (x.snow > 0) rows += row("❄️ Snowfall", fmt.snow(x.snow));
  rows += row("💦 Humidity", fmt.pct(x.hum));
  rows += row("☀ UV", x.uv == null ? NA : String(Math.round(x.uv)));
  rows += row("💨 Wind", x.wind == null ? NA : `${fmt.wind(x.wind)}${x.wdir == null ? "" : ` from ${compass(x.wdir)}`}`);
  rows += row("🌬 Gusts", fmt.wind(x.gust));
  rows += row("☁️ Cloud", fmt.pct(x.cloud));
  rows += row("👁 Visibility", fmt.dist(x.vis));
  return `<div class="wx-hour-detail"><div class="wx-detail-head"><strong>${esc(fmtClock(x.local))}</strong> · ${emo} ${esc(label)}</div>${rows}</div>`;
}

// ---- Forecast calendar ---------------------------------------------------------

export function calendar(rec, metric, fmt) {
  const daily = rec.daily || [];
  if (!daily.length) return '<p class="wx-muted">Connect once to load the forecast.</p>';
  const m = METRICS[metric];
  const today = cityNowIso(rec.utcOffset).slice(0, 10);
  const first = new Date(`${daily[0].date}T00:00`);
  const lead = (first.getDay() + 6) % 7;
  let cells = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<div class="wx-cal-dow" aria-hidden="true">${d}</div>`).join("");
  for (let i = 0; i < lead; i += 1) cells += '<div class="wx-cal-pad" aria-hidden="true"></div>';
  const [lo, hi] = range(metric, daily.map((d) => dailyValue(rec, metric, d)));
  daily.forEach((d) => {
    const v = dailyValue(rec, metric, d);
    const [label, emo] = wmo(d.code);
    const num = Number(d.date.slice(8, 10));
    const text = `${d.date}: ${label}, ${m.label} ${m.fmt(fmt, v)}`;
    cells += `<div ${shadeAttr(metric, v, `wx-cal-cell${d.date === today ? " today" : ""}`, lo, hi)} title="${esc(text)}">` +
      `<span class="wx-cal-num">${num}</span><span class="wx-cal-emo" aria-hidden="true">${emo}</span>` +
      `<span class="wx-cal-v">${esc(m.fmt(fmt, v))}</span></div>`;
  });
  const n = daily.length;
  return `<div class="wx-cal">${cells}</div>` +
    `<p class="wx-muted wx-small">Forecast covers the next ${n} day${n === 1 ? "" : "s"}; later days fill in as the forecast extends.</p>`;
}
