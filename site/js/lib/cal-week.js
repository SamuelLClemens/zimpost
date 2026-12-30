// Day and Week time grid (Google Calendar's reference layout). Pure functions: they return HTML and
// numbers, touch no storage and no network. 24 rows of ROW px, lanes for all-day and multi-day events
// on top, timed events as blocks placed by start and end (default one hour), overlapping events side by side.
import { esc } from "./dom.js";
import { weekBars, daySegments } from "./cal-layout.js";

export const ROW = 44;
const MIN_LEN = 20; // shortest block, in minutes, so a short event stays tappable

export const toMin = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };

// Places the timed events of one day. Returns [{ it, top, height, col, cols }] in px and columns.
export function layoutDay(events) {
  const list = events.map((it) => {
    const start = toMin(it.time);
    let end = it.end ? toMin(it.end) : start + 60;
    if (end <= start) end = start + 60;
    return { it, start, end: Math.min(end, 24 * 60) };
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = cluster.reduce((n, e) => Math.max(n, e.col + 1), 1);
    cluster.forEach((e) => out.push({ it: e.it, top: (e.start / 60) * ROW, height: (Math.max(e.end - e.start, MIN_LEN) / 60) * ROW, col: e.col, cols }));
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

// Short hour labels ("09", not "09:00"): at 13 px they fit the 40 px hour column in English and Hebrew (ZP-UI4).
const hourLabel = (h) => (h === 0 ? "" : String(h).padStart(2, "0"));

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

// opts: { days: ["YYYY-MM-DD"], items, today, sel, nowMin, dayExtras(ds), dayLabel(ds), dayName(ds), meta(id), shabbat(ds) }.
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
    const blocks = layoutDay(daySegments(o.items, ds)).map((b) => {
      const it = b.it;
      const src = o.meta(it.source);
      const w = 100 / b.cols;
      const when = it.finish && it.finish !== it.start ? `${it.start} to ${it.finish}` : it.start;
      const past = ended(ds, it.end || it.time, o.today, o.nowMin) ? " cw-past" : "";
      const own = it.own && !it.before && !it.after; // a part of a longer event is never dragged: its times are not the event's
      return `<button class="cw-ev cw-e-${esc(src.colour)}${past}${it.before ? " cw-from" : ""}${it.after ? " cw-to" : ""}" type="button" data-act="${it.own ? "edit" : "pick"}" data-id="${esc(it.id)}" data-day="${ds}" data-fit="block" data-name="${esc(it.title)}" data-t="${esc(it.time)}" data-end="${esc(it.end || "")}" data-css="top:${b.top}px;height:${b.height}px;inset-inline-start:calc(${b.col * w}% + 1px);width:calc(${w}% - 2px)" aria-label="${esc(`${when}, ${it.title}, ${src.label}`)}"><span class="cw-et" dir="auto">${esc(it.title)}</span><span class="cw-tm"></span>${own ? '<span class="cw-grip" aria-hidden="true"></span>' : ""}</button>`;
    }).join("");
    const marks = (o.shabbat(ds) || []).map((s) => `<span class="cw-sh" data-css="top:${(s.min / 60) * ROW}px"><span class="cw-sh-t">${esc(s.text)}</span></span>`).join("");
    const now = ds === o.today ? `<span class="cw-now" data-css="top:${(o.nowMin / 60) * ROW}px" aria-hidden="true"></span>` : "";
    return `<div class="cw-col${ds === o.today ? " cw-today" : ""}" data-day="${ds}">${marks}${blocks}${now}</div>`;
  }).join("");
  const hours = Array.from({ length: 24 }, (_, h) => `<span class="cw-hr" data-css="top:${h * ROW}px">${hourLabel(h)}</span>`).join("");
  return `<div class="cw" data-css="--cols:${o.days.length};--row:${ROW}px">
    <div class="cw-row cw-heads"><span class="cw-gut"></span>${heads}</div>
    <div class="cw-row cw-alldays"><span class="cw-gut cw-gut-t">All day</span><div class="cw-ad">${allDay}</div></div>
    <div class="cw-scroll" data-scroll="grid"><div class="cw-row cw-body"><div class="cw-gut cw-hours">${hours}</div>${cols}</div></div></div>`;
}
