// Weather display units per family (2026-12-03): temperature, wind, pressure and length (rain,
// snow, distance, wave height). Device only. "units" ("c" or "f") stays the temperature choice
// that older builds and other widgets read.
import * as store from "./store.js";

const NEXT = {
  temp: { c: "f", f: "c" },
  wind: { kmh: "mph", mph: "kmh" },
  pres: { hPa: "inHg", inHg: "hPa" },
  len: { met: "imp", imp: "met" },
};

function base(temp) {
  const imp = temp === "f";
  return { temp: imp ? "f" : "c", wind: imp ? "mph" : "kmh", pres: imp ? "inHg" : "hPa", len: imp ? "imp" : "met" };
}

export function get() {
  const temp = store.get("units", "c");
  const saved = store.get("wxUnits");
  const all = { ...base(temp), ...(saved && typeof saved === "object" ? saved : {}) };
  all.temp = temp === "f" ? "f" : "c";
  for (const fam of Object.keys(NEXT)) if (!(all[fam] in NEXT[fam])) all[fam] = base(temp)[fam];
  return all;
}

// The Settings choice: one scale for every family.
export function setAll(temp) {
  store.set("units", temp === "f" ? "f" : "c");
  store.set("wxUnits", base(temp));
}

// A tap on a printed unit: that family only.
export function toggle(fam) {
  if (!NEXT[fam]) return;
  const all = get();
  all[fam] = NEXT[fam][all[fam]];
  store.set("wxUnits", all);
  if (fam === "temp") store.set("units", all.temp);
}
