// "Dark by the sun" (DS-2D): off at first. When on, the dark look runs from sunset to sunrise at the first weather
// place, whatever the phone says. Worked out on the phone (lib/sun.js); nothing is sent. With no place, or on a day
// without a sunrise or a sunset, the phone's own setting stays. The colours are not copied: the media queries that
// ask the phone are switched, in the stylesheet and on the two theme-color tags.
import * as store from "./store.js";
import * as places from "./places.js";
import { sunTimes } from "./sun.js";

export const KEY = "sunDark";
export const get = () => store.get(KEY, false) === true;

// true: dark, false: light, null: leave it to the phone.
export function darkAt(ms, place, sun = sunTimes) {
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return null;
  // The date at the place, by its longitude, so a place far from the phone's zone gets its own day.
  const day = new Date(ms + place.lon * 240000).toISOString().slice(0, 10);
  const { sunrise, sunset } = sun(day, place.lat, place.lon);
  if (sunrise === null || sunset === null) return null;
  return ms < sunrise || ms >= sunset;
}

const asked = /\(prefers-color-scheme:\s*(dark|light)\)/;
const before = new WeakMap(); // what each query said at first

export function media(text, dark) {
  const m = dark === null ? null : asked.exec(text);
  return m ? ((m[1] === "dark") === dark ? "all" : "not all") : text;
}

export function apply() {
  const dark = get() ? darkAt(Date.now(), places.list()[0]) : null;
  const turn = (holder, read, write) => {
    if (!before.has(holder)) before.set(holder, read());
    const next = media(before.get(holder), dark);
    if (read() !== next) write(next);
  };
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch (err) { continue; }
    for (const r of rules) if (r.media) turn(r, () => r.media.mediaText, (v) => { r.media.mediaText = v; });
  }
  for (const tag of document.querySelectorAll('meta[name="theme-color"]')) turn(tag, () => tag.media, (v) => { tag.media = v; });
}

let watching = false;
export function start() {
  apply();
  if (watching) return;
  watching = true;
  setInterval(apply, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") apply(); });
}

export function set(on) {
  store.set(KEY, on === true);
  start();
}
