// The device-only secret store (design 2.5): IndexedDB database "zimpost-secrets", kept apart from
// pieces, layout and config so export and sync (which read pieces only) can never carry it.
// Stores: "pending" (one sign-in in progress, keyed by state), "accounts" (sign-in tokens, slice 13b
// PR 2) and "keys" (the app key and the calendar links, see secrets.js; audit slice P3). Nothing here
// is ever logged, put in a backup or export, or sent anywhere except as a POST body to this app's own
// server.
const DB = "zimpost-secrets";
const STORES = { pending: "state", accounts: "id", keys: "id" };
let dbPromise = null;

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => {
          for (const [name, keyPath] of Object.entries(STORES)) {
            if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath });
          }
        };
        // "blocked" is not fatal: another tab is closing its old connection; success or error follows.
        req.onsuccess = () => {
          const db = req.result;
          // A newer version opened elsewhere: let it upgrade, and reopen on the next call.
          db.onversionchange = () => { db.close(); dbPromise = null; };
          db.onclose = () => { dbPromise = null; };
          resolve(db);
        };
        req.onerror = () => reject(fail("no_storage"));
      } catch (err) {
        reject(fail("no_storage"));
      }
    }).catch((err) => { dbPromise = null; throw err; });
  }
  return dbPromise;
}

async function run(store, mode, work) {
  if (!(store in STORES)) throw fail("bad_store");
  const db = await open();
  return new Promise((resolve, reject) => {
    let t = null;
    let req = null;
    try {
      t = db.transaction(store, mode);
      req = work(t.objectStore(store));
    } catch (err) {
      dbPromise = null;
      reject(fail("no_storage"));
      return;
    }
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(fail("no_storage"));
    t.onabort = () => reject(fail("no_storage"));
  });
}

export const get = (store, key) => run(store, "readonly", (s) => s.get(key)).then((v) => v || null);
export const all = (store) => run(store, "readonly", (s) => s.getAll()).then((v) => v || []);
export const put = (store, value) => run(store, "readwrite", (s) => s.put(value));
export const del = (store, key) => run(store, "readwrite", (s) => s.delete(key));
