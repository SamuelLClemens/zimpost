// Runs with: jsc -m scripts/test_ring_calc.js. The sums of the ring: made-up days, zones written out, no network.
import {
  pointAt, minuteAt, minuteOn, skyMarks, skyColour, skyBand, hoursOf, values, cover, between, nextRain, rainHours, rainDuring, plansOnRing, isOver, fallToday, skyShown, centreWords,
} from "../site/js/lib/ring-calc.js";
import { dayItems } from "../site/js/lib/dayline-calc.js";
import { instantOf, shiftDate } from "../site/js/lib/places-time.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const near = (p) => p.map((v) => Math.round(v * 1000) / 1000 + 0);
const PARIS = "Europe/Paris", D = "2027-01-20", TOWN = { lat: 51.48, lon: 0 };
const at = (s) => Date.parse(s + ":00Z");

// The dial
eq("midnight below, 06:00 left, noon above, 18:00 right", [0, 360, 720, 1080].map((m) => near(pointAt(m, 1))), [[0, 1], [-1, 0], [0, -1], [1, 0]]);
eq("every five minutes there and back", Array.from({ length: 288 }, (_, i) => i * 5).filter((m) => minuteAt(...pointAt(m, 90)) !== m), []);
eq("the finger just before midnight reads 00:00, never 24:00", minuteAt(...pointAt(1438, 90)), 0);
eq("the keys' step of 15 minutes", minuteAt(...pointAt(368, 90), 15), 375);

// Sun and moon
eq("the nearest minute", [minuteOn(at("2027-01-20T07:00") + 29999, D, PARIS), minuteOn(at("2027-01-20T07:00") + 30000, D, PARIS)], [480, 481]);
eq("23:59:40 stays on its day", minuteOn(at("2027-01-20T22:59") + 40000, D, PARIS), 1439);
eq("and is not on the next", minuteOn(at("2027-01-20T22:59") + 40000, "2027-01-21", PARIS), null);
eq("no instant, no minute", minuteOn(null, D, PARIS), null);
const m1 = skyMarks({ ...TOWN, date: "2026-12-25", zone: "Europe/London" });
eq("one of each on an ordinary day", [m1.sun.rises.length, m1.sun.sets.length, m1.moon.rises.length, m1.moon.sets.length], [1, 1, 1, 1]);
eq("close to the published times", [[m1.sun.rises[0], 484], [m1.sun.sets[0], 955], [m1.moon.rises[0], 1059], [m1.moon.sets[0], 578]].filter(([a, b]) => Math.abs(a - b) > 3), []);
eq("a day without a moonrise", skyMarks({ lat: 51.51, lon: -0.13, date: "2026-12-30", zone: "Europe/London" }).moon.rises, []);
const far = (date) => skyMarks({ lat: 69.65, lon: 18.96, date, zone: "Europe/Oslo" });
eq("sun up all day", [far("2027-06-21").sun.allUp, far("2027-06-21").sun.rises], [true, []]);
eq("sun never up", [far("2026-12-21").sun.neverUp, far("2026-12-21").sun.sets], [true, []]);
eq("moon up all day, and no moon", [far("2026-12-21").moon.allUp, far("2026-12-06").moon.neverUp], [true, true]);
eq("a town in another zone can set after midnight here and before", skyMarks({ lat: 40.7, lon: -74, date: D, zone: "Asia/Tokyo" }).sun.sets[0] < skyMarks({ lat: 40.7, lon: -74, date: D, zone: "Asia/Tokyo" }).sun.rises[0], true);
eq("no town, no marks", skyMarks({ lat: null, lon: undefined, date: D, zone: PARIS }), null);

eq("deep night, low sun, high sun", [skyColour(-60, 0), skyColour(2, 0), skyColour(60, 0)], [[16, 26, 74], [243, 174, 124], [47, 134, 216]]);
eq("outside the table the ends hold", [skyColour(-90, 0), skyColour(90, 0)], [skyColour(-60, 0), skyColour(60, 0)]);
eq("unknown cloud is a clear sky", skyColour(30, null), skyColour(30, 0));
const spreadOf = (c) => Math.max(...c) - Math.min(...c);
eq("cloud takes the colour out", spreadOf(skyColour(40, 100)) < spreadOf(skyColour(40, 0)) / 3, true);
const band = skyBand({ ...TOWN, date: D, zone: PARIS });
eq("96 pieces, bright at noon, dark at night", [band.length, band[48].rgb[2] > 180, band[2].rgb[2] < 110], [96, true, true]);
eq("the missing hour is empty", skyBand({ ...TOWN, date: "2027-03-28", zone: PARIS }).filter((x) => !x.rgb).map((x) => x.min), [120, 135, 150, 165]);
eq("no town, no colours", skyBand({ date: D, zone: PARIS }).every((x) => x.rgb === null), true);
eq("cloud reaches the band", [band[48].rgb, skyBand({ ...TOWN, date: D, zone: PARIS, cloud: Array(24).fill(100) })[48].rgb].map(spreadOf).reduce((a, b) => a > b * 2), true);
eq("cloud weighs less at night", spreadOf(skyColour(-30, 100)) > spreadOf(skyColour(-30, 0)) / 2, true);

