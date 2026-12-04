// Runs with: jsc -m scripts/test_daily.js (macOS, no Node). Pure parts of functions/api/daily.js and the
// request gate. No network request is made; the live fetch is proven on a Pages preview deploy.
import { onRequest, clean, pickDate } from "../functions/api/daily.js";

class Res {
  constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; this.headers = new Map(Object.entries((init && init.headers) || {})); }
}
globalThis.Response = Res;
globalThis.Request = class { constructor(url) { this.url = url; } };
if (typeof TextEncoder === "undefined") {
  globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
}
if (typeof URL === "undefined") {
  globalThis.URL = class { constructor(u) { const m = /^(\w+:)\/\/([^/:@]+)(:\d+)?(\/.*)?$/.exec(String(u)); if (!m) throw new Error("bad url"); this.protocol = m[1]; this.hostname = m[2]; this.port = m[3] ? m[3].slice(1) : ""; this.username = ""; this.href = String(u); } };
}
let calls = 0;
globalThis.fetch = async () => { calls++; throw new Error("no network in tests"); };
const env = { APP_KEY: "k-test" };
const req = (method, key, body = "{}") => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => body });
let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const status = async (r) => (await onRequest({ request: r, env })).status;

eq("GET is refused", await status(req("GET", "k-test")), 405);
eq("no key is 401", await status(req("POST", "")), 401);
eq("wrong key is 401", await status(req("POST", "nope")), 401);
eq("bad JSON is 400", await status(req("POST", "k-test", "{x")), 400);
eq("nothing fetched for refused requests", calls, 0);

const now = new Date("2026-12-04T10:00:00Z");
eq("no date means today (UTC)", pickDate(undefined, now), "2026-12-04");
eq("a date within two days is kept", pickDate("2026-12-05", now), "2026-12-05");
eq("a far date falls back to today", pickDate("2025-01-01", now), "2026-12-04");
eq("an impossible date falls back to today", pickDate("2026-02-31", now), "2026-12-04");
eq("junk falls back to today", pickDate("../etc", now), "2026-12-04");

const feed = {
  image: { title: "File:Aurora.jpg", thumbnail: { source: "https://upload.wikimedia.org/x/640px-Aurora.jpg" },
    description: { text: "<b>An aurora</b> over a lake" }, artist: { text: "Jane Doe" }, license: { type: "CC BY-SA 4.0" },
    file_page: "https://commons.wikimedia.org/wiki/File:Aurora.jpg" },
  onthisday: [{ year: 1991, text: "A thing happened." }, { text: "No year" }, { year: 1900, text: "" }, ...Array.from({ length: 8 }, (_, i) => ({ year: 1800 + i, text: "Event " + i }))],
};
const got = clean(feed);
eq("picture facts", got.picture, { src: "https://upload.wikimedia.org/x/640px-Aurora.jpg", title: "Aurora.jpg", description: "An aurora over a lake", artist: "Jane Doe", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Aurora.jpg" });
eq("history keeps five valid lines", [got.history.length, got.history[0].year], [5, 1991]);
eq("a picture from another host is dropped", clean({ image: { thumbnail: { source: "https://evil.example/a.jpg" } }, onthisday: [] }), null);
eq("the thumb host is accepted", clean({ image: { thumbnail: { source: "https://thumb.wikimedia.org/a/960px-a.jpg?utm_source=x" } }, onthisday: [] }).picture.src, "https://thumb.wikimedia.org/a/960px-a.jpg?utm_source=x");
eq("nothing usable is null", clean({}), null);
eq("not an object is null", clean("x"), null);

if (failed) throw new Error(`${failed} failed`);
print("all passed");
