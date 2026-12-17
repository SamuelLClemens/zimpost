// Runs with: jsc -m scripts/test_news_live.js. Pure parts and the gate of functions/api/search.js and
// functions/api/placepic.js. No network request is made.

class Res { constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; this.headers = new Map(Object.entries((init && init.headers) || {})); } }
globalThis.Response = Res;
globalThis.Request = class { constructor(url) { this.url = url; } };
if (typeof TextEncoder === "undefined") globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
if (typeof URLSearchParams === "undefined") globalThis.URLSearchParams = class { constructor(o) { this.o = o; } toString() { return Object.entries(this.o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"); } };
if (typeof URL === "undefined") {
  globalThis.URL = class { constructor(u) { const m = /^(\w+:)\/\/([^/:@?#]+)(:\d+)?([^?#]*)/.exec(String(u)); if (!m) throw new Error("bad url"); this.protocol = m[1]; this.hostname = m[2]; this.port = m[3] ? m[3].slice(1) : ""; this.username = ""; this.href = String(u); } };
}
const { onRequest: search, cleanWords, queryFor } = await import("../functions/api/search.js");
const { onRequest: placepic, apiUrl, pick } = await import("../functions/api/placepic.js");
let calls = 0;
globalThis.fetch = async () => { calls++; throw new Error("no network in tests"); };
const env = { APP_KEY: "k-test" };
const req = (method, key, body = "{}") => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => body });
let failed = 0;
function eq(label, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`); }
const st = async (fn, r) => (await fn({ request: r, env })).status;

eq("search GET refused", await st(search, req("GET", "k-test")), 405);
eq("search no key", await st(search, req("POST", "")), 401);
eq("search empty body is 400", await st(search, req("POST", "k-test", "{}")), 400);
eq("search words too short is 400", await st(search, req("POST", "k-test", JSON.stringify({ q: "a b" }))), 400);
eq("search bad days is 400", await st(search, req("POST", "k-test", JSON.stringify({ q: "floods", days: 99 }))), 400);
eq("search bad place is 400", await st(search, req("POST", "k-test", JSON.stringify({ q: "floods", place: "<>" }))), 400);
eq("placepic no place is 400", await st(placepic, req("POST", "k-test", "{}")), 400);
eq("placepic no key", await st(placepic, req("POST", "")), 401);
eq("nothing fetched for refused requests", calls, 0);

eq("words cleaned", cleanWords('  Floods, "in" Bangkok!! '), "Floods Bangkok");
eq("six words at most", cleanWords("one two three four five six seven eight").split(" ").length, 6);
eq("only short words is null", cleanWords("a is of"), null);
eq("query has words, place and sites", queryFor("floods", "Bangkok").startsWith('floods "Bangkok" (domain:abc.net.au'), true);
eq("query without place", queryFor("floods", "").startsWith("floods (domain:"), true);
eq("apiUrl names the host", apiUrl("Bangkok").startsWith("https://commons.wikimedia.org/w/api.php?action=query"), true);

const page = (index, mime, w, h, licence, title = `File:Bangkok ${index}.jpg`) => ({ index, title, imageinfo: [{ mime, width: w, height: h, thumburl: `https://thumb.wikimedia.org/x/${index}.jpg`, extmetadata: { LicenseShortName: { value: licence }, Artist: { value: '<a href="//x">Jane Doe</a>' } } }] });
const data = { query: { pages: [page(3, "image/jpeg", 4000, 3000, "CC BY-SA 4.0"), page(1, "image/png", 4000, 3000, "CC BY 4.0"), page(2, "image/jpeg", 3000, 4000, "CC BY 4.0"), page(4, "image/jpeg", 100, 50, "All rights reserved")] } };
const got = pick(data, "Bangkok");
eq("first landscape jpeg with an open licence, in search order", [got.src, got.licence, got.artist, got.title], ["https://thumb.wikimedia.org/x/3.jpg", "CC BY-SA 4.0", "Jane Doe", "Bangkok 3.jpg"]);
eq("commons page link", got.page, "https://commons.wikimedia.org/wiki/File%3ABangkok_3.jpg");
eq("nothing suitable is null", pick({ query: { pages: [page(1, "image/png", 10, 5, "CC BY 4.0")] } }, "Bangkok"), null);
eq("no pages is null", pick({}, "Bangkok"), null);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
