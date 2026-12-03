// Pieces (PLAN 9.2): the unit of a widget's data, later the unit of sync and sharing.
// Stored on this device in IndexedDB. Every record carries pid, sid and level from the start,
// fixed to personal values until slice 16. When IndexedDB is unavailable (some private modes),
// pieces live in memory for this visit and the app keeps working.
// Other open tabs hear about every change on a BroadcastChannel, so a list edited in one tab
// shows in the other without a reload.
const DB = "zimpost";
const STORE = "pieces";
const memory = new Map();
const listeners = new Set();
let dbPromise = null;

const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("zimpost-pieces") : null;
if (channel) {
  channel.onmessage = (event) => {
    const pid = event.data && event.data.pid;
    for (const l of [...listeners]) if (l.pid === pid) l.fn();
  };
}

function announce(pid) {
  for (const l of [...listeners]) if (l.local && l.pid === pid) l.fn();
  try {
    if (channel) channel.postMessage({ pid });
  } catch (err) {
    // Other tabs pick the change up on their next render.
  }
}

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "pid" });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

function tx(db, mode, run) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = run(t.objectStore(STORE));
    t.oncomplete = () => resolve(result.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

async function getRecord(pid) {
  const db = await openDb();
  if (!db) return memory.get(pid) || null;
  try {
    return (await tx(db, "readonly", (s) => s.get(pid))) || null;
  } catch (err) {
    return memory.get(pid) || null;
  }
}

async function putRecord(record) {
  memory.set(record.pid, record);
  const db = await openDb();
  if (!db) return;
  try {
    await tx(db, "readwrite", (s) => s.put(record));
  } catch (err) {
    // Kept in memory for this visit.
  }
}

function newRecord(pid, type, kind) {
  return {
    pid, type, sid: "me", owner: "me", schema: 1, rev: 0, level: "private",
    grants: [], kind, updated: Date.now(), data: null,
  };
}

function bump(rec, fn) {
  return { ...rec, data: fn(rec.data), rev: rec.rev + 1, updated: Date.now() };
}

// Read, change and write in ONE IndexedDB transaction, so two tabs changing the same piece at once
// both keep their change (IndexedDB runs readwrite transactions on one store one after another).
// `fn` gets the current data and returns the new data; it must not await anything.
async function updateRecord(pid, type, kind, fn) {
  const db = await openDb();
  const inMemory = () => {
    const next = bump(memory.get(pid) || newRecord(pid, type, kind), fn);
    memory.set(pid, next);
    return next.data;
  };
  if (!db) return inMemory();
  try {
    const next = await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, "readwrite");
      const s = t.objectStore(STORE);
      let out = null;
      const req = s.get(pid);
      req.onsuccess = () => {
        try {
          out = bump(req.result || newRecord(pid, type, kind), fn);
          s.put(out);
        } catch (err) {
          t.abort();
        }
      };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
    memory.set(pid, next);
    return next.data;
  } catch (err) {
    return inMemory();
  }
}

// The handle a widget gets as ctx.piece. It never sees other pieces.
export function handle(pid, type, kind) {
  return {
    async read() {
      const rec = await getRecord(pid);
      return rec ? rec.data : null;
    },
    async write(value) {
      const rec = (await getRecord(pid)) || newRecord(pid, type, kind);
      rec.data = value;
      rec.rev += 1;
      rec.updated = Date.now();
      await putRecord(rec);
      announce(pid);
    },
    // Atomic change; returns the data as saved. Use it for anything two tabs may change at once.
    async update(fn) {
      const data = await updateRecord(pid, type, kind, fn);
      announce(pid);
      return data;
    },
    // Calls fn when another tab changed this piece. Returns a function that stops listening.
    onChange(fn) {
      const l = { pid, fn };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    // Creates the empty record once. "add" fails when it already exists, so a write is never undone.
    async ensure() {
      if (await getRecord(pid)) return;
      const rec = newRecord(pid, type, kind);
      if (!memory.has(pid)) memory.set(pid, rec);
      const db = await openDb();
      if (!db) return;
      try {
        await tx(db, "readwrite", (s) => s.add(rec));
      } catch (err) {
        // Already there: another render created it first.
      }
    },
  };
}

// For the core only: calls fn when a piece changes in this tab or another (onChange hears other
// tabs only). The calendar uses it to follow the My days card. Returns a function that stops it.
export function watch(pid, fn) {
  const l = { pid, fn, local: true };
  listeners.add(l);
  return () => listeners.delete(l);
}

// For tests and the export feature later: every piece on this device.
export async function all() {
  const db = await openDb();
  if (!db) return [...memory.values()];
  try {
    return await tx(db, "readonly", (s) => s.getAll());
  } catch (err) {
    return [...memory.values()];
  }
}
