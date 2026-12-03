// Pieces (PLAN 9.2): the unit of a widget's data, later the unit of sync and sharing.
// Stored on this device in IndexedDB. Every record carries pid, sid and level from the start,
// fixed to personal values until slice 16. When IndexedDB is unavailable (some private modes),
// pieces live in memory for this visit and the app keeps working.
const DB = "zimpost";
const STORE = "pieces";
const memory = new Map();
let dbPromise = null;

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
