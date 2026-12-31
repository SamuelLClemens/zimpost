// Runs with: jsc -m scripts/test_cal_week.js. Overlap layout and the grid markup; no network, no DOM.
import { layoutDay, timeGrid, toMin, ROW, hourLabel, blockClock, startScroll, maxCols, clockText, nowText, shabbatTexts } from "../site/js/lib/cal-week.js";
import { timeText } from "../site/js/lib/fmt-tap.js";
import { holdTyped, putTyped } from "../site/js/lib/cal-view.js";

const ev = (id, time, end) => ({ id, time, end, title: id, source: "mine", own: true });
const a = layoutDay([ev("a", "09:00", "10:00")])[0];
const two = layoutDay([ev("a", "09:00", "10:30"), ev("b", "10:00", "11:00")]);
const seq = layoutDay([ev("a", "09:00", "10:00"), ev("b", "10:00", "11:00")]);
const three = layoutDay([ev("a", "09:00", "12:00"), ev("b", "09:30", "10:00"), ev("c", "10:30", "11:30")]);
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
  ["now line only on today", (html.match(/cw-now"/g) || []).length === 1],
  ["all-day entry is in the all-day row", /cw-ad"><button class="cw-pill/.test(html)],
  ["Shabbat marker is placed", /cw-sh" data-css="top:/.test(html)],
  ["timed event block is a button with an edit action", /cw-ev[^>]*data-act="edit"/.test(html)],
  ["an event over midnight is a block on both days", (night.match(/class="cw-ev/g) || []).length === 2],
  ["both parts say the event's own times", (night.match(/aria-label="22:00 to 01:30, n, Mine"/g) || []).length === 2],
  ["a two day event is one bar over two columns", (trip.match(/class="cw-pill/g) || []).length === 1 && trip.includes("grid-column:1 / span 2")],
  ["three lanes, the rest is counted", (crowd.match(/class="cw-pill/g) || []).length === 3 && />\+2<\/button>/.test(crowd)],
  ["an ended event is marked past, a later one is not", /cw-ev[^"]*cw-past/.test(html) && !/cw-ev[^"]*cw-past/.test(grid(two3, [on("2026-12-04", ev("z", "09:00", "10:00"))]))],
];
// CAL-G-FIX.
const at = (nowMin, clock) => timeGrid({ days: two3, items: [], today: "2026-12-03", sel: "2026-12-03", nowMin, clock, dayExtras, dayLabel: (d) => d, dayName: () => "Thu", meta: () => ({ colour: "sun", label: "Mine" }), shabbat: () => [] });
const quarter = layoutDay([ev("a", "09:00", "09:15"), ev("b", "09:15", "10:00")]);
const late = layoutDay([ev("a", "23:45", "23:59")])[0];
const many = Array.from({ length: 4 }, (_, i) => ev(`m${i}`, "09:00", "10:00"));
const narrow = layoutDay(many, 2);
const one = layoutDay(many, 1);
const crowded = timeGrid({ days: two3, items: many.map((x) => on("2026-12-03", x)), today: "2026-12-03", sel: "2026-12-03", nowMin: 600, maxCols: 2, dayExtras, dayLabel: (d) => d, dayName: () => "Thu", meta: () => ({ colour: "sun", label: "Mine" }), shabbat: () => [] });
// Stand-ins for the card: two text boxes and a tick box, as a repaint makes them anew.
const card = () => { const list = [{ id: "cal-gname", type: "text", value: "", dataset: {} }, { id: "", type: "checkbox", checked: false, dataset: { member: "mine" } }, { id: "cal-sname", type: "text", value: "", dataset: {} }]; return { list, querySelectorAll: () => list }; };
const before = card();
before.list[0].value = "Home";
before.list[1].checked = true;
const held = {};
holdTyped(before, held);
const after = card();
putTyped(after, held);
const seen = (h) => h >= 0 && (h === 0 || (h + 9) % ROW === 0);

checks.push(
  ["the hour column says the time now", /cw-nowt"[^>]*>12:05 PM</.test(at(725, "12")) && /cw-nowt"[^>]*>14:05</.test(at(845, "24"))],
  ["no now label when today is not shown", !/cw-nowt/.test(timeGrid({ days: ["2026-12-05"], items: [], today: "2026-12-03", sel: "2026-12-05", nowMin: 600, dayExtras, dayLabel: (d) => d, dayName: () => "Sat", meta: () => ({}), shabbat: () => [] }))],
  ["an hour label under the now label is left out", !/>12 PM</.test(at(725, "12")) && />1 PM</.test(at(725, "12"))],
  ["near midnight the time now label stays inside the grid", ["12", "24"].every((c) => { const half = c === "12" ? 15 : 9; const top = Number(at(1430, c).match(/cw-nowt"[^>]*?top:([\d.]+)px/)[1]); return top + half <= 24 * ROW; })],
  ["12 hour column and blocks agree", hourLabel(9, "12") === "9 AM" && hourLabel(12, "12") === "12 PM" && hourLabel(15, "12") === "3 PM" && blockClock("15:05", "12") === "3:05" && blockClock("12:00", "12") === "12:00"],
  ["24 hour column and blocks agree", hourLabel(15, "24") === "15:00" && blockClock("15:05", "24") === "15:05" && hourLabel(0, "24") === ""],
  ["hour labels are not turned into format switches", /cw-hours" data-no-units/.test(at(600, "24"))],
  ["every block is at least 44 px high", quarter.every((b) => b.height >= 44) && late.height >= 44],
  ["a 15 minute block and the next one do not cover each other", quarter.every((b) => b.cols === 2)],
  ["a late block stays inside the day", late.top + late.height <= 24 * ROW],
  ["columns stay at the limit, the rest is one counted block", narrow.length === 2 && narrow.filter((b) => b.more).map((b) => b.more.length).join() === "3" && narrow.every((b) => b.cols === 2)],
  ["one column: everything that overlaps is counted", one.length === 1 && one[0].more.length === 4],
  ["the counted block picks the day", /cw-more"[^>]*data-act="pick" data-day="2026-12-03"[^>]*>.*\+3</.test(crowded)],
  ["a phone week has two columns, never under 44 px wide", maxCols(343, 3) === 2 && maxCols(288, 3) === 1 && (343 - 44) / 3 / maxCols(343, 3) >= 46],
  ["a phone day has wider columns: its block text is larger and padded", maxCols(341, 1) === 4 && (341 - 44) / maxCols(341, 1) >= 62],
  ["the grid opens with a whole hour label at the top", [0, 30, 600, 725, 1430].every((m) => [200, 360, 480, 713].every((h) => seen(startScroll(m, h))))],
  ["late in the day the now line is still on screen", startScroll(1430, 360) + 360 > (1430 / 60) * ROW],
  ["typed names and ticks survive a repaint", after.list[0].value === "Home" && after.list[0].dataset.dirty === "1" && after.list[1].checked === true],
  ["an empty box stays clean", after.list[2].value === "" && !after.list[2].dataset.dirty],
);
// The clock setting reaches every time the views write.
const sh = { candle: "15:33", havdalah: "16:50" };
const night12 = timeGrid({ days: two3, items: [far], today: "2026-12-03", sel: "2026-12-03", nowMin: 600, clock: "12", dayExtras, dayLabel: (d) => d, dayName: () => "Thu", meta: () => ({ colour: "sun", label: "Mine" }), shabbat: () => [] });
checks.push(
  ["day header Shabbat times follow a 12 hour clock", shabbatTexts(sh, "12").map((m) => m.head).join("|") === "\u{1F56F} 3:33 PM|Havdalah 4:50 PM"],
  ["day header Shabbat times stay on a 24 hour clock", shabbatTexts(sh, "24").map((m) => m.head).join("|") === "\u{1F56F} 15:33|Havdalah 16:50"],
  ["grid Shabbat markers follow the clock and keep their place", shabbatTexts(sh, "12")[0].text === "Candle lighting 3:33 PM" && shabbatTexts(sh, "12")[0].min === 933 && shabbatTexts(null, "12").length === 0],
  ["the end of a day is midnight, not noon", clockText("24:00", "12") === "12:00 AM" && clockText("24:00", "24") === "24:00" && timeText(12, 0, "12") === "12:00 PM" && timeText(0, 0, "12") === "12:00 AM"],
  ["a block label follows the clock", (night12.match(/aria-label="10:00 PM to 1:30 AM, n, Mine"/g) || []).length === 2],
  ["the time now says AM or PM", nowText("00:05", "12") === "12:05 AM" && nowText("15:05", "12") === "3:05 PM" && nowText("15:05", "24") === "15:05"],
  ["an hour label under the two line now label is left out", !/>1 PM</.test(at(755, "12")) && />13:00</.test(at(755, "24"))],
);
checks.push(["a narrow midnight block says AM", blockClock("00:00", "12") === "12 AM" && blockClock("00:00", "24") === "00:00"]);
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
