// Runs with: jsc -m scripts/test_places_time.js. Wall-clock sums in named zones: every zone is written out, so
// the result does not depend on the machine. Clock changes used: Europe 28 March and 31 October 2027, New York 14 March
// 2027, Auckland 4 April 2027 (all from the browser's own zone table).
import { wall, instantOf, dayStart, shiftDate } from "../site/js/lib/places-time.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const at = (s) => Date.parse(s + ":00Z");
const PARIS = "Europe/Paris", NY = "America/New_York";
const jan = at("2027-01-20T12:00");

eq("the wall clock of a zone", wall(jan, PARIS), { date: "2027-01-20", min: 780, wd: 3, offset: 60 });
eq("midnight is minute 0, not 24:00", wall(at("2027-01-19T23:00"), PARIS), { date: "2027-01-20", min: 0, wd: 3, offset: 60 });
eq("seconds do not change the offset", wall(jan + 59999, PARIS).offset, 60);
eq("no zone is this device's own", wall(jan).min, new Date(jan).getHours() * 60 + new Date(jan).getMinutes());
eq("a date over the end of a year", [shiftDate("2026-12-31", 1), shiftDate("2027-01-01", -1)], ["2027-01-01", "2026-12-31"]);

eq("a minute as an instant", instantOf("2027-01-20", 780, PARIS), jan);
eq("spring: 02:30 does not exist", instantOf("2027-03-28", 150, PARIS), null);
eq("spring: 03:00 does", instantOf("2027-03-28", 180, PARIS), at("2027-03-28T01:00"));
eq("autumn: 02:30 gives its first pass", instantOf("2027-10-31", 150, PARIS), at("2027-10-31T00:30"));
eq("autumn in New York, first pass too", instantOf("2027-11-07", 90, NY), at("2027-11-07T05:30"));
eq("a day of 23 hours", (dayStart("2027-03-29", PARIS) - dayStart("2027-03-28", PARIS)) / 3600000, 23);
eq("a day of 25 hours", (dayStart("2027-11-01", PARIS) - dayStart("2027-10-31", PARIS)) / 3600000, 25);
eq("a zone that jumps over midnight starts its day at 01:00", wall(dayStart("2027-04-30", "Africa/Cairo"), "Africa/Cairo"), { date: "2027-04-30", min: 60, wd: 5, offset: 180 });

if (failed) throw new Error(failed + " failed");
