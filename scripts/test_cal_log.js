// Runs with: jsc -m scripts/test_cal_log.js. The shared item log (ZP-UI4b): restore, the bin and the permanent
// delete, and that a log written by an earlier release folds exactly as before.
import * as L from "../site/js/lib/cal-log.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const ops = (list) => ({ schema: 1, ops: list.map((o, i) => ({ at: 1000 + i, ...o })) });
const names = (log) => L.fold(log).map((x) => x.text);

const base = ops(["a", "b", "c", "d", "e"].map((t) => ({ op: "add", id: "i-" + t, item: { text: t } })));
eq("fold keeps insertion order", names(base), ["a", "b", "c", "d", "e"]);

// An earlier release's Undo: delete then add again with the same id goes to the END (unchanged behaviour).
const old = ops([...base.ops.map(({ at, ...o }) => o), { op: "del", id: "i-b" }, { op: "add", id: "i-b", item: { text: "b" } }]);
eq("old delete + add still lands at the end", names(old), ["a", "c", "d", "e", "b"]);

const del = L.append(base, { op: "del", id: "i-b" });
eq("deleted item leaves the list", names(del), ["a", "c", "d", "e"]);
eq("deleted item is in the bin", L.binned(del).map((x) => [x.id, x.item.text]), [["i-b", "b"]]);
const back = L.restore(del, ["i-b"]);
eq("restore returns it to its first position", names(back), ["a", "b", "c", "d", "e"]);
eq("bin is empty after restore", L.binned(back), []);
eq("restore of an id not in the bin does nothing", L.restore(base, ["i-b", "nope"]).ops.length, base.ops.length);

const edited = L.append(L.append(base, { op: "edit", id: "i-c", patch: { done: true, text: "c2" } }), { op: "del", id: "i-c" });
eq("bin keeps the edited item whole", L.binned(edited)[0].item, { text: "c2", id: "i-c", done: true });

const two = L.append(L.append(base, { op: "del", id: "i-a" }), { op: "del", id: "i-d" });
two.ops[two.ops.length - 2].at = 5000; two.ops[two.ops.length - 1].at = 6000;
eq("bin lists the newest deleted first", L.binned(two).map((x) => x.id), ["i-d", "i-a"]);

const gone = L.purge(del, ["i-b"]);
eq("purge erases every op of the id", gone.ops.some((o) => o.id === "i-b"), false);
eq("purge keeps the other items", names(gone), ["a", "c", "d", "e"]);
eq("purge empties the bin", L.binned(gone), []);
eq("purge of a live id is not in the bin check", L.purge(base, []).ops.length, base.ops.length);
eq("empty and missing logs", [L.binned(null), L.fold(undefined), L.restore(null, ["x"]).ops], [[], [], []]);
eq("unknown op is ignored", names(L.append(base, { op: "future", id: "i-a" })), ["a", "b", "c", "d", "e"]);

print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error("test_cal_log failed");
