// The ring, the sums: one day of this phone on a 24 hour dial. Pure: no page, no storage, no clock. The caller
// passes the date, the zone ("" is this phone's) and the saved forecast. Midnight is at the bottom, 06:00 on
// the left, noon at the top. Numbers and lists only: the page part is lib/ring.js.
import { wall, instantOf, dayStart, shiftDate, MINUTE } from "./places-time.js";
import { moonDay, sunDay, sunAlt } from "./moon-calc.js";
import { sunTimes } from "./sun.js";

export const DAY = 24 * 60;
const HOUR_MS = 60 * MINUTE;
const LEAST = 12; // the narrowest a plan is drawn, in minutes
const WET_MM = 0.2; // as the Weather card: less than this in an hour stays dry
const finite = (x) => typeof x === "number" && Number.isFinite(x);
const mod = (x, n) => ((x % n) + n) % n;

// ---- The dial --------------------------------------------------------------------
const angleOf = (min) => ((min / 4 + 90) * Math.PI) / 180;
export const pointAt = (min, radius) => [Math.cos(angleOf(min)) * radius, Math.sin(angleOf(min)) * radius];
// The minute under a finger, dx and dy from the middle, in whole steps. The day is a circle: just before midnight is 23:55.
export function minuteAt(dx, dy, step = 5) {
  const min = mod((Math.atan2(dy, dx) * 180) / Math.PI - 90, 360) * 4;
  return mod(Math.round(min / step) * step, DAY);
}

// ---- Sun and moon ----------------------------------------------------------------
// The one rounding rule for sun and moon times: the nearest minute on the wall clock. The day is decided before the
// rounding, so 23:59:40 stays on its own day as 23:59. null when the instant is on another date.
export function minuteOn(ms, date, zone = "") {
  if (!finite(ms)) return null;
  const w = wall(ms, zone);
  if (w.date !== date) return null;
  return Math.min(DAY - 1, w.min + (mod(ms, MINUTE) >= MINUTE / 2 ? 1 : 0));
}

