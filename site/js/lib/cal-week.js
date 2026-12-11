// Day and Week time grid (Google Calendar's reference layout). Pure functions: they return HTML and
// numbers, touch no storage and no network. 24 rows of ROW px, an all-day row on top, timed events
// as blocks placed by start and end (default one hour), overlapping events side by side.
import { esc } from "./dom.js";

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

// opts: { days: ["YYYY-MM-DD"], byDate, today, sel, nowMin, dayExtras(ds), dayLabel(ds), meta(id), ownIcon(it) }
export function timeGrid(o) {
  const heads = o.days.map((ds) => {
    const ex = o.dayExtras(ds);
    const marks = (ex.marks || []).slice(0, 2).map((m) => `<span class="cal-mk ${esc(m.cls || "")}"><span class="cal-mk-t">${esc(m.text)}</span></span>`).join("");
    return `<button class="cw-h${ds === o.today ? " cal-today" : ""}${ds === o.sel ? " cal-sel" : ""}" type="button" data-act="pick" data-day="${ds}" aria-label="${esc(o.dayLabel(ds))}"${ds === o.sel ? ' aria-pressed="true"' : ""}>
      <span class="cw-wd">${esc(o.dayName(ds))}</span><span class="cw-hd"><span class="cal-day">${Number(ds.slice(8))}</span>${ex.badge ? `<span class="cal-badge" aria-hidden="true">${ex.badge}</span>` : ""}</span>${ex.sub ? `<span class="cal-sub2">${esc(ex.sub)}</span>` : ""}${marks}${(ex.priv || []).length ? `<span class="cal-pvs" aria-hidden="true">${ex.priv.map(() => '<span class="cal-pv"></span>').join("")}</span>` : ""}</button>`;
  }).join("");
  const allDay = o.days.map((ds) => {
    const day = (o.byDate[ds] || []).filter((it) => it.allDay || !it.time);
    return `<div class="cw-ad">${day.map((it) => `<button class="cw-pill cw-e-${esc(o.meta(it.source).colour)}" type="button" data-act="${it.own ? "edit" : "pick"}" data-id="${esc(it.id)}" data-day="${ds}" title="${esc(it.title)}">${esc(it.title)}</button>`).join("")}</div>`;
  }).join("");
  const cols = o.days.map((ds) => {
    const timed = (o.byDate[ds] || []).filter((it) => !it.allDay && it.time);
    const blocks = layoutDay(timed).map((b) => {
      const src = o.meta(b.it.source);
      const w = 100 / b.cols;
      const when = b.it.end && b.it.end !== b.it.time ? `${b.it.time} to ${b.it.end}` : b.it.time;
      return `<button class="cw-ev cw-e-${esc(src.colour)}" type="button" data-act="${b.it.own ? "edit" : "pick"}" data-id="${esc(b.it.id)}" data-day="${ds}" data-css="top:${b.top}px;height:${b.height}px;left:calc(${b.col * w}% + 1px);width:calc(${w}% - 2px)" aria-label="${esc(`${when}, ${b.it.title}, ${src.label}`)}"><span class="cw-et">${esc(b.it.time)}</span> ${esc(b.it.title)}${b.it.own ? '<span class="cw-grip" aria-hidden="true"></span>' : ""}</button>`;
    }).join("");
    const marks = (o.shabbat(ds) || []).map((s) => `<span class="cw-sh" data-css="top:${(s.min / 60) * ROW}px"><span class="cw-sh-t">${esc(s.text)}</span></span>`).join("");
    const now = ds === o.today ? `<span class="cw-now" data-css="top:${(o.nowMin / 60) * ROW}px" aria-hidden="true"></span>` : "";
    return `<div class="cw-col${ds === o.today ? " cw-today" : ""}" data-day="${ds}">${marks}${blocks}${now}</div>`;
  }).join("");
  const hours = Array.from({ length: 24 }, (_, h) => `<span class="cw-hr" data-css="top:${h * ROW}px">${hourLabel(h)}</span>`).join("");
  return `<div class="cw" data-css="--cols:${o.days.length};--row:${ROW}px">
    <div class="cw-row cw-heads"><span class="cw-gut"></span>${heads}</div>
    <div class="cw-row cw-alldays"><span class="cw-gut cw-gut-t">All day</span>${allDay}</div>
    <div class="cw-scroll" data-scroll="grid"><div class="cw-row cw-body"><div class="cw-gut cw-hours">${hours}</div>${cols}</div></div></div>`;
}
