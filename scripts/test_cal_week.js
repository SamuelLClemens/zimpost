// Runs with: jsc -m scripts/test_cal_week.js. Overlap layout and the grid markup; no network, no DOM.
import { layoutDay, timeGrid, toMin, ROW } from "../site/js/lib/cal-week.js";

const ev = (id, time, end) => ({ id, time, end, title: id, source: "mine", own: true });
const a = layoutDay([ev("a", "09:00", "10:00")])[0];
const two = layoutDay([ev("a", "09:00", "10:30"), ev("b", "10:00", "11:00")]);
const seq = layoutDay([ev("a", "09:00", "10:00"), ev("b", "10:00", "11:00")]);
const three = layoutDay([ev("a", "09:00", "12:00"), ev("b", "09:30", "10:00"), ev("c", "10:00", "11:00")]);
const noEnd = layoutDay([ev("a", "13:00", "")])[0];
const short = layoutDay([ev("a", "13:00", "13:05")])[0];
const dayExtras = () => ({ badge: "M", sub: "5", marks: [{ text: "Holiday", cls: "set-usa" }] });
const html = timeGrid({
  days: ["2026-12-03", "2026-12-04"], byDate: { "2026-12-03": [ev("x", "09:00", "10:00"), { ...ev("y", "", ""), allDay: true }] },
  today: "2026-12-03", sel: "2026-12-03", nowMin: 600, dayExtras, dayLabel: (d) => d, dayName: () => "Thu",
  meta: () => ({ colour: "sun", label: "Mine" }), shabbat: (d) => (d === "2026-12-04" ? [{ min: 1000, text: "Candle lighting 16:40" }] : []),
});
const checks = [
  ["toMin", toMin("09:30") === 570],
  ["single event: top, height, one column", a.top === 9 * ROW && a.height === ROW && a.cols === 1 && a.col === 0],
  ["overlap: two columns side by side", two.length === 2 && two[0].cols === 2 && two[1].cols === 2 && two[0].col !== two[1].col],
  ["back to back does not overlap", seq.every((b) => b.cols === 1)],
  ["three: a spans, b and c share the second column", three.find((b) => b.it.id === "a").col === 0 && three.find((b) => b.it.id === "b").col === 1 && three.find((b) => b.it.id === "c").col === 1 && three[0].cols === 2],
  ["no end defaults to one hour", noEnd.height === ROW],
  ["very short event keeps a tappable height", short.height >= (20 / 60) * ROW],
  ["grid has one column per day", (html.match(/class="cw-col/g) || []).length === 2],
  ["now line only on today", (html.match(/cw-now/g) || []).length === 1],
  ["all-day entry is in the all-day row", /cw-ad"><button class="cw-pill/.test(html)],
  ["Shabbat marker is placed", /cw-sh" data-css="top:/.test(html)],
  ["timed event block is a button with an edit action", /cw-ev[^>]*data-act="edit"/.test(html)],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
