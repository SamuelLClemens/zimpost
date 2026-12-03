// Runs with: jsc -m scripts/test_holidays.js. Known dates only; no network.
import { localHolidays, easterWestern, easterOrthodox } from "../site/js/lib/holidays-local.js";
import { sunTimes } from "../site/js/lib/sun.js";
import { onRequest } from "../functions/api/holidays.js";

globalThis.Response = class { constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; } };
if (typeof TextEncoder === "undefined") globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };

const h = localHolidays(2026);
const has = (ds, short) => (h[ds] || []).some((e) => e.short === short);
const utc = (ms) => new Date(ms).toISOString().slice(11, 16);
const near = (hhmm, want, tol) => { const f = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3)); return Math.abs(f(hhmm) - f(want)) <= tol; };
const day = (ds, lat, lon) => sunTimes(ds, lat, lon, 18);
const env = { APP_KEY: "k-test" };
const req = (key, body) => ({ method: "POST", headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => JSON.stringify(body) });

const checks = [
  ["Western Easter 2026 is 5 April", JSON.stringify(easterWestern(2026)) === '{"y":2026,"m":4,"d":5}'],
  ["Orthodox Easter 2026 is 12 April", JSON.stringify(easterOrthodox(2026)) === '{"y":2026,"m":4,"d":12}'],
  ["Western Easter 2025 is 20 April", JSON.stringify(easterWestern(2025)) === '{"y":2025,"m":4,"d":20}'],
  ["Thanksgiving 2026 is 26 November", has("2026-11-26", "Thanksgiving")],
  ["Presidents Day 2026 is 16 February", has("2026-02-16", "Presidents Day")],
  ["Memorial Day 2026 is 25 May", has("2026-05-25", "Memorial Day")],
  ["Ash Wednesday 2026 is 18 February", has("2026-02-18", "Ash Wed")],
  ["Advent 2026 starts 29 November", has("2026-11-29", "Advent")],
  ["Eid al-Fitr 2026 is 20 March and ESTIMATED", (h["2026-03-20"] || []).some((e) => e.short === "Eid al-Fitr" && e.est)],
  ["Eid al-Adha 2026 is 27 May", has("2026-05-27", "Eid al-Adha")],
  ["London sunset 3 Dec 2026 near 15:52 UTC", near(utc(day("2026-12-03", 51.5, -0.12).sunset), "15:52", 4)],
  ["New York sunset 3 Dec 2026 near 21:30 UTC", near(utc(day("2026-12-03", 40.71, -74.0).sunset), "21:30", 4)],
  ["Jerusalem sunset 3 Dec 2026 near 14:35 UTC", near(utc(day("2026-12-03", 31.78, 35.21).sunset), "14:35", 4)],
  ["candle lighting is 18 minutes before sunset", day("2026-12-04", 31.78, 35.21).sunset - day("2026-12-04", 31.78, 35.21).candle === 18 * 60000],
  ["nightfall is after sunset", day("2026-12-04", 31.78, 35.21).nightfall > day("2026-12-04", 31.78, 35.21).sunset],
];
for (const [label, key, body, want] of [
  ["holidays: no key is 401", "", { year: 2026, il: false }, 401],
  ["holidays: year out of range is 400", "k-test", { year: 1800, il: false }, 400],
  ["holidays: il must be true or false is 400", "k-test", { year: 2026, il: "yes" }, 400],
]) checks.push([label, (await onRequest({ request: req(key, body), env })).status === want]);
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
