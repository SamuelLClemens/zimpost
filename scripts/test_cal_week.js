// Runs with: jsc -m scripts/test_cal_week.js. Overlap layout and the grid markup; no network, no DOM.
import { layoutDay, timeGrid, toMin, ROW } from "../site/js/lib/cal-week.js";

const ev = (id, time, end) => ({ id, time, end, title: id, source: "mine", own: true });
const a = layoutDay([ev("a", "09:00", "10:00")])[0];
const two = layoutDay([ev("a", "09:00", "10:30"), ev("b", "10:00", "11:00")]);
const seq = layoutDay([ev("a", "09:00", "10:00"), ev("b", "10:00", "11:00")]);
const three = layoutDay([ev("a", "09:00", "12:00"), ev("b", "09:30", "10:00"), ev("c", "10:00", "11:00")]);
const noEnd = layoutDay([ev("a", "13:00", "")])[0];
const short = layoutDay([ev("a", "13:00", "13:05")])[0];
const dayExtras = () => ({ marks: [{ text: "Holiday", cls: "set-usa" }] });
const on = (date, x) => ({ ...x, date });
const allDay = (id, date) => ({ id, date, time: "", end: "", allDay: true, title: id, source: "mine", own: true });
const grid = (days, items) => timeGrid({
  days, items, today: "2026-12-03", sel: "2026-12-03", nowMin: 600, dayExtras, dayLabel: (d) => d, dayName: () => "Thu",
  meta: () => ({ colour: "sun", label: "Mine" }), shabbat: (d) => (d === "2026-12-04" ? [{ min: 1000, text: "Candle lighting 16:40" }] : []),
});
const two3 = ["2026-12-03", "2026-12-04"];
const html = grid(two3, [on("2026-12-03", ev("x", "09:00", "10:00")), allDay("y", "2026-12-03")]);
const far = { id: "n", title: "n", source: "cal", date: "2026-12-03", time: "22:00", end: "01:30", endDate: "2026-12-04" };
const night = grid(two3, [far]);
const trip = grid(two3, [allDay("t", "2026-12-03"), allDay("t", "2026-12-04")]);
const crowd = grid(["2026-12-03"], Array.from({ length: 5 }, (_, i) => allDay(`a${i}`, "2026-12-03")));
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
  ["an event over midnight is a block on both days", (night.match(/class="cw-ev/g) || []).length === 2],
  ["both parts say the event's own times", (night.match(/aria-label="22:00 to 01:30, n, Mine"/g) || []).length === 2],
  ["a two day event is one bar over two columns", (trip.match(/class="cw-pill/g) || []).length === 1 && trip.includes("grid-column:1 / span 2")],
  ["three lanes, the rest is counted", (crowd.match(/class="cw-pill/g) || []).length === 3 && />\+2<\/button>/.test(crowd)],
  ["an ended event is marked past, a later one is not", /cw-ev[^"]*cw-past/.test(html) && !/cw-ev[^"]*cw-past/.test(grid(two3, [on("2026-12-04", ev("z", "09:00", "10:00"))]))],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
