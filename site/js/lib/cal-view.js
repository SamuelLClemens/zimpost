// CAL-G on the screen: what needs a measured box. It draws the names and bars into the month cells, picks the
// text of week and day blocks, gives the Calendar page's grid the free height and keeps the layer row to one line.
// Sizes are set through the CSSOM (the policy allows no style attribute). Nothing is stored and nothing is sent.
import { laneRoom, stackDay, nameOr, blockText } from "./cal-layout.js";
import { toMin, hourLabel, blockClock, nowText } from "./cal-week.js";

const LINE = 15;       // text line of a chip, px (calendar.css .cal-p, .cw-ev)
const LANE = LINE + 2; // one bar lane of a month row
const PAD = 6;         // inline padding of a chip
const PEEK = 116;      // how much of the day sheet stays on the first screen
const p2 = (n) => String(n).padStart(2, "0");

// The short clock for a narrow box: "9", "12:25" (12 hour) or "09:00" (24 hour). The full time stays in the label.
function shortClock(hhmm, clock) {
  const [h, m] = hhmm.split(":").map(Number);
  return clock === "24" ? `${p2(h)}:${p2(m)}` : `${h % 12 || 12}${m ? `:${p2(m)}` : ""}`;
}

// A text width meter in the font of `sample` (a class name inside `scope`).
function meter(scope, cls) {
  const probe = document.createElement("span");
  probe.className = cls;
  scope.appendChild(probe);
  const s = getComputedStyle(probe);
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  const track = parseFloat(s.letterSpacing) || 0;
  probe.remove();
  return (text) => pen.measureText(text).width + String(text).length * track;
}

function chip(cls, text, css) {
  const el = document.createElement("span");
  el.className = cls;
  const words = el.appendChild(document.createElement("bdi")); // the text takes its own direction, the box keeps the page's
  words.textContent = text;
  for (const [k, v] of Object.entries(css)) el.style.setProperty(k, v);
  return el;
}

// The month: `rows` is one entry per week, { bars, days: [{ list, past(it), oldDay }] }. Bars come first in their
// lanes, then the day's plans as whole names, else the start time; the rest is counted as "+N".
export function fillMonth(grid, rows, { colour, clock }) {
  const measure = meter(grid, "cal-p");
  const short = (t) => shortClock(t, clock);
  grid.querySelectorAll(".cal-wrow").forEach((row, w) => {
    const data = rows[w];
    const cells = [...row.querySelectorAll(".cal-cell")];
    const height = cells[0].clientHeight;
    const width = cells[0].getBoundingClientRect().width;
    if (!data || !height || !width) return;
    const heads = cells.map((c) => c.querySelector(".cal-head").offsetHeight + 1);
    const head = Math.max(...heads);
    const room = laneRoom(data.bars, 7, { height, head, laneH: LANE, lineH: LINE });
    cells.forEach((c) => c.querySelector(".cal-stack").replaceChildren());
    for (const b of data.bars) {
      if (b.lane >= room.fit) continue;
      const span = b.len * width - 2;
      const label = nameOr(b.it, span - PAD, measure, short, 1);
      const cls = `cal-p cw-e-${colour(b.it)}${data.days[b.col + b.len - 1].oldDay ? " cal-past" : ""}${b.before ? " cal-from" : ""}${b.after ? " cal-to" : ""}`;
      cells[b.col].querySelector(".cal-stack").appendChild(chip(cls, label.text, { top: `${head + b.lane * LANE}px`, width: `${span}px`, height: `${LINE}px` }));
    }
    cells.forEach((cell, i) => {
      const day = data.days[i];
      const box = cell.querySelector(".cal-stack");
      let y = head + room.used[i] * LANE;
      const free = height - y - (room.hidden[i] ? LINE : 0);
      const stack = stackDay(day.list, { width: width - 2 - PAD, room: free, measure, clock: short, lineH: LINE, pad: 0, gap: 2, past: day.past });
      for (const s of stack.shown) {
        const old = day.oldDay ? " cal-past" : "";
        box.appendChild(chip(`cal-p cw-e-${colour(s.it)}${old}`, s.text, { top: `${y}px`, width: `${width - 2}px`, height: `${s.height}px` }));
        y += s.height + 2;
      }
      const more = stack.more + room.hidden[i];
      if (more) box.appendChild(chip("cal-n", `+${more}`, { top: `${Math.min(y, height - LINE)}px`, width: `${width}px` }));
    });
  });
}