// Weather: temp at the hour, rain for the hour before its stamp
const row = (date, h, more) => ({ t: `${date}T${String(h).padStart(2, "0")}:00`, temp: h, precip: 0, cloud: 0, code: 0, ...more });
const day = (date, more = () => ({})) => Array.from({ length: 24 }, (_, h) => row(date, h, more(h)));
const now = at("2027-01-20T09:00");
const next = "2027-01-21";
const wetDay = [...day(D, (h) => ({ precip: h === 15 || h === 16 ? 1.2 : 0 })), ...day(next, (h) => ({ precip: h === 0 ? 3 : 0 }))];
const hrs = hoursOf({ hourly: wetDay, utcOffset: 3600, date: D, zone: PARIS });
eq("the temperature stands at its hour", values(hrs, "temp").slice(0, 3), [0, 1, 2]);
eq("rain stamped 15:00 and 16:00 falls from 14:00 to 16:00", nextRain(hrs, 600), { run: { from: 840, to: 960 }, unknown: 0 });
eq("the last hour comes from tomorrow's first row", values(hrs, "rain")[23], 3);
eq("rain under way keeps its start", nextRain(hrs, 905).run, { from: 840, to: 960 });
eq("then the next one", nextRain(hrs, 960).run, { from: 1380, to: 1440 });
const dry = hoursOf({ hourly: day(D), utcOffset: 3600, date: D, zone: PARIS });
eq("no rain, but the last hour is unknown", nextRain(dry, 600), { run: null, unknown: 1 });
eq("less than 0.2 mm is dry", nextRain(hoursOf({ hourly: day(D, () => ({ precip: 0.1 })), utcOffset: 3600, date: D, zone: PARIS }), 0).run, null);
eq("no forecast: unknown, never zero", [values(hoursOf({ hourly: null, utcOffset: 3600, date: D, zone: PARIS }), "temp").every((v) => v === null), nextRain(hoursOf({ hourly: [], utcOffset: 3600, date: D, zone: PARIS }), 0)], [true, { run: null, unknown: 24 }]);
eq("bad rows are left out", values(hoursOf({ hourly: [null, { t: 5 }, { t: "soon", temp: 1 }, row(D, 3, { temp: "x" })], utcOffset: 3600, date: D, zone: PARIS }), "temp").filter((v) => v !== null), []);
const east = hoursOf({ hourly: [...day(D), ...day(next)], utcOffset: 9 * 3600, date: D, zone: PARIS });
eq("a town 8 hours ahead stands on this phone's clock", values(east, "temp").slice(0, 2), [8, 9]);
const half = hoursOf({ hourly: [...day(D), ...day(next)], utcOffset: 5.5 * 3600, date: D, zone: PARIS });
eq("a town with a half hour keeps its weather", values(half, "temp").slice(0, 2), [5, 6]);
eq("and none of its hours is lost", [values(half, "temp").includes(null), values(half, "rain").includes(null)], [false, false]);
const spring = hoursOf({ hourly: [...day("2027-03-28", (h) => ({ precip: h === 2 || h === 4 ? 1 : 0 })), ...day("2027-03-29")], utcOffset: 3600, date: "2027-03-28", zone: PARIS });
eq("spring: the hour from 02:00 is missing, not unknown", [spring[2].missing, spring.filter((h) => h.missing).length], [true, 1]);
const autumn = hoursOf({ hourly: [...day("2027-10-31"), ...day("2027-11-01")], utcOffset: 7200, date: "2027-10-31", zone: PARIS });
eq("autumn: still 24 hours, all with a temperature", [autumn.length, values(autumn, "temp").filter((v) => v === null).length], [24, 0]);
eq("autumn: no hour is without its rain", [nextRain(autumn, 0), nextRain(hoursOf({ hourly: [...day("2027-10-31", (h) => ({ precip: h > 0 && h < 6 ? 1 : 0 })), ...day("2027-11-01")], utcOffset: 7200, date: "2027-10-31", zone: PARIS }), 0)], [{ run: null, unknown: 0 }, { run: { from: 0, to: 240 }, unknown: 0 }]);
eq("autumn: the stamps keep the offset of the request, so 05:00 on the new clock is stamped 06:00", [autumn[1].at.t, autumn[2].at.t, autumn[5].at.t].map((t) => t.slice(11)), ["01:00", "02:00", "06:00"]);
eq("rain in the second pass of the repeated hour is not lost", nextRain(hoursOf({ hourly: [...day("2027-10-31", (h) => ({ precip: h === 4 ? 1 : 0 })), ...day("2027-11-01")], utcOffset: 7200, date: "2027-10-31", zone: PARIS }), 0).run, { from: 120, to: 180 });
eq("autumn elsewhere", [["Europe/London", 3600], ["Australia/Lord_Howe", 39600]].map(([zone, utcOffset]) => { const d = zone === "Europe/London" ? "2027-10-31" : "2027-04-04"; return nextRain(hoursOf({ hourly: [...day(shiftDate(d, -1)), ...day(d), ...day(shiftDate(d, 1))], utcOffset, date: d, zone }), 0).unknown; }), [0, 0]);
eq("spring: the band beside the missing hour stays grey", cover(hoursOf({ hourly: day("2027-03-28", (h) => ({ cloud: 100 })), utcOffset: 3600, date: "2027-03-28", zone: PARIS })).slice(0, 4), [100, 100, 100, 100]);

