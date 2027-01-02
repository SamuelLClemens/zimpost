// Safety copies on this phone (MP-7, docs/mp-7-design.md 3.6 to 3.8). Database "zimpost-safety", kept apart
// from "zimpost": "yesterday" (the state before today's first change), "before" (the state just before an undo or
// a restore), while one runs "next" (that state, before it takes the place of "before"), and "kept-..." (a copy
// that had to give way, under its own name and offered in Settings). A copy holds pieces with recordings and the
// setup; never a key, a calendar link, a sign-in or the private vault, which live in stores this file does not open.
//
// Rules that keep data: a copy is one put, so a full phone keeps the old one; a copy that may be the only one
// holding something is kept under another name before anything takes its place; the store marker "restoring"
// (with the time of its copy) is written first, so a start after a crash puts "next" back, or, when "next" has
// already become "before", only finishes the settings; while the marker is there no copy is overwritten,
// expired or deleted. Only "before" and the older "before" copies expire, 7 days after they were made.
import * as realStore from "./store.js";
import * as realPieces from "./pieces.js";
import { purge } from "./cal-log.js";
import { purge as purgeNotes } from "./note-doc.js";
import { stamp } from "./download.js";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// ---------- voice recordings: data.notes[].audio[].blob (lib/note-doc.js), the only Blobs in a piece
export const isBlob = (v) => typeof Blob === "function" && v instanceof Blob;
export const notesOf = (rec) => (rec && isObj(rec.data) && Array.isArray(rec.data.notes) ? rec.data.notes : []);
export const clipsOf = (n) => (n && Array.isArray(n.audio) ? n.audio : []);
export const recorded = (n) => clipsOf(n).filter((c) => c && isBlob(c.blob));

// `deletedAt` marks a deleted recording (note-doc.js). One that is not deleted on either side stays not deleted.
function eitherLive(mine, theirs) {
  if (theirs.deletedAt || !mine.deletedAt) return mine;
  const { deletedAt, ...live } = mine;
  return live;
}

// The pieces to be written plus every recording on this device that they lack: the clip, and where needed
// the note, folder or piece that holds it. A recording's sound never changes, so the device copy wins.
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
      const audio = clipsOf(notes[j]).map((c) => { const d = c && left.get(c.id); if (d) left.delete(c.id); return d ? eitherLive(d, c) : c; });
      const flagged = "deleted" in notes[j] || "deleted" in mine;
      notes[j] = { ...notes[j], audio: [...audio, ...left.values()], ...(flagged ? { deleted: notes[j].deleted === true && mine.deleted === true } : {}) };
    }
    out[i] = { ...out[i], data: { ...data, schema: 1, notes, ...(folders.length ? { folders } : {}) } };
  }
  return out;
}

// A recording an older app stored as text ({ $blob, type }) becomes a recording again, whatever its type says;
// a type that is not audio or video is dropped, the bytes stay.
export const AUDIO = /^(audio\/[\w.+-]+|video\/(mp4|webm))?(;.*)?$/;
const isMarker = (m) => isObj(m) && typeof m.$blob === "string";
const holdsMarker = (rec) => notesOf(rec).some((n) => clipsOf(n).some((c) => c && isMarker(c.blob)));
export function unpackClips(rec) {
  let unread = false;
  for (const n of notesOf(rec)) {
    for (const c of clipsOf(n)) {
      const m = c && c.blob;
      if (typeof Blob !== "function" || !isMarker(m)) continue;
      let bin;
      try { bin = atob(m.$blob); } catch (err) { unread = true; continue; }
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      c.blob = new Blob([bytes], { type: typeof m.type === "string" && AUDIO.test(m.type) ? m.type : "" });
    }
  }
  if (unread) throw Object.assign(new Error("recording"), { backup: true });
  return rec;
}
export const unpackKept = (records) => { for (const rec of records) { try { unpackClips(rec); } catch (err) { /* left as it is */ } } return records; };

