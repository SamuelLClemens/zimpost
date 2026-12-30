// Runs with: jsc -m scripts/test_cal_layout.js. Spans, day segments and names for CAL-G; no network, no DOM.
import { spans, weekBars, daySegments, fitLines, nameOr, stackDay, blockText, laneRoom } from "../site/js/lib/cal-layout.js";
import { layoutDay } from "../site/js/lib/cal-week.js";
import { addDays } from "../site/js/lib/cal-log.js";

const week = Array.from({ length: 7 }, (_, i) => addDays("2026-12-07", i));
// An all-day event arrives as one entry per day (lib/calendar-sources.js).
const allDay = (id, first, n, title = id) => Array.from({ length: n }, (_, i) => ({ id, source: "s", title, date: addDays(first, i), allDay: true, time: "", end: "" }));
const timed = (id, date, time, end, endDate) => ({ id, source: "s", title: id, date, time, end, endDate });

const trip = allDay("trip", "2026-12-08", 4);
const bars = weekBars(trip, week);
const over = weekBars(allDay("ski", "2026-12-05", 12), week);
const two = weekBars([...allDay("short", "2026-12-09", 2), ...trip, ...allDay("later", "2026-12-12", 2)], week);
const conf = timed("conf", "2026-12-08", "09:00", "17:00", "2026-12-10");
const night = timed("night", "2026-12-08", "22:00", "01:30", "2026-12-09");
const midnight = timed("party", "2026-12-08", "20:00", "00:00", "2026-12-09");
const day = timed("day", "2026-12-08", "12:00", "12:00", "2026-12-09");
const laid = layoutDay(daySegments([night, timed("early", "2026-12-09", "00:30", "02:00", "2026-12-09")], "2026-12-09"));
const tie = weekBars([...allDay("b", "2026-12-08", 3, "\u05D1\u05D3\u05D9\u05E7\u05D4"), ...allDay("a", "2026-12-08", 3, "\u05D0\u05E8\u05D5\u05D7\u05D4")], week);

// A stand-in for canvas measureText: 7 px a character.
const measure = (s) => s.length * 7;
const clock = (t) => t;
const plan = (title, time = "09:00") => ({ title, time, allDay: !time });
const stack = (list, room, extra) => stackDay(list, { width: 50, room, measure, clock, lineH: 15, ...extra });
const full = stack([plan("Gym"), plan("Swim lesson", "16:30"), plan("Vet", "18:00")], 120);
const tight = stack([plan("Gym"), plan("Swim lesson", "16:30"), plan("Vet", "18:00")], 40);
const block = (title, width, height) => blockText(plan(title, "10:00"), { width, height, measure, clock, lineH: 15 });

// An all-day event that starts before the loaded range carries its first and last date (lib/calendar-sources.js).
const cut = [0, 1].map((i) => ({ id: "old", source: "s", title: "old", date: addDays("2026-12-07", i), allDay: true, time: "", end: "", first: "2026-12-04", last: "2026-12-08" }));
const lane = weekBars(cut, week)[0];
const oneDay = allDay("bins", "2026-12-09", 1);
const room = laneRoom(weekBars([...trip, ...allDay("x", "2026-12-08", 3), ...allDay("y", "2026-12-09", 2)], week), 7, { height: 75, head: 24, laneH: 17, lineH: 15 });
const roomy = laneRoom(weekBars(trip, week), 7, { height: 120, head: 24, laneH: 17, lineH: 15 });

const checks = [
  ["a bar cut at the range edge says it goes on", lane.col === 0 && lane.len === 2 && lane.before && !lane.after],
  ["a one day all-day event is not a bar", weekBars(oneDay, week).length === 0],
  ["the week lane can also hold one day all-day events", weekBars(oneDay, week, (s) => s.bar || !s.it.time).length === 1],
  ["only the lanes that fit are drawn", room.fit === 2 && room.used[2] === 2 && room.used[0] === 0],
  ["a bar with no room is counted on every day it covers", room.hidden[2] === 1 && room.hidden[3] === 1 && room.hidden[1] === 0],
  ["all lanes drawn when there is room", roomy.fit === 4 && roomy.hidden.every((n) => n === 0) && roomy.used[1] === 1],
  ["a four day event is one bar over four columns", bars.length === 1 && bars[0].col === 1 && bars[0].len === 4 && !bars[0].before && !bars[0].after],
  ["it covers every day it spans", spans(trip)[0].first === "2026-12-08" && spans(trip)[0].last === "2026-12-11"],
  ["a span longer than the week is clipped and marked on both sides", over[0].col === 0 && over[0].len === 7 && over[0].before && over[0].after],
  ["overlapping bars take two lanes, a free lane is used again", two.map((b) => `${b.it.id}${b.lane}`).join() === "trip0,short1,later0"],
  ["a timed event of three days is a bar", weekBars([conf], week)[0].len === 3],
  ["it is not also a block in the hour grid", daySegments([conf], "2026-12-09").length === 0],
  ["24 hours or more is a bar", weekBars([day], week)[0].len === 2],
  ["a short event over midnight is two blocks, not a bar", weekBars([night], week).length === 0 && daySegments([night], "2026-12-08")[0].end === "24:00" && daySegments([night], "2026-12-09")[0].time === "00:00" && daySegments([night], "2026-12-09")[0].end === "01:30"],
  ["the blocks say which side goes on", daySegments([night], "2026-12-08")[0].after && daySegments([night], "2026-12-09")[0].before],
  ["ending at midnight does not reach the next day", daySegments([midnight], "2026-12-09").length === 0 && daySegments([midnight], "2026-12-08")[0].end === "24:00"],
  ["the part after midnight overlaps in two columns", laid.length === 2 && laid.every((b) => b.cols === 2)],
  ["Hebrew titles sort in Hebrew order", tie.map((b) => b.it.id).join() === "a,b"],
  ["a name breaks only between words", fitLines("Swim lesson", 50, measure) === 2],
  ["a word wider than the box does not fit", fitLines("Appointment", 50, measure) === 0],
  ["a hyphen and a Hebrew maqaf are break points", fitLines("Year-end", 40, measure) === 2 && fitLines("\u05D1\u05D9\u05EA\u05BE\u05E1\u05E4\u05E8", 30, measure) === 2],
  ["more than the allowed lines does not fit", fitLines("a b c", 7, measure) === 0],
  ["a name that fits is whole", nameOr(plan("Gym"), 50, measure, clock).text === "Gym"],
  ["a name that does not fit gives the start time", nameOr(plan("Appointment", "14:00"), 50, measure, clock).text === "14:00"],
  ["a start time that does not fit gives no text", nameOr(plan("Appointment", "14:00"), 4, measure, clock).kind === "none"],
  ["an all-day entry that does not fit has no text", nameOr(plan("Appointment", ""), 50, measure, clock).kind === "none"],
  ["every plan shown when there is room", full.shown.length === 3 && full.more === 0],
  ["the rest is counted and room is kept for the count", tight.shown.length === 1 && tight.more === 2],
  ["past plans are counted, not drawn", stack([plan("Gym"), plan("Vet", "18:00")], 120, { past: (p) => p.time === "09:00" }).more === 1],
  ["an all-day entry that does not fit is counted", stack([plan("Appointment", "")], 120).more === 1],
  ["a tall block has the name and the time", block("Gym", 60, 60).text === "Gym" && block("Gym", 60, 60).showTime],
  ["a low block drops the time line", !block("Gym", 60, 20).showTime],
  ["a narrow block shows the start time, not a cut name", block("Appointment", 40, 60).text === "10:00" && !block("Appointment", 40, 60).showTime],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
