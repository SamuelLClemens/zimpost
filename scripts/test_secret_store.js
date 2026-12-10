// Run with: jsc -m scripts/test_secret_store.js (Node in CI). Audit slice P3: the app key and the
// calendar links move from plain localStorage (myday.store "secrets") into the secret store
// (secret-db.js, store "keys"). Cases: old layout through the real modules, fresh install, old
// layout, a move that stops halfway, storage that throws, a stale plain copy written back by an
// older window. Every value here is made up for the test; none is a real key or calendar link.
import "./jsc_shims.js";
import "./jsc_strings.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const tick = () => new Promise((r) => Promise.resolve().then(r));

const KEY1 = "test-app-key-one";
const KEY2 = "test-app-key-two";
const LA = "https://calendar.google.com/test-only/fake-a.ics";
const LB = "https://outlook.live.com/test-only/fake-b.ics";
const LC = "https://outlook.office365.com/test-only/fake-c.ics";

// ---------- A minimal IndexedDB stand-in (callbacks on microtasks, values cloned like the real one).
const idbData = new Map();   // db name -> Map(store -> Map(key -> value))
globalThis.indexedDB = {
  open(name, version) {
    const req = {};
    Promise.resolve().then(() => {
      let fresh = false;
      if (!idbData.has(name)) { idbData.set(name, new Map()); fresh = true; }
      const stores = idbData.get(name);
      const keyPaths = new Map();
      const db = {
        objectStoreNames: { contains: (s) => stores.has(s) },
        createObjectStore: (s, opts) => { stores.set(s, new Map()); keyPaths.set(s, opts.keyPath); },
        close() {},
        transaction(s) {
          if (!stores.has(s)) throw new Error("NotFoundError");
          const t = {};
          const rows = stores.get(s);
          const kp = keyPaths.get(s) || "id";
          const op = (fn) => { const r = {}; r.result = fn(); return r; };
          t.objectStore = () => ({
            get: (k) => op(() => clone(rows.get(k))),
            getAll: () => op(() => [...rows.values()].map(clone)),
            put: (v) => op(() => { rows.set(v[kp], clone(v)); return v[kp]; }),
            delete: (k) => op(() => { rows.delete(k); }),
          });
          Promise.resolve().then(() => t.oncomplete && t.oncomplete());
          return t;
        },
      };
      req.result = db;
      if (fresh && req.onupgradeneeded) req.onupgradeneeded();
      // Remember key paths for stores made in an earlier open.
      for (const s of stores.keys()) if (!keyPaths.has(s)) keyPaths.set(s, s === "pending" ? "state" : "id");
      req.onsuccess && req.onsuccess();
    });
    return req;
  },
};

// ---------- localStorage holding an install of the old layout (release before P3).
const disk = {};
globalThis.localStorage = {
  getItem: (k) => (k in disk ? disk[k] : null),
  setItem: (k, v) => { disk[k] = String(v); },
  removeItem: (k) => { delete disk[k]; },
};
disk["myday.store"] = JSON.stringify({
  schema: 14, places: [], quiz: { state: "none" },
  layout: { schema: 1, mode: "stack", cards: [] },
  calendars: [{ id: "gmail", name: "Gmail", colour: "sky", kind: "link", enabled: true }],
  secrets: { appKey: KEY1, links: { gmail: LA } },
});

const ss = await import("../site/js/lib/save-state.js");
const secrets = await import("../site/js/lib/secrets.js");

// ---------- 1. Old layout through the real store.js and secret-db.js.
eq(await secrets.ready(), "moved", "real: old layout moved");
eq(secrets.appKey(), KEY1, "real: app key kept");
eq(secrets.link("gmail"), LA, "real: calendar link kept");
eq(secrets.linkHost("gmail"), "calendar.google.com", "real: host shown");
const keys = () => idbData.get("zimpost-secrets").get("keys");
eq(keys().get("app-key").value, KEY1, "real: key in the secret store");
eq(keys().get("link:gmail").value, LA, "real: link in the secret store");
eq(keys().has("migrated"), true, "real: marker written");
const plainNow = () => JSON.parse(disk["myday.store"]);
eq("secrets" in plainNow(), false, "real: plain copy removed from disk");
eq(plainNow().calendars.length, 1, "real: the calendar list is untouched");
eq(disk["myday.store"].includes(KEY1) || disk["myday.store"].includes("test-only"), false, "real: no value left in plain storage");

