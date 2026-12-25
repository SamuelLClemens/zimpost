// Runs with: jsc -m scripts/test_sky_photo.js. The picture inside the ring: which one fits the light, and what is saved.
import "./jsc_shims.js";
import { lightAt, addressOf, keepPictures } from "../site/js/lib/sky-photo.js";
import { sunDay } from "../site/js/lib/moon-calc.js";

let failed = 0;
const eq = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  print(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`}`);
};
const MIN = 60000;
const PARIS = [48.8566, 2.3522];
const from = Date.UTC(2026, 11, 25);
const { rises: [rise], sets: [set] } = sunDay(...PARIS, from, from + 86400000);
const at = (ms) => lightAt(ms, ...PARIS);
eq("31 minutes before sunrise: night", at(rise - 31 * MIN), "night");
eq("29 minutes before sunrise: dawn", at(rise - 29 * MIN), "dawn");
eq("sunrise and 44 minutes after it", [at(rise + MIN), at(rise + 44 * MIN)], ["sunrise", "sunrise"]);
eq("46 minutes after sunrise: day", at(rise + 46 * MIN), "day");
eq("46 minutes before sunset: day", at(set - 46 * MIN), "day");
eq("44 minutes before sunset, and 29 after it", [at(set - 44 * MIN), at(set + 29 * MIN)], ["sunset", "sunset"]);
eq("31 minutes after sunset: night", at(set + 31 * MIN), "night");
const TROMSO = [69.6492, 18.9553];
eq("midnight sun: day at midnight", lightAt(Date.UTC(2026, 5, 21, 22), ...TROMSO), "day");
eq("polar night: night at noon", lightAt(Date.UTC(2026, 11, 21, 11), ...TROMSO), "night");
eq("a town on the other side of the date line", lightAt(Date.UTC(2026, 11, 25, 0), -36.85, 174.76), "day");

globalThis.location = { origin: "https://zp.test" };
eq("five different pictures", new Set(["day", "sunrise", "sunset", "dawn", "night"].map(addressOf)).size, 5);

// The store: only complete pictures go in, nothing twice, and a picture that left the app is removed.
const box = new Map([["https://zp.test/img/sky/old.jpg", "old"]]);
const opened = [];
globalThis.caches = { open: async (n) => { opened.push(n); return {
  keys: async () => [...box.keys()].map((url) => ({ url })), delete: async (r) => box.delete(r.url),
  match: async (url) => box.get(url), put: async (url, res) => { box.set(url, res); },
}; } };
let asked = [];
let reply = () => ({ status: 200, type: "image/jpeg" });
globalThis.fetch = async (url) => { asked.push(url); const r = reply(url); return { status: r.status, headers: { get: () => r.type } }; };
await keepPictures("night");
eq("one picture when data is saved, and the old one is gone", [[...box.keys()].map((u) => u.split("/").pop()), opened], [["night-tatra.jpg"], ["zimpost-sky"]]);
reply = (url) => (url.includes("sky-day") ? { status: 404, type: "text/html" } : url.includes("denali") ? { status: 200, type: "text/html" } : url.includes("lake") ? { status: 206, type: "image/jpeg" } : { status: 200, type: "image/jpeg" });
asked = [];
await keepPictures();
eq("the saved one is not asked again; an error page or a part is not kept", [asked.length, [...box.keys()].map((u) => u.split("/").pop())], [4, ["night-tatra.jpg", "sky-sunrise.jpg"]]);
eq("the store is not a release cache, so an update keeps it", opened.every((n) => !n.startsWith("myday-")), true);
if (failed) throw new Error(`${failed} failed`);
print("all sky photo tests passed");
