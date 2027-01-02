// Runs with: jsc -m scripts/test_repeat.js. Repeats (MP-5b): the next day of a rule, one next task for one tick, and an
// un-tick that takes back only a next task nobody has changed.
import "./jsc_shims.js";
import { nextDay, tickLog, ruleFor, undoTick } from "../site/js/lib/repeat.js";
import { emptyLog, append, fold, binned, ymd, dateOf } from "../site/js/lib/cal-log.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const DAY = { every: "day" };
const MON = { every: "week", day: 1 };

// ---------- the next day: the first match after the later of the due day and today
eq("daily", nextDay(DAY, "2027-01-04", "2027-01-04"), "2027-01-05");
eq("a missed repeat goes on from today, no pile-up", nextDay(DAY, "2027-01-01", "2027-01-09"), "2027-01-10");
eq("ticked early goes on from the due day", nextDay(DAY, "2027-01-09", "2027-01-05"), "2027-01-10");
eq("weekly, on its day", nextDay(MON, "2027-01-04", "2027-01-04"), "2027-01-11");
eq("weekly, a task moved to Wednesday still comes back on Monday", nextDay(MON, "2027-01-06", "2027-01-06"), "2027-01-11");
eq("year end", [nextDay(DAY, "2026-12-31", "2026-12-31"), nextDay(MON, "2026-12-28", "2026-12-29")], ["2027-01-01", "2027-01-04"]);
eq("leap day", nextDay(DAY, "2028-02-28", "2028-02-28"), "2028-02-29");
// every day of a year, across both clock changes: exactly the next calendar day, and the same weekday a week on
let bad = 0;
for (let i = 0; i < 365; i += 1) {
  const d = ymd(new Date(2027, 0, 1 + i));
  if (nextDay(DAY, d, d) !== ymd(new Date(2027, 0, 2 + i))) bad++;
  if (nextDay({ every: "week", day: dateOf(d).getDay() }, d, d) !== ymd(new Date(2027, 0, 8 + i))) bad++;
}
eq("no day is skipped or doubled by a clock change", bad, 0);
eq("an unknown or broken rule makes nothing", [nextDay({ every: "month" }, "2027-01-04", "2027-01-04"), nextDay({ every: "week", day: 9 }, "2027-01-04", "2027-01-04"), nextDay(null, "2027-01-04", "2027-01-04")], ["", "", ""]);
eq("every week takes the weekday of the first day", ruleFor({ every: "week" }, "2027-01-06"), { every: "week", day: 3 });
eq("a named weekday stays", ruleFor(MON, "2027-01-06"), MON);
eq("every day has no weekday", ruleFor(DAY, "2027-01-06"), DAY);

// ---------- ticking
const TODAY = "2027-01-04";
const task = (extra = {}) => ({ text: "Bins", due: TODAY, time: "08:00", done: false, repeat: MON, promise: { who: "Sam" }, ...extra });
const start = (item = task()) => append(emptyLog(), { op: "add", id: "ev-1", item });
const open = (l) => fold(l).filter((x) => !x.done).map((x) => `${x.id} ${x.due}`);
const NEXT = "ev-1-r20270111";

const ticked = tickLog(start(), "ev-1", true, TODAY);
const next = fold(ticked).find((x) => x.id === NEXT);
eq("the tick keeps the old one as done and adds the next", [fold(ticked).find((x) => x.id === "ev-1").done, open(ticked)], [true, [`${NEXT} 2027-01-11`]]);
eq("the next one carries every field", next, { ...task({ due: "2027-01-11" }), id: NEXT });
eq("a double tick makes one", tickLog(ticked, "ev-1", true, TODAY).ops.length, ticked.ops.length);
eq("a late double tick makes one", open(tickLog(ticked, "ev-1", true, "2027-01-20")), [`${NEXT} 2027-01-11`]);
const a = tickLog(start(), "ev-1", true, TODAY);
const b = tickLog(start(), "ev-1", true, TODAY);
eq("two copies make the same id", fold({ schema: 1, ops: [...a.ops, ...b.ops] }).length, 2);
const third = tickLog(ticked, NEXT, true, "2027-01-11");
eq("the series keeps one id stem", open(third), ["ev-1-r20270118 2027-01-18"]);

