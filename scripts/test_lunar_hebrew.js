// Runs with: jsc -m scripts/test_lunar_hebrew.js. Known dates only; no network.
import { hebrewOn, hebrewSpan } from "../site/js/lib/hebrew-date.js";
import { moonOn } from "../site/js/lib/lunar.js";

const heb = (ds) => hebrewOn(ds).text;
const checks = [
  ["Rosh Hashanah 5787 is 12 Sep 2026", heb("2026-09-12") === "1 Tishri 5787"],
  ["Pesach 5786 starts 2 Apr 2026", heb("2026-04-02") === "15 Nisan 5786"],
  ["Hanukkah 5787 first day is 5 Dec 2026", heb("2026-12-05") === "25 Kislev 5787"],
  ["leap year: Adar I then Adar II (5784)", heb("2024-02-10") === "1 Adar I 5784" && heb("2024-03-11") === "1 Adar II 5784"],
  ["Hebrew script is returned", /[א-ת]/.test(hebrewOn("2026-12-03").hebrew)],
  ["month span across a Hebrew year", hebrewSpan("2026-09-01", "2026-09-30") === "Elul 5786 to Tishri 5787"],
  ["a 3-day span names one month", hebrewSpan("2026-12-03", "2026-12-05") === "Kislev 5787"],
  ["new moon 9 Dec 2026", moonOn("2026-12-09").name === "New moon"],
  ["full moon 24 Dec 2026", moonOn("2026-12-24").name === "Full moon" && moonOn("2026-12-24").lit > 0.98],
  ["a day between phases is crescent or gibbous", /crescent|gibbous/.test(moonOn("2026-12-03").name)],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
