// Own calendar events live in a `log` piece: an append-only list of operations (PLAN 9.4), so two
// devices can merge later and nothing typed is dropped. Reading folds the operations by id.
//   { schema: 1, ops: [ { op: "add"|"edit"|"del", id, at, item?, patch? } ] }
// Dates are local "YYYY-MM-DD" strings, times "HH:MM".

const pad = (n) => String(n).padStart(2, "0");

export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayYmd = () => ymd(new Date());
export const dateOf = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = dateOf(s); d.setDate(d.getDate() + n); return ymd(d); };
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function emptyLog() {
  return { schema: 1, ops: [] };
}

export function newId() {
  const rnd = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("")
    : Math.random().toString(16).slice(2, 10);
  return `ev-${rnd}`;
}

// Date, then time; entries without a time come last (Mekonging's calCompare).
export function compare(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (!!a.time !== !!b.time) return a.time ? -1 : 1;
  if (a.time !== b.time) return a.time < b.time ? -1 : 1;
  return 0;
}

// Folds the operations, in time order (ties by list order), into the live items.
export function fold(log) {
  const ops = log && Array.isArray(log.ops) ? log.ops : [];
  const order = ops.map((op, i) => ({ op, i })).sort((x, y) => (x.op.at - y.op.at) || (x.i - y.i));
  const byId = new Map();
  for (const { op } of order) {
    if (!op || typeof op.id !== "string") continue;
    if (op.op === "add" && op.item) byId.set(op.id, { ...op.item, id: op.id });
    else if (op.op === "edit" && byId.has(op.id)) byId.set(op.id, { ...byId.get(op.id), ...op.patch, id: op.id });
    else if (op.op === "del") byId.delete(op.id);
  }
  return [...byId.values()].sort(compare);
}

// Returns a new log with one more operation. The old log is never changed.
export function append(log, op) {
  const base = log && Array.isArray(log.ops) ? log : emptyLog();
  return { ...base, schema: 1, ops: [...base.ops, { ...op, at: Date.now() }] };
}
