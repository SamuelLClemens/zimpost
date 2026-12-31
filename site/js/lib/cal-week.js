// Day and Week time grid (Google Calendar's reference layout). Pure functions: they return HTML and
// numbers, touch no storage and no network. 24 rows of ROW px, lanes for all-day and multi-day events
// on top, timed events as blocks placed by start and end (default one hour), overlapping events side by side.
import { esc } from "./dom.js";
import { weekBars, daySegments } from "./cal-layout.js";
import { timeText } from "./fmt-tap.js";

export const ROW = 44;
export const MIN_LEN = 60; // shortest block, in minutes: 44 px, a full tap target with room for a name
const MIN_COL = 46;        // narrowest overlap column, px (44 px block and its 2 px gap)
const MIN_DAY_COL = 62;    // the same in a one day grid: its larger, padded text still fits the start time
const LABEL_HALF = 9;      // half an hour label, px

export const toMin = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };

// Overlap columns that fit in one day of a grid `width` px wide with `days` days (gutter as in calendar.css).
export const maxCols = (width, days) => Math.max(1, Math.floor((width - (width >= 440 ? 48 : 44)) / days / (days === 1 ? MIN_DAY_COL : MIN_COL)));

// Places the timed events of one day. Returns [{ it, top, height, col, cols }] in px and columns. With more
// than `limit` columns, the last one holds { more: [events] } blocks that count the rest.
export function layoutDay(events, limit = Infinity) {
  const list = events.map((it) => {
    const from = toMin(it.time);
    let end = it.end ? toMin(it.end) : from + 60;
    if (end <= from) end = from + 60;
    // What is drawn takes its room: a short block reaches the minimum length and stays inside the day.
    const start = Math.min(from, 24 * 60 - MIN_LEN);
    return { it, start, end: Math.max(Math.min(end, 24 * 60), start + MIN_LEN) };
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = cluster.reduce((n, e) => Math.max(n, e.col + 1), 1);
    const shown = Math.min(cols, limit);
    const box = (e, col) => ({ top: (e.start / 60) * ROW, height: ((e.end - e.start) / 60) * ROW, col, cols: shown });
    const rest = [];
    for (const e of cluster) {
      if (cols <= limit || e.col < limit - 1) { out.push({ it: e.it, ...box(e, e.col) }); continue; }
      const last = rest[rest.length - 1];
      if (last && e.start < last.end) { last.end = Math.max(last.end, e.end); last.more.push(e.it); }
      else rest.push({ start: e.start, end: e.end, more: [e.it] });
    }
    rest.forEach((r) => out.push({ more: r.more, ...box(r, shown - 1) }));
    cluster = [];
  };
  for (const e of list) {
    if (cluster.length && e.start >= clusterEnd) flush();
    const taken = new Set(cluster.filter((c) => c.end > e.start).map((c) => c.col));
    let col = 0;
    while (taken.has(col)) col++;
    cluster.push({ ...e, col });
    clusterEnd = cluster.length === 1 ? e.end : Math.max(clusterEnd, e.end);
  }
  if (cluster.length) flush();
  return out;
}

const p2 = (n) => String(n).padStart(2, "0");
// The hour column and the blocks follow the same clock setting ("12" or "24").
export const hourLabel = (h, clock) => (h === 0 ? "" : clock === "12" ? `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}` : `${p2(h)}:00`);
export function blockClock(hhmm, clock) {
  const [h, m] = hhmm.split(":").map(Number);
  if (clock === "12" && !h && !m) return "12 AM"; // "12:00" alone reads as noon
  return `${clock === "12" ? h % 12 || 12 : p2(h)}:${p2(m)}`;
}

// A stored "HH:MM" as the chosen clock writes it; anything else is left as it is.
export const clockText = (v, clock) => (clock === "12" && /^\d\d:\d\d$/.test(v) ? timeText(+v.slice(0, 2), +v.slice(3, 5), clock) : v);
// The time now in the hour column. With AM or PM it wraps to two lines there (calendar.css .cw-nowt).
export const nowText = (hhmm, clock) => (clock === "12" ? clockText(hhmm, clock) : blockClock(hhmm, clock));
// Candle lighting and Havdalah of one day: `head` for a day header, `text` and `min` for the grid marker.
export function shabbatTexts(sh, clock) {
  const one = (v, head, text) => ({ min: toMin(v), head: `${head} ${clockText(v, clock)}`, text: `${text} ${clockText(v, clock)}` });
  return sh ? [sh.candle && one(sh.candle, "\u{1F56F}", "Candle lighting"), sh.havdalah && one(sh.havdalah, "Havdalah", "Havdalah")].filter(Boolean) : [];
}

// Where the grid opens: about an hour before now, with the top hour label whole. The scroll box has one row of
// room below the day (calendar.css), so late in the day it can still stop on a label.
export function startScroll(nowMin, viewHeight) {
  const at = (h) => Math.max(0, h * ROW - LABEL_HALF);
  return Math.min(at(Math.floor((nowMin - 60) / 60)), at(Math.ceil((24 * ROW - viewHeight + LABEL_HALF) / ROW)));
}

// Where the "Now" line goes in a day's agenda: before the first timed item that starts after now, else after
// the last timed one. -1 when the day has no timed item (no line). `list` is in time order.
export function nowSlot(list, nowMin) {
  let last = -1;
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (it.allDay || !it.time) continue;
    if (toMin(it.time) > nowMin) return i;
    last = i;
  }
  return last < 0 ? -1 : last + 1;
}

