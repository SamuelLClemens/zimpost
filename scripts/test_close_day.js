// Runs with: jsc -m scripts/test_close_day.js. Evening close (CLOSE-1): which plans move, the move and its Undo, and
// tomorrow's first plan. Pure: no storage and no clock. A move is an edit of the same task: never a new one.
import { unfinished, merge, standing, moveLog, undoLog, firstOf } from "../site/js/lib/close-plan.js";
import { emptyLog, append, fold } from "../site/js/lib/cal-log.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const T = "2026-12-16", N = "2026-12-17";
const task = (id, due = "", done = false, pid = "p1") => ({ id, pid, text: id, due, done });

const list = [task("old", "2026-12-01"), task("now", T), task("done", T, true), task("later", N), task("none"), task("odd", "soon"), null];
eq("open tasks due today or earlier move; done, later and undated stay", unfinished(list, T), [{ id: "old", pid: "p1", was: "2026-12-01" }, { id: "now", pid: "p1", was: T }]);
eq("no tasks, nothing moves", unfinished(undefined, T), []);

let lg = emptyLog();
for (const [id, due] of [["a", T], ["b", "2026-12-10"], ["c", N], ["d", T]]) lg = append(lg, { op: "add", id, item: { text: id, due, time: "09:00", done: false } });
const before = JSON.stringify(lg);
const items = [{ id: "a", was: T }, { id: "b", was: "2026-12-10" }, { id: "gone", was: T }, { id: "d", was: "2026-12-15" }];
const moved = moveLog(lg, items, N);
const dues = (l) => fold(l).map((x) => `${x.id} ${x.due} ${x.time}`).sort();
eq("the listed tasks move; a task changed since it was listed, and an unknown id, are left", dues(moved), [`a ${N} 09:00`, `b ${N} 09:00`, `c ${N} 09:00`, `d ${T} 09:00`]);
eq("no task is added or dropped", fold(moved).map((x) => x.id).sort(), ["a", "b", "c", "d"]);
eq("the old log is not touched and its operations stay", [JSON.stringify(lg) === before, moved.ops.slice(0, 4).map((o) => o.id)], [true, ["a", "b", "c", "d"]]);
eq("a second move of the same list changes nothing", moveLog(moved, items, N).ops.length, moved.ops.length);

const marks = items.slice(0, 2).map((x) => ({ ...x, to: N })); // only what moved is written down
const back = undoLog(moved, marks);
eq("Undo gives every task its own day back", [dues(back.log), back.kept], [[`a ${T} 09:00`, `b 2026-12-10 09:00`, `c ${N} 09:00`, `d ${T} 09:00`], 0]);
const edited = append(moved, { op: "edit", id: "a", patch: { due: "2026-12-20" } });
const part = undoLog(edited, marks);
eq("Undo leaves a day the person chose since, and says how many", [dues(part.log)[0], part.kept], ["a 2026-12-20 09:00", 1]);
const dropped = append(moved, { op: "del", id: "a" });
eq("Undo does not bring back a dropped task", fold(undoLog(dropped, marks).log).map((x) => x.id).sort(), ["b", "c", "d"]);

eq("a second close keeps the earlier moves and the newest day of a task moved twice",
  merge([{ id: "a", pid: "p1", was: "2026-12-01", to: N }, { id: "a", pid: "p2", was: T, to: N }], [{ id: "a", pid: "p1", was: T, to: N }]),
  [{ id: "a", pid: "p2", was: T, to: N }, { id: "a", pid: "p1", was: T, to: N }]);

const ev = (title, date, time = "", allDay = false) => ({ title, date, time, allDay });
const t2 = (id, due, time = "") => ({ ...task(id, due), time });
eq("tomorrow's first plan is the earliest timed one", firstOf([t2("Post", N), t2("Run", N, "08:00")], [ev("Piano", N, "17:00"), ev("Holiday", N, "", true)], N), { title: "Run", time: "08:00" });
eq("with no time, an all-day event comes before a task", firstOf([t2("Post", N)], [ev("Holiday", N, "", true)], N), { title: "Holiday", time: "" });
eq("then a task without a time", firstOf([t2("Post", N)], [ev("Old", T, "07:00")], N), { title: "Post", time: "" });
eq("nothing tomorrow", firstOf([t2("x", T)], [], N), null);
const span = (title, date, endDate, time = "", end = "") => ({ title, date, endDate, time, end, allDay: !time });
eq("an all-day event that began earlier and runs on is planned for tomorrow", firstOf([], [span("Festival", "2026-12-15", "2026-12-19")], N), { title: "Festival", time: "" });
eq("so is one that ends tomorrow", firstOf([], [span("Festival", "2026-12-15", N)], N), { title: "Festival", time: "" });
eq("one that ended before tomorrow is not", firstOf([], [span("Festival", "2026-12-15", T)], N), null);
eq("a timed event that runs on has no start time tomorrow", firstOf([], [span("Trip", T, "2026-12-18", "09:00", "10:00")], N), { title: "Trip", time: "" });
eq("a timed event that stops at midnight does not reach tomorrow", firstOf([], [span("Late", T, N, "20:00", "00:00")], N), null);
const after = [{ ...task("open", N) }, { ...task("ticked", N, true) }, { ...task("shifted", "2026-12-26") }, { ...task("open", T, false, "p2") }];
eq("only the moves whose task is still open on that day are kept", standing(after, ["open", "ticked", "shifted", "gone"].map((id) => ({ id, pid: "p1", was: T, to: N }))).map((x) => x.id), ["open"]);
if (failed) { print(failed + " failed"); throw new Error("close day tests failed"); }
