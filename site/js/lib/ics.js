// iCalendar (RFC 5545) export, built on the phone. Nothing leaves the device unless the person
// sends the file on. Rules kept here: CRLF line ends, lines folded at 75 octets without splitting
// a UTF-8 character, TEXT escaping, UID and UTC DTSTAMP on every event, all-day events as DATE
// with an exclusive DTEND, timed events in floating local time (no TZID, so no VTIMEZONE needed).
//   event: { uid, date: "YYYY-MM-DD", allDay, time?: "HH:MM", end?: "HH:MM", title, place?, note?,
//            remind?: minutes before (-1 or missing for none), categories? }
const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
const octets = (s) => (enc ? enc.encode(s).length : unescape(encodeURIComponent(s)).length);

export function escapeText(s) {
  return String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

// Each physical line is at most 75 octets; a continuation line starts with one space.
export function fold(line) {
  const out = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = octets(ch);
    if (size + n > 75) {
      out.push(cur);
      cur = " ";
      size = 1;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join("\r\n");
}

const pad = (n) => String(n).padStart(2, "0");
const day = (ymd) => ymd.replace(/-/g, "");
const nextDay = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(y, m - 1, d + 1);
  return `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
};
const local = (ymd, hm) => `${day(ymd)}T${hm.replace(":", "")}00`;
export const utcStamp = (ms) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};
const safeUid = (s) => String(s).replace(/[^A-Za-z0-9._-]/g, "-");
const HM = /^\d\d:\d\d$/;

function event(ev, stamp) {
  const lines = ["BEGIN:VEVENT", `UID:${safeUid(ev.uid)}@zimpost`, `DTSTAMP:${stamp}`];
  if (!ev.allDay && HM.test(ev.time || "")) {
    lines.push(`DTSTART:${local(ev.date, ev.time)}`);
    const end = HM.test(ev.end || "") && ev.end > ev.time ? ev.end : null;
    lines.push(end ? `DTEND:${local(ev.date, end)}` : "DURATION:PT1H");
  } else {
    lines.push(`DTSTART;VALUE=DATE:${day(ev.date)}`, `DTEND;VALUE=DATE:${nextDay(ev.date)}`, "TRANSP:TRANSPARENT");
  }
  lines.push(`SUMMARY:${escapeText(ev.title || "(no title)")}`);
  if (ev.place) lines.push(`LOCATION:${escapeText(ev.place)}`);
  if (ev.note) lines.push(`DESCRIPTION:${escapeText(ev.note)}`);
  if (ev.categories) lines.push(`CATEGORIES:${escapeText(ev.categories)}`);
  const lead = ev.remind == null ? -1 : Number(ev.remind);
  if (Number.isFinite(lead) && lead >= 0) {
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(ev.title || "Reminder")}`,
      lead === 0 ? "TRIGGER:PT0M" : `TRIGGER:-PT${Math.round(lead)}M`, "END:VALARM");
  }
  lines.push("END:VEVENT");
  return lines;
}

export function build(events, name = "Zimpost", now = Date.now()) {
  const stamp = utcStamp(now);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Zimpost//My calendar//EN", "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH", `X-WR-CALNAME:${escapeText(name)}`];
  for (const ev of events) if (ev && /^\d{4}-\d\d-\d\d$/.test(ev.date || "")) lines.push(...event(ev, stamp));
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
