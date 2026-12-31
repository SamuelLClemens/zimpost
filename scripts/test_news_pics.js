// Runs with: jsc -m scripts/test_news_pics.js (node in CI). ZP-NEWS-IMG: the server's picture check (sniff, the size
// limit before the body is read, open licences only) and the screen's pure picture logic (which place to ask for, one
// photo per place, the queue: one request per place, two at a time, ten at most, stop codes). No network request is made.
import "./jsc_shims.js";
import "./jsc_strings.js";
import { placeFor, firstOfEach, createQueue, MAX_PLACE_PHOTOS, MAX_IN_FLIGHT, STOP_CODES, safeNasa, askPic } from "../site/js/lib/news-pics.js";
const { sniff, fetchImage } = await import("../functions/api/daily.js");
const { pick, showsPlace, OPEN_LICENCE } = await import("../functions/api/placepic.js");

let failed = 0;
function eq(label, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`); }

if (typeof AbortController === "undefined") globalThis.AbortController = class { constructor() { this.signal = {}; } abort() {} };
if (typeof clearTimeout === "undefined") globalThis.clearTimeout = () => {};
if (typeof btoa === "undefined") globalThis.btoa = (s) => "QQ==";

// ---- sniff ----
const bytes = (...head) => { const b = new Uint8Array(64); head.forEach((v, i) => { b[i] = v; }); return b; };
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
const text = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
eq("a JPEG declared as JPEG", sniff(JPEG, "image/jpeg"), "image/jpeg");
eq("a PNG declared as PNG", sniff(PNG, "image/png"), "image/png");
eq("a WebP declared as WebP", sniff(WEBP, "image/webp"), "image/webp");
eq("a JPEG declared as PNG is refused (mismatch)", sniff(JPEG, "image/png"), null);
eq("a PNG declared as WebP is refused", sniff(PNG, "image/webp"), null);
eq("a PNG with only the first 4 signature bytes is refused", sniff(bytes(0x89, 0x50, 0x4e, 0x47), "image/png"), null);
eq("RIFF without WEBP is refused", sniff(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45), "image/webp"), null);
eq("SVG declared as a PNG is refused", sniff(text('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'), "image/png"), null);
eq("SVG declared as SVG is refused", sniff(text("<svg></svg>"), "image/svg+xml"), null);
eq("HTML declared as a JPEG is refused", sniff(text("<!doctype html><script>1</script>"), "image/jpeg"), null);
eq("an empty body is refused", sniff(new Uint8Array(0), "image/jpeg"), null);
eq("no bytes at all is refused", sniff(null, "image/jpeg"), null);
const big = new Uint8Array(700 * 1024 + 1); big[0] = 0xff; big[1] = 0xd8; big[2] = 0xff;
eq("a body over the cap is refused", sniff(big, "image/jpeg"), null);

// ---- fetchImage: type from the bytes, size from the header before the body is read ----
let bodyRead = 0;
const image = (body, headers, url = "https://upload.wikimedia.org/a.jpg") => ({ ok: true, url, headers: { get: (n) => headers[n] === undefined ? null : headers[n] }, arrayBuffer: async () => { bodyRead++; return body.buffer; } });
globalThis.fetch = async () => image(JPEG, { "content-type": "image/jpeg" });
eq("fetchImage returns a data URL for a real JPEG", (await fetchImage("https://upload.wikimedia.org/a.jpg") || "").slice(0, 23), "data:image/jpeg;base64,");
globalThis.fetch = async () => image(text("<svg></svg>"), { "content-type": "image/png" });
eq("fetchImage refuses SVG sent as a PNG", await fetchImage("https://upload.wikimedia.org/a.png"), null);
bodyRead = 0;
globalThis.fetch = async () => image(JPEG, { "content-type": "image/jpeg", "content-length": String(900 * 1024) });
eq("fetchImage refuses a declared size over the cap", await fetchImage("https://upload.wikimedia.org/a.jpg"), null);
eq("...before the body is read", bodyRead, 0);
globalThis.fetch = async () => image(JPEG, { "content-type": "image/png" });
eq("fetchImage refuses a JPEG declared as PNG", await fetchImage("https://upload.wikimedia.org/a.png"), null);

// ---- licences ----
const page = (n, lic, artist, mime = "image/jpeg") => ({ index: n, title: `File:View of Texas ${n}.jpg`, imageinfo: [{ mime, width: 640, height: 400, thumburl: `https://upload.wikimedia.org/p${n}.jpg`, extmetadata: { LicenseShortName: { value: lic }, Artist: { value: artist } } }] });
const one = (lic, artist) => pick({ query: { pages: [page(1, lic, artist)] } }, "Texas, United States");
for (const ok of ["CC BY 4.0", "CC BY-SA 4.0", "CC BY-SA 3.0 de", "CC BY 2.0", "CC0", "CC0 1.0", "Public domain", "PD-old", "PD"]) eq(`open licence accepted: ${ok}`, !!one(ok, "Ann"), true);
for (const bad of ["CC BY-NC 4.0", "CC BY-ND 4.0", "CC BY-NC-SA 3.0", "CC BY-NC-ND 2.0", "CC BY-NC", "CC BY-ND", "GFDL", "Fair use", "", "PDF", "All rights reserved"]) eq(`not open, refused: ${JSON.stringify(bad)}`, one(bad, "Ann"), null);
eq("the pattern itself refuses CC BY-NC", OPEN_LICENCE.test("CC BY-NC 4.0"), false);
eq("CC BY with no author is refused", one("CC BY 4.0", ""), null);
eq("CC BY-SA with only tags as author is refused", one("CC BY-SA 4.0", "<span> </span>"), null);
eq("CC0 with no author is fine", !!one("CC0", ""), true);
eq("Public domain with no author is fine", !!one("Public domain", ""), true);
eq("an authorless CC BY picture is skipped for the next candidate", pick({ query: { pages: [page(1, "CC BY-SA 4.0", ""), page(2, "CC BY 2.0", "Bo")] } }, "Texas").title, "View of Texas 2.jpg");
eq("the author is kept", one("CC BY 4.0", "<a>Ann</a> Lee").artist, "Ann Lee");

// ---- does the photo show the place? Real Commons titles, found on 2026-12-17 ----
for (const [title, place, want] of [
  ["File:Lake Tawakoni Iron Bridge Dam in East Texas.jpg", "Texas, United States", true],
  ["File:Japan-Tokyo-tower-1024.jpg", "Japan", true],
  ["File:80-391-9007 Kyiv St.Michael's Golden-Domed Monastery RB 18.jpg", "Kyiv, Ukraine", true],
  ["File:Vieux_Québec_2019.jpg", "Quebec, Canada", true],
  ["File:Cliffs of Prince Edward Island.jpg", "Prince Edward Island, Canada", true],
  ["File:Ambigram tattoo Texas Sexy.jpg", "Texas, United States", false],
  ["File:TOKUDA Shuichi Consul General of Japan in Sydney.jpg", "Japan", false],
  ["File:Arusha. Kenya. 1964.jpg", "Kenya", false],
  ["File:Forced_Displacement_of_Gaza_Strip_Residents_During_the_Gaza-Israel_War_23-25.jpg", "Gaza, Palestine", false],
  ["File:Видубицький монастир-3.JPG", "Kyiv, Ukraine", false],
  ["File:Bridge in the United States.jpg", "Texas, United States", false],
  ["File:Damage in Gaza Strip during the October 2023 - 29.jpg", "Gaza, Palestine", false],
  ["File:Tribu Laarim, Kimotong, Sudán del Sur, 2024-01-24, DD 51.jpg", "Sudan", false],
  ["File:Juba, Sudán del Sur.jpg", "Sudan", false],
  ["File:Santa Fe, New Mexico.jpg", "Mexico", false],
  ["File:Hills in South Sudan.jpg", "Sudan", false],
  ["File:Hills in South Sudan.jpg", "South Sudan", true],
  ["File:New Mexico desert.jpg", "New Mexico, United States", true],
  ["File:Roman theatre.jpg", "Oman", false],
  ["File:Lagos skyline, Nigeria.jpg", "Niger", false],
  ["File:Anything.jpg", "", false],
]) eq(`${want ? "shows" : "refused for"} ${place || "no place"}: ${title.slice(5, 50)}`, showsPlace(title, place), want);
eq("a title that names a view goes before an earlier one that does not", pick({ query: { pages: [{ ...page(1, "CC0", ""), title: "File:Ontario Place.jpg" }, { ...page(2, "CC0", ""), title: "File:Lake in Ontario.jpg" }] } }, "Ontario, Canada").title, "Lake in Ontario.jpg");
eq("pick skips a tattoo for the next view", pick({ query: { pages: [{ ...page(1, "CC0", ""), title: "File:Ambigram tattoo Texas Sexy.jpg" }, page(2, "CC0", "")] } }, "Texas").title, "View of Texas 2.jpg");

// ---- which place to ask for ----
const index = { countries: [{ iso: "ch", name: "Switzerland", alt: [] }, { iso: "jp", name: "Japan", alt: [] }] };
eq("region and country", placeFor({ iso: "ch", regions: ["Geneva"] }, index), { key: "geneva, switzerland", ask: "Geneva, Switzerland", label: "Geneva", iso: "ch", regions: ["Geneva"] });
eq("country alone", placeFor({ iso: "jp", regions: [] }, index), { key: "japan", ask: "Japan", label: "Japan", iso: "jp", regions: [] });
eq("the first region is used", placeFor({ iso: "ch", regions: ["Vaud", "Geneva"] }, index).ask, "Vaud, Switzerland");
eq("an unknown country gives no place", placeFor({ iso: "zz", regions: [] }, index), null);
eq("no hit and no index give no place", [placeFor(null, index), placeFor({ iso: "ch" }, null)], [null, null]);
eq("a long region falls back to the country", placeFor({ iso: "ch", regions: ["X".repeat(90)] }, index).ask, "Switzerland");
eq("one photo per place: first story owns it", firstOfEach(["a", "b", "a", null, "b", "c"]), [true, true, false, false, false, true]);

// ---- the queue ----
async function drain(n = 200) { for (let i = 0; i < n; i++) await null; }
{
  const asked = []; let flight = 0; let peak = 0; const release = [];
  const q = createQueue((ask) => { asked.push(ask); flight++; peak = Math.max(peak, flight); return new Promise((res) => release.push(() => { flight--; res({ image: "x", ask }); })); });
  const ps = [q.fetch("a", "A"), q.fetch("a", "A"), q.fetch("b", "B"), q.fetch("c", "C")];
  await drain();
  eq("at most two requests in flight", [asked, peak], [["A", "B"], 2]);
  eq("the same place asked twice is one request", ps[0] === ps[1], true);
  release.shift()(); await drain();
  eq("a finished request lets the next one start", asked, ["A", "B", "C"]);
  eq("peek answers from memory when done", [q.peek("a").value.ask, q.peek("c")], ["A", undefined]);
  release.splice(0).forEach((f) => f()); await drain();
  eq("a place asked again later is not requested again", [(await q.fetch("a", "A")).ask, asked.length], ["A", 3]);
}
{
  const asked = [];
  const q = createQueue(async (ask) => { asked.push(ask); return { image: "x" }; });
  const got = await Promise.all(Array.from({ length: 14 }, (_, i) => q.fetch(`p${i}`, `P${i}`)));
  eq("ten places at most are asked for", [asked.length, MAX_PLACE_PHOTOS], [10, 10]);
  eq("a place over the cap answers null (its map is shown)", [got.slice(0, 10).every((x) => x), got.slice(10)], [true, [null, null, null, null]]);
  eq("pool size", MAX_IN_FLIGHT, 2);
}
for (const code of ["no_key", "unauthorized", "offline", "rate_limited"]) {
  const asked = [];
  const q = createQueue(async (ask) => { asked.push(ask); if (asked.length === 1) { const e = new Error(code); e.code = code; throw e; } return { image: "x" }; });
  const got = await Promise.all(["a", "b", "c", "d"].map((k) => q.fetch(k, k.toUpperCase())));
  await drain();
  eq(`stop on ${code}: nothing is asked after it`, [q.stopped, got[0], asked.length <= 2, await q.fetch("z", "Z")], [true, null, true, null]);
}
eq("the 429 code is the one api.js passes on", STOP_CODES.includes("rate_limited"), true);
{
  const q = createQueue(async () => { const e = new Error("fetch_failed"); e.code = "fetch_failed"; throw e; });
  const a = await q.fetch("a", "A");
  const b = await q.fetch("b", "B");
  eq("a failure for one place does not stop the queue", [a, b, q.stopped], [null, null, false]);
}
{
  const asked = []; const release = [];
  const q = createQueue((ask) => { asked.push(ask); return new Promise((res) => release.push(() => res({ image: "x" }))); });
  const ps = ["a", "b", "c", "d"].map((k) => q.fetch(k, k));
  await drain();
  q.cancel();
  release.splice(0).forEach((f) => f()); await drain();
  const res = await Promise.all(ps);
  eq("cancel drops the waiting requests and starts no more", [asked, res.map((x) => !!x)], [["a", "b"], [true, true, false, false]]);
  eq("a cancelled place may be asked again", !!(await (async () => { const p = q.fetch("c", "c"); await drain(); release.splice(0).forEach((f) => f()); return p; })()), true);
}

// ---- PHOTOS-1: the NASA photo on the phone ----
{
  const page = "https://www.nasa.gov/missions/x/";
  const ok = { image: "data:image/jpeg;base64,QQ==", credit: "NASA/John Kraus", page };
  eq("a NASA picture with its credit and story link", safeNasa(ok), ok);
  for (const [label, o] of [["no credit", { credit: "" }], ["another party's credit", { credit: "ESA/NASA" }], ["an SVG", { image: "data:image/svg+xml;base64,QQ==" }],
    ["a web address as picture", { image: "https://www.nasa.gov/a.jpg" }], ["a foreign story link", { page: "https://evil.example/" }], ["a script link", { page: "javascript:alert(1)" }]]) {
    eq(`not drawn: ${label}`, safeNasa({ ...ok, ...o }), null);
  }
  const sent = [];
  const answer = (status, type, credit, body = [255, 216, 255]) => ({ status, ok: status < 300, headers: { get: (k) => (k === "content-type" ? type : k === "x-pic-credit" ? credit : null) }, arrayBuffer: async () => Uint8Array.from(body).buffer });
  const deps = (res, key = "k", online = true) => ({ key: () => key, online: () => online, fetch: async (url, init) => { sent.push([url, init.body]); if (res instanceof Error) throw res; return res; } });
  eq("the picture and credit come back", await askPic(page, deps(answer(200, "image/jpeg", "NASA%2FJohn%20Kraus"))), { ...ok, image: "data:image/jpeg;base64,/9j/" });
  eq("only the story link is sent, to our server", sent, [["/api/pic", JSON.stringify({ link: page })]]);
  for (const [label, res] of [["no picture", answer(200, "application/json", null)], ["a refusal", answer(502, "application/json", null)],
    ["another type", answer(200, "image/svg+xml", "NASA")], ["no credit", answer(200, "image/jpeg", null)], ["an empty body", answer(200, "image/jpeg", "NASA", [])]]) {
    eq(`falls back: ${label}`, await askPic(page, deps(res)), null);
  }
  const code = (d) => askPic(page, d).then(() => "no error", (e) => e.code);
  eq("stop codes", [await code(deps(null, "")), await code(deps(null, "k", false)), await code(deps(new Error("down"))), await code(deps(answer(401, "", null))), await code(deps(answer(429, "", null)))],
    ["no_key", "offline", "offline", "unauthorized", "rate_limited"]);
}

if (failed) throw new Error(`${failed} failed`);
print("all passed");
