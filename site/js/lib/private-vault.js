// The private vault: device-only, encrypted at rest. IndexedDB database "zimpost-private", kept apart
// from pieces, layout, config and the secrets store. Its entries leave only through copy(), for a locked backup the
// person switches them into (MP-7, D4).
// Key: PBKDF2-SHA256 of the PIN (310000 rounds, random salt), then an HMAC with a random,
// NON-EXTRACTABLE device key held in this same browser profile, and the result is the AES-GCM key.
// A copy of the stored bytes alone therefore cannot be guessed offline (a 4 digit PIN has only 10000
// values); an attacker needs this browser profile too. A wrong PIN fails the GCM tag. The counter of
// wrong tries is saved BEFORE each try, with a growing delay. The key lives in memory only and is
// dropped on Lock, after the app has been hidden for 30 seconds, and on delete-all.
// A forgotten PIN cannot be recovered: delete-all and start again. Nothing here is ever logged or sent to a server.
import { normalise, blankData, lockoutMs, pinOk, merge } from "./private-layers.js";

const DB = "zimpost-private";
const ROUNDS = 310000;
const aad = () => new TextEncoder().encode("zimpost-private-v1");
const AWAY_MS = 30000;
let dbp = null;
let aes = null; // CryptoKey, memory only
let data = null; // decrypted data, memory only
const listeners = new Set();
let hiddenAt = 0;

const fail = (code) => Object.assign(new Error(code), { code });

function open() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv", { keyPath: "id" }); };
        req.onsuccess = () => { const db = req.result; db.onclose = () => { dbp = null; }; db.onversionchange = () => { db.close(); dbp = null; }; resolve(db); };
        req.onerror = () => reject(fail("no_storage"));
      } catch (err) { reject(fail("no_storage")); }
    }).catch((err) => { dbp = null; throw err; });
  }
  return dbp;
}

async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    try {
      const t = db.transaction("kv", mode);
      const req = work(t.objectStore("kv"));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(fail("no_storage"));
      t.onabort = () => reject(fail("no_storage"));
    } catch (err) { dbp = null; reject(fail("no_storage")); }
  });
}
const getRec = (id) => run("readonly", (s) => s.get(id));
const putRec = (rec) => run("readwrite", (s) => s.put(rec));

async function deriveKey(pin, salt, deviceKey, rounds = ROUNDS) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, base, 256);
  const mac = await crypto.subtle.sign("HMAC", deviceKey, bits);
  return crypto.subtle.importKey("raw", mac, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function seal(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad() }, key, new TextEncoder().encode(JSON.stringify(value)));
  return { id: "blob", iv, ct };
}

const emit = () => listeners.forEach((f) => { try { f(); } catch (err) { /* a listener must not break the vault */ } });
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };

export const supported = () => typeof indexedDB !== "undefined" && typeof crypto !== "undefined" && Boolean(crypto.subtle);
const isUnlocked = () => aes !== null && data !== null;
export const snapshot = () => (isUnlocked() ? data : null);

// { exists, unlocked, waitMs }
export async function status() {
  if (!supported()) return { exists: false, unlocked: false, waitMs: 0, unsupported: true };
  try {
    // Look before opening: opening an absent database would create an empty one after a delete-all.
    if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === DB)) return { exists: false, unlocked: false, waitMs: 0 };
    const meta = await getRec("meta");
    return { exists: Boolean(meta), unlocked: isUnlocked(), waitMs: meta ? Math.max(0, (meta.until || 0) - Date.now()) : 0 };
  } catch (err) { return { exists: false, unlocked: false, waitMs: 0, unsupported: true }; }
}

export const setup = (pin) => create(pin, blankData());

