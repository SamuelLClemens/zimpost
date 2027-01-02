// Repeats (MP-5b). A task may carry `repeat`: { every: "day" } or { every: "week", day: 0..6 } (Sunday is 0). Every
// tick goes through tickLog: ticking a repeating task adds the next one, so only one is ever open. A missed one stays
// one open task. Pure apart from cal-log's operation times: tested by scripts/test_repeat.js.
import { fold, append, binned, restore, emptyLog, ymd, dateOf, addDays, todayYmd } from "./cal-log.js";

const NEXT = /-r(\d{8})$/;
const series = (id) => id.replace(NEXT, "");
const stamp = (id) => (NEXT.exec(id) || ["", ""])[1]; // "" for the first of a series

// The rule to store for a task due on `day`: "every week" takes that day's weekday.
export function ruleFor(rule, day) {
  return rule.every === "week" && rule.day === undefined ? { every: "week", day: dateOf(day).getDay() } : rule;
}

// The first match of the rule after the later of the due day and today, or "" for a rule this version does not know.
export function nextDay(rule, due, today) {
  const after = dateOf(due > today ? due : today);
  if (rule && rule.every === "day") return addDays(ymd(after), 1);
  if (rule && rule.every === "week" && Number.isInteger(rule.day) && rule.day >= 0 && rule.day <= 6) return addDays(ymd(after), ((rule.day - after.getDay() + 6) % 7) + 1);
  return "";
}

// A new log with task `id` ticked or un-ticked. The next one's id comes from the series and its day, so a double tick
// or two tabs make one. An un-tick takes the next one back (to the bin) only if nobody has edited it.
export function tickLog(log, id, done, today = todayYmd()) {
  const base = log || emptyLog();
  const items = fold(base);
  const task = items.find((x) => x.id === id);
  if (!task || Boolean(task.done) === done) return base;
  const out = append(base, { op: "edit", id, patch: { done } });
  if (!task.repeat) return out;
  const later = items.filter((x) => series(x.id) === series(id) && stamp(x.id) > stamp(id)).sort((a, b) => stamp(a.id).localeCompare(stamp(b.id)));
  if (!done) {
    const next = later[0];
    const changed = next && (next.done || base.ops.some((o) => o.id === next.id && o.op === "edit"));
    return next && !changed ? append(out, { op: "del", id: next.id }) : out;
  }
  if (later.some((x) => !x.done)) return out;
  // Always after this one's own day in the series (it may have been moved earlier), and past any day already done.
  const own = stamp(id).replace(/(\d{4})(\d\d)(\d\d)/, "$1-$2-$3");
  const taken = new Set([...items, ...binned(out).filter((x) => x.item.done)].map((x) => x.id));
  let due = nextDay(task.repeat, own > (task.due || "") ? own : task.due || "", today);
  let nextId = "";
  while (due) {
    nextId = `${series(id)}-r${due.replace(/-/g, "")}`;
    if (!taken.has(nextId)) break;
    due = nextDay(task.repeat, due, today);
  }
  if (!due) return out;
  if (binned(out).some((x) => x.id === nextId)) return restore(out, [nextId]);
  const { id: _, ...item } = task;
  return append(out, { op: "add", id: nextId, item: { ...item, due, done: false } });
}

// Undo of a swipe tick that wrote the operations in `made`. They are taken out without a trace, but not when the next
// task they added has been moved, ticked or deleted since: then the task is only un-ticked and the next one stays.
export function undoTick(log, id, made) {
  const added = new Set(made.filter((o) => o.op === "add" || o.op === "restore").map((o) => o.id));
  const gone = new Set(made.map((o) => JSON.stringify(o)));
  if (log.ops.some((o) => added.has(o.id) && !gone.has(JSON.stringify(o)))) return tickLog(log, id, false);
  return { ...log, ops: log.ops.filter((o) => !gone.has(JSON.stringify(o))) };
}
