// Safety copies on this phone (MP-7, docs/mp-7-design.md 3.6 to 3.8). Database "zimpost-safety", kept apart
// from "zimpost": two records, "yesterday" (the state before today's first change) and "before" (the state just
// before an undo or a restore). A copy holds pieces with recordings and the setup; never a key, a calendar link,
// a sign-in or the private vault, which live in stores this file does not open.
//
// Rules that keep data: a copy is one put, so a full phone keeps the old one; nothing is replaced before the
// "before" copy is on disk; the store marker "restoring" is written first, so a start after a crash puts
// "before" back; while the marker is there no copy is overwritten or expired.
import * as realStore from "./store.js";
import * as realPieces from "./pieces.js";
import { purge } from "./cal-log.js";
import { stamp } from "./download.js";

// The setup a copy holds, next to the pieces.
export const CONFIG_KEYS = ["layout", "places", "place", "calendars", "units", "fmt", "quiz", "foldN", "lang", "wxUnits", "newsTextOnly", "foldS", "look", "skyPick"];
const DB = "zimpost-safety";
const STORE = "copies";
const BEFORE_MS = 7 * 24 * 3600 * 1000;
const WAIT_MS = 600;
const pageDay = stamp();

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
  });
}

async function run(mode, work) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = work(t.objectStore(STORE));
      t.oncomplete = () => resolve(req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

const realCopies = {
  get: async (id) => (await run("readonly", (s) => s.get(id))) || null,
  put: (rec) => run("readwrite", (s) => s.put(rec)),
  del: (id) => run("readwrite", (s) => s.delete(id)),
};

const using = (deps) => ({ store: deps.store || realStore, pieces: deps.pieces || realPieces, copies: deps.copies || realCopies });

// One safety job at a time, in this window and (where the browser has Web Locks) across windows.
let chain = Promise.resolve();
export function locked(work) {
  const locks = typeof navigator !== "undefined" && navigator.locks;
  const job = chain.then(() => (locks ? locks.request("zp-safety", work) : work()));
  chain = job.catch(() => {});
  return job;
}

const plain = (v) => (v === null || v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// The setup as it is now (or, with a store's opening text, as it was when this page started).
export function configOf(store, opening) {
  const from = opening ? JSON.parse(opening) : null;
  const out = {};
  for (const k of CONFIG_KEYS) {
    const v = plain(from ? from[k] : store.get(k));
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// True when the newest try to make today's copy failed; `keptDay` is the day of the copy still there.
export const trouble = { failed: false, keptDay: "" };

// Makes today's "yesterday" copy when there is none, and drops a "before" copy older than 7 days.
export function ensureDaily(deps = {}, now = new Date()) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    // Never from a half restored phone, and never from a store that could not be read.
    if (store.get("restoring") || store.damaged) return false;
    try {
      const before = await copies.get("before");
      if (before && now.getTime() - before.at > BEFORE_MS) await copies.del("before");
      const old = await copies.get("yesterday");
      const day = stamp(now);
      trouble.keptDay = old ? old.day : "";
      if (old && old.day === day) { trouble.failed = false; return false; }
      const records = await pieces.allRecords({ strict: true });
      // An empty read never replaces a copy that has something in it (cleared or damaged storage).
      if (!records.length && old && old.pieces.length) return false;
      const opening = day === pageDay && store.opening ? store.opening : null;
      await copies.put({ id: "yesterday", day, at: now.getTime(), config: configOf(store, opening), pieces: records });
      trouble.failed = false;
      return true;
    } catch (err) {
      trouble.failed = true;
      return false;
    }
  });
}

export async function read(id, deps = {}) {
  try { return await using(deps).copies.get(id); } catch (err) { return null; }
}

// A comparable form of pieces and setup: a recording counts by its size and type.
export function fingerprint(records, config) {
  const flat = (v) => {
    if (typeof Blob === "function" && v instanceof Blob) return { blob: v.size, type: v.type };
    if (Array.isArray(v)) return v.map(flat);
    if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, flat(v[k])]));
    return v;
  };
  const sorted = records.slice().sort((a, b) => String(a.pid).localeCompare(String(b.pid)));
  return JSON.stringify([flat(sorted), flat(config)]);
}

function writeConfig(store, writes) {
  for (const [k, v] of Object.entries(writes)) {
    if (JSON.stringify(store.get(k) ?? undefined) === JSON.stringify(v)) continue;
    if ((v === undefined ? store.remove(k) : store.set(k, v)) === false) return false;
  }
  return true;
}

