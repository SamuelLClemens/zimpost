// The Dayline, the sums (ZP-RD2-2): today's timed things on one line of time, and what is free between them. Pure: no
// page, no storage, no clock (the caller passes `today` "YYYY-MM-DD" and the minute). The page part is lib/dayline.js.
// Minutes count from midnight on this phone's clock. A thing with no end is a point: no length is invented for it.
import { addDays } from "./cal-log.js";

export const STEP = 5;
export const LAST = 24 * 60 - STEP; // 23:55, the latest minute the slider offers ("24:00" is not a time)
const EARLY = 6 * 60;

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const toMin = (hm) => (HM.test(hm || "") ? Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)) : null);
export const toHm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// { timed: [{ start, end (null for a point), title }], allDay: [title] } for `today`.
// An end earlier than the start runs past midnight: to the end of today, or from midnight when it began yesterday.
export function dayItems({ tasks, events, today }) {
  const yesterday = addDays(today, -1);
  const timed = [];
  const allDay = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    if (!t || t.done || typeof t.text !== "string" || !t.text || t.due !== today) continue;
    const start = toMin(t.time);
    if (start !== null) timed.push({ start, end: null, title: t.text });
  }
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || typeof e.title !== "string" || !e.title) continue;
    if (e.date !== today && e.date !== yesterday) continue;
    const start = e.allDay ? null : toMin(e.time);
    if (start === null) { if (e.date === today) allDay.push(e.title); continue; }
    const end = toMin(e.end);
    const overnight = end !== null && end < start;
    if (e.date === yesterday) { if (overnight && end > 0) timed.push({ start: 0, end, title: e.title }); continue; }
    timed.push({ start, end: overnight ? 24 * 60 : end !== null && end > start ? end : null, title: e.title });
  }
  timed.sort((a, b) => a.start - b.start || (b.end || b.start) - (a.end || a.start) || (a.title < b.title ? -1 : 1));
  return { timed, allDay };
}

// The first minute the line shows: 6 AM, or earlier when the clock or a thing is earlier (a whole hour).
export function firstMinute(timed, nowMin) {
  const first = Math.min(EARLY, nowMin, ...timed.map((x) => x.start));
  return Math.floor(first / 60) * 60;
}

// What is going on at `min`: { on: [things], until (end of the busy run, or null), next (thing or null), free (minutes
// between the end of what is on, or `min`, and the next thing; null when nothing follows) }.
export function at(timed, min) {
  const on = timed.filter((x) => (x.end === null ? min >= x.start && min < x.start + STEP : min >= x.start && min < x.end));
  let until = null;
  for (const x of on) if (x.end !== null) until = Math.max(until === null ? 0 : until, x.end);
  if (until !== null) for (const x of timed) if (x.end !== null && x.start <= until && x.end > until) until = x.end; // sorted by start
  const from = until === null ? min : until;
  const next = timed.find((x) => (until === null ? x.start > min : x.start >= until)) || null;
  return { on, until, next, free: next ? next.start - from : null };
}
