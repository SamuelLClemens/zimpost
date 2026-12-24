// Runs with: jsc -m scripts/test_sky_weather.js. The sky outside at one instant (ZP-START-1), made-up rows, no network.
import { skyAt } from "../site/js/lib/sky-weather.js";

let failed = 0;
function ok(label, pass, extra) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label, pass ? "" : String(extra)); }
const OFF = 7200; // the town is two hours ahead of UTC
const at = (h, m) => Date.UTC(2026, 11, 24, h, m) - OFF * 1000;
const rows = [
  { t: "2026-12-24T09:00", cloud: 5, code: 0, temp: 8 },
  { t: "2026-12-24T10:00", cloud: 60, code: 3, temp: 9 },
  { t: "2026-12-24T11:00", cloud: 40, code: 61, temp: 9 },
  { t: "2026-12-24T12:00", cloud: null, code: 45, temp: null },
  { t: "2026-12-24T13:00", cloud: 100, code: 73, temp: 0 },
  { t: "2026-12-24T14:00", cloud: 90, code: 95, temp: 12 },
];
const get = (h, m = 30) => skyAt(rows, OFF, at(h, m));
ok("clear hour", get(9).kind === "clear" && !get(9).fall && get(9).temp === 8, JSON.stringify(get(9)));
ok("broken cloud", get(10).kind === "broken", JSON.stringify(get(10)));
ok("rain covers the sky even when cloud says 40", get(11).fall === "rain" && get(11).kind === "overcast" && get(11).pct === 40, JSON.stringify(get(11)));
ok("fog with no cloud figure", get(12).fog && get(12).kind === "overcast" && get(12).temp === null, JSON.stringify(get(12)));
ok("snow", get(13).fall === "snow", JSON.stringify(get(13)));
ok("thunderstorm", get(14).storm && get(14).fall === "rain", JSON.stringify(get(14)));
ok("an hour before the reading has nothing", get(8) === null, JSON.stringify(get(8)));
ok("an hour after the last row has nothing", get(16) === null, JSON.stringify(get(16)));
ok("no reading, no sky", skyAt(null, OFF, at(9, 0)) === null && skyAt(rows, undefined, at(9, 0)) === null, "");
if (failed) throw new Error(failed + " failed");
