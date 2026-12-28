// Which picture stands for sunset and for night (HR-2; Settings, "Sky pictures"). Nothing chosen: the ring and the
// sky header each keep their own picture. The sun still says which light it is. The choice is one small value on this
// phone and in the backup file. A name this release does not know counts as nothing chosen and is not overwritten.
// Only a name from this list ever becomes part of an address.
import * as store from "./store.js";

export const CHOICES = {
  sunset: ["sunset-denali", "sky-sunset", "sunset-lake", "sunset-valley"],
  night: ["night-tatra", "sky-night", "night-joshua", "night-joshua-wide"],
};
const stored = () => { const v = store.get("skyPick"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };

// The chosen name for this light, or "" (sunrise, dawn and day have nothing to choose).
export function picked(light) {
  const name = Object.hasOwn(CHOICES, light) ? stored()[light] : "";
  return CHOICES[light]?.includes(name) ? name : "";
}

// "" goes back to the usual picture.
export function set(light, name) {
  if (!Object.hasOwn(CHOICES, light) || (name && !CHOICES[light].includes(name))) return;
  const next = { ...stored() };
  if (name) next[light] = name; else delete next[light];
  store.set("skyPick", next);
}

export const stamp = () => Object.keys(CHOICES).map(picked).join(" "); // changes when a drawn picture is out of date
