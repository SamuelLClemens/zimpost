// A small iCalendar reader for "Show only" links. It keeps only what the card shows (title, place,
// start, end, all-day) and drops descriptions, attendees and organizers: they are other people's data.
// Recurring events are expanded only inside the asked range. Times are resolved in the event's own
// zone (IANA name, a few Windows names, or UTC); an unknown zone stays "floating" (the written clock
// time, no Z), which the phone shows as written.

export const MAX_EVENTS = 500;
const DAY = 86400000;
const CAP_LOOP = 6000;

// Windows zone names that Outlook writes in TZID, mapped to IANA names. Unlisted names stay floating.
const WINDOWS_ZONES = {
  "UTC": "UTC", "GMT Standard Time": "Europe/London", "Greenwich Standard Time": "Atlantic/Reykjavik",
  "W. Europe Standard Time": "Europe/Berlin", "Central Europe Standard Time": "Europe/Budapest",
  "Central European Standard Time": "Europe/Warsaw", "Romance Standard Time": "Europe/Paris",
  "E. Europe Standard Time": "Europe/Chisinau", "GTB Standard Time": "Europe/Bucharest",
  "FLE Standard Time": "Europe/Kiev", "Russian Standard Time": "Europe/Moscow",
  "Turkey Standard Time": "Europe/Istanbul", "Israel Standard Time": "Asia/Jerusalem",
  "Jordan Standard Time": "Asia/Amman", "Arab Standard Time": "Asia/Riyadh",
  "Arabian Standard Time": "Asia/Dubai", "Egypt Standard Time": "Africa/Cairo",
  "South Africa Standard Time": "Africa/Johannesburg", "India Standard Time": "Asia/Kolkata",
  "SE Asia Standard Time": "Asia/Bangkok", "China Standard Time": "Asia/Shanghai",
  "Singapore Standard Time": "Asia/Singapore", "Tokyo Standard Time": "Asia/Tokyo",
  "Korea Standard Time": "Asia/Seoul", "AUS Eastern Standard Time": "Australia/Sydney",
  "E. Australia Standard Time": "Australia/Brisbane", "New Zealand Standard Time": "Pacific/Auckland",
  "Eastern Standard Time": "America/New_York", "Central Standard Time": "America/Chicago",
  "Mountain Standard Time": "America/Denver", "Pacific Standard Time": "America/Los_Angeles",
  "US Mountain Standard Time": "America/Phoenix", "Alaskan Standard Time": "America/Anchorage",
  "Hawaiian Standard Time": "Pacific/Honolulu", "Canada Central Standard Time": "America/Regina",
  "Atlantic Standard Time": "America/Halifax", "E. South America Standard Time": "America/Sao_Paulo",
  "Argentina Standard Time": "America/Buenos_Aires", "SA Pacific Standard Time": "America/Bogota",
};

const zoneCache = new Map();
function zoneName(raw) {
  if (!raw) return null;
  const name = String(raw).replace(/^"|"$/g, "");
  if (zoneCache.has(name)) return zoneCache.get(name);
  let found = null;
  for (const candidate of [name, WINDOWS_ZONES[name]]) {
    if (!candidate) continue;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: candidate });
      found = candidate;
      break;
    } catch (err) {
      // Not a known zone: try the next spelling.
    }
  }
  zoneCache.set(name, found);
  return found;
}

const fmtCache = new Map();
function offsetMs(ms, tz) {
  if (tz === "UTC") return 0;
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    });
    fmtCache.set(tz, f);
  }
  const p = {};
  for (const part of f.formatToParts(new Date(ms))) p[part.type] = Number(part.value);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

// Wall clock in a zone to an instant (ms). Re-checks once so the daylight-saving edges come out right.
// With no zone (floating) the wall clock is read as UTC; only differences and day keys use that.
function wallToMs(w, tz) {
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  if (!tz) return guess;
  const o1 = offsetMs(guess, tz);
  let t = guess - o1;
  const o2 = offsetMs(t, tz);
  if (o2 !== o1) t = guess - o2;
  return t;
}

// ---- reading the text ----
function unescape(text) {
  return String(text).replace(/\\([nN,;\\])/g, (m, c) => (c === "n" || c === "N" ? " " : c));
}

