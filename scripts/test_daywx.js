// Runs with: jsc -m scripts/test_daywx.js. The day's weather (ZP-MP-1b). The main proof is that the sentence and the
// picture say the same: the drawn SVG is read back (bar x to a time, curve y to a temperature, dashed gaps) and held
// against the times and numbers written in the sentence. Nothing here reads the model for that comparison.
import { setStrings } from "../site/js/lib/i18n.js";
import { dayWeather } from "../site/js/lib/daywx-calc.js";
import { picture, sentence, readout, CURVE, BAR, BASE } from "../site/js/lib/daywx.js";
import { LAST } from "../site/js/lib/dayline-calc.js";

setStrings(JSON.parse(typeof readFile === "function" ? readFile("site/strings/en.json") : read("site/strings/en.json")));

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const pad = (n) => String(n).padStart(2, "0");
const f = { temp: (c) => `${Math.round(c)}°C`, clock: (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}` };
const off = -new Date(2026, 11, 23, 12).getTimezoneOffset() * 60; // the place is in the phone's own zone
const at = (h, m = 0, day = 23, month = 11) => new Date(2026, month, day, h, m).getTime();

// Hourly rows for 23 and 24 December: `spec(hourIndex)` gives { temp, precip, snow }.
function rows(spec, day = 23, month = 11) {
  const out = [];
  for (let i = 0; i < 48; i += 1) {
    const d = new Date(Date.UTC(2026, month, day, i));
    out.push({ t: d.toISOString().slice(0, 16), ...spec(i) });
  }
  return out;
}
const flat = () => ({ temp: 5, precip: 0, snow: 0 });
// Yesterday's, today's and tomorrow's events, as the page passes them.
const days = (rise, set) => ({ rises: [-1, 0, 1].map((k) => rise + k * 86400000), sets: [-1, 0, 1].map((k) => set + k * 86400000) });
const SUN = days(at(8, 12), at(16, 45));
const build = (spec, o = {}) => dayWeather({ hourly: rows(spec), utcOffset: off, today: "2026-12-23", lo: 360, now: at(9, 30), sun: SUN, ...o });

// --- reading the picture back ---------------------------------------------------------------------------------------
const attr = (tag, name) => { const m = tag.match(new RegExp(` ${name}="([^"]*)"`)); return m ? m[1] : null; };
const tags = (svg, re) => svg.match(re) || [];
const minOf = (pct, lo) => Math.round(lo + (parseFloat(pct) / 100) * (LAST - lo));
function drawn(svg, m) {
  const lo = m.lo;
  const bars = tags(svg, /<rect class="wx-(rain|snow)[^>]*>/g).map((r) => {
    const from = minOf(attr(r, "x"), lo);
    let to = minOf(`${parseFloat(attr(r, "x")) + parseFloat(attr(r, "width"))}%`, lo);
    if (to >= LAST) to = 1440; // the line ends at 23:55; the last bar runs to midnight
    return { from, to, snow: r.includes("wx-snow") };
  });
  const gaps = tags(svg, /<line class="wx-unknown[^>]*>/g).map((l) => ({ from: minOf(attr(l, "x1"), lo), to: minOf(attr(l, "x2"), lo) }));
  const points = [];
  for (const path of tags(svg, /<path class="wx-temp[^>]*>/g)) {
    for (const p of attr(path, "d").match(/[ML][\d.]+ [\d.]+/g) || []) {
      const [x, y] = p.slice(1).split(" ").map(Number);
      points.push({ min: Math.round(lo + (x / 1000) * (LAST - lo)), y });
    }
  }
  const text = (cls) => { const x = svg.match(new RegExp(`<text class="[^"]*${cls}"[^>]*>([^<]*)</text>`)); return x ? x[1] : null; };
  const full = tags(svg, /<rect class="wx-rain(?! wx-past)[^>]*>/g).some((r) => Number(attr(r, "height")) >= BAR);
  return { full, bars, gaps, points, hi: text("wx-hi"), lo: text("wx-lo") };
}

// Returns what does not match between the two, or "".
function mismatch(svg, words, m) {
  const d = drawn(svg, m);
  const floor = Math.floor(m.now / 60) * 60;
  const bad = [];
  // rain: the bars still ahead, joined into runs
  const runs = [];
  for (const b of d.bars.filter((x) => x.to > m.now)) {
    const last = runs[runs.length - 1];
    if (last && Math.abs(last.to - b.from) <= 1) last.to = b.to; else runs.push({ from: b.from, to: b.to });
  }
  const end = (min) => (min >= 1440 ? "midnight" : f.clock(min));
  const said = words.match(/(Rain and snow|Heavy rain|Rain|Snow) (on and off )?(?:from (\S+) to |until )(\d\d:\d\d|midnight)\./);
  if (!runs.length && said) bad.push("rain said, none drawn");
  if (runs.length && !said) bad.push("rain drawn, none said");
  if (runs.length && said) {
    if (end(runs[runs.length - 1].to) !== said[4]) bad.push(`rain end ${end(runs[runs.length - 1].to)} != ${said[4]}`);
    if (said[3] && f.clock(runs[0].from) !== said[3]) bad.push(`rain start ${f.clock(runs[0].from)} != ${said[3]}`);
    if (!said[3] && runs[0].from > m.now) bad.push("says until, but it starts later");
    if (Boolean(said[2]) !== runs.length > 1) bad.push("on and off");
    const snow = d.bars.filter((x) => x.to > m.now);
    const want = snow.every((x) => x.snow) ? "Snow" : snow.some((x) => x.snow) ? "Rain and snow" : d.full ? "Heavy rain" : "Rain";
    if (said[1] !== want) bad.push(`kind ${said[1]} != ${want}`);
  }
  if (/No (more )?rain today/.test(words) && (runs.length || d.gaps.some((g) => g.to > m.now))) bad.push("dry said, but bars or gaps drawn");
  if (d.gaps.some((g) => g.to > m.now) !== /Rain is unknown/.test(words)) bad.push("rain gaps and words");
  // temperature: the labels are the ones said, and the curve itself has them highest and lowest
  const ahead = d.points.filter((p) => p.min >= floor);
  const nums = words.match(/Between (-?\d+°C) and (-?\d+°C)\.|Stays at (-?\d+°C)\./);
  if (!ahead.length) { if (!/Temperature is unknown/.test(words)) bad.push("no curve but a temperature said"); }
  else if (!nums) bad.push("curve drawn, no temperature said");
  else {
    const low = nums[1] || nums[3];
    const high = nums[2] || nums[3];
    if (d.hi !== high) bad.push(`high label ${d.hi} != ${high}`);
    if ((d.lo || d.hi) !== low) bad.push(`low label ${d.lo} != ${low}`);
    // the curve's own extremes against the scale: the y of a degree, from the two ends
    const vals = m.temps.filter((p) => p.c !== null).map((p) => p.c);
    const span = Math.max(8, Math.max(...vals) - Math.min(...vals));
    const perDeg = (CURVE[1] - CURVE[0]) / span;
    const gap = (Math.max(...ahead.map((p) => p.y)) - Math.min(...ahead.map((p) => p.y))) / perDeg;
    if (Math.abs(gap - (parseInt(high, 10) - parseInt(low, 10))) > 1.02) bad.push(`curve range ${gap.toFixed(1)} vs words`);
  }
  // temperature gaps: an hour with no point must be admitted in words
  const missing = [];
  for (let min = floor; min <= LAST; min += 60) if (!ahead.some((p) => p.min === min)) missing.push(min);
  if (ahead.length && Boolean(missing.length) !== /Some temperatures are unknown/.test(words)) bad.push("temperature gaps and words");
  // the sun's times are written on the Dayline's arc only (MP-1c), never here
  if (/[Ss]un(set|rise)?\b/.test(words) || /[↑↓]/.test(svg)) bad.push("sun time repeated");
  return bad.join("; ");
}
const both = (m) => { const svg = picture(m, f); const words = sentence(m, f); return { svg, words, bad: mismatch(svg, words, m) }; };

// --- named cases ----------------------------------------------------------------------------------------------------
const rain = (from, to, mm = 1, extra = {}) => (i) => ({ temp: 4 + (i % 24 > 11 ? 3 : 0), precip: i >= from && i <= to ? mm : 0, snow: 0, ...extra });
let r = both(build(rain(15, 17)));
eq("the 15:00 value is the bar from 14:00", r.words, "Between 4°C and 7°C. Rain from 14:00 to 17:00.");
eq("and the picture says it too", r.bad, "");
r = both(build(rain(10, 11)));
eq("rain that is on now says until", r.words.includes("Rain until 11:00."), true);
r = both(build(rain(5, 8)));
eq("rain that is over", [r.words.includes("No rain for the rest of today."), r.bad], [true, ""]);
r = both(build(flat));
eq("a flat dry day", r.words, "Stays at 5°C. No rain today.");
eq("a flat day draws one number", [(r.svg.match(/class="wx-num/g) || []).length, r.bad], [1, ""]);
r = both(build((i) => ({ temp: -6 + (i % 24 > 12 ? 5 : 0), precip: i % 24 >= 13 && i % 24 <= 14 ? 0.8 : 0, snow: i % 24 >= 13 && i % 24 <= 14 ? 1 : 0 })));
eq("below zero, and snow is not called rain", [r.words, r.bad], ["Between -6°C and -1°C. Snow from 12:00 to 14:00.", ""]);
r = both(build((i) => ({ temp: 5, precip: i === 24 ? 2 : 0, snow: 0 })));
eq("the last hour comes from tomorrow's first row", r.words.includes("Rain from 23:00 to midnight."), true);
r = both(build((i) => ({ temp: 5, precip: 0.1, snow: 0 })));
eq("under the wet line is dry, in both", [r.words.includes("No rain today."), r.svg.includes("wx-rain"), r.bad], [true, false, ""]);
r = both(build((i) => ({ temp: 5, precip: null, snow: null })));
eq("no rain data is unknown, never dry", [r.words.includes("Rain is unknown."), /No (more )?rain/.test(r.words), r.svg.includes("wx-unknown"), r.bad], [true, false, true, ""]);
r = both(build((i) => ({ temp: i % 24 === 13 ? null : 5, precip: i % 24 === 14 ? null : 0, snow: 0 })));
eq("some hours unknown are said and drawn", [r.words.includes("Some temperatures are unknown."), r.words.includes("Rain is unknown for some hours."), r.bad], [true, true, ""]);
r = both(build((i) => ({ temp: null, precip: null, snow: null })));
eq("nothing known", [r.words.startsWith("Temperature is unknown. Rain is unknown."), build(() => ({})).known, r.svg.includes("<path"), r.bad], [true, false, false, ""]);
const lines = (svg) => tags(svg, /<line class="wx-sunline"[^>]*>/g).map((l) => attr(l, "x1"));
const nights = (svg) => (svg.match(/class="wx-night"/g) || []).length;
r = both(build(flat, { sun: days(at(4, 50), at(21, 0)) }));
eq("a sunrise before the line starts sits at its edge", [lines(r.svg)[0], lines(r.svg).length, r.bad], ["0.000%", 2, ""]);
r = both(build(flat, { now: at(20, 0) }));
eq("after sunset the night is shaded", [nights(r.svg) >= 1, r.bad], [true, ""]);
r = both(build(flat, { sun: { polar: "night" } }));
eq("polar night is all shade, with no sun line", [nights(r.svg), lines(r.svg).length, r.bad], [1, 0, ""]);
r = both(build(flat, { sun: { polar: "day" } }));
eq("polar day", [nights(r.svg), lines(r.svg).length, r.bad], [0, 0, ""]);
// A town far west: it rises here in the afternoon and sets after midnight (yesterday's set was at 01:49).
r = both(build(flat, { sun: days(at(15, 55), at(1, 49, 24)), now: at(8, 30) }));
eq("a town far west is shaded until its sunrise only", [nights(r.svg), r.bad], [1, ""]);
// A town far east: it sets here in the morning and rises in the evening.
r = both(build(flat, { sun: days(at(19, 41, 22), at(10, 6)), now: at(8, 30) }));
eq("a town far east has both sun lines", [lines(r.svg).length, r.bad], [2, ""]);
r = both(build(flat, { sun: days(at(2, 55), at(0, 4, 24)) }));
eq("a sunset after midnight sits at the far edge", [lines(r.svg).includes("100.000%"), r.bad], [true, ""]);
r = both(build(rain(2, 4), { now: at(8, 30) }));
eq("rain before the line starts is not forgotten", [r.words.includes("No rain for the rest of today."), r.words.includes("No rain today."), r.bad], [true, false, ""]);
r = both(build((i) => ({ temp: 5, precip: i === 3 ? null : 0, snow: 0 })));
eq("an unknown past hour is not called dry", r.words.includes("No rain today."), false);
r = both(build((i) => ({ temp: 5, precip: i >= 15 && i <= 17 ? 5 : 0, snow: i >= 15 && i <= 17 ? 0.01 : 0 })));
eq("a little snow in a lot of rain is rain", [r.words.includes("Rain from 14:00"), r.svg.includes("wx-snow")], [true, false]);
const soft = both(build(rain(15, 17, 3))), hard = both(build(rain(15, 17, 30)));
eq("light and heavy rain differ in words and bars", [soft.words.includes("Heavy"), hard.words.includes("Heavy rain from"), soft.svg === hard.svg, soft.bad, hard.bad], [false, true, false, "", ""]);
// Numbers never share a line: the high is above the curve, the low below it, both under the sun times.
const ys = (svg, cls) => Number(svg.match(new RegExp(`${cls}" x="[^"]*"(?: dx="[^"]*")? y="([\\d.]+)"`))[1]);
r = both(build((i) => ({ temp: 30 - i, precip: 0, snow: 0 }), { now: at(8, 5) }));
eq("high and low labels are apart and clear of the tallest bar", [ys(r.svg, "wx-lo") - ys(r.svg, "wx-hi") >= 16, ys(r.svg, "wx-hi") >= 9, ys(r.svg, "wx-lo") <= BASE - BAR], [true, true, true]);
eq("the readout at a minute", readout(build(rain(15, 17)), 14 * 60 + 30, f), "7°C, rain");
eq("an unknown hour in the readout", readout(build(() => ({ temp: null, precip: null })), 600, f), "temperature unknown, rain unknown");

// Another zone: the place is 6 hours behind the phone; its 09:00 is this phone's 15:00.
const away = dayWeather({ hourly: rows((i) => ({ temp: 5, precip: i === 10 ? 1 : 0, snow: 0 }), 23), utcOffset: off - 6 * 3600, today: "2026-12-23", lo: 360, now: at(9, 30), sun: SUN });
r = both(away);
eq("another zone is drawn on this phone's clock", [r.words.includes("Rain from 15:00 to 16:00."), r.words.includes("Some temperatures are unknown."), r.bad], [true, false, ""]);

// Half-hour and quarter-hour zones (SUN-3): the place's whole hours fall between this phone's whole hours. One hour of
// rain on the place's clock, made to end at 14:15, 14:30 or 14:45 here, is the bar from 14:00, as on the ring.
// A place hours behind has no row for this phone's first hours, so the day is not called dry so far.
for (const hours of [3.5, -3.5, 5.75, -2.75, 0.25, -0.25]) {
  const endsHere = 14 + (((-hours % 1) + 1) % 1); // 14.25, 14.5 or 14.75 on this phone
  const m = build((i) => ({ temp: 5, precip: i === endsHere + hours ? 1 : 0, snow: 0 }), { utcOffset: off + hours * 3600 });
  r = both(m);
  eq(`a place ${hours} hours away has today's weather`, [m.known, m.temps.filter((p) => p.c === null).length, m.slots.filter((s) => s.mm === null).length, m.dryBefore, r.words, r.bad],
    [true, 0, 0, hours > -1, "Stays at 5°C. Rain from 14:00 to 15:00.", ""]);
}
const wetBefore = build((i) => ({ temp: 5, precip: i === 11 ? 1 : 0, snow: 0 }), { utcOffset: off + 3.5 * 3600 }); // ended 07:30 here
eq("a half-hour place remembers rain that is over", wetBefore.dryBefore, false);

// Clock changes (only where the machine's zone has them): no hour is lost or invented.
for (const [month, day, label] of [[2, 29, "spring"], [9, 25, "autumn"]]) {
  const o = -new Date(2026, month, day, 0).getTimezoneOffset() * 60;
  const spring = [];
  for (let h = 0; h < 48; h += 1) spring.push({ t: new Date(Date.UTC(2026, month, day, h)).toISOString().slice(0, 16), temp: 9, precip: 0, snow: 0 });
  const m = dayWeather({ hourly: spring, utcOffset: o, today: `2026-${pad(month + 1)}-${pad(day)}`, lo: 0, now: new Date(2026, month, day, 0, 10).getTime(), sun: {} });
  eq(`${label} clock-change day has no unknown hour`, [m.temps.filter((p) => p.c === null).length, m.slots.filter((s) => s.mm === null).length], [0, 0]);
}

// --- many generated days --------------------------------------------------------------------------------------------
let seed = 7;
const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
let worst = "", count = 0;
for (let k = 0; k < 1500; k += 1) {
  const base = rnd(50) - 20;
  const mood = rnd(4);
  const spec = () => ({
    temp: rnd(25) === 0 ? null : base + rnd(120) / 10,
    precip: rnd(30) === 0 ? null : mood && rnd(mood + 2) === 0 ? rnd(60) / 10 : 0,
    snow: base < -2 && rnd(2) ? 1 : 0,
  });
  const nowH = rnd(24);
  const m = build(spec, { now: at(nowH, rnd(60)), lo: Math.min(360, nowH * 60), sun: days(at(5 + rnd(4), rnd(60)), at(15 + rnd(7), rnd(60))) });
  const res = both(m);
  count += 1;
  if (res.bad && !worst) worst = `case ${k}: ${res.bad} | ${res.words}`;
}
eq(`sentence and picture agree on ${count} generated days`, worst, "");

// The check can fail: move one bar by an hour and it does.
const good = both(build(rain(15, 17)));
const x = good.svg.match(/<rect class="wx-rain" x="([\d.]+)%"/)[1];
const moved = good.svg.replace(`class="wx-rain" x="${x}%"`, `class="wx-rain" x="${(Number(x) - 100 * 60 / (LAST - 360)).toFixed(3)}%"`);
eq("a shifted bar is caught", mismatch(moved, good.words, build(rain(15, 17))) !== "", true);
eq("a wrong sentence is caught", mismatch(good.svg, good.words.replace("17:00", "18:00"), build(rain(15, 17))) !== "", true);

if (failed) throw new Error(`${failed} failed`);
print("all day weather tests passed");
