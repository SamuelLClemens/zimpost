// Run with: jsc -m scripts/test_export_due.js (no Node on this machine). Pure helpers only.
import { isDue } from "../site/js/lib/export-due.js";
let bad = 0;
const eq = (a, b, n) => { if (a !== b) { bad++; print("FAIL " + n + ": " + a); } };
eq(isDue(undefined, "2026-05-10"), false, "never exported");
eq(isDue(null, "2026-05-10"), false, "null");
eq(isDue("yesterday", "2026-05-10"), false, "damaged");
eq(isDue(20200101, "2026-05-10"), false, "not text");
eq(isDue("2027-01-01", "2026-05-10"), false, "future day");
eq(isDue("2026-05-10", "2026-05-10"), false, "same day");
eq(isDue("2026-04-10", "2026-05-10"), false, "exactly one month");
eq(isDue("2026-04-10", "2026-05-11"), true, "one month and a day");
eq(isDue("2026-01-31", "2026-02-28"), false, "short month, last day");
eq(isDue("2026-01-31", "2026-03-01"), true, "short month, next day");
eq(isDue("2025-12-15", "2026-01-15"), false, "over the year, one month");
eq(isDue("2025-12-15", "2026-01-16"), true, "over the year, a day more");
print(bad ? bad + " FAILED" : "export due: all ok");
if (bad) throw new Error("export due");
