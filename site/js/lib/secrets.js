// Values that must stay on this phone: the app key and the secret calendar links. The owner pastes
// them in Settings; nothing in the repo, a URL, a log or an error ever holds them. They live in the
// device-only secret store (secret-db.js, store "keys"), never in a piece or in myday.store, so
// export, backup and sync (which read pieces, layout and config only) cannot carry them.
//
// Records in "keys": { id: "app-key", value }, { id: "link:<calendar id>", value } and the marker
// { id: "migrated", at }. Callers read a copy in memory (sync); `ready` fills it at start.
//
// One-time move from the old place (myday.store "secrets", plain localStorage), audit slice P3:
// 1. before the marker exists, the plain copy is the source: every value is put, read back in a
//    new transaction and compared; only then the marker is put and the plain copy deleted;
// 2. a failure at any step leaves the plain copy in place, and the next start tries again;
// 3. once the marker exists, a plain copy is never read again, only deleted (an older release
//    still open in another window can write its stale copy back through store.js).
// While the secret store cannot be used (some private modes), values live in memory for this visit
// with the "Not saved" bar; nothing is ever written in plain text again.
import * as realStore from "./store.js";
import * as realDb from "./secret-db.js";
import { markFailed, markOk } from "./save-state.js";

const PLAIN = "secrets";
const S = "keys";
const APP = "app-key";
const LINK = "link:";
const MARK = "migrated";

let deps = { store: realStore, db: realDb };
let mem = { appKey: "", links: {} };
let migrated = false;          // true once the marker is known to be in the secret store
const changed = new Map();     // id -> value set in this visit and not yet confirmed in the secret store

const isSecretId = (id) => id === APP || (typeof id === "string" && id.startsWith(LINK));
const str = (v) => (typeof v === "string" ? v : "");
const fail = (code) => Object.assign(new Error(code), { code });

// The plain copy as old releases wrote it: { appKey, links: { id: link } }. Never trusted blindly.
function readPlain() {
  const v = deps.store.get(PLAIN);
  return v && typeof v === "object" && !Array.isArray(v) ? v : null;
}

function plainToMem(p) {
  const out = { appKey: str(p && p.appKey), links: {} };
  const links = p && p.links && typeof p.links === "object" && !Array.isArray(p.links) ? p.links : {};
  for (const [id, v] of Object.entries(links)) if (str(v)) out.links[id] = v;
  return out;
}

function recordsToMem(records) {
  const out = { appKey: "", links: {} };
  for (const r of records) {
    if (!r || !str(r.value)) continue;
    if (r.id === APP) out.appKey = r.value;
    else if (isSecretId(r.id)) out.links[r.id.slice(LINK.length)] = r.value;
  }
  return out;
}

function memToRecords(m) {
  const out = [];
  if (m.appKey) out.push({ id: APP, value: m.appKey });
  for (const [id, v] of Object.entries(m.links)) if (v) out.push({ id: LINK + id, value: v });
  return out;
}

// Values changed in this visit win over what was read.
function overlay(m) {
  for (const [id, v] of changed) {
    if (id === APP) m.appKey = v;
    else if (v) m.links[id.slice(LINK.length)] = v;
    else delete m.links[id.slice(LINK.length)];
  }
  return m;
}

// Deletes the plain copy and confirms it is gone. Deleting plain text is always safe.
function dropPlain() {
  if (!readPlain()) return true;
  return deps.store.remove(PLAIN) !== false && !readPlain();
}

// Writes every value of `m`, removes secret records that `m` no longer has, reads everything back in
// a new transaction and compares, then puts the marker and deletes the plain copy. Throws on any
// failure before the marker, so the plain copy stays. A thrown error carries a code, never a value.
async function moveAll(m) {
  const want = memToRecords(m);
  for (const r of want) await deps.db.put(S, r);
  const keep = new Set(want.map((r) => r.id));
  for (const r of await deps.db.all(S)) if (r && isSecretId(r.id) && !keep.has(r.id)) await deps.db.del(S, r.id);
  const back = await deps.db.all(S);
  const got = new Map(back.filter((r) => r && isSecretId(r.id)).map((r) => [r.id, r.value]));
  if (got.size !== want.length || want.some((r) => got.get(r.id) !== r.value)) throw fail("verify");
  if (!back.some((r) => r && r.id === MARK)) await deps.db.put(S, { id: MARK, at: Date.now() });
  if (!(await deps.db.get(S, MARK))) throw fail("verify");
  migrated = true;
  dropPlain();
}

