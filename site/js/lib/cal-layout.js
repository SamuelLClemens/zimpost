// CAL-G layout for month, week and day. Pure functions: no DOM, no storage, no network. Text width and
// the clock format come in as functions. Columns are logical (0 is the first day, at the inline start),
// so a right-to-left page mirrors them with CSS inline properties and nothing here is reordered.
// Overlap columns inside a day stay in cal-week.js (layoutDay), fed with daySegments().
import { addDays } from "./cal-log.js";
import { toMin } from "./cal-week.js";

const DAY_MIN = 24 * 60;
const dayNo = (ds) => Date.parse(`${ds}T00:00:00Z`) / 86400000; // UTC, so a clock change never moves a day

// One record per event: { it, first, last, bar }. All-day events arrive as one entry per day and are joined.
// A bar is an all-day event of two days or more, or a timed one of 24 hours or three dates or more.
export function spans(items) {
  const out = [];
  const open = new Map();
  for (const it of [...items].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    if (it.allDay || !it.time) {
      const key = `${it.source}|${it.id}`;
      const run = open.get(key);
      if (run && it.date <= addDays(run.last, 1)) { if (it.date > run.last) run.last = it.date; run.bar = run.last > run.first; continue; }
      // first and last come along when the event is longer than the loaded range.
      const next = { it, first: it.first || it.date, last: it.last || it.date, bar: false };
      next.bar = next.last > next.first;
      open.set(key, next);
      out.push(next);
      continue;
    }
    let last = it.endDate > it.date ? it.endDate : it.date;
    const minutes = (dayNo(last) - dayNo(it.date)) * DAY_MIN + toMin(it.end) - toMin(it.time);
    if (last > it.date && toMin(it.end) === 0) last = addDays(last, -1); // ends at midnight: that date is not covered
    out.push({ it, first: it.date, last, bar: last > it.date && (minutes >= DAY_MIN || dayNo(last) - dayNo(it.date) >= 2) });
  }
  return out;
}

// Bars for one row of consecutive days: [{ it, col, len, lane, before, after }]. Longer and earlier first;
// the same start and length go by title, so Hebrew and Latin titles keep a fixed order.
export function weekBars(items, days, keep = (s) => s.bar) {
  const from = days[0];
  const to = days[days.length - 1];
  const list = spans(items).filter((s) => keep(s) && s.first <= to && s.last >= from)
    .sort((a, b) => dayNo(a.first) - dayNo(b.first) || dayNo(b.last) - dayNo(a.last) || String(a.it.title).localeCompare(String(b.it.title)));
  const lanes = []; // last column used in each lane
  return list.map((s) => {
    const col = s.first < from ? 0 : days.indexOf(s.first);
    const end = s.last > to ? days.length - 1 : days.indexOf(s.last);
    let lane = 0;
    while (lane < lanes.length && lanes[lane] >= col) lane++;
    lanes[lane] = end;
    return { it: s.it, col, len: end - col + 1, lane, before: s.first < from, after: s.last > to };
  });
}

// The bar lanes of one month row that fit in its height (px): how many lanes are drawn, and for each column the
// lanes in use and the bars left out. One text line stays free for the day's plans or their count.
export function laneRoom(bars, cols, { height, head, laneH, lineH }) {
  const fit = Math.max(0, Math.floor((height - head - lineH) / laneH));
  const used = Array(cols).fill(0);
  const hidden = Array(cols).fill(0);
  for (const b of bars) {
    for (let c = b.col; c < b.col + b.len; c++) {
      if (b.lane < fit) used[c] = Math.max(used[c], b.lane + 1);
      else hidden[c]++;
    }
  }
  return { fit, used, hidden };
}

// The timed blocks of one day, without the bars. An event over midnight gives one block on each date.
export function daySegments(items, ds) {
  return spans(items.filter((it) => !it.allDay && it.time))
    .filter((s) => !s.bar && s.first <= ds && s.last >= ds)
    .map(({ it, first }) => {
      const before = first < ds;
      const after = it.endDate > ds;
      // start and finish are the event's own times, for its label; time and end are this day's part, never saved.
      return { ...it, date: ds, time: before ? "00:00" : it.time, end: after ? "24:00" : it.end, start: it.time, finish: it.end, before, after };
    });
}

// Lines a name needs at this width, broken only between words (and after a hyphen or a Hebrew maqaf).
// 0 means it does not fit whole: a word is too wide, or more than maxLines are needed.
export function fitLines(name, width, measure, maxLines = 2) {
  let lines = 1;
  let line = "";
  for (const word of String(name).split(/(?<=[-\u05BE])|\s+/).filter(Boolean)) {
    if (measure(word) > width) return 0;
    const next = !line ? word : /[-\u05BE]$/.test(line) ? line + word : `${line} ${word}`;
    if (measure(next) > width) { lines++; line = word; } else line = next;
  }
  return lines <= maxLines ? lines : 0;
}

// Never a cut name: the whole name, else the start time, else no text (the caller keeps the full name as the label).
export function nameOr(it, width, measure, clock, maxLines = 2) {
  const lines = fitLines(it.title, width, measure, maxLines);
  if (lines) return { kind: "name", text: it.title, lines };
  const time = it.time && !it.allDay ? clock(it.time) : "";
  return time && measure(time) <= width ? { kind: "time", text: time, lines: 1 } : { kind: "none", text: "", lines: 1 };
}

// A month cell. `list` is the day's plans in order, without bars; `room` is the free height. Returns
// { shown: [{ it, kind, text, lines, height }], more }. past(it) plans are only counted (today).
export function stackDay(list, { width, room, measure, clock, lineH, pad = 2, gap = 1, past = () => false }) {
  const shown = [];
  let used = 0;
  const open = list.filter((it) => !past(it));
  for (const it of open) {
    const label = nameOr(it, width, measure, clock);
    const height = label.lines * lineH + pad;
    const moreH = list.length - shown.length > 1 ? lineH + gap : 0;
    if (label.kind === "none") continue;
    if (used + height + moreH > room) break;
    shown.push({ it, ...label, height });
    used += height + gap;
  }
  return { shown, more: list.length - shown.length };
}

// A week or day block: the name when it fits the box whole, else the start time. showTime adds a second line.
export function blockText(it, { width, height, measure, clock, lineH, pad = 4 }) {
  const rows = Math.max(1, Math.floor((height - pad) / lineH));
  const label = nameOr(it, width, measure, clock, rows);
  return { ...label, showTime: label.kind === "name" && label.lines < rows };
}
