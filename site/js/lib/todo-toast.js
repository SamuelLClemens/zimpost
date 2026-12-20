// In-app reminder toast for the to-do card (slice 6 gap). No server, no system notification: a small
// banner at the bottom of the page. Each task is announced once per day per device (`toasted` map in
// ctx.device, keyed by task id and the due date), so a reload does not repeat it.

// Open tasks due today or overdue that were not announced for their current due date.
export function pending(items, now, shown) {
  return items.filter((t) => !t.done && t.due && t.due <= now && !(shown && shown[`${t.id}@${t.due}@${now}`]));
}

export function message(tasks) {
  if (!tasks.length) return "";
  const first = tasks[0].text;
  return tasks.length === 1 ? `Due: ${first}` : `${tasks.length} tasks due: ${first} and ${tasks.length - 1} more`;
}

import { claim, free } from "./bar-slot.js";

let el = null;

export function show(text, onDismiss) {
  hide();
  el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  const p = document.createElement("span");
  p.textContent = text;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn-quiet";
  b.textContent = "Dismiss";
  b.addEventListener("click", () => { hide(); if (onDismiss) onDismiss(); });
  el.append(p, b);
  document.body.appendChild(el);
  claim("due", el);
}

export function hide() {
  if (el) free("due", el);
  if (el && el.parentNode) el.parentNode.removeChild(el);
  el = null;
}

// Marks tasks as announced for today; prunes keys of other days so the map stays small.
export function markShown(tasks, now, shown) {
  const next = {};
  for (const k of Object.keys(shown || {})) if (k.endsWith(`@${now}`)) next[k] = true;
  for (const t of tasks) next[`${t.id}@${t.due}@${now}`] = true;
  return next;
}
