// "Dark by the sun" (DS-2D): off at first. When on, the dark look runs from sunset to sunrise at the first weather
// place, whatever the phone says. Worked out on the phone (lib/sun.js); nothing is sent. With no place, or on a day
// without a sunrise or a sunset, the phone's own setting stays. The colours are not copied: the media queries that
// ask the phone are switched, in the stylesheet and on the two theme-color tags.
import * as store from "./store.js";
import * as places from "./places.js";
import { sunTimes } from "./sun.js";

export const KEY = "sunDark";
export const get = () => store.get(KEY, false) === true;

// The sunrise and sunset of the day at the place, or null.
function sunAt(ms, place, sun = sunTimes) {
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return null;
  // The date at the place, by its longitude, so a place far from the phone's zone gets its own day.
  const day = new Date(ms + place.lon * 240000).toISOString().slice(0, 10);
  const { sunrise, sunset } = sun(day, place.lat, place.lon);
  return sunrise === null || sunset === null ? null : [sunrise, sunset];
}

// true: dark, false: light, null: leave it to the phone.
export function darkAt(ms, place, sun = sunTimes) {
  const at = sunAt(ms, place, sun);
  return at && (ms < at[0] || ms >= at[1]);
}

const asked = /\(prefers-color-scheme:\s*(dark|light)\)/;
export function media(text, dark) {
  const m = dark === null ? null : asked.exec(text);
  return m ? ((m[1] === "dark") === dark ? "all" : "not all") : text;
}

export function apply() {
  const now = Date.now();
  const place = places.list()[0];
  const sun = get() ? sunAt(now, place) : null;
  const dark = sun && darkAt(now, place);
  if (String(store.get("sunDarkSun", null)) !== String(sun)) store.set("sunDarkSun", sun); // for js/early-dark.js
  const turn = (holder, read, write) => {
    holder.zpAsked ??= read(); // what the query said at first
    const next = media(holder.zpAsked, dark);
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
  // A stylesheet that loads later (news-media.css, through folds.js) still asks the phone, so it is switched as it arrives.
  document.addEventListener("load", (e) => { if (e.target.rel === "stylesheet") apply(); }, true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") apply(); });
}

export function set(on) {
  store.set(KEY, on === true);
  start();
}