// Week and day: every block and bar shows its whole name, else the start time. A block with room for a second line
// shows `range(a, b)` (a wide block), else the full start time `range(a)`, else nothing.
export function fitGrid(scope, { clock, range }) {
  const grid = scope.querySelector(".cw");
  if (!grid) return;
  const measure = meter(grid, "cw-ev");
  const bar = meter(grid, "cw-pill");
  const short = (t) => blockClock(t, clock);
  // The hour column is written again with the blocks, so both always show the same clock.
  for (const el of grid.querySelectorAll("[data-hour]")) el.textContent = hourLabel(Number(el.dataset.hour), clock);
  for (const el of grid.querySelectorAll("[data-time]")) el.textContent = nowText(el.dataset.time, clock);
  for (const el of grid.querySelectorAll("[data-fit]")) {
    if (!el.clientWidth) continue;
    const s = getComputedStyle(el);
    const width = el.clientWidth - parseFloat(s.paddingInlineStart) - parseFloat(s.paddingInlineEnd);
    const it = { title: el.dataset.name, time: el.dataset.t, allDay: !el.dataset.t };
    const name = el.querySelector(".cw-et");
    if (el.dataset.fit === "bar") { name.textContent = nameOr(it, width, bar, short, 1).text; continue; }
    const label = blockText(it, { width, height: el.clientHeight, measure, clock: short, lineH: parseFloat(s.lineHeight) || LINE });
    name.textContent = label.text;
    const line = el.querySelector(".cw-tm");
    const long = el.dataset.end && toMin(el.dataset.end) > toMin(el.dataset.t) ? range(el.dataset.t, el.dataset.end) : "";
    line.textContent = !label.showTime ? "" : [long, range(el.dataset.t)].find((x) => x && measure(x) <= width) || "";
  }
}

const docTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; }; // ignores the rise animation

// The Calendar page: the month rows or the hour grid take the free height, so the day sheet starts at the foot of
// the first screen. Returns the px used (0 where the CSS height applies: any other page).
export function fillHeight(root, onPage) {
  if (!onPage || !root.clientWidth) return 0;
  const tabs = document.querySelector(".tabbar");
  const foot = tabs && tabs.offsetWidth > tabs.offsetHeight ? tabs.offsetHeight : 0;
  const month = root.querySelector(".cal-grid");
  if (month) {
    const rows = month.querySelectorAll(".cal-wrow");
    if (!rows.length) return 0;
    const free = window.innerHeight - foot - PEEK - docTop(rows[0]);
    const h = Math.min(150, Math.max(64, Math.floor(free / rows.length)));
    month.style.setProperty("--week-h", `${h}px`);
    return h;
  }
  const scroll = root.querySelector("[data-scroll='grid']");
  if (!scroll) return 0;
  const h = Math.min(960, Math.max(200, window.innerHeight - foot - PEEK - docTop(scroll)));
  scroll.style.height = `${h}px`;
  return h;
}

// The layer chips at the top stay on one line; the ones that do not fit are counted on the last chip.
export function fitLayers(root, label) {
  const row = root.querySelector(".cal-layer-row");
  if (!row || !row.clientWidth) return;
  const chips = [...row.querySelectorAll("[data-act='src']")];
  const more = row.querySelector("[data-act='more-src']");
  chips.forEach((c) => { c.hidden = false; });
  more.hidden = true;
  const wraps = (el) => el.offsetTop > chips[0].offsetTop + 4;
  let n = 0;
  while (n < chips.length - 1 && (wraps(chips[chips.length - 1 - n]) || (n && wraps(more)))) {
    n++;
    chips[chips.length - n].hidden = true;
    more.textContent = label(n);
    more.hidden = false;
  }
}

// Text and ticks typed in the Layers boxes are kept over a repaint (a view switch, a picked day).
const keyOf = (i) => i.id || `member:${i.dataset.member}`;
export function holdTyped(scope, held) {
  for (const i of scope.querySelectorAll("input[data-lin]")) held[keyOf(i)] = i.type === "checkbox" ? i.checked : i.value;
}
export function putTyped(scope, held) {
  for (const i of scope.querySelectorAll("input[data-lin]")) {
    const was = held[keyOf(i)];
    if (i.type === "checkbox") i.checked = was === true;
    else if (was) { i.value = was; if (was.trim()) i.dataset.dirty = "1"; }
  }
}
