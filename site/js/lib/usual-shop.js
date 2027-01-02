// The usual shop (MP-13 A): worked out from the Shopping log itself, nothing new is stored. An item is "usual"
// when it was ticked on at least 2 different days in the last 90. History is grouped by item text, so Milk that is
// cleared and typed again keeps its history. "Delete for good" erases that one purchase's operations, and so its day.
// Items now waiting on the list are left out. Pure: tested by scripts/test_usual_shop.js.
import { fold, addDays, todayYmd, ymd } from "./cal-log.js";

const DAYS = 90;
const MOST = 30;
const key = (text) => String(text).trim().toLowerCase().replace(/\s+/g, " ");

export function usual(log, today = todayYmd()) {
  const ops = log && Array.isArray(log.ops) ? log.ops.filter((o) => o && typeof o.id === "string") : [];
  const from = addDays(today, 1 - DAYS);
  const textOf = new Map(); // id -> its text at that point
  const bought = new Map(); // key -> { text, days, last }
  for (const o of [...ops].sort((a, b) => a.at - b.at)) {
    if (o.op === "add" && o.item && o.item.text) textOf.set(o.id, String(o.item.text));
    if (o.op !== "edit" || !o.patch || !textOf.has(o.id)) continue;
    if (o.patch.text) textOf.set(o.id, String(o.patch.text));
    if (o.patch.done !== true) continue;
    const day = ymd(new Date(o.at));
    if (day < from || day > today) continue;
    const text = textOf.get(o.id);
    const row = bought.get(key(text)) || { text, days: new Set(), last: 0 };
    row.text = text;
    row.days.add(day);
    row.last = o.at;
    bought.set(key(text), row);
  }
  const waiting = new Set(fold(log).filter((i) => !i.done).map((i) => key(i.text)));
  return [...bought].filter(([k, r]) => r.days.size >= 2 && !waiting.has(k))
    .sort(([, a], [, b]) => b.days.size - a.days.size || b.last - a.last)
    .slice(0, MOST).map(([, r]) => r.text);
}
