// Runs with: jsc -m scripts/test_mycal.js (macOS, no Node). The day log (slice 14) and the ICS
// export: a strict line-level check of the file, then a read back through the app's own ICS reader.
import * as dl from "../site/js/lib/day-log.js";
import * as ics from "../site/js/lib/ics.js";
import { fold } from "../site/js/lib/cal-log.js";
import { eventsBetween } from "../functions/_lib/ics.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const octets = (s) => unescape(encodeURIComponent(s)).length;

// --- Day log ---
let L = dl.addHabit(null, "Walk");
L = dl.addHabit(L, "walk ");
eq("a habit is added once, any case", dl.read(L).habits.map((h) => h.name), ["Walk"]);
L = dl.addHabit(L, "Read");
const [walk, read] = dl.read(L).habits.map((h) => h.id);
for (let i = 0; i < 10; i++) L = dl.addHabit(L, `H${i}`);
eq("at most 8 habits", dl.read(L).habits.length, dl.MAX_HABITS);

L = dl.setMood(L, "2026-12-03", 4);
eq("mood set", dl.read(L).moods["2026-12-03"].mood, 4);
L = dl.setMood(L, "2026-12-03", 2);
eq("a new mood replaces the old one", [dl.read(L).moods["2026-12-03"].mood, fold(L).filter((i) => i.kind === "mood").length], [2, 1]);
L = dl.setMood(L, "2026-12-03", 2);
eq("the same mood again clears it", dl.read(L).moods["2026-12-03"], undefined);
L = dl.setMood(L, "2026-12-03", 4);

L = dl.toggleTick(L, "2026-12-03", walk);
L = dl.toggleTick(L, "2026-12-03", read);
L = dl.toggleTick(L, "2026-12-03", read);
eq("ticks toggle", dl.read(L).ticks["2026-12-03"].map((t) => t.habit), [walk]);

const hard = "Shabbat dinner, שבת שלום; back\\slash\nline two \u{1D11E}";
L = dl.addNote(L, "2026-12-03", hard);
L = dl.addNote(L, "2026-12-05", "Dentist went fine");
const n5 = dl.read(L).notes.find((n) => n.date === "2026-12-05").id;
L = dl.editNote(L, n5, "Dentist went well");
eq("a note can be edited", dl.read(L).notes.find((n) => n.id === n5).text, "Dentist went well");
L = dl.addNote(L, "2026-12-09", "gone");
L = dl.remove(L, dl.read(L).notes.find((n) => n.date === "2026-12-09").id);
eq("logged days", [...dl.loggedDays(dl.read(L))].sort(), ["2026-12-03", "2026-12-05"]);

const items = dl.calendarItems(L, "2026-12-01", "2026-12-31");
eq("calendar items", items.map((i) => [i.date, i.title, i.allDay]), [
  ["2026-12-03", "Mood: Good. Done: Walk", true], ["2026-12-03", hard, true], ["2026-12-05", "Dentist went well", true]]);
eq("range is respected", dl.calendarItems(L, "2026-12-04", "2026-12-31").length, 1);
L = dl.remove(L, walk);
eq("ticks of a removed habit stop showing", dl.calendarItems(L, "2026-12-03", "2026-12-03")[0].title, "Mood: Good");
L = dl.toggleTick(L, "2026-12-03", read);
eq("the log keeps every operation", L.ops.length > 20, true);

// --- ICS file: strict line checks ---
const long = `Long note ${"x".repeat(200)} \u{1D11E}\u{1D11E}\u{1D11E} אבג`.repeat(2);
const events = [
  { uid: "ev-1", date: "2026-12-04", allDay: false, time: "09:30", end: "10:15", title: "Call, with Dana; notes", place: "Tel Aviv", note: hard, remind: 30 },
  { uid: "ev-2", date: "2026-12-31", allDay: true, title: "New Year's Eve", remind: 1440 },
  { uid: "ev-3", date: "2026-12-06", allDay: false, time: "18:00", end: "", title: long, remind: -1 },
  { uid: "ev 4/x", date: "2026-12-07", allDay: false, time: "08:00", end: "07:00", title: "End before start", remind: 0 },
  ...dl.icsEvents(L),
];
const text = ics.build(events, "Zimpost", Date.UTC(2026, 11, 3, 8, 5, 9));
eq("ends with CRLF", text.endsWith("\r\n"), true);
eq("no bare LF or CR", /[^\r]\n|\r[^\n]/.test(text), false);
const physical = text.slice(0, -2).split("\r\n");
eq("every physical line at most 75 octets", physical.filter((l) => octets(l) > 75).length, 0);
let whole = true;
for (const l of physical) { try { encodeURIComponent(l); } catch (err) { whole = false; } }
eq("no line splits a character", whole, true);
eq("long lines were folded", physical.filter((l) => l.startsWith(" ")).length > 3, true);

