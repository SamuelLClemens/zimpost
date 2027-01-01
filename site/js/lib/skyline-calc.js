// The Sky line, the sums and the words (ZP-SKYLINE). Pure: no page, no storage, no clock of its own, so a test can fix
// the date and the place. The page part is lib/dayline.js.
import { sunTimes, nearestMinute } from "./sun.js";
import { moonOn } from "./lunar.js";
import { t } from "./i18n.js";

const MIN = 60 * 1000;

const pad = (n) => String(n).padStart(2, "0");
const finite = (x) => typeof x === "number" && Number.isFinite(x);

// "YYYY-MM-DD" of an instant in the place's own zone (utcOffset in seconds), or in this phone's zone without one.
function dayOf(ms, off) {
  if (finite(off)) return new Date(ms + off * 1000).toISOString().slice(0, 10);
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// Wall-clock [hour, minute] of an instant in the place's zone, or in this phone's zone.
function partsOf(ms, off) {
  if (finite(off)) { const d = new Date(ms + off * 1000); return [d.getUTCHours(), d.getUTCMinutes()]; }
  const d = new Date(ms);
  return [d.getHours(), d.getMinutes()];
}
function shift(ds, days) {
  const [y, m, d] = ds.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// Pure. What the band shows for a place at an instant.
//   kind: "day" | "night" | "polar-day" | "polar-night"
//   frac: 0..1, how far along the band "now" is (day: sunrise to sunset; night: sunset to next sunrise; polar: the clock day)
//   rise, sunset: instants (ms) shown at the two ends, or null in polar day and night
//   moon: { index, name } from lunar.js, for the night kinds
// Polar day or night is the case where sunTimes returns null for the sunrise or the sunset: the sun stays up in the
// summer half of the year and down in the winter half, so the month and the hemisphere say which.
export function model({ lat, lon, utcOffset = null, now }) {
  const off = finite(utcOffset) ? utcOffset : null;
  const ds = dayOf(now, off);
  const moon = moonOn(ds);
  const today = sunTimes(ds, lat, lon);
  const [h, m] = partsOf(now, off);
  const clockFrac = (h * 60 + m) / (24 * 60);
  if (today.sunrise === null || today.sunset === null) {
    const month = Number(ds.slice(5, 7));
    const summerNorth = month >= 4 && month <= 9;
    const sunUp = (lat >= 0) === summerNorth;
    return { kind: sunUp ? "polar-day" : "polar-night", frac: clockFrac, rise: null, set: null, moon: { index: moon.index, name: moon.name }, now, off };
  }
  if (now >= today.sunrise && now < today.sunset) {
    return { kind: "day", frac: clamp01((now - today.sunrise) / (today.sunset - today.sunrise)), rise: today.sunrise, set: today.sunset, moon: { index: moon.index, name: moon.name }, now, off };
  }
  // Night: from the last sunset to the next sunrise. Before dawn the last sunset is yesterday's; after dusk the next sunrise is tomorrow's.
  const before = now < today.sunrise;
  const prevSet = before ? sunTimes(shift(ds, -1), lat, lon).sunset : today.sunset;
  const nextRise = before ? today.sunrise : sunTimes(shift(ds, 1), lat, lon).sunrise;
  const set = prevSet === null ? nextRise - 12 * 60 * MIN : prevSet;
  const rise = nextRise === null ? set + 12 * 60 * MIN : nextRise;
  return { kind: "night", frac: clamp01((now - set) / (rise - set)), rise, set, moon: { index: moon.index, name: moon.name }, now, off };
}

const pct = (f) => Math.round(f * 100);

// The words, from strings/en.json, for one model; fmt(hour, minute) writes a time the way the person chose (12 or 24 h). `parts` are the visible end labels; `aria` is the one text alternative.
// Every time is on this phone's clock, as Today says and as the ring writes it, also for a town in another zone. A time is
// rounded to the nearest minute, as the ring rounds it (ring-calc.js minuteOn); "now" is the clock's own minute.
export function words(m, fmt) {
  const at = (ms) => { const [h, mi] = partsOf(ms, null); return fmt(h, mi); };
  const sunAt = (ms) => at(nearestMinute(ms));
  const nowT = at(m.now);
  let l; let r; let aria;
  if (m.kind === "day") {
    l = t("sky.sunrise", { time: sunAt(m.rise) }); r = t("sky.sunset", { time: sunAt(m.set) });
    aria = t("sky.ariaDay", { rise: sunAt(m.rise), set: sunAt(m.set), now: nowT, pct: pct(m.frac) });
  } else if (m.kind === "night") {
    l = t("sky.sunset", { time: sunAt(m.set) }); r = t("sky.sunrise", { time: sunAt(m.rise) });
    aria = t("sky.ariaNight", { set: sunAt(m.set), rise: sunAt(m.rise), now: nowT, moon: m.moon.name.toLocaleLowerCase() });
  } else if (m.kind === "polar-day") {
    l = t("sky.polarDay"); r = "";
    aria = t("sky.ariaPolarDay", { now: nowT });
  } else {
    l = t("sky.polarNight"); r = m.moon.name;
    aria = t("sky.ariaPolarNight", { now: nowT, moon: m.moon.name.toLocaleLowerCase() });
  }
  return { l, c: t("sky.now", { time: nowT }), r, aria };
}


// The sky picture of the header (ZP-RD2-1) for one model: "sunrise" from 30 minutes before the sun comes up to 45
// minutes after, "sunset" from 45 minutes before it goes down to 30 minutes after, else "day" or "night". In the night
// kind `rise` is the next sunrise and `set` the last sunset. Polar day is "day", polar night is "night".
export function skyState(m) {
  if (m.kind === "polar-day") return "day";
  if (m.kind === "polar-night") return "night";
  if (m.kind === "day") {
    if (m.now - m.rise <= 45 * MIN) return "sunrise";
    if (m.set - m.now <= 45 * MIN) return "sunset";
    return "day";
  }
  if (m.rise - m.now <= 30 * MIN) return "sunrise";
  if (m.now - m.set <= 30 * MIN) return "sunset";
  return "night";
}
// Without a saved place only the phone's clock is known: day from 6 to 18, else night (no sunrise or sunset is claimed).
export const clockSky = (hour) => (hour >= 6 && hour < 18 ? "day" : "night");