// The setup a copy holds, next to the pieces.
export const CONFIG_KEYS = ["layout", "places", "place", "calendars", "units", "fmt", "quiz", "foldN", "lang", "wxUnits", "newsTextOnly", "foldS", "look", "skyPick", "sunDark", "ringSun", "ringMoon", "ringTemp", "ringPlaces"];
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
  keys: () => run("readonly", (s) => s.getAllKeys()),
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

const KEPT_ID = "kept-";
const keptIds = async (copies) => (await copies.keys()).filter((id) => String(id).startsWith(KEPT_ID)).map(String);
// The same copy always gets the same name, so keeping it twice makes one.
const keepAs = (copies, rec, from, now) => copies.put({ ...rec, id: `${KEPT_ID}${from}-${rec.at}`, from, since: now });

// A "next" that is left over: gone when it equals what is on the phone, else kept under its own name. Throws when
// it cannot be read or moved, and it then stays where it is.
async function retireNext({ store, pieces, copies }) {
  const next = await copies.get("next");
  if (!next) return;
  const live = await pieces.allRecords({ strict: true });
  if (fingerprint(next.pieces, next.config) !== fingerprint(live, configOf(store))) await keepAs(copies, next, "next", Date.now());
  await copies.del("next");
}

// "next" becomes "before". The older "before" is kept unless the new one, or the phone, holds the same.
async function promote(copies, live) {
  const old = await copies.get("before");
  const next = await copies.get("next");
  if (old && next) {
    const was = fingerprint(old.pieces, old.config);
    if (was !== live && was !== fingerprint(next.pieces, next.config)) await keepAs(copies, old, "before", Date.now());
  }
  await copies.promote();
}

// Older app versions stored some recordings as text: they become recordings on the phone again. Once per start.
const mended = new WeakSet();
async function mend(pieces) {
  if (mended.has(pieces)) return;
  const records = await pieces.allRecords({ strict: true });
  if (records.some(holdsMarker)) {
    const fixed = unpackKept(await pieces.allRecords({ strict: true }));
    if ((await pieces.replaceAll(fixed, records)) !== true) return;
  }
  mended.add(pieces);
}

const expired = (copy, now) => copy && now.getTime() - copy.at > BEFORE_MS;

