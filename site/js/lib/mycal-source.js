// The My days card as a calendar source (slice 14). The calendar card reads day entries through
// ctx.calendar.days, never the piece itself. Read only: changes happen in the My days card.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as dayLog from "./day-log.js";

export const SOURCE = { id: "days", label: "My days", colour: "days", cls: "days", url: "", open: "", local: true };

const card = () => layout.cards().find((c) => c && c.type === "mycal" && !c.removed);
const piece = (c) => pieces.handle(c.pieceId || `p-${c.cid}`, "mycal", "log");

// Shown only while a My days card is on this device.
export function sources() {
  return card() ? [{ ...SOURCE, mode: "show" }] : [];
}

async function readLog() {
  const c = card();
  return c ? piece(c).read() : null;
}

// Day entries between two local dates, as calendar items of source "days".
export async function load(from, to) {
  return dayLog.calendarItems(await readLog(), from, to).map((e) => ({ ...e, id: `days-${e.id}`, source: SOURCE.id }));
}

// Day entries as ICS events, for the calendar card's export.
export async function ics() {
  return dayLog.icsEvents(await readLog());
}

// Calls fn whenever the day log changes, in this tab or another. Returns a function that stops it.
export function onChange(fn) {
  const c = card();
  return c ? pieces.watch(c.pieceId || `p-${c.cid}`, fn) : () => {};
}

export const handle = { sources, load, ics, onChange };