const back = tickLog(ticked, "ev-1", false, TODAY);
eq("un-tick takes the unchanged next one back, into the bin", [open(back), binned(back).map((x) => x.id)], [[`ev-1 ${TODAY}`], [NEXT]]);
eq("and a new tick brings it back once", open(tickLog(back, "ev-1", true, TODAY)), [`${NEXT} 2027-01-11`]);
const edited = append(ticked, { op: "edit", id: NEXT, patch: { text: "Bins and glass" } });
const kept = tickLog(edited, "ev-1", false, TODAY);
eq("un-tick leaves a changed next one", open(kept), [`ev-1 ${TODAY}`, `${NEXT} 2027-01-11`]);
eq("and a new tick adds no second one", open(tickLog(kept, "ev-1", true, "2027-01-12")), [`${NEXT} 2027-01-11`]);
eq("un-tick of an older one leaves a done next one", fold(tickLog(third, "ev-1", false, "2027-01-12")).find((x) => x.id === NEXT).done, true);
eq("a later day gives the next match from then", open(tickLog(back, "ev-1", true, "2027-01-13")), ["ev-1-r20270118 2027-01-18"]);

const dropped = append(ticked, { op: "del", id: NEXT });
eq("a live id is never added again, a binned one comes back", open(tickLog(tickLog(dropped, "ev-1", false, TODAY), "ev-1", true, TODAY)), [`${NEXT} 2027-01-11`]);
eq("a plain task just ticks", fold(tickLog(start({ text: "x", due: "", done: false }), "ev-1", true, TODAY)).map((x) => x.done), [true]);
eq("a repeat with no day goes on from today", open(tickLog(start(task({ due: "", repeat: DAY })), "ev-1", true, TODAY)), ["ev-1-r20270105 2027-01-05"]);
const plain = start();
eq("the old log is never changed", [tickLog(plain, "ev-1", true, TODAY) !== plain, plain.ops.length], [true, 1]);
eq("an unknown id changes nothing", tickLog(plain, "ev-9", true, TODAY).ops.length, 1);

// ---------- a task moved earlier, then ticked, goes on: never its own id again
const moved = (due, on) => open(tickLog(append(ticked, { op: "edit", id: NEXT, patch: { due } }), NEXT, true, on));
eq("weekly, moved earlier (Now, Later, Tomorrow or by hand)", moved("2027-01-07", "2027-01-07"), ["ev-1-r20270118 2027-01-18"]);
eq("moved to today, long before its day", moved("2027-01-05", "2027-01-05"), ["ev-1-r20270118 2027-01-18"]);
const dailyNext = tickLog(start(task({ repeat: DAY })), "ev-1", true, TODAY);
eq("daily, moved earlier", open(tickLog(append(dailyNext, { op: "edit", id: "ev-1-r20270105", patch: { due: TODAY } }), "ev-1-r20270105", true, TODAY)), ["ev-1-r20270106 2027-01-06"]);
const gone = append(third, { op: "del", id: "ev-1-r20270118" });
eq("a done later one is passed over", open(tickLog(tickLog(gone, "ev-1", false, TODAY), "ev-1", true, TODAY)), ["ev-1-r20270118 2027-01-18"]);

// ---------- Undo of a swipe tick
const made = ticked.ops.slice(start().ops.length);
eq("undo of an untouched tick leaves no trace", undoTick(ticked, "ev-1", made).ops.length, 1);
for (const [label, op] of [["moved", { op: "edit", id: NEXT, patch: { due: "2027-01-07" } }], ["ticked", { op: "edit", id: NEXT, patch: { done: true } }]]) {
  const later = undoTick(append(ticked, op), "ev-1", made);
  eq(`undo keeps a next task that was ${label}`, [fold(later).find((x) => x.id === "ev-1").done, fold(later).some((x) => x.id === NEXT)], [false, true]);
}
const thrown = undoTick(append(ticked, { op: "del", id: NEXT }), "ev-1", made);
eq("undo keeps a deleted next task in the bin", [binned(thrown).map((x) => x.id), fold(thrown).map((x) => x.done)], [[NEXT], [false]]);

if (failed) { print(`${failed} failed`); throw new Error("repeat tests failed"); }
print("all passed");
