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

// One pass over the operations, in time order (ties by list order). Returns the live items, the bin
// (deleted items, newest first) and each id's first position. An item keeps its first position when it is
// deleted and restored, so Undo puts it back where it was. A "restore" of an id that is not deleted does nothing.
function run(log) {
  const ops = log && Array.isArray(log.ops) ? log.ops : [];
  const order = ops.map((op, i) => ({ op, i })).sort((x, y) => (x.op.at - y.op.at) || (x.i - y.i));
  const byId = new Map();
  const dead = new Map();
  const seq = new Map();
  let n = 0;
  for (const { op } of order) {
    if (!op || typeof op.id !== "string") continue;
    if (op.op === "add" && op.item) {
      if (!byId.has(op.id)) seq.set(op.id, n++);
      byId.set(op.id, { ...op.item, id: op.id });
      dead.delete(op.id);
    } else if (op.op === "edit" && byId.has(op.id)) byId.set(op.id, { ...byId.get(op.id), ...op.patch, id: op.id });
    else if (op.op === "del") {
      if (byId.has(op.id)) dead.set(op.id, { item: byId.get(op.id), at: Number(op.at) || 0 });
      byId.delete(op.id);
    } else if (op.op === "restore" && dead.has(op.id)) {
      byId.set(op.id, dead.get(op.id).item);
      dead.delete(op.id);
    }
  }
  return { byId, dead, seq };
}

// Folds the operations into the live items: first position, then date and time (stable).
export function fold(log) {
  const { byId, seq } = run(log);
  return [...byId.values()].sort((a, b) => (seq.get(a.id) - seq.get(b.id))).sort(compare);
}

// The bin: items whose last operation is a delete, newest deleted first, as { id, item, at }.
export function binned(log) {
  const { dead } = run(log);
  return [...dead.entries()].map(([id, d]) => ({ id, item: d.item, at: d.at })).sort((x, y) => y.at - x.at);
}

// Puts deleted items back (ids that are not in the bin are skipped). Returns a new log.
export function restore(log, ids) {
  const { dead } = run(log);
  return ids.filter((id) => dead.has(id)).reduce((acc, id) => append(acc, { op: "restore", id }), log && Array.isArray(log.ops) ? log : emptyLog());
}

// Erases every operation of these ids, for good (the only place a removed item leaves the stored log).
export function purge(log, ids) {
  const gone = new Set(ids);
  const base = log && Array.isArray(log.ops) ? log : emptyLog();
  return { ...base, schema: 1, ops: base.ops.filter((o) => !(o && gone.has(o.id))) };
}

// Returns a new log with one more operation. The old log is never changed.
export function append(log, op) {
  const base = log && Array.isArray(log.ops) ? log : emptyLog();
  return { ...base, schema: 1, ops: [...base.ops, { ...op, at: Date.now() }] };
}