// Makes today's "yesterday" copy when there is none, and drops "before" copies older than 7 days.
export function ensureDaily(deps = {}, now = new Date()) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    // Never from a half restored phone, and never from a window that holds old data.
    if (store.get("restoring") || held(store)) return false;
    // A "next" without the marker is left over from a try that did not finish.
    try { await retireNext({ store, pieces, copies }); } catch (err) { /* it stays, and no restore writes over it */ }
    try { await mend(pieces); } catch (err) { /* tried again at the next start */ }
    try {
      if (expired(await copies.get("before"), now)) await copies.del("before");
      const kept = await keptIds(copies);
      for (const id of kept) if (id.startsWith(KEPT_ID + "before-") && expired(await copies.get(id), now)) await copies.del(id);
      const old = await copies.get("yesterday");
      const day = stamp(now);
      trouble.keptDay = old ? old.day : "";
      if (old && old.day === day) { trouble.failed = false; return false; }
      // No older copy to keep: the flag has nothing to protect.
      if (!old && store.get("damaged") && !kept.some((id) => id.startsWith(KEPT_ID + "damaged-"))) store.remove("damaged");
      const records = await pieces.allRecords({ strict: true });
      // An empty read never replaces a copy that has something in it (cleared or damaged storage).
      if (!records.length && old && old.pieces.length) return false;
      // The copy from before a start that could not read the setup is the good one: kept beside the daily ones.
      if (old && store.get("damaged") && old.at < damagedAt(store)) await keepAs(copies, old, "damaged", now.getTime());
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

// When the start that could not read the setup happened.
export const damagedAt = (store) => (typeof store.get("damaged") === "number" ? store.get("damaged") : Infinity);

export async function read(id, deps = {}) {
  try { return await using(deps).copies.get(id); } catch (err) { return null; }
}

// The kept copies, oldest first, for Settings.
export async function keptCopies(deps = {}) {
  const { copies } = using(deps);
  try {
    const all = await Promise.all((await keptIds(copies)).map((id) => copies.get(id)));
    return all.filter(Boolean).sort((a, b) => a.at - b.at);
  } catch (err) { return []; }
}

// The person removes a kept copy. Nothing else removes one that came from a failure.
export function removeKept(id, deps = {}) {
  const { store, copies } = using(deps);
  return locked(async () => {
    if (!String(id).startsWith(KEPT_ID) || store.get("restoring")) return false;
    try { await copies.del(id); return true; } catch (err) { return false; }
  });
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

const mark = (r) => JSON.stringify([r.pid, r.rev, r.updated]);

// Puts a copy's pieces back over what a restore wrote (`wrote`, their marks). A piece saved since, and every
// recording on the phone, stay. Used by the roll back and by the repair at start.
async function putBack(pieces, was, wrote, since) {
  const live = await pieces.allRecords({ strict: true });
  const copied = new Set(was.map(mark));
  const written = wrote && new Set(wrote);
  const newer = live.filter((r) => (written ? !written.has(mark(r)) && !copied.has(mark(r)) : r.updated > since));
  const merged = was.filter((p) => !newer.some((r) => r.pid === p.pid)).concat(newer);
  // What only the restored file brought is still in that file, and is not mixed into the old data.
  const own = written ? live.filter((r) => !written.has(mark(r))) : live;
  return (await pieces.replaceAll(keepRecordings(merged, own), live)) === true;
}

// Replaces the pieces and writes the setup in `writes` (undefined: remove the key). `current` is what is on the
// phone now, { config, pieces }; it becomes the "before" copy, and only when everything worked. Call inside locked().
export async function apply(records, writes, current, deps = {}) {
  const { store, pieces, copies } = using(deps);
  if (held(store)) return { ok: false, why: HELD };
  if (store.get("restoring")) return { ok: false, why: HALF };
  const after = { ...current.config };
  for (const [k, v] of Object.entries(writes)) if (v === undefined) delete after[k]; else after[k] = v;
  const result = fingerprint(records, after);
  // Nothing to change: the "before" copy is left as it is, so a second press cannot wipe it out.
  if (result === fingerprint(current.pieces, current.config)) return { ok: true, same: true };
  const at = Date.now();
  const set = Object.fromEntries(Object.entries(writes).filter(([, v]) => v !== undefined));
  const unset = Object.keys(writes).filter((k) => writes[k] === undefined);
  try {
    await retireNext({ store, pieces, copies });
    await copies.put({ id: "next", day: stamp(), at, config: current.config, pieces: current.pieces, writes: { set, unset }, wrote: records.map(mark) });
  } catch (err) {
    return { ok: false, why: full(err) ? NO_ROOM : NO_COPY };
  }
  const marker = { yes: true, at };
  // Until the next start has put things right, nothing else is written over the pieces.
  const half = () => { if (pieces.freeze) pieces.freeze(); return { ok: false, why: HALF }; };
  // The copy goes only with the marker; a marker that would not go keeps its copy.
  const end = async (why, retire) => {
    if (store.remove("restoring") === false) { store.set("restoring", marker); return half(); }
    try { if (retire) await retireNext({ store, pieces, copies }); else await copies.del("next"); } catch (err) { /* at a later start */ }
    return { ok: false, why };
  };
  if (store.set("restoring", marker) === false) return end(NO_ROOM);
  // replaceAll refuses when a piece changed since `current` was read.
  const wrote = await pieces.replaceAll(records, current.pieces);
  if (wrote !== true) return end(wrote === "changed" ? CHANGED : KEPT);
  let done = writeConfig(store, writes);
  if (done) {
    // Read back before the marker goes.
    try { done = fingerprint(await pieces.allRecords({ strict: true }), configOf(store)) === result; } catch (err) { done = false; }
  }
  if (done) {
    try { await promote(copies, result); } catch (err) { done = false; }
  }
  if (done) { store.remove("restoring"); store.remove("rolledBack"); return { ok: true }; }
  const old = Object.fromEntries(Object.keys(writes).map((k) => [k, current.config[k]]));
  const back = writeConfig(store, old);
  let restored = false;
  try { restored = await putBack(pieces, current.pieces, records.map(mark), at); } catch (err) { restored = false; }
  return restored && back ? end(KEPT, true) : half();
}

// At start, after a restore that did not finish. A "next" copy with the marker's time: it did not finish, and the
// copy goes back. A "before" copy with that time: it did finish, so only its settings are written again. Answers
// true when done, false to try again, "nocopy" when the copy is gone.
export function repair(deps = {}) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    const marker = store.get("restoring");
    if (!marker) return true;
    // Another window may have finished while this one waited for the lock: its data is then stale.
    if (store.onDisk && !store.onDisk("restoring")) { location.reload(); return new Promise(() => {}); }   // nothing runs on stale data
    try {
      const next = await copies.get("next");
      const unfinished = next && next.at === marker.at;
      const copy = unfinished ? next : await copies.get("before");
      if (!copy || copy.at !== marker.at) return "nocopy";
      let writes;
      if (unfinished) {
        if (!(await putBack(pieces, copy.pieces, copy.wrote, marker.at))) return false;
        writes = Object.fromEntries(CONFIG_KEYS.map((k) => [k, copy.config[k]]));
      } else {
        const todo = copy.writes || { set: {}, unset: [] };
        writes = { ...todo.set, ...Object.fromEntries(todo.unset.map((k) => [k, undefined])) };
      }
      if (!writeConfig(store, writes)) return false;
      if (store.remove("restoring") === false) { store.set("restoring", marker); return false; }
      // "before" is not touched. A "next" that holds what the phone does not is kept under its own name.
      // Said once the app is drawn (lib/safety.js).
      if (unfinished) { store.set("rolledBack", true); try { await retireNext({ store, pieces, copies }); } catch (err) { /* at a later start */ } }
      return true;
    } catch (err) {
      return false;
    }
  });
}

