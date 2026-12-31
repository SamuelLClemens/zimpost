// Evening close (CLOSE-1), the sums: which plans are unfinished, the move to tomorrow, its Undo, and tomorrow's first
// plan. Pure: no page, no storage, no clock (days are "YYYY-MM-DD"). A move is one more "edit" operation on the same
// task, so nothing is ever added, copied or erased. Calendar events are never moved or written.
import { fold, append } from "./cal-log.js";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^\d{2}:\d{2}$/;
const key = (x) => `${x.pid} ${x.id}`;

// The open tasks that were meant for `today` or an earlier day, as { id, pid, was }. A task with no day stays.
export function unfinished(tasks, today) {
  return (Array.isArray(tasks) ? tasks : [])
    .filter((x) => x && !x.done && x.text && DAY.test(x.due || "") && x.due <= today)
    .map((x) => ({ id: x.id, pid: x.pid, was: x.due }));
}

// The moves of an evening closed more than once: the newest move of a task stands for it.
export function merge(old, fresh) {
  const again = new Set(fresh.map(key));
  return [...old.filter((x) => !again.has(key(x))), ...fresh];
}

// The earlier moves that still hold: the task is open and stands on the day the close gave it. One that was done or
// given another day since is no longer counted as moved.
export function standing(tasks, items) {
  const open = new Set((Array.isArray(tasks) ? tasks : []).filter((x) => x && !x.done).map((x) => `${key(x)} ${x.due}`));
  return items.filter((x) => open.has(`${key(x)} ${x.to}`));
}

// A new log with each listed task on `to`; one that is done, gone or on another day by now is left as it is.
export function moveLog(log, items, to) {
  const live = new Map(fold(log).map((x) => [x.id, x]));
  return items.reduce((acc, x) => {
    const task = live.get(x.id);
    return task && !task.done && task.due === x.was ? append(acc, { op: "edit", id: x.id, patch: { due: to } }) : acc;
  }, log);
}

// Undo: each task that still stands where the close put it gets its day back. `kept` counts the ones the person has
// given another day since; those are left alone.
export function undoLog(log, items) {
  const live = new Map(fold(log).map((x) => [x.id, x]));
  let kept = 0;
  const next = items.reduce((acc, x) => {
    const task = live.get(x.id);
    if (!task) return acc;
    if (task.due === x.to) return append(acc, { op: "edit", id: x.id, patch: { due: x.was } });
    if (task.due !== x.was) kept += 1;
    return acc;
  }, log);
  return { log: next, kept };
}

// An event that began before `day` and still runs on it; one that stops at midnight does not reach it.
const runsOn = (e, day) => e.date < day && e.endDate >= day && !(e.endDate === day && !e.allDay && e.end === "00:00");

// The first plan of `day`: the earliest with a time, else an all-day or running event, else a task. { title, time }
// or null.
export function firstOf(tasks, events, day) {
  const all = [];
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || !e.title || !(e.date === day || runsOn(e, day))) continue;
    all.push({ title: e.title, time: e.date === day && !e.allDay && HM.test(e.time || "") ? e.time : "", rank: 0 });
  }
  for (const x of Array.isArray(tasks) ? tasks : []) if (x && !x.done && x.text && x.due === day) all.push({ title: x.text, time: HM.test(x.time || "") ? x.time : "", rank: 1 });
  const order = (x) => `${x.time || "99:99"} ${x.rank} ${x.title}`;
  all.sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0));
  return all.length ? { title: all[0].title, time: all[0].time } : null;
}