eq(await secrets.setLink("work", LC), true, "real: new link saved");
eq(keys().get("link:work").value, LC, "real: new link in the secret store");
eq(await secrets.setAppKey(""), true, "real: key removed");
eq(keys().has("app-key"), false, "real: key record deleted");
eq(secrets.appKey(), "", "real: no key after removal");
eq(disk["myday.store"].includes("test-only"), false, "real: still nothing in plain storage");

// ---------- A controllable secret store and plain store for the remaining cases.
function fakeDb() {
  const rows = new Map();
  const f = { rows, failAll: false, failPutAt: 0, puts: 0, corrupt: false };
  const no = () => { const e = new Error("no_storage"); e.code = "no_storage"; return e; };
  f.api = {
    get: async (s, k) => { if (f.failAll) throw no(); return clone(rows.get(k)) || null; },
    all: async () => {
      if (f.failAll) throw no();
      return [...rows.values()].map((r) => (f.corrupt && typeof r.value === "string" ? { ...r, value: r.value + "x" } : clone(r)));
    },
    put: async (s, v) => { if (f.failAll) throw no(); f.puts++; if (f.failPutAt && f.puts === f.failPutAt) throw no(); rows.set(v.id, clone(v)); },
    del: async (s, k) => { if (f.failAll) throw no(); rows.delete(k); },
  };
  return f;
}
function fakeStore(initial) {
  const f = { data: clone(initial) || {}, failWrite: false };
  f.api = {
    get: (k) => (k in f.data ? clone(f.data[k]) : null),
    set: (k, v) => { if (f.failWrite) return false; f.data[k] = clone(v); return true; },
    remove: (k) => { if (f.failWrite) return false; delete f.data[k]; return true; },
  };
  return f;
}
const recordValues = (db) => Object.fromEntries([...db.rows.values()].filter((r) => r.id !== "migrated").map((r) => [r.id, r.value]));
const oldLayout = () => ({ secrets: { appKey: KEY1, links: { a: LA, b: LB } } });

// ---------- 2. Fresh install: nothing anywhere.
{
  const db = fakeDb(); const st = fakeStore({});
  eq(await secrets._restart({ db: db.api, store: st.api }), "moved", "fresh: done");
  eq(secrets.appKey(), "", "fresh: no key");
  eq(db.rows.has("migrated"), true, "fresh: marker written, so a later plain copy is never read");
  eq(recordValues(db), {}, "fresh: no secret records");
  eq(await secrets.setAppKey(KEY1), true, "fresh: key saved");
  eq(recordValues(db), { "app-key": KEY1 }, "fresh: key in the secret store");
  eq("secrets" in st.data, false, "fresh: nothing written in plain text");
}

// ---------- 3. Old layout.
{
  const db = fakeDb(); const st = fakeStore(oldLayout());
  eq(await secrets._restart({ db: db.api, store: st.api }), "moved", "old: moved");
  eq(recordValues(db), { "app-key": KEY1, "link:a": LA, "link:b": LB }, "old: every value copied");
  eq("secrets" in st.data, false, "old: plain copy removed");
  eq([secrets.appKey(), secrets.link("a"), secrets.link("b")], [KEY1, LA, LB], "old: values readable");
}

