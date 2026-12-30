// Safety copies on this phone (MP-7, docs/mp-7-design.md 3.6 to 3.8). Database "zimpost-safety", kept apart
// from "zimpost": "yesterday" (the state before today's first change), "before" (the state just before an undo or
// a restore) and, only while one runs, "next" (that new state, before it takes the place of "before"). A copy
// holds pieces with recordings and the setup; never a key, a calendar link,
// a sign-in or the private vault, which live in stores this file does not open.
//
// Rules that keep data: a copy is one put, so a full phone keeps the old one; nothing is replaced before the
// "next" copy is on disk; "before" changes only after a restore worked, "next" taking its place in one
// transaction; the store marker "restoring" (with the time of its copy) is written first, so a start after a
// crash puts that copy back; while the marker is there no copy is overwritten, expired or deleted.
import * as realStore from "./store.js";
import * as realPieces from "./pieces.js";
import { purge } from "./cal-log.js";
import { stamp } from "./download.js";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// ---------- voice recordings: data.notes[].audio[].blob (lib/note-doc.js), the only Blobs in a piece
export const isBlob = (v) => typeof Blob === "function" && v instanceof Blob;
export const notesOf = (rec) => (rec && isObj(rec.data) && Array.isArray(rec.data.notes) ? rec.data.notes : []);
export const clipsOf = (n) => (n && Array.isArray(n.audio) ? n.audio : []);
export const recorded = (n) => clipsOf(n).filter((c) => c && isBlob(c.blob));

// The pieces to be written plus every recording on this device that they lack: the clip, and where needed
// the note, folder or piece that holds it. Recordings never change, so the device copy wins.
export function keepRecordings(filePieces, devicePieces) {
  const out = filePieces.slice();
  for (const dev of devicePieces) {
    const voiced = notesOf(dev).filter((n) => recorded(n).length);
    if (!voiced.length) continue;
    const i = out.findIndex((p) => p.pid === dev.pid);
    if (i < 0) { out.push({ ...dev, data: { ...dev.data, notes: voiced } }); continue; }
    const data = isObj(out[i].data) ? out[i].data : {};
    const notes = notesOf(out[i]).slice();
    let folders = Array.isArray(data.folders) ? data.folders : [];
    for (const mine of voiced) {
      const j = notes.findIndex((n) => n && n.id === mine.id);
      if (j < 0) {
        notes.push(mine);
        const f = (dev.data.folders || []).find((x) => x && x.id === mine.folder);
        if (f && !folders.some((x) => x && x.id === f.id)) folders = [...folders, f];
        continue;
      }
      const left = new Map(recorded(mine).map((c) => [c.id, c]));
      const audio = clipsOf(notes[j]).map((c) => { const d = c && left.get(c.id); if (d) left.delete(c.id); return d || c; });
      const flagged = "deleted" in notes[j] || "deleted" in mine;
      notes[j] = { ...notes[j], audio: [...audio, ...left.values()], ...(flagged ? { deleted: notes[j].deleted === true && mine.deleted === true } : {}) };
    }
    out[i] = { ...out[i], data: { ...data, schema: 1, notes, ...(folders.length ? { folders } : {}) } };
  }
  return out;
}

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
  // "next" becomes "before" in one transaction: both happen, or neither.
  promote: () => run("readwrite", (s) => {
    const req = s.get("next");
    req.onsuccess = () => {
      if (!req.result) { s.transaction.abort(); return; }
      s.put({ ...req.result, id: "before" });
      s.delete("next");
    };
    return req;
  }),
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

// True when the newest try to make today's copy failed; `room` when the phone said it is full; `keptDay` is the
// day of the copy still there.
export const trouble = { failed: false, keptDay: "", room: false };
const full = (err) => Boolean(err) && err.name === "QuotaExceededError";
// Another window restored: what this one holds is old, so it makes no copy from it.
const held = (store) => Boolean(store.isHeld && store.isHeld());
const drop = async (copies, id) => { try { await copies.del(id); } catch (err) { /* removed at a later start */ } };

