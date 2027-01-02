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
// ZP-QUICKADD-2: the 16 wordings of the 2026-12-22 study. Clock: Tuesday 22 December 2026, 10:00. The dinner is on
// Thursday 24 December at 19:00. Pass mark: at least 14 right, 0 wrong. A wording that is not fully read must say so.
const TUE = new Date(2026, 11, 22, 10, 0);
const SIXTEEN = [
  "Dinner with Sam Thursday 7pm", "Dinner with Sam Thursday at 7pm", "Dinner with Sam on Thursday at 7:00 pm",
  "Dinner with Sam Thursday 19:00", "Dinner with Sam Thursday at 7", "Dinner with Sam in two days at 7pm",
  "Dinner with Sam in 2 days 7pm", "Dinner with Sam the day after tomorrow at 7pm", "Dinner with Sam Dec 24 7pm",
  "Dinner with Sam December 24 at 7pm", "Dinner with Sam 24 December 19:00", "Dinner with Sam 24/12 19:00",
  "Dinner with Sam 12/24 7pm", "Dinner with Sam Thursday at seven in the evening",
  "Dinner with Sam Thursday 7 in the evening", "Thursday 7pm dinner with Sam",
];
let right = 0;
let wrong = 0;
let asked = 0;
for (const s of SIXTEEN) {
  const p = parse(s, TUE);
  const dayOk = p.date === "2026-12-24";
  const timeOk = p.time === "19:00";
  const kind = dayOk && timeOk ? "right" : (p.date && !dayOk) || (p.time && !timeOk) ? "WRONG" : p.unsure.length ? "asks" : "SILENT";
  if (kind === "right") right++; else if (kind === "asks") asked++; else wrong++;
  if (kind === "right") eq(`16: title of "${s}"`, p.title.toLowerCase(), "dinner with sam");
  print(kind === "right" || kind === "asks" ? "ok  " : "FAIL", `16: ${s}`, `-> ${kind} ${p.date} ${p.time} ${JSON.stringify(p.unsure)}`);
}
eq("16 wordings: right, asks, wrong or silent", [right, asked, wrong], [15, 1, 0]);
eq("the one that asks keeps its words and its day", (() => { const p = parse(SIXTEEN[4], TUE); return [p.title, p.date, p.time, p.unsure]; })(), ["Dinner with Sam at 7", "2026-12-24", "", ["at 7"]]);