const NO_ROOM = "No room to do this safely. Nothing was changed.";
const KEPT = "Could not save everything, so your current data was kept. Nothing was changed.";
const HALF = "Could not save everything. Close Zimpost and open it again: it then puts your data back as it was. Free some space first.";

// Replaces the pieces and writes the setup in `writes` (undefined: remove the key). `current` is what is on the
// phone now, { config, pieces }; it becomes the "before" copy. Call inside locked().
export async function apply(records, writes, current, deps = {}) {
  const { store, pieces, copies } = using(deps);
  if (store.get("restoring")) return { ok: false, why: HALF };
  const after = { ...current.config };
  for (const [k, v] of Object.entries(writes)) if (v === undefined) delete after[k]; else after[k] = v;
  // Nothing to change: the "before" copy is left as it is, so a second press cannot wipe it out.
  if (fingerprint(records, after) === fingerprint(current.pieces, current.config)) return { ok: true, same: true };
  try {
    await copies.put({ id: "before", day: stamp(), at: Date.now(), config: current.config, pieces: current.pieces });
  } catch (err) {
    return { ok: false, why: NO_ROOM };
  }
  if (store.set("restoring", { yes: true, at: Date.now() }) === false) { store.remove("restoring"); return { ok: false, why: NO_ROOM }; }
  if (!(await pieces.replaceAll(records))) { store.remove("restoring"); return { ok: false, why: KEPT }; }
  let done = writeConfig(store, writes);
  if (done) {
    // Read back before the marker goes.
    try { done = fingerprint(await pieces.allRecords({ strict: true }), configOf(store)) === fingerprint(records, after); } catch (err) { done = false; }
  }
  if (done) { store.remove("restoring"); return { ok: true }; }
  const old = Object.fromEntries(Object.keys(writes).map((k) => [k, current.config[k]]));
  const back = writeConfig(store, old);
  if ((await pieces.replaceAll(current.pieces)) && back) { store.remove("restoring"); return { ok: false, why: KEPT }; }
  return { ok: false, why: HALF };
}

// At start, after a restore that did not finish: the "before" copy goes back, whole. Answers true when done.
export function repair(deps = {}) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    if (!store.get("restoring")) return true;
    // Another window may have finished while this one waited for the lock: its data is then stale.
    if (store.onDisk && !store.onDisk("restoring")) { location.reload(); return true; }
    let before = null;
    try { before = await copies.get("before"); } catch (err) { return false; }
    if (!before) return false;
    if (!(await pieces.replaceAll(before.pieces))) return false;
    const writes = Object.fromEntries(CONFIG_KEYS.map((k) => [k, before.config[k]]));
    if (!writeConfig(store, writes)) return false;
    store.remove("restoring");
    return true;
  });
}

// "Delete for good": the items leave both copies too. When a copy cannot be rewritten, both copies go,
// because a promise to delete outranks a copy. Answers false only when even that failed.
export function forget(pid, ids, deps = {}) {
  const { copies } = using(deps);
  return locked(async () => {
    try {
      for (const id of ["yesterday", "before"]) {
        const copy = await copies.get(id);
        const rec = copy && copy.pieces.find((p) => p.pid === pid);
        if (!rec) continue;
        rec.data = purge(rec.data, ids);
        await copies.put(copy);
      }
      return true;
    } catch (err) {
      try { await copies.del("yesterday"); await copies.del("before"); return true; } catch (err2) { return false; }
    }
  });
}

// ---------- other windows
const channel = () => (typeof BroadcastChannel === "function" && typeof document !== "undefined" ? new BroadcastChannel("zimpost-restore") : null);
let listening = false;

// Answers "do you hold unsaved text" and reloads this window after another one restored.
export function listen(isDirty) {
  if (listening) return;
  listening = true;
  const ch = channel();
  if (ch) ch.onmessage = (e) => { if (e.data && e.data.ask) ch.postMessage({ answer: e.data.ask, dirty: isDirty() }); };
  addEventListener("storage", () => { if (realStore.isHeld() && !realStore.onDisk("restoring") && !isDirty()) location.reload(); });
}

// True when another open window says it holds unsaved text. A window that does not answer in time is held
// from writing by store.js as soon as it wakes.
export function othersDirty() {
  const ch = channel();
  if (!ch) return Promise.resolve(false);
  const ask = `${Date.now()}-${Math.random()}`;
  return new Promise((resolve) => {
    let dirty = false;
    ch.onmessage = (e) => { if (e.data && e.data.answer === ask && e.data.dirty) dirty = true; };
    ch.postMessage({ ask });
    setTimeout(() => { ch.close(); resolve(dirty); }, WAIT_MS);
  });
}