// Makes today's "yesterday" copy when there is none, and drops a "before" copy older than 7 days.
export function ensureDaily(deps = {}, now = new Date()) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    // Never from a half restored phone, and never from a window that holds old data.
    if (store.get("restoring") || held(store)) return false;
    // A "next" without the marker is left over from a try that changed nothing.
    await drop(copies, "next");
    try {
      const before = await copies.get("before");
      if (before && now.getTime() - before.at > BEFORE_MS) await copies.del("before");
      const old = await copies.get("yesterday");
      const day = stamp(now);
      trouble.keptDay = old ? old.day : "";
      if (old && old.day === day) { trouble.failed = false; return false; }
      // After a start that could not read the setup, the older copy stays until the person has undone or dismissed it.
      if (old && store.get("damaged")) { trouble.failed = false; return false; }
      // No older copy to keep: the flag has nothing to protect, and the copy made now is an ordinary one.
      if (!old && store.get("damaged")) store.remove("damaged");
      const records = await pieces.allRecords({ strict: true });
      // An empty read never replaces a copy that has something in it (cleared or damaged storage).
      if (!records.length && old && old.pieces.length) return false;
      const opening = day === pageDay && store.opening ? store.opening : null;
      await copies.put({ id: "yesterday", day, at: now.getTime(), config: configOf(store, opening), pieces: records });
      trouble.failed = false;
      return true;
    } catch (err) {
      trouble.failed = true;
      trouble.room = full(err);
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
const NO_COPY = "Zimpost could not make a safety copy first. Nothing was changed.";
const KEPT = "Could not save everything, so your current data was kept. Nothing was changed.";
const HALF = "Could not save everything. Close Zimpost and open it again: it then puts your data back as it was. Free some space first.";
const HELD = "Zimpost was restored in another window. Close this one and open it again. Nothing was changed.";
const CHANGED = "Something changed, try again. Nothing was changed.";

// Replaces the pieces and writes the setup in `writes` (undefined: remove the key). `current` is what is on the
// phone now, { config, pieces }; it becomes the "before" copy, and only when everything worked. Call inside locked().
export async function apply(records, writes, current, deps = {}) {
  const { store, pieces, copies } = using(deps);
  if (held(store)) return { ok: false, why: HELD };
  if (store.get("restoring")) return { ok: false, why: HALF };
  const after = { ...current.config };
  for (const [k, v] of Object.entries(writes)) if (v === undefined) delete after[k]; else after[k] = v;
  // Nothing to change: the "before" copy is left as it is, so a second press cannot wipe it out.
  if (fingerprint(records, after) === fingerprint(current.pieces, current.config)) return { ok: true, same: true };
  const at = Date.now();
  try {
    await copies.put({ id: "next", day: stamp(), at, config: current.config, pieces: current.pieces });
  } catch (err) {
    return { ok: false, why: full(err) ? NO_ROOM : NO_COPY };
  }
  const stop = async (why) => { store.remove("restoring"); await drop(copies, "next"); return { ok: false, why }; };
  if (store.set("restoring", { yes: true, at }) === false) return stop(NO_ROOM);
  // replaceAll refuses when a piece changed since `current` was read.
  const wrote = await pieces.replaceAll(records, current.pieces);
  if (wrote !== true) return stop(wrote === "changed" ? CHANGED : KEPT);
  let done = writeConfig(store, writes);
  if (done) {
    // Read back before the marker goes.
    try { done = fingerprint(await pieces.allRecords({ strict: true }), configOf(store)) === fingerprint(records, after); } catch (err) { done = false; }
  }
  if (done) {
    try { await copies.promote(); } catch (err) { done = false; }
  }
  if (done) { store.remove("restoring"); return { ok: true }; }
  const old = Object.fromEntries(Object.keys(writes).map((k) => [k, current.config[k]]));
  const back = writeConfig(store, old);
  if ((await pieces.replaceAll(current.pieces)) === true && back) return stop(KEPT);
  return { ok: false, why: HALF };
}

// The copy an unfinished restore made: it carries the marker's time. Null when it is gone; throws when unread.
async function copyOf(copies, marker) {
  for (const id of ["next", "before"]) {
    const copy = await copies.get(id);
    if (copy && copy.at === marker.at) return copy;
  }
  return null;
}

// At start, after a restore that did not finish: that copy goes back. A piece saved after the marker's time and
// every recording on the phone stay. Answers true when done, false to try again, "nocopy" when the copy is gone.
export function repair(deps = {}) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    const marker = store.get("restoring");
    if (!marker) return true;
    // Another window may have finished while this one waited for the lock: its data is then stale.
    if (store.onDisk && !store.onDisk("restoring")) { location.reload(); return true; }
    try {
      const copy = await copyOf(copies, marker);
      if (!copy) return "nocopy";
      const live = await pieces.allRecords({ strict: true });
      const newer = live.filter((r) => r.updated > marker.at);
      const merged = copy.pieces.filter((p) => !newer.some((r) => r.pid === p.pid)).concat(newer);
      if ((await pieces.replaceAll(keepRecordings(merged, live), live)) !== true) return false;
      const writes = Object.fromEntries(CONFIG_KEYS.map((k) => [k, copy.config[k]]));
      if (!writeConfig(store, writes)) return false;
      // A newer piece stands where an older one was: the copy stays as "before", so the older one can be brought back.
      if (copy.id === "next" && newer.length) await copies.promote();
      store.remove("restoring");
      if (copy.id === "next" && !newer.length) await drop(copies, "next");
      return true;
    } catch (err) {
      return false;
    }
  });
}

// The way out when the copy of an unfinished restore is gone: keep what is on the phone. Only the person asks for it.
export function keepLive(deps = {}) {
  const { store, copies } = using(deps);
  return locked(async () => {
    const marker = store.get("restoring");
    if (!marker) return true;
    try { if (await copyOf(copies, marker)) return false; } catch (err) { return false; }
    store.remove("restoring");
    return true;
  });
}

// "Delete for good": the items leave every copy too. When a copy cannot be rewritten, the copies go,
// because a promise to delete outranks a copy. Refused while a restore is unfinished, as the copy is then needed.
// Answers false when refused, or when even deleting failed.
export function forget(pid, ids, deps = {}) {
  const { store, copies } = using(deps);
  return locked(async () => {
    if (store.get("restoring")) return false;
    const all = ["yesterday", "before", "next"];
    try {
      for (const id of all) {
        const copy = await copies.get(id);
        const rec = copy && copy.pieces.find((p) => p.pid === pid);
        if (!rec) continue;
        rec.data = purge(rec.data, ids);
        await copies.put(copy);
      }
      return true;
    } catch (err) {
      try { for (const id of all) await copies.del(id); return true; } catch (err2) { return false; }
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