const q = (s) => { const p = parse(s, TUE); return [p.title, p.date, p.time, p.unsure]; };
eq("7 p.m. with dots", q("Call 7 p.m."), ["Call", "", "19:00", []]);
eq("in 3 days", q("Report in 3 days"), ["Report", "2026-12-25", "", []]);
eq("in a week", q("Report in a week"), ["Report", "2026-12-29", "", []]);
eq("in 2 weeks", q("Report in 2 weeks"), ["Report", "2027-01-05", "", []]);
eq("next week is its Monday", q("Report next week"), ["Report", "2026-12-28", "", []]);
eq("next week on a Sunday is tomorrow", parse("Report next week", new Date(2026, 11, 27)).date, "2026-12-28");
eq("next week on a Monday is in 7 days", parse("Report next week", new Date(2026, 11, 21)).date, "2026-12-28");
eq("next month is not guessed", q("Report next month"), ["Report next month", "", "", ["next month"]]);
eq("on the 1st", q("Rent on the 1st"), ["Rent", "2027-01-01", "", []]);
eq("the 22nd on the 22nd is today", q("Rent the 22nd"), ["Rent", "2026-12-22", "", []]);
eq("the 31st skips a short month", parse("Rent on the 31st", new Date(2027, 1, 3)).date, "2027-03-31");
eq("a bare ordinal stays", q("Finish 1st draft"), ["Finish 1st draft", "", "", []]);
eq("a past month day goes to next year", q("Trip Mar 3"), ["Trip", "2027-03-03", "", []]);
eq("a year is read", q("Trip 3 March 2028 9am"), ["Trip", "2028-03-03", "09:00", []]);
eq("the 24th of December", q("Dinner on the 24th of December"), ["Dinner", "2026-12-24", "", []]);
eq("Dec 24th, with a comma", q("Dinner Dec 24th, 7pm"), ["Dinner", "2026-12-24", "19:00", []]);
eq("a month name alone stays", q("Plan March trip"), ["Plan March trip", "", "", []]);
eq("may as a verb stays", q("I may call Sam"), ["I may call Sam", "", "", []]);
eq("Feb 30 is not a day and says so", q("Trip Feb 30"), ["Trip Feb 30", "", "", ["Feb 30"]]);
eq("3/4 is not guessed", q("Trip 3/4"), ["Trip 3/4", "", "", ["3/4"]]);
eq("24/12/2027", q("Trip 24/12/2027"), ["Trip", "2027-12-24", "", []]);
eq("40/50 is no date", q("Score 40/50"), ["Score 40/50", "", "", []]);
eq("tonight at 7 is the evening", q("Film tonight at 7"), ["Film", "2026-12-22", "19:00", []]);
eq("8 at night", q("Film Friday 8 at night"), ["Film", "2026-12-25", "20:00", []]);
eq("7:30 in the evening", q("Film Friday 7:30 in the evening"), ["Film", "2026-12-25", "19:30", []]);
eq("seven o'clock in the morning", q("Run at seven o'clock in the morning"), ["Run", "", "07:00", []]);
eq("a number word alone is no time", q("Buy seven eggs"), ["Buy seven eggs", "", "", []]);
eq("at 7 then a real time: no doubt left", q("Meet at 7 Eleven 9pm"), ["Meet at 7 Eleven", "", "21:00", []]);
const rp = (s) => { const p = parse(s, TUE); return [p.title, p.date, p.time, p.repeat, p.unsure]; };
eq("every Monday is the coming one", rp("Gym every Monday 7pm"), ["Gym", "2026-12-28", "19:00", { every: "week", day: 1 }, []]);
eq("the same weekday is never today", rp("Gym every Tuesday")[1], "2026-12-29");
eq("every day starts today", rp("Vitamins every day 8am"), ["Vitamins", "2026-12-22", "08:00", { every: "day" }, []]);
eq("every week", rp("Call mum every week"), ["Call mum", "2026-12-22", "", { every: "week" }, []]);
eq("every week with its day typed", rp("Call mum every week on Friday"), ["Call mum", "2026-12-25", "", { every: "week" }, []]);
eq("only the repeat keeps its words as the title", rp("every day")[0], "every day");
eq("a time may come before", rp("Gym 7pm every Monday"), ["Gym", "2026-12-28", "19:00", { every: "week", day: 1 }, []]);
eq("every week, weekday and time", rp("Gym every week on Friday 7pm"), ["Gym", "2026-12-25", "19:00", { every: "week" }, []]);
eq("and in the title before is fine", rp("Call mum and dad every week")[3], { every: "week" });
for (const s of ["every other Monday", "every 2 weeks", "every month", "every second Friday", "every Monday and Thursday", "every Monday Thursday", "every Monday to Friday", "every day until May", "every day for 3 weeks", "every first of the month", "every weekday", "every day of May", "every day weekly", "each Monday",
  "every monday then thursday", "every monday, also thursday", "every monday thru friday", "every day 3 times", "every week twice",
  "every monday in june", "every day this week", "every day at 7", "every day tomorrow", "every week next Friday", "every day 9am 5pm",
  "every Monday to pay"]) {
  const p = parse(`Gym ${s}`, TUE);
  eq(`"${s}" still asks and keeps every word`, [p.title, p.repeat, p.unsure.length > 0], [`Gym ${s}`, null, true]);
}
for (const s of ["Gym not every day", "Gym never every Monday", "Gym Thursdays and every Monday", "In June gym every day", "Gym tomorrow every day", "Gym until Friday every day", "Gym 3 times a week every day"]) {
  const p = parse(s, TUE);
  eq(`"${s}" asks and keeps every word`, [p.title, p.date, p.repeat, p.unsure.length > 0], [s, "", null, true]);
}
eq("no repeat, no rule", parse("Milk", TUE).repeat, null);
eq("daily says so", q("Vitamins daily 8am"), ["Vitamins daily 8am", "", "", ["daily"]]);
eq("this friday", q("Lunch this Friday"), ["Lunch", "2026-12-25", "", []]);
eq("unsure is always a list", parse("Milk", TUE).unsure, []);
if (failed) { print(`${failed} failed`); throw new Error("quickadd parse tests failed"); }
print("all passed");
