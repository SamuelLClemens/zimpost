// Runs with: jsc -m scripts/test_today_rank.js. Today ranking (ZP-TODAY-B): pure, no storage and no clock.
import { plan, bucket, ahead, follows } from "../site/js/lib/today-rank.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const T = "2026-12-16";
const task = (id, text, due = "", done = false) => ({ id, pid: "p1", text, due, done });
const ev = (title, date, time = "", allDay = false) => ({ title, date, time, allDay });
const titles = (list) => list.map((x) => x.title);

eq("empty: nothing for Now, Next or Later", plan({ tasks: [], events: [], today: T, hm: "09:00" }), { now: null, next: [], later: [], evening: [] });
eq("bad input is ignored", plan({ tasks: [null, { text: 5 }], events: [{ title: "x", date: "soon" }], today: T, hm: "09:00" }).now, null);
let p = plan({ tasks: [task("a", "Pay water bill", "2026-12-17"), task("b", "Call the dentist", T), task("c", "Old one", "2026-12-10")], events: [ev("Piano lesson", T, "17:00")], today: T, hm: "09:00" });
eq("a task due earlier comes first, then due today, then the event", titles([p.now, ...p.next, ...p.later]), ["Old one", "Call the dentist", "Piano lesson", "Pay water bill"]);
eq("Now is one item, Next two, Later the rest", [p.now.title, p.next.length, p.later.length], ["Old one", 2, 1]);
p = plan({ tasks: [task("b", "Call the dentist", T)], events: [ev("Piano lesson", T, "09:45")], today: T, hm: "09:00" });
eq("an event within 90 minutes beats a task", p.now.title, "Piano lesson");
p = plan({ tasks: [task("b", "Call the dentist", T)], events: [ev("Piano lesson", T, "10:30")], today: T, hm: "09:00" });
eq("an event in exactly 90 minutes still counts as soon", p.now.title, "Piano lesson");
p = plan({ tasks: [task("b", "Call the dentist", T)], events: [ev("Piano lesson", T, "10:31")], today: T, hm: "09:00" });
eq("an event later than 90 minutes waits behind a due task", p.now.title, "Call the dentist");
eq("an event that already started is not offered", plan({ tasks: [], events: [ev("Done", T, "08:00")], today: T, hm: "09:00" }).now, null);
eq("an all-day event today is kept", plan({ tasks: [], events: [ev("Holiday", T, "", true)], today: T, hm: "20:00" }).now.title, "Holiday");
eq("done tasks are not listed", plan({ tasks: [task("a", "x", T, true)], events: [], today: T, hm: "09:00" }).now, null);
eq("more than 7 days away is left out", plan({ tasks: [task("a", "Far", "2026-12-30")], events: [ev("Far", "2026-12-24")], today: T, hm: "09:00" }).now, null);
eq("exactly 7 days away is kept", plan({ tasks: [], events: [ev("Edge", "2026-12-23")], today: T, hm: "09:00" }).now.title, "Edge");
eq("undated tasks come last", titles([plan({ tasks: [task("a", "Someday"), task("b", "Friday thing", "2026-12-18")], events: [], today: T, hm: "09:00" }).now]), ["Friday thing"]);
eq("Tonight hides a task before 18:00", plan({ tasks: [task("a", "Call", T)], events: [], today: T, hm: "10:00", snooze: { a: T } }).now, null);
p = plan({ tasks: [task("a", "Call", T), task("b", "Post", T)], events: [], today: T, hm: "17:59", snooze: { a: T } });
eq("a task put off is kept in This evening, not lost", [titles(p.evening), p.now.title], [["Call"], "Post"]);
eq("at 18:00 This evening is empty again", plan({ tasks: [task("a", "Call", T)], events: [], today: T, hm: "18:00", snooze: { a: T } }).evening, []);
eq("Tonight shows it again at 18:00", plan({ tasks: [task("a", "Call", T)], events: [], today: T, hm: "18:00", snooze: { a: T } }).now.title, "Call");
eq("an old Tonight does not hide it today", plan({ tasks: [task("a", "Call", T)], events: [], today: T, hm: "10:00", snooze: { a: "2026-12-15" } }).now.title, "Call");
eq("ties break by title", titles(plan({ tasks: [task("a", "Zed", T), task("b", "Abe", T)], events: [], today: T, hm: "09:00" }).next), ["Zed"]);
eq("bucket numbers", [bucket({ kind: "task", date: T }, T, "09:00"), bucket({ kind: "task", date: "" }, T, "09:00"), bucket({ kind: "event", date: "2026-12-18", time: "" }, T, "09:00")], [1, 4, 3]);
const at = (title, date, time) => ({ kind: "event", title, date, time });
eq("a later event today is still ahead", ahead(at("x", T, "17:44"), T, "15:14"), true);
eq("an event that starts this minute is now", ahead(at("x", T, "15:14"), T, "15:14"), false);
eq("a later day is ahead", ahead(at("x", "2026-12-17", ""), T, "15:14"), true);
eq("all day today is now", ahead(at("x", T, ""), T, "15:14"), false);
eq("an overdue task with a clock time is now", ahead({ kind: "task", date: "2026-12-10", time: "", at: "17:00" }, T, "09:00"), false);
eq("a task timed later today is ahead", ahead({ kind: "task", date: T, time: "", at: "17:00" }, T, "09:00"), true);
eq("a task with no date is now", ahead({ kind: "task", date: "", time: "", at: "" }, T, "09:00"), false);
const due = (title, date, time = "") => ({ kind: "task", title, date, time: "", at: time });
const dentist = at("Dentist", T, "14:10");
eq("only later things follow", follows([at("Dinner", T, "19:00"), due("Post", "2026-12-17")], dentist, T, "13:45"), true);
eq("a task open since earlier today does not follow", follows([due("Call", T, "13:41")], dentist, T, "13:45"), false);
eq("an untimed task does not follow", follows([due("Call", T)], due("Post", T, "17:00"), T, "13:45"), false);
eq("an undated task does not follow", follows([due("Call", "")], dentist, T, "13:45"), false);
eq("a task timed before the card does not follow it", follows([due("Call", T, "15:00")], due("Post", T, "17:00"), T, "13:45"), false);
if (failed) { print(failed + " failed"); throw new Error("today rank tests failed"); }
print("today rank: all ok");
