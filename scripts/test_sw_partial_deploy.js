// Run with: jsc -m scripts/test_sw_partial_deploy.js (Node in CI). ZP2-8: install of a half-deployed release.
// The new manifest lists a file the host does not serve yet (404). Like a real Cache.addAll, the fake
// rejects on a 404, so the install must fail as a whole: the old release keeps its cache and keeps
// answering, no half-filled new cache is left behind, and the failure reaches the browser (the
// install promise passed to waitUntil rejects, so the worker never becomes "installed").
// sw.js is a classic worker script: it is read and run against fake worker globals.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } else print("ok  " + n); };
const ORIGIN = "https://zp.test";
const FILES = { "index.html": "1", "js/app.js": "2", "js/widgets/notes.js": "3", "_headers": "4" };

const path = (k) => {
  let u = typeof k === "string" ? k : k.url;
  if (u.startsWith(ORIGIN)) u = u.slice(ORIGIN.length + 1);
  return u.replace(/^\.\//, "").replace(/\?.*$/, "");
};

function world(missing, manifestStatus = 200) {
  const store = new Map();
  store.set("myday-A", new Map([["", "myday-A:shell"], ["index.html", "myday-A:index.html"], ["js/app.js", "myday-A:js/app.js"]]));
  const fakeCache = (name) => ({
    // Cache.addAll semantics: any non-OK response rejects the whole call; real browsers store nothing then.
    addAll: async (reqs) => {
      const got = reqs.map((r) => path(r));
      if (got.some((p) => missing.includes(p))) throw new TypeError("addAll: a request failed with status 404");
      for (const p of got) store.get(name).set(p, `${name}:${p}`);
    },
    match: async (req) => store.get(name).get(path(req)),
  });
  const caches = {
    open: async (name) => { if (!store.has(name)) store.set(name, new Map()); return fakeCache(name); },
    keys: async () => [...store.keys()],
    delete: async (name) => store.delete(name),
  };
  const fetched = [];
  const fetchFn = async (u) => {
    fetched.push(typeof u === "string" ? u : u.url);
    if (String(typeof u === "string" ? u : u.url).includes("asset-manifest")) {
      if (manifestStatus !== 200) throw new Error("manifest status " + manifestStatus);
      return { json: async () => ({ version: "B", files: FILES }) };
    }
    return { fromNetwork: path(u) };
  };
  return { store, caches, fetchFn, fetched };
}

function worker(version, w) {
  const on = {};
  const self = {
    location: { href: `${ORIGIN}/sw.js?v=${version}`, origin: ORIGIN },
    addEventListener: (t, f) => { on[t] = f; },
    clients: { matchAll: async () => [], claim: async () => {} },
    skipWaiting: async () => { self.skipped = (self.skipped || 0) + 1; },
  };
  const run = new Function("self", "caches", "fetch", "Request", "MessageChannel", "setTimeout", "clearTimeout", read("site/sw.js"));
  run(self, w.caches, w.fetchFn, class { constructor(u) { this.url = u; } }, class {}, () => 0, () => {});
  const fire = (type, ev) => { let p = null; on[type]({ ...ev, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }); return p; };
  return { self, fire };
}
const settled = async (p) => { try { await p; return "resolved"; } catch (e) { return "rejected"; } };

// 1. One file of the new release is 404: install rejects, old cache intact, new cache holds no files.
{
  const w = world(["js/widgets/notes.js"]);
  const b = worker("B", w);
  eq(await settled(b.fire("install", {})), "rejected", "install is reported as failed when one file is 404");
  eq([...w.store.get("myday-A").keys()], ["", "index.html", "js/app.js"], "old release cache is untouched");
  eq(w.store.has("myday-B") ? [...w.store.get("myday-B").keys()] : [], [], "no files are kept in the new cache after the failed install");
  eq(b.self.skipped || 0, 0, "a failed install never takes over");
  // The old worker (version A) keeps answering from its own cache.
  const a = worker("A", w);
  const hit = await a.fire("fetch", { request: { method: "GET", url: `${ORIGIN}/js/app.js`, mode: "no-cors" } });
  eq(hit, "myday-A:js/app.js", "old worker still answers from the old release");
  const shell = await a.fire("fetch", { request: { method: "GET", url: `${ORIGIN}/`, mode: "navigate" } });
  eq(shell, "myday-A:shell", "old worker still serves the shell page");
  eq([...w.store.keys()].includes("myday-A"), true, "the old cache is still listed");
}

// 2. The manifest itself is unreachable: install rejects, old cache intact.
{
  const w = world([], 503);
  const b = worker("B", w);
  eq(await settled(b.fire("install", {})), "rejected", "install fails when the manifest cannot be fetched");
  eq([...w.store.keys()], ["myday-A"], "no new cache is created without a manifest");
}

// 3. Control: with every file present the same install succeeds and waits (no take-over).
{
  const w = world([]);
  const b = worker("B", w);
  eq(await settled(b.fire("install", {})), "resolved", "control: a complete release installs");
  eq([...w.store.get("myday-B").keys()].sort(), ["", "checkup/", "index.html", "js/app.js", "js/widgets/notes.js"].sort(), "control: new cache holds the listed files, not the skipped ones");
  eq(b.self.skipped || 0, 0, "control: an installed release waits for a clean page");
  eq([...w.store.keys()].sort(), ["myday-A", "myday-B"], "control: both release caches exist while it waits");
}

print(bad === 0 ? "test_sw_partial_deploy: all passed" : bad + " FAILED");
if (bad) throw new Error("test_sw_partial_deploy failed");
