// Runs with: jsc -m scripts/test_function.js (macOS, no Node). Exercises functions/api/calendar.js
// guard paths with minimal stand-ins for Request and Response. Real fetches are not made.
// Proof against a Pages preview deploy (done item 4) is still done with curl.
import { onRequest } from "../functions/api/calendar.js";

globalThis.Response = class { constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; } };
if (typeof TextEncoder === "undefined") {
  globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
}
if (typeof URL === "undefined") {
  globalThis.URL = class {
    constructor(s) {
      const m = /^(https?:)\/\/([^\/:?#@]+)(?::(\d+))?/.exec(s);
      if (!m) throw new TypeError("bad url");
      this.protocol = m[1]; this.hostname = m[2]; this.port = m[3] || ""; this.username = ""; this.password = "";
    }
  };
}
const env = { APP_KEY: "k-test" };
const req = (method, key, body) => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => (typeof body === "string" ? body : JSON.stringify(body || {})) });
const ok = { source: "gmail", mode: "show", from: "2026-12-01", to: "2026-12-10" };
let failed = 0;
async function expect(label, request, status, code) {
  const res = await onRequest({ request, env });
  const pass = res.status === status && (!code || JSON.parse(res.body).error === code);
  if (!pass) failed++;
  print(pass ? "ok  " : "FAIL", label, "->", res.status, pass ? "" : `(wanted ${status})`);
}
await expect("GET is refused", req("GET", "k-test", ok), 405);
await expect("no key is 401", req("POST", "", { ...ok, link: "https://calendar.google.com/x.ics" }), 401);
await expect("wrong key is 401", req("POST", "nope", { ...ok, link: "https://calendar.google.com/x.ics" }), 401);
await expect("bad JSON is 400", req("POST", "k-test", "{not json"), 400);
await expect("host not on the list is 400", req("POST", "k-test", { ...ok, link: "https://evil.example.com/x.ics" }), 400);
await expect("plain http is 400", req("POST", "k-test", { ...ok, link: "http://calendar.google.com/x.ics" }), 400);
await expect("not a link is 400", req("POST", "k-test", { ...ok, link: "nonsense" }), 400);
await expect("source id with capitals or spaces is 400", req("POST", "k-test", { ...ok, source: "Bad Id", link: "https://calendar.google.com/x.ics" }), 400);
await expect("source id over 40 characters is 400", req("POST", "k-test", { ...ok, source: "c".repeat(41), link: "https://calendar.google.com/x.ics" }), 400);
await expect("source id that is not text is 400", req("POST", "k-test", { ...ok, source: 7, link: "https://calendar.google.com/x.ics" }), 400);
await expect("new list id passes, then its host not on the list is 400 not_allowed", req("POST", "k-test", { ...ok, source: "c-0a1b2c3d4e5f", link: "https://evil.example.com/x.ics" }), 400, "not_allowed");
await expect("span over 62 days is 400", req("POST", "k-test", { ...ok, to: "2027-03-01", link: "https://calendar.google.com/x.ics" }), 400);
await expect("body over 8 KB is 400", req("POST", "k-test", JSON.stringify({ ...ok, link: "https://calendar.google.com/" + "a".repeat(9000) })), 400);
if (failed) throw new Error(`${failed} failed`);
