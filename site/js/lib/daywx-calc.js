// The day's weather, the sums (ZP-MP-1b). Pure: no page, no storage, no clock (the caller passes `now`). One model here
// feeds both the picture and the sentence (lib/daywx.js), so they cannot say different things.
// The line is this phone's day, in minutes from midnight as on the Dayline. Open-Meteo gives the temperature at the
// hour, and rain and snow as the sum of the hour BEFORE it: the 15:00 value is the bar from 14:00 to 15:00.
import { LAST } from "./dayline-calc.js";

const WET_MM = 0.2; // as the Weather card's rain strip: less than this in an hour stays dry
const DAY = 24 * 60;

const finite = (x) => typeof x === "number" && Number.isFinite(x);
const pad = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const phoneOffset = (ms) => -new Date(ms).getTimezoneOffset() * 60;

// A place-local "YYYY-MM-DDTHH:MM" as an instant. In the phone's own zone the phone's calendar does it, which also
// follows a clock change; elsewhere the offset the forecast came with is used.
function instantOf(iso, utcOffset, samePhone) {
  const [y, mo, d, h, mi] = iso.split(/[-T:]/).map(Number);
  return samePhone ? new Date(y, mo - 1, d, h, mi).getTime() : Date.UTC(y, mo - 1, d, h, mi) - utcOffset * 1000;
}

// The minute of `ms` on the phone's day `today`; 1440 for the midnight that ends it; null on another day.
function minuteOn(ms, today) {
  const d = new Date(ms);
  if (dayOf(d) === today) return d.getHours() * 60 + d.getMinutes();
  const before = new Date(ms - 60000);
  return dayOf(before) === today && d.getHours() === 0 && d.getMinutes() === 0 ? DAY : null;
}

// Rows by minute of the phone's day. A repeated hour (clock change) keeps the wetter value.
function byMinute(hourly, utcOffset, samePhone, today) {
  const rows = new Map();
  for (const r of Array.isArray(hourly) ? hourly : []) {
    if (!r || typeof r.t !== "string") continue;
    const min = minuteOn(instantOf(r.t, utcOffset, samePhone), today);
    if (min === null) continue;
    const old = rows.get(min);
    if (!old || (finite(r.precip) && !(finite(old.precip) && old.precip >= r.precip))) rows.set(min, r);
  }
  return rows;
}

// { lo, now, temps: [{min, c}], slots: [{from, to, mm, snow}], sun: {rise, set, polar}, known }
// c and mm are null when unknown (never zero). `hourly` rows already hold the chosen model's values.
// `sun` is { rise, set } instants (ms) or { polar: "day" | "night" }.
export function dayWeather({ hourly, utcOffset, today, lo, now, sun }) {
  const off = finite(utcOffset) ? utcOffset : phoneOffset(now);
  const rows = byMinute(hourly, off, off === phoneOffset(now), today);
  // A spring clock change has no such hour on this phone: it is left out, not called unknown.
  const [y, mo, d] = today.split("-").map(Number);
  const real = (min) => min >= DAY || new Date(y, mo - 1, d, Math.floor(min / 60)).getHours() === min / 60;
  const temps = [];
  const slots = [];
  for (let min = lo; min < DAY; min += 60) {
    if (!real(min)) continue;
    const r = rows.get(min);
    temps.push({ min, c: r && finite(r.temp) ? r.temp : null });
    let end = min + 60;
    while (end < DAY && !real(end)) end += 60;
    const e = rows.get(end);
    slots.push({ from: min, to: end, mm: e && finite(e.precip) ? e.precip : null, snow: Boolean(e && finite(e.snow) && e.snow > 0) });
  }
  const at = (ms) => (finite(ms) ? { ms, min: minuteOn(ms, today) } : null);
  return {
    lo, now: minuteOn(now, today), temps, slots,
    sun: { rise: at(sun && sun.rise), set: at(sun && sun.set), polar: (sun && sun.polar) || "" },
    known: temps.some((p) => p.c !== null) || slots.some((s) => s.mm !== null),
  };
}

export const wet = (s) => s.mm !== null && s.mm >= WET_MM;
// A point from this hour on, and a bar not yet over: what the picture shows bright and the sentence speaks of.
export const aheadTemps = (m) => m.temps.filter((p) => p.min >= Math.floor(m.now / 60) * 60 && p.min <= LAST);
const aheadSlots = (m) => m.slots.filter((s) => s.to > m.now);

// Rain ahead as runs of touching wet bars, and how much of it is unknown.
export function outlook(m) {
  const slots = aheadSlots(m);
  const temps = aheadTemps(m).filter((p) => p.c !== null).map((p) => p.c);
  const runs = [];
  let snow = false; let rain = false;
  for (const s of slots) {
    if (!wet(s)) continue;
    if (s.snow) snow = true; else rain = true;
    const last = runs[runs.length - 1];
    if (last && last.to === s.from) last.to = s.to;
    else runs.push({ from: s.from, to: s.to });
  }
  const unknown = slots.filter((s) => s.mm === null).length;
  return {
    low: temps.length ? Math.min(...temps) : null,
    high: temps.length ? Math.max(...temps) : null,
    someTempUnknown: temps.length < aheadTemps(m).length,
    runs, unknown, allUnknown: unknown === slots.length,
    kind: snow && rain ? "mix" : snow ? "snow" : "rain",
  };
}

// The hour that holds `min`, for the readout beside the dot.
export function atMinute(m, min) {
  const p = [...m.temps].reverse().find((x) => x.min <= min);
  const s = m.slots.find((x) => min >= x.from && min < x.to);
  return { c: p && min - p.min < 60 ? p.c : null, slot: s || null };
}
