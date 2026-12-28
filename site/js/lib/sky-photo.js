// The picture inside the ring: which one fits the light, and the copies that make it work offline. The pictures are
// files of the app (docs/sky-photos.md): public domain, from our own address. Their store is apart from the release
// cache, so an update does not throw them away; a changed picture gets a new file name.
import { sunAlt, sunDay } from "./moon-calc.js";
import { picked } from "./sky-choice.js";

const STORE = "zimpost-sky";
const MIN = 60000;
const PICTURES = { day: "sky-day.jpg", sunrise: "sky-sunrise.jpg", sunset: "sunset-denali.jpg", dawn: "sunset-lake.jpg", night: "night-tatra.jpg" };
// Sunset and night can be chosen (lib/sky-choice.js). With the lake chosen for sunset, dawn takes the valley, so that
// morning and evening never look the same (docs/home-plan.md section 2).
const fileOf = (light) => {
  if (light === "dawn" && picked("sunset") === "sunset-lake") return "sunset-valley.jpg";
  return picked(light) ? `${picked(light)}.jpg` : PICTURES[light];
};
export const addressOf = (light) => `${location.origin}/img/sky/${fileOf(light)}`;

// "dawn" for the 30 minutes before sunrise, "sunrise" to 45 after it, "sunset" from 45 before to 30 after, else "day"
// or "night". Where two of them meet (a very short day or night) the nearer event counts.
export function lightAt(ms, lat, lon) {
  const { rises, sets } = sunDay(lat, lon, ms - 60 * MIN, ms + 60 * MIN);
  const near = [
    ...rises.map((at) => [Math.abs(ms - at), ms >= at ? (ms - at <= 45 * MIN ? "sunrise" : "") : at - ms <= 30 * MIN ? "dawn" : ""]),
    ...sets.map((at) => [Math.abs(ms - at), (ms >= at ? ms - at <= 30 * MIN : at - ms <= 45 * MIN) ? "sunset" : ""]),
  ].filter(([, light]) => light).sort((p, q) => p[0] - q[0]);
  if (near.length) return near[0][1];
  return sunAlt(ms, lat, lon) > -0.833 ? "day" : "night";
}

// Saves the pictures this phone does not have yet, after the page is drawn. Only a complete answer that is a picture is
// kept. `only` is one light, for a person who asked the browser to save data.
export async function keepPictures(only = "") {
  if (!("caches" in globalThis)) return;
  const wanted = (only ? [only] : Object.keys(PICTURES)).map(addressOf);
  const all = new Set(Object.keys(PICTURES).map(addressOf));
  const box = await caches.open(STORE);
  for (const old of await box.keys()) if (!all.has(old.url)) await box.delete(old);
  for (const url of wanted) {
    if (await box.match(url)) continue;
    const res = await fetch(url);
    if (res.status === 200 && (res.headers.get("content-type") || "").startsWith("image/")) await box.put(url, res);
  }
}
