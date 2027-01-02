// Runs with: jsc -m scripts/test_usual_shop.js. MP-13 A (the usual shop, worked out from the Shopping log) and the
// pure parts of MP-13 B (what a swipe means, and that its Undo takes back exactly what was written).
import * as L from "../site/js/lib/cal-log.js";
import { usual } from "../site/js/lib/usual-shop.js";
import "./jsc_shims.js";

globalThis.BroadcastChannel = undefined; // an open channel would keep Node waiting at the end
const { addMany } = await import("../site/js/lib/shopping-add.js");
const { decide, takeBack } = await import("../site/js/lib/row-swipe.js");

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}

const TODAY = "2026-03-31";
const at = (day) => new Date(`${day}T12:00:00`).getTime();
let n = 0;
// One purchase: added and ticked on the day.
const buy = (text, day, id = `i${++n}`) => [{ op: "add", id, at: at(day) - 1000, item: { text } }, { op: "edit", id, at: at(day), patch: { done: true } }];
const del = (id) => ({ op: "del", id, at: at("2026-03-30") });
const logOf = (...parts) => ({ schema: 1, ops: parts.flat() });

eq("no history, nothing usual", usual(null, TODAY), []);
eq("one day is not usual", usual(logOf(buy("Milk", "2026-03-01")), TODAY), []);
eq("two ticks on one day are one day", usual(logOf(buy("Milk", "2026-03-01"), buy("Milk", "2026-03-01")), TODAY), []);
const a = buy("Milk", "2026-03-01", "m1"), b = buy("milk ", "2026-03-08", "m2");
eq("cleared and typed again keeps its history, latest wording", usual(logOf(a, del("m1"), b, del("m2")), TODAY), ["milk "]);
eq("delete for good removes that purchase only", usual(L.purge(logOf(a, b, buy("Milk", "2026-03-15"), del("m1"), del("m2")), ["m1"]), TODAY).length, 1);
eq("with fewer than 2 purchase days left it leaves", usual(L.purge(logOf(a, b, del("m1"), del("m2")), ["m1"]), TODAY), []);
const waiting = { op: "add", id: "w", at: at("2026-03-30"), item: { text: "MILK" } };
eq("an item now on the list is left out", usual(logOf(a, b, del("m1"), del("m2"), waiting), TODAY), []);
eq("a ticked item still on the list is offered", usual(logOf(a, b), TODAY), ["milk "]);
eq("day 90 counts", usual(logOf(buy("Tea", "2026-01-01"), buy("Tea", "2026-03-31")), TODAY), ["Tea"]);
eq("day 91 does not", usual(logOf(buy("Tea", "2025-12-31"), buy("Tea", "2026-03-31")), TODAY), []);
eq("a tick dated after today does not count", usual(logOf(buy("Tea", "2026-04-02"), buy("Tea", "2026-03-31")), TODAY), []);
eq("most frequent first, then the latest", usual(logOf(
  buy("Bread", "2026-03-01"), buy("Bread", "2026-03-02"),
  buy("Eggs", "2026-03-01"), buy("Eggs", "2026-03-02"), buy("Eggs", "2026-03-03"),
  buy("Rice", "2026-03-01"), buy("Rice", "2026-03-05")), TODAY), ["Eggs", "Rice", "Bread"]);
const many = [];
for (let i = 0; i < 35; i++) many.push(...buy(`Item ${i}`, "2026-03-01"), ...buy(`Item ${i}`, "2026-03-02"));
eq("at most 30", usual(logOf(many), TODAY).length, 30);

// Add all, then Undo: the exact list and the exact history.
const before = logOf(a, b, buy("Eggs", "2026-03-01", "e1"), buy("Eggs", "2026-03-02", "e2"), del("m1"), del("m2"), del("e1"));
const texts = usual(before, TODAY);
const after = addMany(before, texts);
const made = after.ops.slice(before.ops.length);
eq("each usual item is on the list once", L.fold(after).filter((i) => !i.done).map((i) => i.text).sort(), ["Eggs", "milk "]);
eq("a ticked one comes back, no second row", L.fold(after).length, 2);
eq("adding again adds nothing", addMany(after, texts).ops.length, after.ops.length);
eq("Undo restores the exact log", takeBack(after, made), before);

eq("a short swipe does nothing", [decide(79, 200), decide(-79, 200), decide(100, 343)], ["", "", ""]);
eq("one way Done, the other Delete", [decide(130, 343), decide(-130, 343)], ["done", "del"]);
eq("mirrored right to left", [decide(130, 343, true), decide(-130, 343, true)], ["del", "done"]);

print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error("test_usual_shop failed");
