// Run with: jsc -m scripts/test_update.js (no Node on this machine).
// Update delivery with unsaved input: a new release waits, the old cache stays, and the move
// (take-over, old-cache removal, reload) happens only once every window is clean.
// sw.js is a classic worker script: it is read and run against fake worker globals.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const tick = async () => { for (let i = 0; i < 20; i++) await null; };
const ORIGIN = "https://zp.test";

// ---- worker side ----
const store = new Map();   // cache name -> Map(path -> body)
const path = (k) => {
  let u = typeof k === "string" ? k : k.url;
  if (u.startsWith(ORIGIN)) u = u.slice(ORIGIN.length + 1);
  return u.replace(/^\.\//, "").replace(/\?.*$/, "");
};
const fakeCache = (name) => ({
  addAll: async (reqs) => { for (const r of reqs) store.get(name).set(path(r), `${name}:${path(r)}`); },
  match: async (req) => store.get(name).get(path(req)),
});
const caches = {
  open: async (name) => { if (!store.has(name)) store.set(name, new Map()); return fakeCache(name); },
  keys: async () => [...store.keys()],
  delete: async (name) => store.delete(name),
};
const timers = [];
const fakeTimeout = (fn) => { timers.push(fn); return timers.length; };
class Channel {
  constructor() {
    this.port1 = { onmessage: null };
    this.port2 = { postMessage: (d) => { if (this.port1.onmessage) this.port1.onmessage({ data: d }); } };
  }
}
const asked = [];
const win = (id, mode, path = "/") => ({ id, url: `${ORIGIN}${path}`, postMessage: (msg, ports) => {
  asked.push(id);
  if (msg.type === "zp-dirty?" && mode !== "silent") ports[0].postMessage({ dirty: mode === "dirty" });
} });

function worker(version, wins) {
  const on = {};
  const self = {
    location: { href: `${ORIGIN}/sw.js?v=${version}`, origin: ORIGIN },
    addEventListener: (t, f) => { on[t] = f; },
    clients: { matchAll: async (o) => (o && o.includeUncontrolled ? wins : []), claim: async () => { self.claimed = true; } },
    skipWaiting: async () => { self.skipped = (self.skipped || 0) + 1; },
  };
  const fetchFn = async (u) => ({ json: async () => ({ version, files: { "index.html": "1", "js/app.js": "2", "js/widgets/notes.js": "3", "_headers": "4" } }) });
  const run = new Function("self", "caches", "fetch", "Request", "MessageChannel", "setTimeout", "clearTimeout", read("site/sw.js"));
  run(self, caches, fetchFn, class { constructor(u) { this.url = u; } }, Channel, fakeTimeout, () => {});
  const fire = async (type, ev) => { let p = null; on[type]({ ...ev, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }); return p; };
  return { self, fire };
}

// Old release A is active with its cache.
store.set("myday-A", new Map([["index.html", "myday-A:index.html"], ["js/widgets/notes.js", "myday-A:js/widgets/notes.js"]]));
store.set("other", new Map());
const wins = [win("w1", "dirty")];
const b = worker("B", wins);
await b.fire("install", {});
eq([...store.get("myday-B").keys()].sort(), ["", "checkup/", "index.html", "js/app.js", "js/widgets/notes.js"], "install caches the release, not _headers");
eq(b.self.skipped || 0, 0, "install does not take over");
eq(store.has("myday-A"), true, "old cache kept while waiting");

// The old worker still answers from its own release while B waits (no mixed files).
const a = worker("A", wins);
const res = await a.fire("fetch", { request: { method: "GET", url: `${ORIGIN}/js/widgets/notes.js`, mode: "cors" } });
eq(await res, "myday-A:js/widgets/notes.js", "old page gets the old widget file");

const ask = (w, data, id) => w.fire("message", { data: { type: "zp-activate", ...data }, source: { id } });
await ask(b, { dirty: true }, "w1");
eq(b.self.skipped || 0, 0, "asking window with unsaved input: no take-over");
await ask(b, {}, "w1");
eq(b.self.skipped || 0, 0, "a request without its own state: no take-over");

const pair = worker("P", [win("w1", "clean"), win("w2", "dirty")]);
asked.length = 0;
await ask(pair, { dirty: false }, "w1");
eq(pair.self.skipped || 0, 0, "another window with unsaved input: no take-over");
eq(asked, ["w2"], "only the other windows are asked");

wins[0] = win("w1", "clean");
asked.length = 0;
await ask(b, { dirty: false }, "w1");
eq(b.self.skipped, 1, "one clean window: take-over");
eq(asked, [], "one window needs no question (no worker-to-page round trip)");

// An open window of the tales section (own worker, own version line) is never asked and never blocks a Zimpost update.
const withTales = worker("T", [win("w1", "clean"), win("t1", "dirty", "/tales/"), win("t2", "silent", "/tales/")]);
asked.length = 0;
await ask(withTales, { dirty: false }, "w1");
eq(withTales.self.skipped, 1, "dirty and silent tales windows do not hold back a Zimpost update");
eq(asked, [], "tales windows are not asked");
const talesFetch = await worker("A", wins).fire("fetch", { request: { method: "GET", url: `${ORIGIN}/tales/`, mode: "navigate" } });
eq(talesFetch, null, "a /tales/ request is left to the network and the tales worker");

const c = worker("C", [win("w1", "clean"), win("w2", "silent")]);
const pending = ask(c, { dirty: false }, "w1");
await tick();
timers.splice(0).forEach((fn) => fn());
await pending;
eq(c.self.skipped || 0, 0, "a window that does not answer counts as unsaved");

const d = worker("D", [win("w1", "dirty")]);
await ask(d, { dirty: true, force: true }, "w1");
eq(d.self.skipped, 1, "the person's own tap moves their dirty window");
const e = worker("E", [win("w1", "dirty"), win("w2", "dirty")]);
await ask(e, { dirty: true, force: true }, "w1");
eq(e.self.skipped || 0, 0, "a tap never moves another dirty window");
await e.fire("message", { data: { type: "other" }, source: { id: "w1" } });
eq(e.self.skipped || 0, 0, "unknown messages ignored");

await b.fire("activate", {});
eq([...store.keys()].sort(), ["myday-B", "other"], "activate removes old release caches only");
eq(b.self.claimed, true, "activate claims the pages");

// ---- page side ----
function page({ controller = true, dirty = false, waiting = null } = {}) {
  const st = { dirty, reloads: 0, ready: null, versions: [], posted: [] };
  const on = {};
  const docOn = {};
  const mk = (v, state) => {
    const w = { scriptURL: `${ORIGIN}/sw.js?v=${v}`, state, on: {}, addEventListener: (t, f) => { w.on[t] = f; }, postMessage: (m) => st.posted.push(m) };
    return w;
  };
  const reg = { active: controller ? mk("A", "activated") : null, installing: null, waiting: waiting ? mk(waiting, "installed") : null, on: {},
    addEventListener: (t, f) => { reg.on[t] = f; } };
  st.reg = reg;
  st.mk = mk;
  const sw = {
    controller: controller ? {} : null,
    register: async () => { if (!st.registered) { st.registered = true; if (!reg.waiting) reg.installing = mk("B", "installing"); } return reg; },
    addEventListener: (t, f) => { on[t] = f; },
    startMessages: () => { st.started = true; },
  };
  Object.defineProperty(globalThis, "navigator", { value: { serviceWorker: sw }, configurable: true, writable: true });
  globalThis.document = { visibilityState: "visible", addEventListener: (t, f) => { docOn[t] = f; } };
  globalThis.location = { reload: () => { st.reloads++; } };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ version: "B" }) });
  st.installed = () => { const w = reg.installing; reg.installing = null; w.state = "installed"; reg.waiting = w; w.on.statechange(); };
  st.controllerchange = () => on.controllerchange();
  st.ask = () => { let got = null; on.message({ data: { type: "zp-dirty?" }, ports: [{ postMessage: (x) => { got = x; } }] }); return got; };
  st.visibility = (v) => { document.visibilityState = v; docOn.visibilitychange(); };
  st.opts = { onVersion: (v) => st.versions.push(v), onReady: (fn) => { st.ready = fn; }, isDirty: () => st.dirty };
  return st;
}
const { initUpdates } = await import("../site/js/lib/update.js");

