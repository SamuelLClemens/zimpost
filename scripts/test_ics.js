// Runs with: jsc -m scripts/test_ics.js. Synthetic calendar text only; no real link or event.
import { eventsBetween } from "../functions/_lib/ics.js";

const ics = [
  "BEGIN:VCALENDAR",
  "BEGIN:VEVENT", "UID:a1", "DTSTART;TZID=Europe/London:20261201T090000", "DTEND;TZID=Europe/London:20261201T100000", "SUMMARY:Stand\\, up", "RRULE:FREQ=DAILY;COUNT=5", "EXDATE;TZID=Europe/London:20261203T090000", "END:VEVENT",
  "BEGIN:VEVENT", "UID:a1", "RECURRENCE-ID;TZID=Europe/London:20261202T090000", "DTSTART;TZID=Europe/London:20261202T110000", "DTEND;TZID=Europe/London:20261202T120000", "SUMMARY:Moved", "END:VEVENT",
  "BEGIN:VEVENT", "UID:b", "DTSTART;VALUE=DATE:20261205", "DTEND;VALUE=DATE:20261207", "SUMMARY:Trip", "LOCATION:Rome", "DESCRIPTION:private notes", "END:VEVENT",
  "BEGIN:VEVENT", "UID:d", "DTSTART;TZID=W. Europe Standard Time:20261204T180000", "DTEND;TZID=W. Europe Standard Time:20261204T190000", "SUMMARY:Windows zone", "END:VEVENT",
  "BEGIN:VEVENT", "UID:e", "DTSTART;TZID=Nowhere:20261204T180000", "SUMMARY:Floating", "END:VEVENT",
  "BEGIN:VEVENT", "UID:f", "DTSTART;VALUE=DATE:20261201", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261209", "SUMMARY:Weekly", "END:VEVENT",
  "BEGIN:VEVENT", "UID:g", "STATUS:CANCELLED", "DTSTART:20261204T100000Z", "SUMMARY:Cancelled", "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

const out = eventsBetween(ics, "2026-12-01", "2026-12-10");
const has = (title, start) => out.some((e) => e.title === title && e.start === start);
const checks = [
  ["daily rule, count 5, one date excluded, one replaced", out.filter((e) => e.title === "Stand, up").map((e) => e.start.slice(0, 10)).join() === "2026-12-01,2026-12-04,2026-12-05"],
  ["override replaces its occurrence", has("Moved", "2026-12-02T11:00:00.000Z")],
  ["all-day span, place kept", out.some((e) => e.title === "Trip" && e.allDay && e.start === "2026-12-05" && e.end === "2026-12-07" && e.place === "Rome")],
  ["Windows zone name resolved (winter, UTC+1)", has("Windows zone", "2026-12-04T17:00:00.000Z")],
  ["unknown zone stays floating", has("Floating", "2026-12-04T18:00:00")],
  ["weekly Monday and Wednesday until the date", out.filter((e) => e.title === "Weekly").map((e) => e.start).join() === "2026-12-02,2026-12-07,2026-12-09"],
  ["cancelled event dropped", !out.some((e) => e.title === "Cancelled")],
  ["description is never returned", !JSON.stringify(out).includes("private notes")],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
