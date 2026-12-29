// Runs with: jsc -m scripts/test_sky_photo.js. The picture inside the ring: which one fits the light, and what is saved.
import "./jsc_shims.js";
import { lightAt, addressOf, keepPictures } from "../site/js/lib/sky-photo.js";
import { sunDay } from "../site/js/lib/moon-calc.js";
import * as choice from "../site/js/lib/sky-choice.js";
import * as store from "../site/js/lib/store.js";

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

// A chosen picture (Settings): only sunset and night, only a known name; with the lake at sunset, dawn takes the valley.
const names = () => ["day", "sunrise", "sunset", "dawn", "night"].map((l) => addressOf(l).split("/").pop());
const usual = ["sky-day.jpg", "sky-sunrise.jpg", "sunset-denali.jpg", "sunset-lake.jpg", "night-tatra.jpg"];
eq("nothing chosen: the usual five", names(), usual);
choice.set("night", "night-joshua"); choice.set("sunset", "sunset-lake");
eq("the chosen night and sunset, and the valley at dawn", names(), ["sky-day.jpg", "sky-sunrise.jpg", "sunset-lake.jpg", "sunset-valley.jpg", "night-joshua.jpg"]);
choice.set("night", "../x"); choice.set("day", "sky-night"); choice.set("night", "sunset-lake");
eq("an unknown name, or a light with nothing to choose, changes nothing", [choice.picked("night"), choice.picked("day"), choice.stamp()], ["night-joshua", "", "sunset-lake night-joshua"]);
store.set("skyPick", { night: "a-later-release", sunset: "sky-sunset" });
eq("a name this release does not know shows the usual picture", [names()[4], names()[2], names()[3]], ["night-tatra.jpg", "sky-sunset.jpg", "sunset-lake.jpg"]);
choice.set("sunset", "");
eq("back to usual; the unknown name is kept", store.get("skyPick"), { night: "a-later-release" });
for (const [light, all] of Object.entries(choice.CHOICES)) eq(`${light}: the pictures offered`, all.length, light === "night" ? 3 : 4);
store.set("skyPick", { night: "sky-night" });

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
eq("one picture when data is saved, the chosen one, and the old one is gone", [[...box.keys()].map((u) => u.split("/").pop()), opened], [["sky-night.jpg"], ["zimpost-sky"]]);
reply = (url) => (url.includes("sky-day") ? { status: 404, type: "text/html" } : url.includes("denali") ? { status: 200, type: "text/html" } : url.includes("lake") ? { status: 206, type: "image/jpeg" } : { status: 200, type: "image/jpeg" });
asked = [];
await keepPictures();
eq("the saved one is not asked again; an error page or a part is not kept", [asked.length, [...box.keys()].map((u) => u.split("/").pop())], [4, ["sky-night.jpg", "sky-sunrise.jpg"]]);
eq("the store is not a release cache, so an update keeps it", opened.every((n) => !n.startsWith("myday-")), true);
if (failed) throw new Error(`${failed} failed`);
print("all sky photo tests passed");