// A restore preview or a running restore holds the update, even against a tap on the chip.
{
  let held = true;
  const h = page({ dirty: true });
  initUpdates({ ...h.opts, isHeld: () => held });
  await tick();
  h.installed();
  h.ready();
  eq(h.posted, [], "a tap while held asks nothing");
  h.controllerchange();
  eq(h.reloads, 0, "a take-over while held never reloads");
  h.ready();
  eq(h.reloads, 0, "nor does the chip after it");
  held = false;
  h.ready();
  eq(h.reloads, 1, "once released the chip reloads");
}

// MP-7: a repair that asks for a reload never answers, so startup does not go on with stale data.
{
  const safety = await import("../site/js/lib/safety-copy.js");
  let reloads = 0, answered = false;
  globalThis.location = { reload: () => { reloads++; } };
  safety.repair({ store: { get: () => ({ at: 1 }), onDisk: () => false }, pieces: {}, copies: {} }).then(() => { answered = true; });
  for (let i = 0; i < 5; i++) await tick();
  eq([reloads, answered], [1, false], "repair waits for the reload");
}

// (1) Typed text survives a new release: no take-over request, no reload, the chip instead.
let p = page({ dirty: true });
initUpdates(p.opts);
await tick();
eq(p.started, true, "page listens for the worker's question");
p.installed();
eq(p.posted, [], "dirty page does not ask the new worker to take over");
eq(typeof p.ready, "function", "dirty page shows Update ready");
eq(p.ask(), { dirty: true }, "page answers dirty");
eq(p.reloads, 0, "no reload while dirty");
p.visibility("visible");
await tick();
eq(p.posted, [], "returning while still dirty does not move");

