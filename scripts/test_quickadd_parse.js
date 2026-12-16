// Runs with: jsc -m scripts/test_quickadd_parse.js. Quick add reader: dates, times, and typed text never dropped.
import { parse } from "../site/js/lib/quickadd-parse.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const WED = new Date(2026, 11, 16, 10, 0); // Wednesday 16 December 2026
const r = (s) => { const p = parse(s, WED); return [p.title, p.date, p.time]; };

eq("the mock-up line", r("Dentist Friday 9am"), ["Dentist", "2026-12-18", "09:00"]);
eq("today", r("Call mum today"), ["Call mum", "2026-12-16", ""]);
eq("tomorrow", r("Pay rent tomorrow"), ["Pay rent", "2026-12-17", ""]);
eq("tonight is today", r("Film tonight"), ["Film", "2026-12-16", ""]);
eq("a weekday never means today", r("Piano wednesday"), ["Piano", "2026-12-23", ""]);
eq("a later weekday this week", r("Piano thursday"), ["Piano", "2026-12-17", ""]);
eq("an earlier weekday goes to next week", r("Piano monday"), ["Piano", "2026-12-21", ""]);
eq("year end rolls over", parse("Party friday", new Date(2026, 11, 30)).date, "2027-01-01");
eq("on and next before a weekday go", r("Lunch on friday"), ["Lunch", "2026-12-18", ""]);
eq("next friday", r("Lunch next friday"), ["Lunch", "2026-12-18", ""]);
eq("short weekday", r("Gym fri 7:15am"), ["Gym", "2026-12-18", "07:15"]);
eq("9am", r("Standup 9am"), ["Standup", "", "09:00"]);
eq("9:30pm", r("Film 9:30pm"), ["Film", "", "21:30"]);
eq("9 am with a space", r("Walk 9 am"), ["Walk", "", "09:00"]);
eq("14:30", r("Meeting 14:30 tomorrow"), ["Meeting", "2026-12-17", "14:30"]);
eq("12am is midnight, 12pm is noon", [r("a 12am")[2], r("a 12pm")[2]], ["00:00", "12:00"]);
eq("noon", r("Lunch noon"), ["Lunch", "", "12:00"]);
eq("at before a time goes", r("Dentist at 9am friday"), ["Dentist", "2026-12-18", "09:00"]);
eq("iso date", r("Visa 2026-12-24"), ["Visa", "2026-12-24", ""]);
eq("impossible iso date stays in the title", r("Visa 2026-02-31"), ["Visa 2026-02-31", "", ""]);
eq("hour out of range stays", r("Bus 25:00"), ["Bus 25:00", "", ""]);
eq("13pm stays", r("Bus 13pm"), ["Bus 13pm", "", ""]);
eq("unknown words stay in order", r("Buy milk and eggs friday"), ["Buy milk and eggs", "2026-12-18", ""]);
eq("words that look like days stay", r("Fix sat nav"), ["Fix sat nav", "", ""]);
eq("a bare number stays", r("Call 911"), ["Call 911", "", ""]);
eq("punctuation after a word is allowed", r("Dentist, friday."), ["Dentist,", "2026-12-18", ""]);
eq("only the first date is read", r("Swap friday for tomorrow"), ["Swap for tomorrow", "2026-12-18", ""]);
eq("typed text is never dropped when only a date is typed", r("Friday"), ["Friday", "2026-12-18", ""]);
eq("only a time", r("9am"), ["9am", "", "09:00"]);
eq("empty", r(""), ["", "", ""]);
eq("spaces only", r("   "), ["", "", ""]);
eq("not a string", parse(null, WED).title, "");
eq("found list", parse("Dentist Friday 9am", WED).found, ["date", "time"]);
if (failed) { print(`${failed} failed`); throw new Error("quickadd parse tests failed"); }
print("all passed");
