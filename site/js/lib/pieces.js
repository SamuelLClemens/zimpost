// Pieces (PLAN 9.2): the unit of a widget's data, later the unit of sync and sharing.
// Stored on this device in IndexedDB. Every record carries pid, sid and level from the start,
// fixed to personal values until slice 16. When IndexedDB is unavailable (some private modes),
// pieces live in memory for this visit and the app keeps working.
// Other open tabs hear about every change on a BroadcastChannel, so a list edited in one tab
// shows in the other without a reload.
import { markFailed, markOk, reasonOf, hold } from "./save-state.js";
import { requestPersistence } from "./persist-request.js";
const DB = "zimpost";
const STORE = "pieces";
const memory = new Map();
const listeners = new Set();
// Pieces whose newest copy is only in `memory` because a write did not reach IndexedDB.
const unsaved = new Set();
let dbPromise = null;
// Why the newest write failed, for the "Not saved" bar ("storage full" only for a real quota error).
let lastReason = "storage blocked";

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
        req.onsuccess = () => {
          const db = req.result;
          // Another tab upgrading the store, or the browser closing it: let go of this handle so
          // the next read or write opens a fresh one instead of failing for the rest of the visit.
          db.onversionchange = () => { db.close(); dbPromise = null; };
          db.onclose = () => { dbPromise = null; };
          resolve(db);
        };
        req.onerror = () => resolve(null);
        // Blocked is not final. Work in memory for now and try to open again on the next call.
        req.onblocked = () => { dbPromise = null; resolve(null); };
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

// A transaction on a handle the browser has closed throws at once: reopen and try one more time.
async function withDb(work) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const db = await openDb();
    if (!db) { lastReason = "storage blocked"; return { ok: false }; }
    try {
      return { ok: true, value: await work(db) };
    } catch (err) {
      lastReason = reasonOf(err);
      if (!err || err.name !== "InvalidStateError") return { ok: false };
      dbPromise = null;
    }
  }
  return { ok: false };
}

// MP-7: after a restore that is left half done, nothing is written until the next start has put it right: a change
// stays in memory and shows as "Not saved".
let frozen = false;
export function freeze() { frozen = true; }

// Writes that only reached memory go to IndexedDB as soon as it answers again.
async function flushUnsaved(db) {
  if (frozen) return;
  for (const pid of [...unsaved]) {
    const rec = memory.get(pid);
    try {
      if (rec) await tx(db, "readwrite", (s) => s.put(rec));
      unsaved.delete(pid);
    } catch (err) {
      return;
    }
  }
}

// Shows the "Not saved" bar while any piece is only in memory, and retries the flush by itself.
function syncState() {
  if (!unsaved.size) { markOk("pieces"); return; }
  markFailed("pieces", async () => {
    await withDb((db) => flushUnsaved(db));
    return unsaved.size === 0;
  }, lastReason);
}

async function getRecord(pid) {
  // A newer copy that could not be written wins over the older one on disk.
  if (unsaved.has(pid)) return memory.get(pid) || null;
  const r = await withDb((db) => tx(db, "readonly", (s) => s.get(pid)));
  if (!r.ok) return memory.get(pid) || null;
  if (r.value) memory.set(pid, r.value);
  return r.value || null;
}

async function putRecord(record) {
  requestPersistence();
  memory.set(record.pid, record);
  if (frozen) { unsaved.add(record.pid); syncState(); return; }
  const r = await withDb(async (db) => {
    await tx(db, "readwrite", (s) => s.put(record));
    unsaved.delete(record.pid);
    if (unsaved.size) await flushUnsaved(db);
  });
  // Kept in memory for this visit, and written on the next save that works.
  if (!r.ok) unsaved.add(record.pid);
  syncState();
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
  requestPersistence();
  const inMemory = () => {
    const next = bump(memory.get(pid) || newRecord(pid, type, kind), fn);
    memory.set(pid, next);
    unsaved.add(pid);
    return next.data;
  };
  if (frozen) await getRecord(pid);   // the change starts from what is saved, not from an empty piece
  if (frozen || unsaved.has(pid)) {
    const data = inMemory();
    await withDb((db) => flushUnsaved(db));
    syncState();
    return data;
  }
  const r = await withDb(async (db) => {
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
    return next;
  });
  const out = r.ok ? r.value.data : inMemory();
  syncState();
  return out;
}

// MP-7: the first change of a day waits for the safety copy, 2 seconds at most. A page that is being left
// does not wait: what was typed goes to disk first.
let gate = null;
let gateDay = "";
function firstWrite() {
  if (typeof document === "undefined" || document.visibilityState === "hidden") return null;
  const day = new Date().toDateString();
  if (day !== gateDay) {
    gateDay = day;
    gate = new Promise((done) => {
      const events = typeof addEventListener === "function" && typeof document.addEventListener === "function";
      const left = (e) => { if (e.type === "pagehide" || document.visibilityState === "hidden") end(); };
      const end = () => {
        clearTimeout(timer);
        if (events) { document.removeEventListener("visibilitychange", left); removeEventListener("pagehide", left); }
        gate = null;
        done();
      };
      const timer = setTimeout(end, 2000);
      if (events) { document.addEventListener("visibilitychange", left); addEventListener("pagehide", left); }
      import("./safety-copy.js").then((m) => m.ensureDaily()).then(end, end);
    });
  }
  return gate;
}

