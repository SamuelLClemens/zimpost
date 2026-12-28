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

// { timed: [{ start, end (null for a point), title }], allDay: [title] } for `today`. What began on an earlier day starts
// at 0 and has `from`, the minute it really began at.
// An end past midnight counts on from 24:00 (1500 is 01:00 tomorrow), so the line can say when it is really over.
// `endDate` (diary events) covers an event of more than one day; without it an end before the start means overnight.
export function dayItems({ tasks, events, today }) {
  const yesterday = addDays(today, -1);
  const timed = [];
  const allDay = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    if (!t || t.done || typeof t.text !== "string" || !t.text || t.due !== today) continue;
    const start = toMin(t.time);
    if (start !== null) timed.push({ start, end: null, title: t.text, task: t });
  }
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || typeof e.title !== "string" || !e.title) continue;
    // An earlier day counts when the event ran overnight from yesterday or its end date has not passed.
    const earlier = e.date < today;
    if (e.date !== today && e.date !== yesterday && !(earlier && e.endDate >= today)) continue;
    const start = e.allDay ? null : toMin(e.time);
    if (start === null) { if (e.date === today) allDay.push(e.title); continue; }
    const endMin = toMin(e.end);
    let end = null;
    if (endMin !== null) {
      const last = e.endDate || (endMin < start ? addDays(e.date, 1) : e.date);
      let days = 0; // whole days still ahead (from today for an event that began earlier), only as far as the line needs
      for (let d = earlier ? today : e.date; d < last && days < 4; d = addDays(d, 1)) days++;
      const total = days * 1440 + endMin;
      if (earlier ? last >= today && total > 0 : total > start) end = total;
    }
    const from = e.source ? { source: e.source } : {}; // the diary it came from: its colour and name on the ring
    if (e.date === today) { timed.push({ start, end, title: e.title, ...from }); continue; }
    if (end !== null) timed.push({ start: 0, end, title: e.title, from: start, ...from }); // began earlier
  }
  timed.sort((a, b) => a.start - b.start || (b.end || b.start) - (a.end || a.start) || (a.title < b.title ? -1 : 1));
  return { timed, allDay };
}

// The first minute the line shows: 6 AM, or earlier when the clock or a thing is earlier (a whole hour).
export function firstMinute(timed, nowMin) {
  const first = Math.min(EARLY, nowMin, ...timed.map((x) => x.start));
  return Math.floor(first / 60) * 60;
}

// What is going on at `min`: { on: [things], until (when the last of them ends, or null), next (the first thing that
// starts later, also one that starts before the current one is over), free (minutes before it; 0 when it starts at or
// before that end; null when nothing follows) }.
export function at(timed, min) {
  const on = timed.filter((x) => (x.end === null ? min >= x.start && min < x.start + STEP : min >= x.start && min < x.end));
  const ends = on.filter((x) => x.end !== null).map((x) => x.end);
  const until = ends.length ? Math.max(...ends) : null;
  const next = timed.find((x) => x.start > min) || null;
  return { on, until, next, free: next ? Math.max(0, next.start - (until === null ? min : until)) : null };
}
