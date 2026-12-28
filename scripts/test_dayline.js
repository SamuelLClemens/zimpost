// Runs with: jsc -m scripts/test_dayline.js. The Dayline sums (ZP-RD2-2): pure, no storage and no clock.
import { dayItems, firstMinute, at, toMin, toHm, LAST } from "../site/js/lib/dayline-calc.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const T = "2026-12-23", Y = "2026-12-22";
const ev = (title, time, end = "", date = T, allDay = false) => ({ title, date, time, end, allDay });
const items = (events, tasks = []) => dayItems({ tasks, events, today: T }).timed.map((x) => [x.title, x.start, x.end]);

eq("nothing at all", dayItems({ tasks: [], events: [], today: T }), { timed: [], allDay: [] });
eq("bad input is ignored", dayItems({ tasks: [null, { text: 5 }], events: [{ title: "x", date: "soon" }, ev("y", "25:00")], today: T }).timed, []);
eq("all-day events are named, not placed", dayItems({ tasks: [], events: [ev("Holiday", "", "", T, true)], today: T }), { timed: [], allDay: ["Holiday"] });
eq("a task with a time today is a point; done, later and untimed ones are left out",
  items([], [{ text: "Bins", due: T, time: "20:00" }, { text: "Done", due: T, time: "08:00", done: true }, { text: "Later", due: "2026-12-24", time: "08:00" }, { text: "No time", due: T, time: "" }]), [["Bins", 1200, null]]);
eq("no end is a point, not an invented length", items([ev("Call", "09:30")]), [["Call", 570, null]]);
eq("an end equal to the start is a point", items([ev("Call", "09:30", "09:30")]), [["Call", 570, null]]);
eq("an end before the start runs to the end of the day", items([ev("Party", "22:00", "01:00")]), [["Party", 1320, 1500]]);
eq("an event of several days runs past tomorrow", items([{ ...ev("Fair", "09:00", "17:00"), endDate: "2026-12-25" }]), [["Fair", 540, 3900]]);
eq("on its second day it is on from midnight", items([{ ...ev("Fair", "09:00", "17:00", Y), endDate: "2026-12-24" }]), [["Fair", 0, 2460]]);
eq("on its third day and later it is still on", items([{ ...ev("Fair", "09:00", "17:00", "2026-12-20"), endDate: "2026-12-24" }]), [["Fair", 0, 2460]]);
eq("one that ended before today is gone", items([{ ...ev("Fair", "09:00", "17:00", "2026-12-20"), endDate: "2026-12-22" }]), []);
eq("yesterday's overnight event carries into this morning", items([ev("Night shift", "22:00", "06:00", Y)]), [["Night shift", 0, 360]]);
const began = (events) => dayItems({ tasks: [], events, today: T }).timed.map((x) => [x.start, x.from]);
eq("what began earlier keeps its real start beside it, what began today has none", began([ev("Night shift", "22:00", "06:00", Y), ev("Call", "09:30", "10:00")]), [[0, 1320], [570, undefined]]);
eq("yesterday's ordinary events are not listed", items([ev("Old", "10:00", "11:00", Y), ev("Old allday", "", "", Y, true)]), []);
eq("the line starts at 6 AM", firstMinute([], 9 * 60), 360);
eq("and earlier when the clock is earlier", firstMinute([], 4 * 60 + 20), 240);
eq("or a thing is earlier", firstMinute([{ start: 330, end: null }], 9 * 60), 300);
eq("the last minute is 23:55", [LAST, toHm(LAST)], [1435, "23:55"]);
eq("24:00 is not a time", toMin("24:00"), null);

const day = dayItems({ tasks: [], today: T, events: [ev("Call", "09:30", "10:00"), ev("Lunch", "13:00", "14:00"), ev("Overlap", "13:30", "15:00")] }).timed;
let s = at(day, 9 * 60);
eq("free before the call", [s.on.length, s.next.title, s.free], [0, "Call", 30]);
s = at(day, 9 * 60 + 40);
eq("on the call, then free until lunch", [s.on[0].title, s.until, s.next.title, s.free], ["Call", 600, "Lunch", 180]);
s = at(day, 13 * 60 + 10);
eq("a thing that starts before this one ends is named as next", [s.on.length, s.until, s.next.title, s.free], [1, 840, "Overlap", 0]);
s = at(day, 13 * 60 + 40);
eq("both are on inside the overlap", [s.on.length, s.until], [2, 900]);
const row = dayItems({ tasks: [{ text: "Pills", due: T, time: "10:30" }], today: T, events: [ev("Standup", "10:00", "11:00"), ev("Dentist", "11:00", "12:00")] }).timed;
s = at(row, 10 * 60 + 15);
eq("back to back: until its own end, and a task inside it comes next", [s.until, s.next.title, s.free], [660, "Pills", 0]);
s = at(row, 10 * 60 + 45);
eq("then the event that starts when it ends", [s.until, s.next.title, s.free], [660, "Dentist", 0]);
s = at(day, 10 * 60);
eq("an event is over at its end", [s.on.length, s.next.title], [0, "Lunch"]);
const point = dayItems({ tasks: [], today: T, events: [ev("Parcel", "13:00"), ev("Piano", "17:00", "17:45")] }).timed;
s = at(point, 13 * 60);
eq("a point is on at its time, with no end claimed", [s.on[0].title, s.until, s.next.title, s.free], ["Parcel", null, "Piano", 240]);
eq("and over five minutes later", at(point, 13 * 60 + 5).on, []);
eq("nothing after the last thing", [at(point, 20 * 60).next, at(point, 20 * 60).free], [null, null]);
const mine = dayItems({ tasks: [], today: T, events: [{ ...ev("Own", "09:00", "10:00"), source: "c-ab" }, { ...ev("Night", "23:00", "01:00", Y), source: "c-cd", endDate: T }] }).timed;
eq("a diary plan keeps its source, also when it began yesterday", mine.map((x) => [x.title, x.source]).sort(), [["Night", "c-cd"], ["Own", "c-ab"]]);
if (failed) throw new Error(`${failed} dayline checks failed`);
