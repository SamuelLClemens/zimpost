// The To-do card as a calendar source (slice C1). Read only: tasks with a due date appear on their
// day in the calendar (at their time when they have one, ZP-QUICKADD-2; else as all-day items), and the glance line counts the ones due today. Changes
// happen in the To-do card. The calendar reads tasks through ctx.calendar.tasks, never the piece.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";

export const SOURCE = { id: "tasks", label: "Tasks", colour: "sun", cls: "sun", url: "", open: "", local: true };

const card = () => layout.cards().find((c) => c && c.type === "todo" && !c.removed);
const piece = (c) => pieces.handle(c.pieceId || `p-${c.cid}`, "todo", "log");

// Shown only while a To-do card is on this device.
export function sources() {
  return card() ? [{ ...SOURCE, mode: "show" }] : [];
}

// Open tasks due between two local dates, as calendar items of source "tasks".
export async function load(from, to) {
  const c = card();
  if (!c) return [];
  const data = await piece(c).read();
  return log.fold(data && Array.isArray(data.ops) ? data : log.emptyLog())
    .filter((t) => !t.done && t.due && t.due >= from && t.due <= to)
    .map((t) => {
      const time = typeof t.time === "string" && /^\d{2}:\d{2}$/.test(t.time) ? t.time : "";
      return { id: `task-${t.id}`, date: t.due, allDay: !time, time, end: "", place: "", note: "", title: `Task: ${t.text}`, source: SOURCE.id };
    });
}

export async function ics() {
  return [];
}

export function onChange(fn) {
  const c = card();
  return c ? pieces.watch(c.pieceId || `p-${c.cid}`, fn) : () => {};
}

export const handle = { sources, load, ics, onChange };