// { sun, moon }, each { rises: [minute], sets: [minute], allUp, neverUp }. Lists, because a day can lack one or hold two.
export function skyMarks({ lat, lon, date, zone = "" }) {
  if (!finite(lat) || !finite(lon)) return null;
  const from = dayStart(date, zone);
  const to = dayStart(shiftDate(date, 1), zone);
  // A sun time takes the minute of sun.js, the one calculation the Line, At a glance and the weather card write (SUN-2).
  const { sunrise, sunset } = Object.fromEntries(["sunrise", "sunset"].map((k) => [k, [-1, 0, 1].map((n) => sunTimes(shiftDate(date, n), lat, lon)[k])]));
  const snap = (list, known) => list.map((ms) => known.find((x) => x !== null && Math.abs(x - ms) < 30 * MINUTE) ?? ms);
  const sun = sunDay(lat, lon, from, to);
  const read = (d) => ({
    rises: d.rises.map((ms) => minuteOn(ms, date, zone)).filter((m) => m !== null),
    sets: d.sets.map((ms) => minuteOn(ms, date, zone)).filter((m) => m !== null),
    allUp: d.allUp, neverUp: d.neverUp,
  });
  return { sun: read({ ...sun, rises: snap(sun.rises, sunrise), sets: snap(sun.sets, sunset) }), moon: read(moonDay(lat, lon, from, to)) };
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
// Colour of the clear sky by the height of the sun in degrees, from the approved model.
const STOPS = [[-60, "#101a4a"], [-18, "#1a2868"], [-10, "#38418f"], [-5, "#80599f"], [-1, "#dc7488"], [2, "#f3ae7c"], [7, "#8fbfe2"], [14, "#4d9fe0"], [60, "#2f86d8"]]
  .map(([a, c]) => [a, hex(c)]);
const CLOUD_DAY = hex("#8a99ab");
const CLOUD_NIGHT = hex("#343c5c");

// [red, green, blue] for a sun height and a cloud share of 0 to 100. Unknown cloud counts as a clear sky.
export function skyColour(alt, cloud) {
  let i = 1;
  while (i < STOPS.length - 1 && alt > STOPS[i][0]) i++;
  const [a0, c0] = STOPS[i - 1];
  const [a1, c1] = STOPS[i];
  const clear = mix(c0, c1, Math.min(1, Math.max(0, (alt - a0) / (a1 - a0))));
  const share = finite(cloud) ? Math.min(1, Math.max(0, cloud / 100)) ** 0.8 : 0;
  return mix(clear, alt > 0 ? CLOUD_DAY : CLOUD_NIGHT, share * (alt > 0 ? 0.92 : 0.35)).map(Math.round);
}

// The band, one colour each `step` minutes: [{ min, rgb }]. rgb is null in the hour a clock change jumps over, and
// everywhere without a town.
export function skyBand({ lat, lon, date, zone = "", cloud = null, step = 15 }) {
  const out = [];
  const town = finite(lat) && finite(lon);
  for (let min = 0; min < DAY; min += step) {
    const ms = instantOf(date, min, zone);
    out.push({ min, rgb: ms === null || !town ? null : skyColour(sunAlt(ms, lat, lon), cloud ? between(cloud, min) : null) });
  }
  return out;
}

// ---- Weather ---------------------------------------------------------------------
// Open-Meteo gives some values at the hour and others for the hour BEFORE it (its documentation, read 2026-12-25): rain
// and snow stamped 15:00 belong to 14:00 to 15:00.
const FIELDS = { temp: ["temp", false], rain: ["precip", true], snow: ["snow", true] };

// The 24 hours of the phone's day with the forecast rows that belong to each: [{ min, missing, at, over }]. `at` is the
// row at that hour, `over` the row that sums it up. missing: a clock change jumps over the hour. Open-Meteo
// stamps all rows with one offset, the town's when it was asked, also past a clock change (seen 2026-12-25: 25 October in
// Paris came as 24 even hours at +1). Without that offset the stamps are read as this phone's clock.
export function hoursOf({ hourly, utcOffset, date, zone = "" }) {
  const rows = [];
  for (const r of Array.isArray(hourly) ? hourly : []) {
    if (!r || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(r.t || "")) continue;
    const d = r.t.slice(0, 10);
    if (d < shiftDate(date, -2) || d > shiftDate(date, 2)) continue;
    const min = Number(r.t.slice(11, 13)) * 60 + Number(r.t.slice(14));
    const ms = finite(utcOffset) ? Date.parse(`${r.t}:00Z`) - utcOffset * 1000 : instantOf(d, min, zone);
    if (Number.isFinite(ms) && ms !== null) rows.push([ms, r]);
  }
  const out = [];
  const starts = Array.from({ length: 24 }, (_, h) => instantOf(date, h * 60, zone));
  for (let h = 0; h < 24; h++) {
    const from = starts[h];
    if (from === null) { out.push({ min: h * 60, missing: true, at: null, over: null }); continue; }
    // Not an exact match, so that a town with a half-hour offset keeps its weather.
    const at = rows.find(([ms]) => ms >= from && ms < from + HOUR_MS);
    // To the next hour on the clock. Where the clock goes back that is two hours: the wetter one counts.
    const to = Math.max(from + HOUR_MS, starts.slice(h + 1).find((ms) => ms !== null) ?? dayStart(shiftDate(date, 1), zone));
    const wet = ([, r]) => (finite(r.precip) ? r.precip : -1);
    const over = rows.filter(([ms]) => ms > from && ms <= to).sort((p, q) => wet(q) - wet(p))[0];
    out.push({ min: h * 60, missing: false, at: at ? at[1] : null, over: over ? over[1] : null });
  }
  return out;
}

// One item as 24 plain numbers in the unit the forecast uses; null when unknown, never zero.
export function values(hours, item) {
  const field = FIELDS[item];
  return hours.map((h) => {
    const r = field[1] ? h.over : h.at;
    return r && finite(r[field[0]]) ? r[field[0]] : null;
  });
}

// The cloud share for the colour of the band, 0 to 100. Falling water or fog means a covered sky, whatever the figure.
// An hour that a clock change jumps over takes the value of the hour after it, so the band has no clear gap beside it.
export function cover(hours) {
  const list = hours.map(({ at, over }) => {
    const fog = at && (at.code === 45 || at.code === 48);
    const falls = over && ((finite(over.precip) && over.precip >= WET_MM) || (finite(over.snow) && over.snow > 0));
    let c = at && finite(at.cloud) ? Math.max(0, Math.min(100, at.cloud)) : null;
    if (c === null && at) c = { 0: 0, 1: 20, 2: 50, 3: 100 }[at.code] ?? null;
    return fog || falls ? Math.max(c ?? 0, 85) : c;
  });
  for (let h = 22; h >= 0; h--) if (hours[h].missing) list[h] = list[h + 1];
  return list;
}

// A value between two hours of a list of 24. The nearer known hour counts when the other is unknown.
export function between(list, min) {
  const i = Math.min(23, Math.floor(min / 60));
  const a = list[i];
  const b = i < 23 ? list[i + 1] : a;
  const part = (min - i * 60) / 60;
  if (finite(a) && finite(b)) return a + (b - a) * part;
  return part < 0.5 ? a ?? null : b ?? null;
}

// The next rain from `now` on: { run: { from, to } or null, unknown }. A run under way keeps its real start. `unknown`
// counts the hours ahead without a value: with no run and unknown above 0, "no rain" may not be said.
export function nextRain(hours, now) {
  const mm = values(hours, "rain");
  const real = hours.map((h, i) => ({ min: h.min, mm: mm[i], missing: h.missing })).filter((h) => !h.missing);
  const wet = (h) => h.mm !== null && h.mm >= WET_MM;
  const ahead = real.findIndex((h) => h.min + 60 > now);
  if (ahead < 0) return { run: null, unknown: 0 };
  const unknown = real.slice(ahead).filter((h) => h.mm === null).length;
  let a = real.findIndex((h, i) => i >= ahead && wet(h));
  if (a < 0) return { run: null, unknown };
  let b = a;
  while (a > 0 && wet(real[a - 1])) a--;
  while (b < real.length - 1 && wet(real[b + 1])) b++;
  return { run: { from: real[a].min, to: real[b].min + 60 }, unknown };
}

// Which of the 24 hours bring rain: at least WET_MM of water that is not mostly snow. Unknown is not rain.
export function rainHours(hours) {
  const snow = values(hours, "snow");
  return values(hours, "rain").map((mm, i) => finite(mm) && mm >= WET_MM && !(snow[i] > 0 && (snow[i] * 10) / 7 >= mm / 2));
}
// What falls today: rain in mm (without the water of the snow: 7 cm of snow is 10 mm) and snow in cm. `dry` only when
// every hour is known and neither reaches what counts: an unknown hour is never read as none.
export function fallToday(hours) {
  let rain = 0, snow = 0, unknown = false;
  for (const { missing, over } of hours) {
    if (missing) continue;
    const cm = finite(over?.snow) ? over.snow : 0;
    snow += cm;
    if (finite(over?.precip)) rain += Math.max(0, over.precip - (cm * 10) / 7);
    else unknown = true;
  }
  const tenth = (v, least) => (Math.round(v * 10) / 10 >= least ? Math.round(v * 10) / 10 : 0);
  const out = { rain: tenth(rain, WET_MM), snow: tenth(snow, 0.1) };
  return { ...out, dry: !unknown && !out.rain && !out.snow };
}
// Whether rain falls while a plan runs, by its real times cut to today; a plan without an end is its start minute.
export function rainDuring(wet, start, end) {
  const to = Math.min(DAY, end === null ? start + 1 : Math.max(end, start + 1));
  return wet.some((w, h) => w && h * 60 < to && h * 60 + 60 > start);
}

// ---- Plans -----------------------------------------------------------------------
// Over at its own end, not at the end of its piece (a short plan is drawn longer than it is); a plan without an end is
// over when its piece is.
export const isOver = (p, now) => (p.end ?? p.b) <= now;

// The timed things of dayItems (lib/dayline-calc.js) as pieces of the band: each gets a, b (what is drawn, at least 12
// minutes and never past midnight), lane and of (side by side). Every plan gets a lane, however many stand at one time:
// none is dropped. Lanes follow what is drawn, so two short plans close together do not cover each other.
export function plansOnRing(timed) {
  const list = timed.map((x) => {
    const b = Math.min(DAY, Math.max(x.end === null ? 0 : x.end, x.start + LEAST));
    return { ...x, a: Math.min(x.start, DAY - LEAST), b };
  }).sort((p, q) => p.a - q.a || q.b - p.b);
  let group = [];
  let end = -1;
  const close = () => {
    const of = 1 + Math.max(...group.map((x) => x.lane));
    for (const x of group) x.of = of;
    group = [];
  };
  for (const x of list) {
    if (group.length && x.a >= end) { close(); end = -1; }
    const taken = new Set(group.filter((o) => o.b > x.a).map((o) => o.lane));
    x.lane = 0;
    while (taken.has(x.lane)) x.lane++;
    group.push(x);
    end = Math.max(end, x.b);
  }
  if (group.length) close();
  return list;
}

// OWNER-FIX-1230. A clear sky is no weather to report: the figure stands alone, unless rain is still to come.
export const skyShown = (icon, rain) => rain || (icon !== "sun" && icon !== "moon");
// The words in the middle when no plan is named. "" with nothing planned: the picture stands alone.
export const centreWords = (plans, failed, allDay) => (plans ? "ring.nothingMore" : failed ? "ring.notSeen" : allDay ? "ring.nothingTimed" : "");