async function create(pin, fresh) {
  if (!pinOk(pin)) throw fail("bad_pin");
  if (!supported()) throw fail("no_storage");
  if (await getRec("meta")) throw fail("exists");
  const deviceKey = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(pin, salt, deviceKey);
  const blob = await seal(key, fresh);
  // One transaction, and `add` fails when a vault appeared meanwhile, so none is ever written over.
  await run("readwrite", (s) => { s.add({ id: "meta", salt, rounds: ROUNDS, fails: 0, until: 0 }); s.put({ id: "deviceKey", key: deviceKey }); s.put(blob); });
  aes = key; data = fresh;
  emit();
}

// { ok:true } or { ok:false, waitMs, left } (left: tries before the next delay starts)
export async function unlock(pin) {
  const meta = await getRec("meta");
  if (!meta) throw fail("none");
  const wait = (meta.until || 0) - Date.now();
  if (wait > 0) return { ok: false, waitMs: wait, left: 0 };
  if (!pinOk(pin)) return { ok: false, waitMs: 0, left: Math.max(0, 4 - meta.fails) };
  const fails = (meta.fails || 0) + 1;
  await putRec({ ...meta, fails, until: Date.now() + lockoutMs(fails) }); // counted before the try
  try {
    const deviceRec = await getRec("deviceKey");
    // The round count saved with the vault opens it, so a later raise of ROUNDS locks nobody out.
    const key = await deriveKey(pin, meta.salt, deviceRec.key, Number(meta.rounds) || ROUNDS);
    const blob = await getRec("blob");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: blob.iv, additionalData: aad() }, key, blob.ct);
    aes = key; data = normalise(JSON.parse(new TextDecoder().decode(plain)));
    await putRec({ ...meta, fails: 0, until: 0 });
    emit();
    return { ok: true };
  } catch (err) {
    return { ok: false, waitMs: Math.max(0, lockoutMs(fails)), left: Math.max(0, 4 - fails) };
  }
}

export function lock() {
  if (!isUnlocked()) return;
  aes = null; data = null;
  emit();
}

// For a backup (MP-7, D4). Both need the PIN each time, and leave the vault locked or open as they found it.
async function withPin(pin, work) {
  const wasOpen = isUnlocked();
  const r = await unlock(pin);
  if (!r.ok) return r;
  // The auto-lock can fire while unlock is still finishing: never carry on with nothing.
  if (!isUnlocked()) throw fail("locked");
  try { return { ok: true, ...(await work()) }; } finally { if (!wasOpen) lock(); }
}

export const copy = (pin) => withPin(pin, () => ({ data: normalise(JSON.parse(JSON.stringify(data))) }));

// Puts the entries of a backup on this phone. Without a vault, `pin` becomes its new PIN; with one, `pin` is its
// own PIN and only missing entries are added. Returns { ok:true, added } or what unlock returns.
export async function bring(pin, incoming) {
  const st = await status();
  if (st.unsupported) throw fail("no_storage");
  if (!st.exists) {
    const fresh = normalise(incoming);
    await create(pin, fresh);
    lock();
    return { ok: true, added: fresh.entries.length };
  }
  if (!pinOk(pin)) throw fail("bad_pin");
  return withPin(pin, async () => {
    let added = 0;
    await update((d) => { const next = merge(d, incoming); added = next.entries.length - d.entries.length; return next; });
    return { added };
  });
}

// work(copy) returns the new data; it is saved encrypted before it replaces the memory copy.
// Updates run one after another: two quick saves must not both start from the same copy, or the
// second would silently undo the first.
let updates = Promise.resolve();
export function update(work) {
  const run = async () => {
    if (!isUnlocked()) throw fail("locked");
    const next = normalise(work(normalise(JSON.parse(JSON.stringify(data)))));
    await putRec(await seal(aes, next));
    data = next;
    emit();
  };
  const job = updates.then(run, run);
  updates = job.catch(() => {});
  return job;
}

// Delete everything: the database, the key, the memory copy. Nothing is kept.
export async function wipe() {
  aes = null; data = null;
  try { (await dbp)?.close(); } catch (err) { /* closing is best effort */ }
  dbp = null;
  await new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(DB);
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    } catch (err) { resolve(); }
  });
  emit();
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) { hiddenAt = 0; lock(); }
  });
}
