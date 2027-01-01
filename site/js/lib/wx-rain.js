// Rain in the next hour or two, from Open-Meteo's minutely_15 precipitation (same call as the forecast).
// Honest about resolution: Open-Meteo has real 15-minute data only in North America and parts of
// Central Europe (docs: "Other regions use interpolated hourly data") and never marks the rest, so
// the model whose four slots inside an hour differ is the native one. If no model varies, every
// model is only an hourly value split into four equal steps: the strip then shows hour bars and
// says "about". Slot labels are the END of their period, so a slot labelled 15:30 is 15:15 to 15:30.
// Returns HTML strings; no events, no inline styles (bars are SVG attributes, colours are tokens).
import { esc } from "./dom.js";
import { cityNowIso, phoneIso } from "./weather.js";

const WET_MM_H = 0.2; // light rain and up; drizzle below this stays "dry"
const SLOT_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const SHOW_SLOTS = 8; // two hours of 15-minute bars
const SHOW_BLOCKS = 3; // hour bars: this hour and the next two
const MIN_SLOTS = 4; // fewer future slots than this and the strip hides

// Open-Meteo gives rain, snow and chance for the hour BEFORE its time stamp. A label "14:00" means the hour that
// starts at 14:00, so each row takes the amounts of the next one (the last row has none).
export function hourAhead(hours) {
  return hours.map((x, i) => {
    const n = hours[i + 1] || {};
    return { ...x, precip: n.precip, pp: n.pp, snow: n.snow };
  });
}

const ms = (iso) => Date.parse(`${iso}:00Z`);
// A stamp of the place's wall clock (ms), written on this phone's clock.
const clock = (t, utcOffset) => phoneIso(new Date(t).toISOString().slice(0, 16), utcOffset).slice(11, 16);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

// True when, inside any complete hour block, one model's four slots are not all equal.
function varies(arr, hourKey) {
  const blocks = new Map();
  arr.forEach((v, i) => {
    if (!isNum(v)) return;
    const k = hourKey[i];
    if (!blocks.has(k)) blocks.set(k, []);
    blocks.get(k).push(v);
  });
  for (const vals of blocks.values()) {
    if (vals.length === 4 && vals.some((v) => Math.abs(v - vals[0]) > 0.001)) return true;
  }
  return false;
}

// The strip's bars, the mode and the one plain line; null when the data is missing or too short.
// nowIso (the place's local "YYYY-MM-DDTHH:MM") is only for tests; the card uses the clock. The line's times are on this
// phone's clock.
export function rainOutlook(rec, nowIso) {
  const say = (t) => clock(t, rec.utcOffset);
  const m = rec && rec.minutely;
  if (!m || !Array.isArray(m.t) || !m.t.length || !m.p) return null;
  const models = Object.keys(m.p).filter((k) => Array.isArray(m.p[k]));
  if (!models.length) return null;
  const end = m.t.map(ms);
  if (end.some((t) => !Number.isFinite(t))) return null;
  const hourKey = end.map((t) => Math.floor((t - SLOT_MS) / HOUR_MS));
  // Per window: the models that show real 15-minute shape, else all of them (hourly steps).
  const native = models.filter((k) => varies(m.p[k], hourKey));
  const use = native.length ? native : models;
  const mode = native.length ? "quarter" : "hour";
  const nowMs = ms(nowIso || cityNowIso(rec.utcOffset));
  const slots = [];
  for (let i = 0; i < end.length; i += 1) {
    if (end[i] <= nowMs) continue; // before the place's local time
    const vals = use.map((k) => m.p[k][i]).filter(isNum);
    if (!vals.length) break; // a gap ends the run: never paint across missing data
    slots.push({ end: end[i], key: hourKey[i], rate: (vals.reduce((a, b) => a + b, 0) / vals.length) * 4 });
  }
  if (slots.length < MIN_SLOTS) return null;

  let items;
  if (mode === "quarter") {
    items = slots.slice(0, SHOW_SLOTS).map((s) => ({ start: s.end - SLOT_MS, end: s.end, rate: s.rate }));
  } else {
    const blocks = [];
    slots.forEach((s) => {
      let b = blocks[blocks.length - 1];
      if (!b || b.key !== s.key) {
        b = { key: s.key, n: 0, sum: 0 };
        blocks.push(b);
      }
      b.n += 1;
      b.sum += s.rate;
    });
    // The first block may be part-way through; a short block at the far end is dropped.
    const whole = blocks.filter((b, i) => i === 0 || b.n === 4).slice(0, SHOW_BLOCKS);
    if (whole.length < 2) return null;
    items = whole.map((b) => ({ start: b.key * HOUR_MS, end: (b.key + 1) * HOUR_MS, rate: b.sum / b.n }));
  }
  const wet = items.map((it) => it.rate >= WET_MM_H);
  const span = mode === "quarter" ? (items.length >= SHOW_SLOTS ? "2 hours" : "hour") : (items.length >= 3 ? "2 hours" : "hour");
  const about = mode === "hour" ? "about " : "";
  let line;
  if (!wet.some(Boolean)) {
    line = `Dry for the next ${span}`;
  } else if (wet[0]) {
    const j = wet.findIndex((w) => !w);
    const lead = mode === "quarter" ? "Raining now" : "Rain this hour";
    line = j < 0 ? `${lead}, no dry spell in the next ${span}` : `${lead}, dry from ${about}${say(items[j].start)}`;
  } else {
    line = `Rain from ${about}${say(items[wet.findIndex(Boolean)].start)}`;
  }
  const caption = mode === "quarter"
    ? "Each bar is 15 minutes."
    : "Each bar is one hour: the forecast for this area has no 15-minute detail.";
  return { mode, items, line, caption, dry: !wet.some(Boolean), scaleMax: Math.max(1, ...items.map((it) => it.rate)) };
}