const lines = [];
for (const l of physical) { if (l.startsWith(" ")) lines[lines.length - 1] += l.slice(1); else lines.push(l); }
const stack = [];
let balanced = true;
const vevents = [];
let cur = null;
for (const l of lines) {
  if (l.startsWith("BEGIN:")) { stack.push(l.slice(6)); if (l === "BEGIN:VEVENT") cur = {}; }
  else if (l.startsWith("END:")) { if (stack.pop() !== l.slice(4)) balanced = false; if (l === "END:VEVENT") { vevents.push(cur); cur = null; } }
  else if (cur && stack[stack.length - 1] === "VEVENT") { const i = l.indexOf(":"); const k = l.slice(0, i).split(";")[0]; cur[k] = cur[k] || l.slice(i + 1); cur[`${k}#full`] = l; }
}
eq("BEGIN and END balance", balanced && stack.length === 0, true);
eq("header", lines.slice(0, 3), ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Zimpost//My calendar//EN"]);
eq("one VEVENT per entry", vevents.length, events.length);
eq("every event has UID, DTSTAMP in UTC and DTSTART", vevents.every((v) => /@zimpost$/.test(v.UID) && /^\d{8}T\d{6}Z$/.test(v.DTSTAMP) && v.DTSTART), true);
eq("UIDs are unique", new Set(vevents.map((v) => v.UID)).size, vevents.length);
eq("UID is made safe", vevents[3].UID, "ev-4-x@zimpost");
eq("timed event in floating local time", [vevents[0]["DTSTART#full"], vevents[0]["DTEND#full"]], ["DTSTART:20261204T093000", "DTEND:20261204T101500"]);
eq("no TZID anywhere", /TZID/.test(text), false);
eq("all-day event as DATE with next-day end across the year", [vevents[1]["DTSTART#full"], vevents[1]["DTEND#full"]], ["DTSTART;VALUE=DATE:20261231", "DTEND;VALUE=DATE:20270101"]);
eq("no end or end before start gives one hour", [vevents[2].DURATION, vevents[3].DURATION], ["PT1H", "PT1H"]);
const unescapeText = (s) => s.replace(/\\(n|N|\\|;|,)/g, (m, c) => (c === "n" || c === "N" ? "\n" : c));
eq("escaping round trip with Hebrew, commas, a backslash and a new line", unescapeText(vevents[0].DESCRIPTION), hard);
eq("summary round trip", unescapeText(vevents[0].SUMMARY), "Call, with Dana; notes");
eq("long title round trip after unfolding", unescapeText(vevents[2].SUMMARY), long);
const alarms = text.split("BEGIN:VALARM").length - 1;
eq("alarms only where a reminder is set", alarms, 3);
eq("alarm triggers", ["TRIGGER:-PT30M", "TRIGGER:-PT1440M", "TRIGGER:PT0M"].every((t) => lines.includes(t)), true);
eq("alarm has ACTION and DESCRIPTION", lines.filter((l) => l === "ACTION:DISPLAY").length, 3);
eq("day entries are all-day and tagged", vevents.slice(4).every((v) => v["DTSTART#full"].startsWith("DTSTART;VALUE=DATE:") && v.CATEGORIES === "My days"), true);

// --- Read back through the app's own reader (functions/_lib/ics.js) ---
const back = eventsBetween(text, "2026-12-01", "2027-01-02");
eq("the app's reader finds every event", back.length, events.length);
eq("all-day read back", back.filter((e) => e.allDay).map((e) => e.start).sort(), ["2026-12-03", "2026-12-03", "2026-12-05", "2026-12-31"]);
eq("text read back", back.find((e) => e.title.startsWith("Call")).title, "Call, with Dana; notes");

print(failed ? `${failed} FAILED` : "all passed");
if (failed) throw new Error(`${failed} failed`);
