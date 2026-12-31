// Run with: jsc -m scripts/test_sun_dark.js. "Dark by the sun" (DS-2D): when it is dark, and which queries are switched.
import { darkAt, media } from "../site/js/lib/sun-dark.js";
let bad = 0;
const eq = (a, b, n) => { if (a !== b) { bad++; print("FAIL " + n + ": " + a); } };
const utc = (h) => Date.UTC(2026, 11, 17, h, 0);
const town = { lat: 46.2, lon: 6.14 }; // sunrise about 07:12 UTC, sunset about 15:50 UTC
eq(darkAt(utc(5), town), true, "before sunrise");
eq(darkAt(utc(11), town), false, "noon");
eq(darkAt(utc(18), town), true, "after sunset");
eq(darkAt(Date.UTC(2026, 11, 17, 0, 0), { lat: -33.87, lon: 151.21 }), false, "late morning far to the east");
eq(darkAt(utc(11), undefined), null, "no place");
eq(darkAt(utc(11), { lat: "x", lon: 1 }), null, "bad place");
eq(darkAt(utc(11), { lat: 78, lon: 15 }), null, "polar night: the phone decides");
eq(media("(prefers-color-scheme: dark)", true), "all", "dark rules on");
eq(media("(prefers-color-scheme: dark)", false), "not all", "dark rules off");
eq(media("(prefers-color-scheme: light)", true), "not all", "light rules off");
eq(media("(prefers-color-scheme: light)", false), "all", "light rules on");
eq(media("(prefers-color-scheme: dark)", null), "(prefers-color-scheme: dark)", "left to the phone");
eq(media("(min-width: 700px)", true), "(min-width: 700px)", "other queries stay");
if (bad) { print(bad + " failed"); throw new Error("test_sun_dark"); }
print("ok: sun dark");