// ---------- 4. Move stops halfway (the second write fails, as if the app was closed).
{
  const db = fakeDb(); const st = fakeStore(oldLayout());
  db.failPutAt = 2;
  eq(await secrets._restart({ db: db.api, store: st.api }), "kept", "halfway: reported as kept");
  eq(st.data.secrets, oldLayout().secrets, "halfway: plain copy left exactly as it was");
  eq(db.rows.has("migrated"), false, "halfway: no marker");
  eq(Object.keys(recordValues(db)).length, 1, "halfway: only the first value reached the store");
  eq([secrets.appKey(), secrets.link("b")], [KEY1, LB], "halfway: values still usable this visit");
  db.failPutAt = 0;
  eq(await secrets._restart({ db: db.api, store: st.api }), "moved", "halfway: next start finishes");
  eq(recordValues(db), { "app-key": KEY1, "link:a": LA, "link:b": LB }, "halfway: all values after retry");
  eq("secrets" in st.data, false, "halfway: plain copy removed after retry");
}

// ---------- 4b. Marker written, plain delete fails (storage throws at the last step).
{
  const db = fakeDb(); const st = fakeStore(oldLayout());
  st.failWrite = true;
  eq(await secrets._restart({ db: db.api, store: st.api }), "moved", "last step: values moved");
  eq("secrets" in st.data, true, "last step: plain copy still there");
  st.failWrite = false;
  eq(await secrets._restart({ db: db.api, store: st.api }), "store", "last step: next start reads the store");
  eq("secrets" in st.data, false, "last step: plain copy removed on the next start");
  eq(secrets.link("a"), LA, "last step: link kept");
}

// ---------- 5. Secret store throws (private mode, blocked storage).
{
  ss.reset();
  const db = fakeDb(); const st = fakeStore(oldLayout());
  db.failAll = true;
  eq(await secrets._restart({ db: db.api, store: st.api }), "fallback", "throws: falls back");
  eq([secrets.appKey(), secrets.link("a")], [KEY1, LA], "throws: plain copy used this visit");
  eq(st.data.secrets, oldLayout().secrets, "throws: plain copy kept for the next try");
  eq(await secrets.setAppKey(KEY2), false, "throws: new key not saved");
  eq(secrets.appKey(), KEY2, "throws: new key kept in memory");
  eq(ss.isPending(), true, "throws: Not saved bar shown");
  eq(st.data.secrets.appKey, KEY1, "throws: new key never written in plain text");
  eq(ss.message().includes("test"), false, "throws: bar text holds no value");
  await secrets.setLink("b", "");
  eq("b" in st.data.secrets.links, false, "throws: a removal also leaves the plain copy");
  db.failAll = false;
  await ss.retryAll();
  eq(ss.isPending(), false, "throws: retry saved it");
  eq(recordValues(db), { "app-key": KEY2, "link:a": LA }, "throws: new key and kept link in the store, removed link gone");
  eq("secrets" in st.data, false, "throws: plain copy removed once the store works");
}

// ---------- 5b. Read-back differs from what was written: nothing is removed.
{
  ss.reset();
  const db = fakeDb(); const st = fakeStore(oldLayout());
  db.corrupt = true;
  eq(await secrets._restart({ db: db.api, store: st.api }), "kept", "read-back: mismatch keeps plain");
  eq(st.data.secrets, oldLayout().secrets, "read-back: plain copy untouched");
  eq(db.rows.has("migrated"), false, "read-back: no marker");
}

// ---------- 6. An older window writes its stale plain copy back after the move.
{
  const db = fakeDb(); const st = fakeStore({});
  db.rows.set("app-key", { id: "app-key", value: KEY2 });
  db.rows.set("migrated", { id: "migrated", at: 1 });
  st.data.secrets = { appKey: KEY1, links: { a: LA } };
  eq(await secrets._restart({ db: db.api, store: st.api }), "store", "stale: store wins");
  eq([secrets.appKey(), secrets.link("a")], [KEY2, ""], "stale: plain values ignored after the move");
  eq("secrets" in st.data, false, "stale: plain copy deleted");
}

// ---------- 7. Odd plain data never breaks the start.
{
  const db = fakeDb(); const st = fakeStore({ secrets: { appKey: 42, links: ["x"] } });
  eq(await secrets._restart({ db: db.api, store: st.api }), "moved", "odd: start completes");
  eq([secrets.appKey(), recordValues(db)], ["", {}], "odd: nothing invalid stored");
}

print(bad ? bad + " FAILED" : "secret store: all ok");
