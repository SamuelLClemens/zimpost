// The sky map (ZP-START-1): the sun's and the moon's height over the horizon on the same line of time as the day's
// rail, so a thing at 14:00 sits under the sun at 14:00. Pure: no page, no storage. `day0` is this phone's midnight
// in ms, `lo` the first minute the line shows. A body is drawn only while it is above the horizon.
import { sunAlt, moonAlt, sunDay, moonDay } from "./moon-calc.js";
import { LAST } from "./dayline-calc.js";

export const W = 1000;   // the drawing's own width, stretched to the map
export const H = 100;    // the horizon is the bottom line
const TOP = 16;          // room for the icon at the highest point
const STEP = 10;         // minutes between two points of a path
const MIN = 60000;
const FLOOR = 30;        // degrees: a low winter arc is not stretched to look like a summer one

export function skymap(lat, lon, day0, lo) {
  // The rail counts this phone's clock, so a minute is a wall-clock minute: on a clock-change day it is not day0 + min.
  const d0 = new Date(day0);
  const [Y, Mo, D] = [d0.getFullYear(), d0.getMonth(), d0.getDate()];
  const at = (min) => new Date(Y, Mo, D, 0, min).getTime();
  const end = at(1440);
  const sun = sunDay(lat, lon, day0, end);
  const moon = moonDay(lat, lon, day0, end);
  let max = FLOOR;
  for (let m = lo; m <= LAST; m += STEP) max = Math.max(max, sunAlt(at(m), lat, lon), moonAlt(at(m), lat, lon));
  const x = (min) => ((min - lo) / (LAST - lo)) * W;
  const y = (alt) => H - (Math.max(0, alt) / max) * (H - TOP);
  const minOf = (ms) => {
    const d = new Date(ms);
    const days = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(Y, Mo, D)) / 86400000);
    return days * 1440 + d.getHours() * 60 + d.getMinutes() + (ms % MIN) / MIN;
  };

  const path = (body, altOf) => body.up.map(([a, b]) => {
    const from = Math.max(lo, minOf(a));
    const to = Math.min(LAST, minOf(b));
    if (to <= from) return "";
    const mins = [from];
    for (let m = Math.floor(from / STEP + 1) * STEP; m < to; m += STEP) mins.push(m);
    mins.push(to);
    return mins.map((m, i) => `${i ? "L" : "M"}${x(m).toFixed(1)} ${y(altOf(at(m), lat, lon)).toFixed(1)}`).join("");
  }).join("");

  // Where the body is at one minute, as fractions of the map; null while it is below the horizon.
  const spot = (body, altOf) => (min) => {
    const ms = at(min);
    if (!body.up.some(([a, b]) => ms >= a && ms <= b)) return null;
    return { x: x(min) / W, y: y(altOf(ms, lat, lon)) / H };
  };

  return {
    sun, moon,
    sunPath: path(sun, sunAlt), moonPath: path(moon, moonAlt),
    sunAt: spot(sun, sunAlt), moonAt: spot(moon, moonAlt),
    xAt: (min) => x(min) / W,
  };
}

// The rises and sets of one body in time order: [{ kind: "rise" | "set", ms }].
export function turns(body) {
  return [...body.rises.map((ms) => ({ kind: "rise", ms })), ...body.sets.map((ms) => ({ kind: "set", ms }))].sort((a, b) => a.ms - b.ms);
}