const sky = hoursOf({ hourly: [row(D, 0, { cloud: 40 }), row(D, 1, { cloud: 10, code: 45 }), row(D, 2, { cloud: null, code: 2 }), row(D, 3, { cloud: 5, precip: 2 }), row(D, 4, { cloud: 90 }), row(D, 5, { cloud: null, code: null })], utcOffset: 3600, date: D, zone: PARIS });
eq("cloud: figure, fog, by code, rain in that hour, figure, unknown", cover(sky).slice(0, 6), [40, 85, 85, 5, 90, null]);
eq("snow and freezing fog cover the sky", cover(hoursOf({ hourly: [row(D, 0, { code: 48 }), row(D, 2, { snow: 1 }), row(D, 1)], utcOffset: 3600, date: D, zone: PARIS })).slice(0, 2), [85, 85]);
eq("between two hours", [between([10, 20, null, 30], 30), between([10, 20, null, 30], 80), between([10, 20, null, 30], 110), between(Array(24).fill(7), 1439)], [15, 20, null, 7]);


// Plans, from the app's own list of the day
const ev = (title, time, end = "", date = D) => ({ title, date, time, end, allDay: !time });
const plans = (events) => plansOnRing(dayItems({ tasks: [], events, today: D }).timed);
const brief = (list) => list.map((x) => [x.title, x.a, x.b, x.lane, x.of]);
eq("one plan has the whole width", brief(plans([ev("A", "09:00", "10:00")])), [["A", 540, 600, 0, 1]]);
eq("two at once stand side by side, the next alone", brief(plans([ev("A", "09:00", "10:00"), ev("B", "09:30", "10:30"), ev("C", "10:30", "11:00")])), [["A", 540, 600, 0, 2], ["B", 570, 630, 1, 2], ["C", 630, 660, 0, 1]]);
eq("a plan that starts when another ends takes its lane", brief(plans([ev("A", "09:00", "12:00"), ev("B", "09:30", "10:00"), ev("C", "10:00", "11:00")])).map((x) => x[3]), [0, 1, 1]);
eq("a point and a short plan are 12 minutes wide", brief(plans([ev("A", "09:00"), ev("B", "11:00", "11:05")])), [["A", 540, 552, 0, 1], ["B", 660, 672, 0, 1]]);
eq("two points close together do not cover each other", brief(plans([ev("A", "09:00"), ev("B", "09:05")])).map((x) => x[3]), [0, 1]);
eq("a point at 23:55 stays inside the day", brief(plans([ev("A", "23:55")])), [["A", 1428, 1440, 0, 1]]);
const late = plans([ev("Party", "22:00", "01:00")])[0];
eq("over midnight: drawn to midnight, the real end is kept", [late.a, late.b, late.end], [1320, 1440, 1500]);
eq("from yesterday: drawn from midnight", brief(plans([ev("Shift", "22:00", "06:00", "2027-01-19")])), [["Shift", 0, 360, 0, 1]]);
// Every plan is drawn, however many stand at the same time (owner's order of 2026-12-25: nothing dropped).
const five = plans(["A", "B", "C", "D", "E"].map((x) => ev(x, "09:00", "10:00")));
eq("five at once: five lanes, all drawn", [five.length, five.map((x) => x.of), five.map((x) => x.lane)], [5, [5, 5, 5, 5, 5], [0, 1, 2, 3, 4]]);
const crowd = (n, time, end) => plans(Array.from({ length: n }, (_, i) => ev("P" + i, time(i), end)));
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const covers = (list) => list.some((x, i) => list.some((y, j) => j > i && x.lane === y.lane && x.a < y.b && y.a < x.b));
eq("31 at once: 31 lanes", [crowd(31, () => "09:00", "10:00")].map((l) => [l.length, new Set(l.map((x) => x.lane)).size, l[0].of]), [[31, 31, 31]]);
const line = crowd(31, (i) => hm(540 + i * 2), "");
eq("31 points two minutes apart: none covers another, none is lost", [line.length, covers(line), Math.max(...line.map((x) => x.lane)) < line[0].of], [31, false, true]);
eq("a lane is always inside the group's width", crowd(31, (i) => hm(480 + i * 20), "16:00").every((x) => x.lane < x.of), true);
eq("the title and the start stay as they were", crowd(3, () => "09:00", "").map((x) => [x.title, x.start, x.end]), [["P0", 540, null], ["P1", 540, null], ["P2", 540, null]]);
eq("from yesterday: the real start is kept for the words", plans([ev("Shift", "22:00", "06:00", "2027-01-19")])[0].from, 1320);
const short = plans([ev("B", "14:00", "14:05")])[0];
eq("a five minute plan is over at its end, not at the end of its piece", [844, 845, 848].map((m) => isOver(short, m)), [false, true, true]);
eq("a point is over when its piece is", [848, 852].map((m) => isOver(plans([ev("A", "14:00")])[0], m)), [false, true]);
eq("a plan past midnight is not over today", isOver(late, 1439), false);
eq("an all-day plan is not on the ring", plans([ev("Holiday", "")]), []);
eq("nothing planned", plansOnRing([]), []);
eq("the spring day still has its start", instantOf("2027-03-28", 0, PARIS), at("2027-03-27T23:00"));
// stamped 01:00 to 06:00, so the hours from 00:00 to 05:00
const falls = [{ precip: 0 }, { precip: 0.2 }, { precip: 0.19 }, { precip: 1, snow: 0.7 }, { precip: 1, snow: 0.1 }, { precip: null }];
const flags = rainHours(hoursOf({ hourly: day(D, (h) => falls[h - 1] || {}), utcOffset: 3600, date: D, zone: PARIS }));
eq("rain is 0.2 mm and up, not mostly snow, and never unknown", flags.slice(0, 6), [false, true, false, false, true, false]);
eq("a plan meets rain only by its real times", [[0, 60], [59, 61], [60, null], [120, 180], [-600, 90], [1430, 2000]].map(([a, b]) => rainDuring(flags, a, b)), [false, true, true, false, true, false]);
// Today's amounts: rain is the water that is not snow; an unknown hour never turns into "no rain".
// The hour before midnight is stamped 00:00 of the next day.
const fallOf = (f) => fallToday(hoursOf({ hourly: [...day(D, f), row(next, 0, { precip: 0, snow: 0 })], utcOffset: 3600, date: D, zone: PARIS }));
eq("rain and snow of today, snow water taken out of the rain", fallOf((h) => (h === 3 ? { precip: 2.4 } : h === 4 ? { precip: 1, snow: 0.7 } : { precip: 0, snow: 0 })), { rain: 2.4, snow: 0.7, dry: false });
eq("a dry day", fallOf(() => ({ precip: 0, snow: 0 })), { rain: 0, snow: 0, dry: true });
eq("one unknown hour: not called dry", fallOf((h) => (h === 5 ? { precip: null } : { precip: 0 })), { rain: 0, snow: 0, dry: false });
eq("no hour known: not called dry", fallToday(hoursOf({ hourly: [], utcOffset: 3600, date: D, zone: PARIS })), { rain: 0, snow: 0, dry: false });
eq("a trace under 0.2 mm is dry", fallOf((h) => ({ precip: h === 3 ? 0.1 : 0 })), { rain: 0, snow: 0, dry: true });
// OWNER-FIX-1230: a clear sky draws no picture over the figure; with nothing planned the middle says nothing.
eq("clear by day or night: no shape; weather: a shape", ["sun", "moon", "partly", "cloud", "fog", "rain", "snow", "storm"].map((i) => skyShown(i, false)), [false, false, true, true, true, true, true, true]);
eq("clear now with rain to come is weather to report", ["sun", "moon"].map((i) => skyShown(i, true)), [true, true]);
eq("nothing planned: no words", centreWords(0, false, 0), "");
eq("what is still said", [centreWords(2, false, 0), centreWords(0, true, 0), centreWords(0, false, 1), centreWords(2, true, 1)], ["ring.nothingMore", "ring.notSeen", "ring.nothingTimed", "ring.nothingMore"]);
if (failed) throw new Error(failed + " failed");