function parseLine(line) {
  let colon = -1;
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (line[i] === ":" && !quoted) { colon = i; break; }
  }
  if (colon < 1) return null;
  const head = line.slice(0, colon).split(";");
  const params = {};
  for (const part of head.slice(1)) {
    const eq = part.indexOf("=");
    if (eq > 0) params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }
  return { name: head[0].toUpperCase(), params, value: line.slice(colon + 1) };
}

function dtOf(prop) {
  if (!prop) return null;
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(prop.value.trim());
  if (!m) return null;
  const w = { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0) };
  const allDay = m[4] === undefined;
  const tz = allDay ? null : m[7] ? "UTC" : zoneName(prop.params.TZID);
  return { w, allDay, tz };
}

function eventsOf(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const out = [];
  let cur = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") cur = {};
    else if (line === "END:VEVENT") { if (cur) out.push(cur); cur = null; }
    else if (cur) {
      const p = parseLine(line);
      if (p) (cur[p.name] = cur[p.name] || []).push(p);
    }
  }
  return out;
}

const first = (ev, name) => (ev[name] ? ev[name][0] : null);
const pad = (n, len = 2) => String(n).padStart(len, "0");
const ymd = (w) => `${pad(w.y, 4)}-${pad(w.mo)}-${pad(w.d)}`;
const wallStr = (w) => `${ymd(w)}T${pad(w.h)}:${pad(w.mi)}:${pad(w.s)}`;
const wallOf = (ms) => {
  const d = new Date(ms);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
};
const cancelled = (ev) => {
  const st = first(ev, "STATUS");
  return Boolean(st && st.value.trim().toUpperCase() === "CANCELLED");
};