// One value, then read back in a new transaction.
async function writeOne(id, value) {
  if (value) await deps.db.put(S, { id, value }); else await deps.db.del(S, id);
  const back = await deps.db.get(S, id);
  if ((back ? str(back.value) : "") !== value) throw fail("verify");
}

// Reads the secret store, finishes the move when needed and saves this visit's changes. Returns
// "store" (moved earlier, all saved), "moved" (moved now), "kept" (move failed, plain copy kept),
// "unsaved" (a change did not save) or "fallback" (the secret store cannot be read). Never throws.
async function syncNow() {
  const plain = readPlain();
  let records;
  try {
    records = await deps.db.all(S);
  } catch (err) {
    // Use the plain copy for this visit and keep it; the next start or return to the app tries again.
    if (!migrated) mem = overlay(plainToMem(plain));
    return "fallback";
  }
  const marker = records.some((r) => r && r.id === MARK);
  let base = recordsToMem(records);
  if (!marker) {
    // Not moved yet (fresh install, old layout, or a move that stopped halfway): the plain copy wins
    // over a partial earlier copy; values only in the secret store are kept.
    const p = plainToMem(plain);
    base = { appKey: p.appKey || base.appKey, links: { ...base.links, ...p.links } };
  }
  mem = overlay(base);
  const snapshot = new Map(changed);
  try {
    if (!marker) {
      await moveAll(mem);
    } else {
      for (const [id, v] of snapshot) await writeOne(id, v);
      migrated = true;
      if (plain) dropPlain();
    }
  } catch (err) {
    return marker ? "unsaved" : "kept";
  }
  for (const [id, v] of snapshot) if (changed.get(id) === v) changed.delete(id);
  return marker ? "store" : "moved";
}

// Runs one at a time, so two saves never interleave.
let chain = Promise.resolve();
function sync() {
  const run = chain.then(syncNow, syncNow).catch(() => "fallback");
  chain = run;
  return run;
}

let readyPromise = sync();
export const ready = () => readyPromise;

// Saves one change. A failure keeps the value in memory, shows the "Not saved" bar and retries.
async function save(id, value) {
  changed.set(id, value);
  const ok = (s) => (s === "store" || s === "moved") && !changed.size;
  const status = await sync();
  if (ok(status)) { markOk("secrets"); return true; }
  markFailed("secrets", async () => ok(await sync()), "storage blocked");
  return false;
}

// A removal also leaves the plain copy at once, even when the secret store cannot be written.
function dropFromPlain(id) {
  const p = readPlain();
  if (!p) return;
  const next = { ...p, links: { ...(p.links && typeof p.links === "object" ? p.links : {}) } };
  if (id === APP) delete next.appKey; else delete next.links[id.slice(LINK.length)];
  deps.store.set(PLAIN, next);
}

function setValue(id, value) {
  const v = str(value);
  if (id === APP) mem.appKey = v;
  else if (v) mem.links[id.slice(LINK.length)] = v;
  else delete mem.links[id.slice(LINK.length)];
  if (!v) dropFromPlain(id);
  return save(id, v);
}

export const appKey = () => mem.appKey || "";
export const setAppKey = (value) => setValue(APP, value);
export const link = (id) => mem.links[id] || "";
export const setLink = (id, value) => setValue(LINK + id, value);

// Another window may have changed a value, or the move may have failed at start: on return to the
// app, read the secret store again (this visit's unsaved changes stay on top).
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
}

// Only the host is ever shown or reported, never the rest of a link.
export function hostOf(value) {
  try { return new URL(value).hostname; } catch (err) { return ""; }
}

export const linkHost = (id) => hostOf(link(id));

// Tests only: start again against stand-in storage.
export function _restart(next) {
  deps = next;
  mem = { appKey: "", links: {} };
  migrated = false;
  changed.clear();
  chain = Promise.resolve();
  readyPromise = sync();
  return readyPromise;
}
