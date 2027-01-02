// The day's weather, the sums (ZP-MP-1b). Pure: no page, no storage, no clock (the caller passes `now`). One model here
// feeds both the picture and the sentence (lib/daywx.js), so they cannot say different things.
// The line is this phone's day, in minutes from midnight as on the Dayline. Open-Meteo gives the temperature at the
// hour, and rain and snow as the sum of the hour BEFORE it: the 15:00 value is the bar from 14:00 to 15:00.
// A place in a half-hour or quarter-hour zone has its rows between this phone's hours; as on the ring (ring-calc.js
// hoursOf), the row inside an hour stands for it.
import { LAST } from "./dayline-calc.js";

const WET_MM = 0.2; // as the Weather card's rain strip: less than this in an hour stays dry
export const HEAVY_MM = 7.6; // rain in one hour that is called heavy, and that fills a bar to the top (a common line, ESTIMATED)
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

// A sun event as minutes from this phone's midnight: below 0 the day before, above 1440 the day after.
function eventMin(ms, today, start, end) {
  const on = minuteOn(ms, today);
  if (on !== null) return on;
  return ms < start ? Math.round((ms - start) / 60000) : DAY + Math.round((ms - end) / 60000);
}

// Snowfall is in cm of snow, precipitation in mm of water (7 cm is about 10 mm): snow when it is at least half.
const snowy = (e) => finite(e.snow) && e.snow > 0 && !(finite(e.precip) && (e.snow * 10) / 7 < e.precip / 2);

// The sun on this phone's day. A town far away can set before it rises here, or set after midnight.
// `rise` and `set` are the ones to show and say; `night` is what to shade, in minutes.
function sunOn(sun, today, lo, now) {
  const polar = (sun && sun.polar) || "";
  const [y, mo, d] = today.split("-").map(Number);
  const start = new Date(y, mo - 1, d).getTime();
  const end = new Date(y, mo - 1, d + 1).getTime();
  const list = (xs, kind) => (Array.isArray(xs) ? xs : []).filter(finite).map((ms) => ({ kind, min: eventMin(ms, today, start, end) }));
  const events = [...list(sun && sun.rises, "rise"), ...list(sun && sun.sets, "set")].sort((a, b) => a.min - b.min);
  if (polar || !events.length) return { rise: null, set: null, polar, night: polar === "night" ? [[lo, LAST]] : [] };
  const before = events.filter((e) => e.min <= now);
  const up = before.length ? before[before.length - 1].kind === "rise" : events[0].kind === "set";
  const next = (kind) => events.find((e) => e.kind === kind && e.min > now) || null;
  const last = (kind) => [...before].reverse().find((e) => e.kind === kind && e.min >= 0) || null;
  const nextRise = next("rise");
  const rise = nextRise && nextRise.min < DAY ? nextRise : last("rise");
  const set = up ? next("set") : last("set") || next("set");
  const night = [];
  let from = events[0].kind === "rise" ? -DAY : null;
  for (const e of events) {
    if (e.kind === "set") from = e.min;
    else if (from !== null) { night.push([from, e.min]); from = null; }
  }
  if (from !== null) night.push([from, 2 * DAY]);
  return { rise, set, polar: "", night: night.map(([a, b]) => [Math.max(lo, a), Math.min(LAST, b)]).filter(([a, b]) => b > a) };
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

const wetness = (r) => (finite(r.precip) ? r.precip : -1);
// The temperature row of the hour that starts at `from`, and the row that sums up the hour ending at `end` (the
// wettest, where there are two). Zone offsets are whole quarter hours.
function rowAt(rows, from) {
  for (let m = from; m < from + 60; m += 15) if (rows.has(m)) return rows.get(m);
  return undefined;
}
function rowOver(rows, from, end) {
  let best;
  for (let m = from + 15; m <= end; m += 15) {
    const r = rows.get(m);
    if (r && (!best || wetness(r) > wetness(best))) best = r;
  }
  return best;
}

// { lo, now, temps: [{min, c}], slots: [{from, to, mm, snow}], sun: {rise, set, polar, night}, dryBefore, known }
// dryBefore: every hour of this day up to now is known and dry.
// c and mm are null when unknown (never zero). `hourly` rows already hold the chosen model's values.
// `sun` is { rises, sets }, instants (ms) of yesterday, today and tomorrow, or { polar: "day" | "night" }.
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
    const r = rowAt(rows, min);
    temps.push({ min, c: r && finite(r.temp) ? r.temp : null });
    let end = min + 60;
    while (end < DAY && !real(end)) end += 60;
    const e = rowOver(rows, min, end);
    slots.push({ from: min, to: end, mm: e && finite(e.precip) ? e.precip : null, snow: Boolean(e && snowy(e)) });
  }
  const nowMin = minuteOn(now, today);
  let dryBefore = true;
  for (let end = 60; end <= nowMin; end += 60) {
    if (!real(end - 60)) continue;
    const e = rowOver(rows, end - 60, end);
    if (!e || !finite(e.precip) || e.precip >= WET_MM) dryBefore = false;
  }
  return {
    lo, now: nowMin, temps, slots, dryBefore,
    sun: sunOn(sun, today, lo, nowMin),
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
    heavy: !snow && slots.some((s) => s.mm !== null && s.mm >= HEAVY_MM),
  };
}

// The hour that holds `min`, for the readout beside the dot.
export function atMinute(m, min) {
  const p = [...m.temps].reverse().find((x) => x.min <= min);
  const s = m.slots.find((x) => min >= x.from && min < x.to);
  return { c: p && min - p.min < 60 ? p.c : null, slot: s || null };
}
