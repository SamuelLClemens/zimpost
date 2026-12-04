// Run with: jsc -m scripts/test_todo_toast.js (no Node on this machine). Pure helpers only.
import { pending, message, markShown } from "../site/js/lib/todo-toast.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const T = [{ id: "a", text: "Dentist", due: "2026-12-04" }, { id: "b", text: "Old", due: "2026-12-01" }, { id: "c", text: "Later", due: "2026-12-09" }, { id: "d", text: "Done", due: "2026-12-04", done: true }, { id: "e", text: "None" }];
const now = "2026-12-04";
eq(pending(T, now, {}).map((t) => t.id), ["a", "b"], "due and overdue only");
const shown = markShown(pending(T, now, {}), now, {});
eq(pending(T, now, shown), [], "not repeated same day");
eq(pending(T, "2026-12-05", shown).map((t) => t.id), ["a", "b"], "again next day");
eq(Object.keys(markShown([], "2026-12-05", shown)), [], "old day keys pruned");
eq(message([T[0]]), "Due: Dentist", "one");
eq(message([T[0], T[1]]), "2 tasks due: Dentist and 1 more", "two");
eq(message([]), "", "none");
print(bad ? bad + " FAILED" : "todo toast: all ok");