// The way out when the repair cannot be done: keep what is on the phone. Only the person asks for it. Every copy
// stays; "next" is kept under its own name.
export function keepLive(deps = {}) {
  const { store, pieces, copies } = using(deps);
  return locked(async () => {
    const marker = store.get("restoring");
    if (!marker) return true;
    if (store.remove("restoring") === false) { store.set("restoring", marker); return false; }
    try { await retireNext({ store, pieces, copies }); } catch (err) { /* it stays as "next" until it can be read */ }
    return true;
  });
}

// "Delete for good": the items leave every copy too. A copy that cannot be rewritten goes, because a promise to
// delete outranks a copy. Refused while a restore is unfinished, as the copy is then needed. Answers false when
// refused, or when even deleting failed.
export function forget(pid, ids, deps = {}) {
  const { store, copies } = using(deps);
  return locked(async () => {
    if (store.get("restoring")) return false;
    let all = ["yesterday", "before", "next"];
    let done = true;
    try { all = all.concat(await keptIds(copies)); } catch (err) { done = false; }
    for (const id of all) {
      try {
        const copy = await copies.get(id);
        const rec = copy && copy.pieces.find((p) => p.pid === pid);
        if (!rec) continue;
        // A notes piece is not a log: the log's purge would return an empty one and lose every note.
        rec.data = Array.isArray(rec.data && rec.data.notes) ? purgeNotes(rec.data, ids) : purge(rec.data, ids);
        await copies.put(copy);
      } catch (err) {
        try { await copies.del(id); } catch (err2) { done = false; }
      }
    }
    return done;
  });
}

// ---------- other windows
const channel = () => (typeof BroadcastChannel === "function" && typeof document !== "undefined" ? new BroadcastChannel("zimpost-restore") : null);
let listening = false;

// A window hears its own question on its second channel object: it must not answer it.
const SELF = `${Date.now()}-${Math.random()}`;

// Answers "do you hold unsaved text" and reloads this window after another one restored.
export function listen(isDirty) {
  if (listening) return;
  listening = true;
  const ch = channel();
  if (ch) ch.onmessage = (e) => { if (e.data && e.data.ask && e.data.from !== SELF) ch.postMessage({ answer: e.data.ask, dirty: isDirty() }); };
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
    ch.postMessage({ ask, from: SELF });
    setTimeout(() => { ch.close(); resolve(dirty); }, WAIT_MS);
  });
}