function durationMs(prop) {
  const m = prop && /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(prop.value.trim());
  if (!m) return null;
  return (((+m[1] || 0) * 7 + (+m[2] || 0)) * 24 * 3600 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 1000;
}

function rruleOf(ev) {
  const p = first(ev, "RRULE");
  if (!p) return null;
  const r = {};
  for (const part of p.value.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) r[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }
  return r;
}

const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

// Calendar days (UTC midnight ms) on which a rule fires, from the start day forward.
function* ruleDays(startMs, rule) {
  const step = Math.max(1, parseInt(rule.INTERVAL, 10) || 1);
  const s = new Date(startMs);
  const sy = s.getUTCFullYear(), sm = s.getUTCMonth(), sd = s.getUTCDate();
  const byday = (rule.BYDAY || "").split(",").filter(Boolean).map((t) => {
    const m = /^([+-]?\d+)?([A-Z]{2})$/.exec(t);
    return m && m[2] in DOW ? { n: m[1] ? parseInt(m[1], 10) : 0, dow: DOW[m[2]] } : null;
  }).filter(Boolean);
  if (rule.FREQ === "DAILY") {
    for (let i = 0; i < CAP_LOOP; i++) yield startMs + i * step * DAY;
  } else if (rule.FREQ === "WEEKLY") {
    const days = (byday.length ? byday.map((b) => b.dow) : [s.getUTCDay()]).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
    const weekStart = startMs - ((s.getUTCDay() + 6) % 7) * DAY; // Monday of the first week
    for (let i = 0; i < CAP_LOOP; i++) {
      for (const dow of days) {
        const t = weekStart + i * step * 7 * DAY + ((dow + 6) % 7) * DAY;
        if (t >= startMs) yield t;
      }
    }
  } else if (rule.FREQ === "MONTHLY") {
    const bymd = (rule.BYMONTHDAY || "").split(",").filter(Boolean).map((x) => parseInt(x, 10));
    for (let i = 0; i < CAP_LOOP; i++) {
      const month = new Date(Date.UTC(sy, sm + i * step, 1));
      const y = month.getUTCFullYear(), m = month.getUTCMonth();
      const size = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const found = [];
      if (byday.length) {
        for (const b of byday) {
          const all = [];
          for (let d = 1; d <= size; d++) if (new Date(Date.UTC(y, m, d)).getUTCDay() === b.dow) all.push(d);
          if (b.n === 0) all.forEach((d) => found.push(d));
          else { const d = b.n > 0 ? all[b.n - 1] : all[all.length + b.n]; if (d) found.push(d); }
        }
      } else {
        for (const d of bymd.length ? bymd : [sd]) {
          const day = d < 0 ? size + 1 + d : d;
          if (day >= 1 && day <= size) found.push(day);
        }
      }
      for (const d of [...new Set(found)].sort((a, b) => a - b)) {
        const t = Date.UTC(y, m, d);
        if (t >= startMs) yield t;
      }
    }
  } else if (rule.FREQ === "YEARLY") {
    for (let i = 0; i < CAP_LOOP; i++) {
      const d = new Date(Date.UTC(sy + i * step, sm, sd));
      if (d.getUTCMonth() === sm) yield d.getTime();
    }
  } else {
    yield startMs; // HOURLY, MINUTELY and the rest: the first one only
  }
}

const withDay = (w, dayMs) => {
  const d = new Date(dayMs);
  return { ...w, y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate() };
};
const keyOf = (d) => (d.allDay ? ymd(d.w) : wallToMs(d.w, d.tz));

// from and to are "YYYY-MM-DD", inclusive. Returns events sorted by start, at most MAX_EVENTS.
export function eventsBetween(text, from, to) {
  const fromDay = Date.parse(`${from}T00:00:00Z`);
  const toDay = Date.parse(`${to}T00:00:00Z`) + DAY;
  const lo = fromDay - 14 * 3600000; // slack so any zone's local day is covered
  const hi = toDay + 14 * 3600000;
  const all = eventsOf(text);
  // Occurrences of a recurring event that another VEVENT replaces or cancels.
  const skip = new Set();
  for (const ev of all) {
    const uid = first(ev, "UID");
    const rid = dtOf(first(ev, "RECURRENCE-ID"));
    if (uid && rid) skip.add(`${uid.value}|${keyOf(rid)}`);
  }
  const out = [];
  for (const ev of all) {
    if (cancelled(ev)) continue;
    const ds = dtOf(first(ev, "DTSTART"));
    if (!ds) continue;
    const de = dtOf(first(ev, "DTEND"));
    const startMs0 = wallToMs(ds.w, ds.tz);
    let len = de ? wallToMs(de.w, de.tz) - startMs0 : durationMs(first(ev, "DURATION"));
    if (len === null || Number.isNaN(len) || len < 0) len = ds.allDay ? DAY : 0;
    if (ds.allDay && len < DAY) len = DAY;
    const uid = first(ev, "UID");
    const title = first(ev, "SUMMARY");
    const place = first(ev, "LOCATION");
    const emit = (w) => {
      const startMs = wallToMs(w, ds.tz);
      const endMs = startMs + len;
      if (endMs < lo || startMs >= hi || (ds.allDay && (endMs <= fromDay || startMs >= toDay))) return;
      const item = {
        id: `${uid ? uid.value : "ev"}|${ds.allDay ? ymd(w) : startMs}`.slice(0, 160),
        allDay: ds.allDay,
        title: unescape(title ? title.value : "").slice(0, 200) || "(no title)",
        place: unescape(place ? place.value : "").slice(0, 200),
      };
      if (ds.allDay) { item.start = ymd(w); item.end = ymd(wallOf(endMs)); }
      else if (ds.tz) { item.start = new Date(startMs).toISOString(); item.end = new Date(endMs).toISOString(); }
      else { item.start = wallStr(w); item.end = wallStr(wallOf(endMs)); }
      out.push(item);
    };
    const rule = first(ev, "RRULE") && !first(ev, "RECURRENCE-ID") ? rruleOf(ev) : null;
    if (!rule) { emit(ds.w); continue; }
    const exdates = new Set();
    for (const p of ev.EXDATE || []) {
      for (const v of p.value.split(",")) {
        const d = dtOf({ value: v, params: p.params });
        if (d) exdates.add(keyOf(d));
      }
    }
    const u = rule.UNTIL && dtOf({ value: rule.UNTIL, params: {} });
    const until = u ? (u.allDay ? wallToMs({ ...u.w, h: 23, mi: 59, s: 59 }, ds.tz) : wallToMs(u.w, u.tz)) : Infinity;
    const count = rule.COUNT ? parseInt(rule.COUNT, 10) : Infinity;
    let n = 0;
    for (const day of ruleDays(Date.UTC(ds.w.y, ds.w.mo - 1, ds.w.d), rule)) {
      const w = withDay(ds.w, day);
      const startMs = wallToMs(w, ds.tz);
      if (startMs > until || n >= count || startMs >= hi) break;
      n += 1;
      const key = ds.allDay ? ymd(w) : startMs;
      if (exdates.has(key) || skip.has(`${uid ? uid.value : ""}|${key}`)) continue;
      emit(w);
      if (out.length >= MAX_EVENTS * 2) break;
    }
  }
  out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  return out.slice(0, MAX_EVENTS);
}
