// Run with: jsc -m scripts/test_ics_rules.js (Node in CI). ZP2-8: recurrence rule table for functions/_lib/ics.js.
// Expected dates are worked out by hand and written into the table. Synthetic calendar text only.
import { eventsBetween } from "../functions/_lib/ics.js";

let failed = 0;
const eq = (label, got, want) => {
  const pass = JSON.stringify(got) === JSON.stringify(want);
  if (!pass) { failed++; print("FAIL", label, "got", JSON.stringify(got), "want", JSON.stringify(want)); } else print("ok  ", label);
};
const vcal = (...events) => ["BEGIN:VCALENDAR", ...events.flat(), "END:VCALENDAR"].join("\r\n");
const ev = (uid, ...lines) => ["BEGIN:VEVENT", `UID:${uid}`, ...lines, "END:VEVENT"];
const days = (text, from, to, uid) => eventsBetween(text, from, to).filter((e) => !uid || e.id.startsWith(uid + "|")).map((e) => e.start.slice(0, 10));
const allDay = (start, rule, extra = []) => ev("u", `DTSTART;VALUE=DATE:${start}`, `RRULE:${rule}`, "SUMMARY:T", ...extra);

// [label, event lines, range from, range to, expected dates]
const table = [
  // 2026-12-01 is a Tuesday.
  ["daily interval 3", allDay("20261201", "FREQ=DAILY;INTERVAL=3"), "2026-12-01", "2026-12-14", ["2026-12-01", "2026-12-04", "2026-12-07", "2026-12-10", "2026-12-13"]],
  ["weekly interval 2, same weekday", allDay("20261201", "FREQ=WEEKLY;INTERVAL=2"), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-15", "2026-12-29"]],
  ["weekly BYDAY MO,FR", allDay("20261201", "FREQ=WEEKLY;BYDAY=MO,FR"), "2026-12-01", "2026-12-14", ["2026-12-04", "2026-12-07", "2026-12-11", "2026-12-14"]],
  ["weekly interval 2 with BYDAY TU,TH", allDay("20261201", "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH"), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-03", "2026-12-15", "2026-12-17", "2026-12-29", "2026-12-31"]],
  ["monthly BYDAY 2TU", allDay("20261208", "FREQ=MONTHLY;BYDAY=2TU"), "2026-12-01", "2027-03-31", ["2026-12-08", "2027-01-12", "2027-02-09", "2027-03-09"]],
  ["monthly BYDAY -1FR (last Friday)", allDay("20261225", "FREQ=MONTHLY;BYDAY=-1FR"), "2026-12-01", "2027-03-31", ["2026-12-25", "2027-01-29", "2027-02-26", "2027-03-26"]],
  ["monthly BYMONTHDAY -1 (month end, leap year)", allDay("20271231", "FREQ=MONTHLY;BYMONTHDAY=-1"), "2027-12-01", "2028-03-31", ["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31"]],
  ["monthly BYMONTHDAY -2", allDay("20261230", "FREQ=MONTHLY;BYMONTHDAY=-2"), "2026-12-01", "2027-03-31", ["2026-12-30", "2027-01-30", "2027-02-27", "2027-03-30"]],
  ["monthly day 31 skips short months", allDay("20270131", "FREQ=MONTHLY"), "2027-01-01", "2027-05-31", ["2027-01-31", "2027-03-31", "2027-05-31"]],
  ["monthly BYMONTHDAY 15,30 in February", allDay("20270115", "FREQ=MONTHLY;BYMONTHDAY=15,30"), "2027-01-01", "2027-03-01", ["2027-01-15", "2027-01-30", "2027-02-15"]],
  ["yearly Feb 29 keeps leap years only", allDay("20280229", "FREQ=YEARLY"), "2028-01-01", "2032-12-31", ["2028-02-29", "2032-02-29"]],
  ["COUNT 3", allDay("20261201", "FREQ=DAILY;COUNT=3"), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-02", "2026-12-03"]],
  ["COUNT counts a skipped (EXDATE) date", allDay("20261201", "FREQ=DAILY;COUNT=4", ["EXDATE;VALUE=DATE:20261202"]), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-03", "2026-12-04"]],
  ["UNTIL is inclusive (date)", allDay("20261201", "FREQ=DAILY;UNTIL=20261204"), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]],
  ["UNTIL as a UTC time stops before a later hour", ev("u", "DTSTART:20261201T100000Z", "RRULE:FREQ=DAILY;UNTIL=20261203T093000Z", "SUMMARY:T"), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-02"]],
  ["EXDATE with two values", allDay("20261201", "FREQ=DAILY;COUNT=5", ["EXDATE;VALUE=DATE:20261202,20261204"]), "2026-12-01", "2026-12-31", ["2026-12-01", "2026-12-03", "2026-12-05"]],
  ["range starts after the first occurrence", allDay("20261201", "FREQ=DAILY"), "2026-12-10", "2026-12-12", ["2026-12-10", "2026-12-11", "2026-12-12"]],
  ["unknown FREQ gives the first occurrence only", allDay("20261201", "FREQ=HOURLY"), "2026-12-01", "2026-12-31", ["2026-12-01"]],
];
for (const [label, lines, from, to, want] of table) eq(label, days(vcal(lines), from, to), want);

// A weekly 09:00 Europe/London event across the October clock change (UTC+1 until 2026-10-25, then UTC+0).
// Wall time stays 09:00, so the instant moves from 08:00Z to 09:00Z.
const dst = vcal(ev("w", "DTSTART;TZID=Europe/London:20261019T090000", "DTEND;TZID=Europe/London:20261019T100000", "RRULE:FREQ=WEEKLY;COUNT=3", "SUMMARY:W"));
eq("DST week keeps the wall clock", eventsBetween(dst, "2026-10-19", "2026-11-02").map((e) => e.start),
  ["2026-10-19T08:00:00.000Z", "2026-10-26T09:00:00.000Z", "2026-11-02T09:00:00.000Z"]);
// Spring change: America/New_York 2027-03-14 02:00 does not exist; daily 09:00 moves from 14:00Z to 13:00Z.
const spring = vcal(ev("s", "DTSTART;TZID=America/New_York:20270312T090000", "DTEND;TZID=America/New_York:20270312T100000", "RRULE:FREQ=DAILY;COUNT=3", "SUMMARY:S"));
eq("US spring change keeps 09:00 wall clock", eventsBetween(spring, "2027-03-12", "2027-03-14").map((e) => e.start),
  ["2027-03-12T14:00:00.000Z", "2027-03-13T14:00:00.000Z", "2027-03-14T13:00:00.000Z"]);

// EXDATE with a zone removes the matching timed occurrence only.
const exTimed = vcal(ev("x", "DTSTART;TZID=Europe/London:20261201T090000", "DTEND;TZID=Europe/London:20261201T100000", "RRULE:FREQ=DAILY;COUNT=3", "EXDATE;TZID=Europe/London:20261202T090000", "SUMMARY:X"));
eq("timed EXDATE removes one occurrence", days(exTimed, "2026-12-01", "2026-12-31"), ["2026-12-01", "2026-12-03"]);

// RECURRENCE-ID overrides: moved to another day, and a cancelled override drops the occurrence.
const moved = vcal(
  ev("m", "DTSTART;TZID=Europe/London:20261201T090000", "DTEND;TZID=Europe/London:20261201T100000", "RRULE:FREQ=DAILY;COUNT=3", "SUMMARY:Base"),
  ev("m", "RECURRENCE-ID;TZID=Europe/London:20261202T090000", "DTSTART;TZID=Europe/London:20261204T150000", "DTEND;TZID=Europe/London:20261204T160000", "SUMMARY:Moved"));
eq("override moved to another day", eventsBetween(moved, "2026-12-01", "2026-12-31").map((e) => `${e.title}@${e.start}`),
  ["Base@2026-12-01T09:00:00.000Z", "Base@2026-12-03T09:00:00.000Z", "Moved@2026-12-04T15:00:00.000Z"]);
const dropped = vcal(
  ev("m", "DTSTART;VALUE=DATE:20261201", "RRULE:FREQ=DAILY;COUNT=3", "SUMMARY:Base"),
  ev("m", "RECURRENCE-ID;VALUE=DATE:20261202", "DTSTART;VALUE=DATE:20261202", "STATUS:CANCELLED", "SUMMARY:Gone"));
eq("cancelled override drops the occurrence", days(dropped, "2026-12-01", "2026-12-31"), ["2026-12-01", "2026-12-03"]);
const otherUid = vcal(
  ev("m", "DTSTART;VALUE=DATE:20261201", "RRULE:FREQ=DAILY;COUNT=3", "SUMMARY:Base"),
  ev("n", "RECURRENCE-ID;VALUE=DATE:20261202", "DTSTART;VALUE=DATE:20261220", "SUMMARY:Other"));
eq("override of another UID does not hide this one", days(otherUid, "2026-12-01", "2026-12-31", "m"), ["2026-12-01", "2026-12-02", "2026-12-03"]);

// Safety limits.
const long = vcal(allDay("20260101", "FREQ=DAILY"));
eq("result is capped at 500 events", eventsBetween(long, "2026-01-01", "2028-12-31").length, 500);
eq("malformed RRULE value does not throw", days(vcal(allDay("20261201", "FREQ=;INTERVAL=abc;COUNT=x")), "2026-12-01", "2026-12-05"), ["2026-12-01"]);

if (failed) throw new Error(`${failed} failed`);
print("test_ics_rules: all passed");