// The handle a widget gets as ctx.piece. It never sees other pieces.
export function handle(pid, type, kind) {
  return {
    async read() {
      const rec = await getRecord(pid);
      return rec ? rec.data : null;
    },
    async write(value) {
      const wait = firstWrite();
      // Counts as unsaved while it waits, so an update does not reload the page under it.
      const done = wait ? hold() : null;
      try {
        if (wait) await wait;
        const rec = (await getRecord(pid)) || newRecord(pid, type, kind);
        rec.data = value;
        rec.rev += 1;
        rec.updated = Date.now();
        await putRecord(rec);
        announce(pid);
      } finally {
        if (done) done();
      }
    },
    // Atomic change; returns the data as saved. Use it for anything two tabs may change at once.
    async update(fn) {
      const wait = firstWrite();
      const done = wait ? hold() : null;
      try {
        if (wait) await wait;
        const data = await updateRecord(pid, type, kind, fn);
        announce(pid);
        return data;
      } finally {
        if (done) done();
      }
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
      if (frozen) return;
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

// True while the newest change of a piece reached memory only (the write to the device failed). Today uses it to
// say a tick was not saved. For the core only.
export const isUnsaved = (pid) => unsaved.has(pid);

// For the core only: tells the cards showing this piece that the core changed it in THIS tab on another
// card's behalf (the Shopping list card after Meals adds ingredients), so they redraw at once.
export function notify(pid) {
  for (const l of [...listeners]) if (l.pid === pid && !l.local) l.fn();
}

// For the core only: calls fn when a piece changes in this tab or another (onChange hears other
// tabs only). The calendar uses it to follow the My days card. Returns a function that stops it.
export function watch(pid, fn) {
  const l = { pid, fn, local: true };
  listeners.add(l);
  return () => listeners.delete(l);
}

// Backup support (ZP-B1). Both functions touch only the "pieces" store of this module, nothing else.
// Every piece record on this device: the copy on disk, with a newer in-memory copy (a write that did
// not reach disk yet) winning over it. Returns a new array of plain records; a Blob (a voice recording)
// is passed on as it is. `strict` throws when the disk cannot be read instead of answering from memory.
export async function allRecords({ strict = false } = {}) {
  const r = await withDb((db) => new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  }));
  if (strict && !r.ok) throw new Error("pieces cannot be read");
  const byPid = new Map();
  for (const rec of r.ok ? r.value : []) if (rec && typeof rec.pid === "string") byPid.set(rec.pid, rec);
  for (const pid of unsaved) if (memory.has(pid)) byPid.set(pid, memory.get(pid));
  if (!r.ok) for (const [pid, rec] of memory) byPid.set(pid, rec);
  return [...byPid.values()].map(copy);
}

// A JSON copy, except that a Blob stays a Blob (JSON would turn it into {}).
function copy(rec) {
  const blobs = [];
  const json = JSON.stringify(rec, (k, v) => (typeof Blob === "function" && v instanceof Blob ? { $kept: blobs.push(v) - 1 } : v));
  return JSON.parse(json, (k, v) => (v && typeof v.$kept === "number" && blobs[v.$kept] ? blobs[v.$kept] : v));
}

// Replaces every piece with `records` in ONE transaction: it completes whole or not at all, so the
// old pieces stay when anything fails. Returns true only when the new pieces are on disk. With `expected` (the
// records the caller read before), it compares pid, rev and updated of every record inside that transaction and
// returns "changed", writing nothing, on any difference.
const mark = (list) => list.map((r) => JSON.stringify([r.pid, r.rev, r.updated])).sort().join();

export async function replaceAll(records, expected = null) {
  let changed = false;
  const r = await withDb((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, "readwrite");
    const s = t.objectStore(STORE);
    t.oncomplete = () => resolve(true);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
    // a put that throws at once does not abort by itself, and the clear would then be committed alone
    const write = () => { try { s.clear(); for (const rec of records) s.put(rec); } catch (err) { t.abort(); reject(err); } };
    if (!expected) { write(); return; }
    const req = s.getAll();
    req.onsuccess = () => {
      const now = new Map((req.result || []).filter((x) => x && typeof x.pid === "string").map((x) => [x.pid, x]));
      for (const pid of unsaved) if (memory.has(pid)) now.set(pid, memory.get(pid));
      if (mark([...now.values()]) === mark(expected)) { write(); return; }
      changed = true;
      t.abort();
    };
  }));
  if (changed) return "changed";
  if (!r.ok) return false;
  const before = new Set(memory.keys());
  memory.clear();
  unsaved.clear();
  for (const rec of records) memory.set(rec.pid, rec);
  syncState();
  for (const pid of new Set([...before, ...records.map((x) => x.pid)])) announce(pid);
  return true;
}