// (2) Clean later: leaving the app asks the worker; the reload follows the take-over.
p.dirty = false;
eq(p.ask(), { dirty: false }, "page answers clean");
p.visibility("hidden");
eq(p.posted, [{ type: "zp-activate", dirty: false, force: false }], "clean page asks on leaving the app");
eq(p.reloads, 0, "no reload before the take-over");
p.controllerchange();
eq(p.reloads, 1, "reload after the take-over");

// (3) A clean page moves without any tap.
p = page();
initUpdates(p.opts);
await tick();
eq(p.versions, ["A"], "version line shows the running release");
p.installed();
eq(p.posted, [{ type: "zp-activate", dirty: false, force: false }], "clean page asks at once");
p.controllerchange();
eq(p.reloads, 1, "clean page reloads into the new release");

// Chip tap while dirty: the person's choice, reload even with unsaved input.
p = page({ dirty: true });
initUpdates(p.opts);
await tick();
p.installed();
p.ready();
eq(p.posted, [{ type: "zp-activate", dirty: true, force: true }], "tap asks with force");
p.controllerchange();
eq(p.reloads, 1, "tap reloads");

// Another window moved the worker while this page became dirty in between: keep the text.
p = page({ dirty: true });
initUpdates(p.opts);
await tick();
p.controllerchange();
eq(p.reloads, 0, "unasked take-over never reloads a dirty page");
eq(typeof p.ready, "function", "it offers the chip instead");

// A worker left waiting by an earlier visit is picked up on start.
p = page({ waiting: "B" });
initUpdates(p.opts);
await tick();
eq(p.posted, [{ type: "zp-activate", dirty: false, force: false }], "earlier waiting worker asked on start");

// First install: nothing to take over and nothing to reload.
p = page({ controller: false });
initUpdates(p.opts);
await tick();
p.installed();
eq(p.posted, [], "first install is not asked");
p.reg.active = p.reg.waiting; p.reg.waiting = null;
p.controllerchange();
eq(p.reloads, 0, "first install does not reload");
eq(p.versions.slice(-1), ["B"], "first install shows its version");

print(bad ? bad + " FAILED" : "update delivery: all ok");
if (bad) throw new Error("test_update failed");
// The repair check loads pieces.js, whose BroadcastChannel keeps Node alive (as in test_backup.js).
quit(0);
