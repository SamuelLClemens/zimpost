// Wall-clock sums for any time zone: this phone's day for the ring. Pure: no page, no storage, no clock (the caller
// passes the instant). The browser's own zone table does the clock changes.
// A zone is an IANA name; "" is this phone's zone. Dates are "YYYY-MM-DD", minutes count from midnight on the wall
// clock. Returns numbers only: the words belong to strings/en.json.
export const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY_MS = 24 * HOUR;

const formats = new Map();
function format(zone) {
  if (!formats.has(zone)) {
    formats.set(zone, new Intl.DateTimeFormat("en-GB", {
      calendar: "gregory", numberingSystem: "latn", timeZone: zone || undefined, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }));
  }
  return formats.get(zone);
}

// True for a zone name this browser knows. A reply or a stored value may hold anything.
export function zoneOk(zone) {
  if (typeof zone !== "string" || !zone) return false;
  try { format(zone); return true; } catch (err) { return false; }
}

// { date, min, wd (0 is Sunday), offset (minutes ahead of UTC) } of an instant in a zone.
// This phone's own zone is read from Date each time: a kept formatter would stay in the old zone after a journey.
export function wall(ms, zone = "") {
  const p = {};
  if (zone) for (const { type, value } of format(zone).formatToParts(ms)) p[type] = Number(value);
  else {
    const x = new Date(ms);
    Object.assign(p, { year: x.getFullYear(), month: x.getMonth() + 1, day: x.getDate(), hour: x.getHours(), minute: x.getMinutes() });
  }
  const local = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const d = new Date(local);
  return {
    date: d.toISOString().slice(0, 10), min: p.hour * 60 + p.minute, wd: d.getUTCDay(),
    offset: Math.round((local - Math.floor(ms / MINUTE) * MINUTE) / MINUTE),
  };
}

const utcOf = (date) => Date.parse(`${date}T00:00:00Z`);
export const shiftDate = (date, days) => new Date(utcOf(date) + days * DAY_MS).toISOString().slice(0, 10);

// The instant of a wall-clock minute. A repeated minute (clocks go back) gives its first pass; a minute that the
// clock jumps over gives null.
export function instantOf(date, min, zone = "") {
  const guess = utcOf(date) + min * MINUTE;
  const offsets = [wall(guess - DAY_MS, zone).offset, wall(guess + DAY_MS, zone).offset];
  const hits = offsets.map((o) => guess - o * MINUTE).filter((ms) => { const w = wall(ms, zone); return w.date === date && w.min === min; });
  return hits.length ? Math.min(...hits) : null;
}

// The first instant of a date. Some zones jump over midnight itself, so the day then starts later.
export function dayStart(date, zone = "") {
  for (const min of [0, 30, 60]) { const ms = instantOf(date, min, zone); if (ms !== null) return ms; }
  return null;
}