const W = 280;
const H = 84;
const BASE = 60;
const TOP = 6;

function bars(out, fmt, utcOffset) {
  const n = out.items.length;
  const pad = 6;
  const slotW = (W - pad * 2) / n;
  const gap = out.mode === "quarter" ? 4 : 14;
  let g = "";
  out.items.forEach((it, i) => {
    const x = pad + i * slotW;
    const h = it.rate >= WET_MM_H ? Math.max(4, (it.rate / out.scaleMax) * (BASE - TOP)) : 0;
    const when = `${clock(it.start, utcOffset)} to ${clock(it.end, utcOffset)}`;
    if (h) {
      g += `<rect class="wx-rain-bar" x="${(x + gap / 2).toFixed(1)}" y="${(BASE - h).toFixed(1)}" width="${(slotW - gap).toFixed(1)}" height="${h.toFixed(1)}" rx="2">` +
        `<title>${esc(when)}: ${esc(fmt.precip(Math.round(it.rate * 10) / 10))} per hour</title></rect>`;
    }
    const at = clock(it.start, utcOffset);
    const full = at.endsWith(":00");
    const label = i === 0 ? "Now" : (out.mode === "hour" || (full && i >= 2)) ? at : "";
    if (label) g += `<text class="wx-rain-lbl" x="${(x + gap / 2).toFixed(1)}" y="${H - 8}">${esc(label)}</text>`;
  });
  return `<line class="wx-rain-base" x1="${pad}" y1="${BASE + 0.5}" x2="${W - pad}" y2="${BASE + 0.5}"/>${g}`;
}

// The strip, or "" when there is nothing honest to say (no empty box).
export function rainSection(rec, fmt) {
  const out = rainOutlook(rec);
  if (!out) return "";
  // Nothing to draw when it is dry: the plain line is the whole answer (no empty chart, no caption).
  if (out.dry) {
    return `<section class="wx-rain" aria-label="Rain in the next hour"><p class="wx-rain-line"><span aria-hidden="true">🌤️</span> ${esc(out.line)}</p></section>`;
  }
  const label = `Expected rain, ${out.mode === "quarter" ? "15-minute" : "hourly"} bars. ${out.line}.`;
  return `<section class="wx-rain" aria-label="Rain in the next hour">
    <p class="wx-rain-line"><span aria-hidden="true">🌧️</span> ${esc(out.line)}</p>
    <svg class="wx-rain-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${bars(out, fmt, rec.utcOffset)}</svg>
    <p class="wx-muted wx-small wx-rain-cap">${esc(out.caption)}</p>
  </section>`;
}
