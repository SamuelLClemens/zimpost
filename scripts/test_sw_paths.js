// Run with: jsc -m scripts/test_sw_paths.js (no Node on this machine).
// The offline worker treats an address the same whether or not its letters are written as %XX.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (a !== b) { bad++; print("FAIL " + n + ": " + a); } };
const ORIGIN = "https://zp.test";
const files = new Map([["/", "shell"], ["/checkup/", "checkup"], ["/js/app.js", "app"]]);
const key = (k) => {
  const u = typeof k === "string" ? k : k.url;
  return new URL(u === "./" ? "/" : u, ORIGIN).pathname;
};
const caches = { open: async () => ({ match: async (req) => files.get(key(req)) }) };
const on = {};
const self = { location: { href: `${ORIGIN}/sw.js?v=A`, origin: ORIGIN }, addEventListener: (t, f) => { on[t] = f; } };
new Function("self", "caches", "fetch", read("site/sw.js"))(self, caches, async () => { throw new Error("offline"); });

// "none": the worker leaves the request to the browser.
async function answer(path, mode = "navigate") {
  let p = "none";
  on.fetch({ request: { method: "GET", url: ORIGIN + path, mode }, respondWith: (x) => { p = x; } });
  try { return await p; } catch (e) { return "error"; }
}
for (const path of ["/oauth/", "/%6Fauth/", "/o%61uth", "/tales/", "/%74ales/", "/t%61les", "/%73w.js", "/asset-manifest%2Ejson"]) {
  eq(await answer(path), "none", "not answered " + path);
}
eq(await answer("/checkup/?x=1"), "checkup", "plain checkup");
eq(await answer("/%63heckup/?x=1"), "checkup", "written-out checkup");
eq(await answer("/j%73/app.js", "cors"), "app", "written-out file");
eq(await answer("/%2563heckup/"), "shell", "a double form is not decoded");
eq(await answer("/nowhere/"), "shell", "unknown page offline");
print(bad ? `${bad} failed` : "sw paths ok");
if (bad) throw new Error("sw paths test failed");
