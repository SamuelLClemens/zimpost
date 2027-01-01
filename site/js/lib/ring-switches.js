// What stands on the ring besides the plans (RING-3). Each is one yes or no on this phone; absent means on.
import * as store from "./store.js";

export const SWITCHES = ["ringSun", "ringMoon", "ringTemp", "ringPlaces"];
export const on = (key) => store.get(key) !== false;
export const set = (key, value) => store.set(key, Boolean(value));