// An event that ended before now: drawn tinted.
const ended = (ds, end, today, nowMin) => ds < today || (ds === today && toMin(end) <= nowMin);
const LANES = 3; // all-day and multi-day lanes above the hours; the rest is counted as "+N"

// opts: { days: ["YYYY-MM-DD"], items, today, sel, nowMin, clock, maxCols, dayExtras(ds), dayLabel(ds), dayName(ds), meta(id), shabbat(ds) }.
// `items` is every visible item: an event that started earlier or runs over midnight is found from it. Each block
// and bar holds its full name; lib/cal-view.js cuts it to what fits (whole name, else start time).
export function timeGrid(o) {
  const heads = o.days.map((ds) => {
    const ex = o.dayExtras(ds);
    const marks = (ex.marks || []).slice(0, 2).map((m) => `<span class="cal-mk ${esc(m.cls || "")}"><span class="cal-mk-t">${esc(m.text)}</span></span>`).join("");
    return `<button class="cw-h${ds === o.today ? " cal-today" : ""}${ds === o.sel ? " cal-sel" : ""}" type="button" data-act="pick" data-day="${ds}" aria-label="${esc(o.dayLabel(ds))}"${ds === o.sel ? ' aria-pressed="true"' : ""}>
      <span class="cw-wd">${esc(o.dayName(ds))}</span><span class="cal-day">${Number(ds.slice(8))}</span>${marks}${(ex.priv || []).length ? `<span class="cal-pvs" aria-hidden="true">${ex.priv.map(() => '<span class="cal-pv"></span>').join("")}</span>` : ""}</button>`;
  }).join("");
  const bars = weekBars(o.items, o.days, (s) => s.bar || s.it.allDay || !s.it.time);
  const over = o.days.map((ds, i) => bars.filter((b) => b.lane >= LANES && i >= b.col && i < b.col + b.len).length);
  const allDay = bars.filter((b) => b.lane < LANES).map((b) => {
    const src = o.meta(b.it.source);
    const past = o.days[b.col + b.len - 1] < o.today ? " cw-past" : "";
    return `<button class="cw-pill cw-e-${esc(src.colour)}${past}${b.before ? " cw-from" : ""}${b.after ? " cw-to" : ""}" type="button" data-act="${b.it.own ? "edit" : "pick"}" data-id="${esc(b.it.id)}" data-day="${o.days[b.col]}" data-fit="bar" data-name="${esc(b.it.title)}" data-t="" data-css="grid-column:${b.col + 1} / span ${b.len};grid-row:${b.lane + 1}" aria-label="${esc(`${b.it.title}, ${src.label}`)}"><span class="cw-et" dir="auto">${esc(b.it.title)}</span></button>`;
  }).join("") + over.map((n, i) => (n ? `<button class="cw-n" type="button" data-act="pick" data-day="${o.days[i]}" data-css="grid-column:${i + 1};grid-row:${LANES + 1}" aria-label="${esc(`+${n}, ${o.dayLabel(o.days[i])}`)}">+${n}</button>` : "")).join("");
  const cols = o.days.map((ds) => {
    const blocks = layoutDay(daySegments(o.items, ds), o.maxCols).map((b) => {
      const w = 100 / b.cols;
      const place = `top:${b.top}px;height:${b.height}px;inset-inline-start:calc(${b.col * w}% + 1px);width:calc(${w}% - 2px)`;
      if (b.more) {
        const n = `+${b.more.length}`;
        return `<button class="cw-ev cw-more" type="button" data-act="pick" data-day="${ds}" data-css="${place}" aria-label="${esc(`${n}, ${o.dayLabel(ds)}: ${b.more.map((x) => x.title).join(", ")}`)}">${n}</button>`;
      }
      const it = b.it;
      const src = o.meta(it.source);
      const at = (v) => clockText(v, o.clock);
      const when = it.finish && it.finish !== it.start ? `${at(it.start)} to ${at(it.finish)}` : at(it.start);
      const past = ended(ds, it.end || it.time, o.today, o.nowMin) ? " cw-past" : "";
      const own = it.own && !it.before && !it.after; // a part of a longer event is never dragged: its times are not the event's
      return `<button class="cw-ev cw-e-${esc(src.colour)}${past}${it.before ? " cw-from" : ""}${it.after ? " cw-to" : ""}" type="button" data-act="${it.own ? "edit" : "pick"}" data-id="${esc(it.id)}" data-day="${ds}" data-fit="block" data-name="${esc(it.title)}" data-t="${esc(it.time)}" data-end="${esc(it.end || "")}" data-css="${place}" aria-label="${esc(`${when}, ${it.title}, ${src.label}`)}"><span class="cw-et" dir="auto">${esc(it.title)}</span><span class="cw-tm"></span>${own ? '<span class="cw-grip" aria-hidden="true"></span>' : ""}</button>`;
    }).join("");
    const marks = (o.shabbat(ds) || []).map((s) => `<span class="cw-sh" data-css="top:${(s.min / 60) * ROW}px"><span class="cw-sh-t">${esc(s.text)}</span></span>`).join("");
    const now = ds === o.today ? `<span class="cw-now" data-css="top:${(o.nowMin / 60) * ROW}px" aria-hidden="true"></span>` : "";
    return `<div class="cw-col${ds === o.today ? " cw-today" : ""}" data-day="${ds}">${marks}${blocks}${now}</div>`;
  }).join("");
  // The time now stands in the hour column when today is shown; an hour label it would cover is left out.
  const isNow = o.days.includes(o.today);
  const hhmm = `${p2(Math.floor(o.nowMin / 60))}:${p2(o.nowMin % 60)}`;
  const half = o.clock === "12" ? 15 : LABEL_HALF; // the label stays inside the day, at both ends
  const hours = Array.from({ length: 24 }, (_, h) => (isNow && Math.abs(h * 60 - o.nowMin) < (o.clock === "12" ? 31 : 20) ? "" : `<span class="cw-hr" data-hour="${h}" data-css="top:${h * ROW}px">${hourLabel(h, o.clock)}</span>`)).join("")
    + (isNow ? `<span class="cw-nowt" data-time="${hhmm}" data-css="top:${Math.min(24 * ROW - half, Math.max(half, (o.nowMin / 60) * ROW))}px">${nowText(hhmm, o.clock)}</span>` : "");
  return `<div class="cw" data-css="--cols:${o.days.length};--row:${ROW}px">
    <div class="cw-row cw-heads"><span class="cw-gut"></span>${heads}</div>
    <div class="cw-row cw-alldays"><span class="cw-gut cw-gut-t">All day</span><div class="cw-ad">${allDay}</div></div>
    <div class="cw-scroll" data-scroll="grid"><div class="cw-row cw-body"><div class="cw-gut cw-hours" data-no-units>${hours}</div>${cols}</div></div></div>`;
}
