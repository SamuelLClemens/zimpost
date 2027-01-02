// Quick add reader (ZP-QUICKADD-1, rewritten in ZP-QUICKADD-2). Pure: no network, no AI, no storage, English only.
// parse("Dentist Friday 9am", now) -> { title, date, time, found, unsure }
//   date "YYYY-MM-DD" or "", time "HH:MM" or "", found lists what was read: ["date", "time"].
//   unsure lists the typed parts that look like a day or a time but were NOT read ("at 7", "3/4", "every other day").
//   They stay in the title, and the form says so before it saves. The rule: never guess a day or a time.
// Only words that were understood leave the title; every other word stays, in the order typed. When nothing
// would be left, the whole text stays as the title, so typed text is never dropped.
// Days read: today, tonight, tomorrow, (the) day after tomorrow, in N days / weeks (digits or words), next week
//   (its Monday), weekday names (an upcoming day, never today), "on" / "next" / "this" before a weekday, ISO dates,
//   "Dec 24", "December 24th", "24 December", "the 24th of December" (each with an optional year), "on the 1st"
//   (the coming one, today counts), 24/12 and 12/24 when only one order is possible.
// Times read: 9am, 9:30pm, 9 am, 7:00 pm, 7 p.m., 14:30, noon, midnight, "7 in the evening", "seven in the
//   evening", "8 at night", and "at 7" only together with "tonight". "at" before a time goes.
// Repeats (MP-5b): "every day", "every week" and "every <weekday>" give repeat { every, day? }, else null. With no day
//   typed the first one is today, or for a weekday the coming one. It is read only when the words end the line, with at
//   most a time after them ("every week" may also name its weekday), and no word before them speaks of timing.
//   Anything else is not read.
// Not read on purpose: "at 7" alone (morning or evening?), 3/4 (March or April?), "every other Monday", "monthly".
// Short weekdays that are also common words (mon, sat, sun) are not read.

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const DAYS = {
  sunday: 0, monday: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6,
};
const MONTHS = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11,
};
const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const REPEAT = { every: 1, each: 1, daily: 1, weekly: 1, monthly: 1, yearly: 1 };
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLASH = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/;
const CLOCK = /^(\d{1,2}):(\d{2})(am|pm)?$/;
const AMPM = /^(\d{1,2})(am|pm)$/;
const ORD = /^(\d{1,2})(st|nd|rd|th)$/;
const NUM = /^\d{1,2}$/;
const YEAR = /^20\d{2}$/;

function hm(h, m, ap) {
  if (m > 59) return "";
  if (ap) { if (h < 1 || h > 12) return ""; h = (h % 12) + (ap === "pm" ? 12 : 0); }
  else if (h > 23) return "";
  return `${pad(h)}:${pad(m)}`;
}

// A real calendar day, or "".
function real(y, mo, da) {
  const d = new Date(y, mo, da);
  return d.getFullYear() === y && d.getMonth() === mo && d.getDate() === da ? ymd(d) : "";
}
const plus = (now, n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

// A month and a day without a year: this year, or next year when that day has passed.
function coming(mo, da, now, year) {
  if (year) return real(year, mo, da);
  const hit = real(now.getFullYear(), mo, da);
  return hit && hit >= ymd(now) ? hit : real(now.getFullYear() + 1, mo, da);
}

// "the 1st": the coming day with that number (today counts); a month without it is skipped.
function comingDay(da, now) {
  for (let k = 0; k < 12; k += 1) {
    const hit = real(now.getFullYear(), now.getMonth() + k, da) || (now.getMonth() + k > 11 ? real(now.getFullYear() + 1, now.getMonth() + k - 12, da) : "");
    if (hit && hit >= ymd(now)) return hit;
  }
  return "";
}

const count = (w) => (NUM.test(w) ? Number(w) : has(NUMS, w) ? NUMS[w] : w === "a" || w === "an" ? 1 : 0);
const dayNum = (w) => { const m = ORD.exec(w); return m ? Number(m[1]) : NUM.test(w) ? Number(w) : 0; };
const word = (tokens, i) => (tokens[i] ? tokens[i].word : "");

// A day at tokens[i]. Returns { date, len, back } (back: words before it that go too), { unsure, len } or null.
function dateAt(tokens, i, now) {
  const w = word(tokens, i);
  const n1 = word(tokens, i + 1);
  const n2 = word(tokens, i + 2);
  if (w === "day" && n1 === "after" && n2 === "tomorrow") return { date: plus(now, 2), len: 3, back: ["the"] };
  if (w === "today" || w === "tonight") return { date: ymd(now), len: 1, back: [] };
  if (w === "tomorrow") return { date: plus(now, 1), len: 1, back: [] };
  if (w === "in" && count(n1) && /^(day|days|week|weeks)$/.test(n2)) return { date: plus(now, count(n1) * (n2[0] === "w" ? 7 : 1)), len: 3, back: [] };
  if (w === "next" && n1 === "week") return { date: plus(now, ((8 - now.getDay()) % 7) || 7), len: 2, back: [] };
  if (w === "next" && (n1 === "month" || n1 === "year")) return { unsure: true, len: 2 };
  if (has(DAYS, w)) {
    const ahead = ((DAYS[w] - now.getDay() + 6) % 7) + 1; // 1..7, never today
    return { date: plus(now, ahead), len: 1, back: ["on", "next", "this"] };
  }
  let m = ISO.exec(w);
  if (m) { const hit = real(Number(m[1]), Number(m[2]) - 1, Number(m[3])); return hit ? { date: hit, len: 1, back: ["on"] } : null; }
  m = SLASH.exec(w);
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : 0];
    if (a < 1 || b < 1 || (a > 12 && b > 12)) return null;
    if (a <= 12 && b <= 12 && a !== b) return { unsure: true, len: 1 }; // day first or month first? never guess
    const hit = a > 12 ? coming(b - 1, a, now, y) : coming(a - 1, b, now, y);
    return hit ? { date: hit, len: 1, back: ["on"] } : { unsure: true, len: 1 };
  }
  // "Dec 24", "December 24th", with an optional year
  if (has(MONTHS, w) && dayNum(n1) && !/^(am|pm)$/.test(n2)) {
    const year = YEAR.test(n2) ? Number(n2) : 0;
    const hit = coming(MONTHS[w], dayNum(n1), now, year);
    return hit ? { date: hit, len: year ? 3 : 2, back: ["on"] } : { unsure: true, len: 2 };
  }
  // "24 December", "24th of December", with an optional year
  if (dayNum(w)) {
    const gap = n1 === "of" ? 1 : 0;
    const mw = word(tokens, i + 1 + gap);
    if (has(MONTHS, mw)) {
      const yw = word(tokens, i + 2 + gap);
      const year = YEAR.test(yw) ? Number(yw) : 0;
      const hit = coming(MONTHS[mw], dayNum(w), now, year);
      const len = 2 + gap + (year ? 1 : 0);
      return hit ? { date: hit, len, back: ["the", "on"] } : { unsure: true, len };
    }
    // "on the 1st", "the 23rd"
    if (ORD.test(w) && word(tokens, i - 1) === "the") {
      const hit = dayNum(w) <= 31 ? comingDay(dayNum(w), now) : "";
      return hit ? { date: hit, len: 1, back: ["the", "on"] } : null;
    }
  }
  return null;
}

// "in the evening" and friends after an hour. Returns { len, pm } or null. pm: true, false, or "night".
function partOfDay(tokens, i) {
  const [a, b, c] = [word(tokens, i), word(tokens, i + 1), word(tokens, i + 2)];
  if (a === "in" && b === "the" && c === "morning") return { len: 3, pm: false };
  if (a === "in" && b === "the" && (c === "afternoon" || c === "evening")) return { len: 3, pm: true };
  if (a === "at" && b === "night") return { len: 2, pm: "night" };
  return null;
}

function withPart(h, min, part) {
  if (h < 1 || h > 12 || min > 59) return "";
  let hour;
  if (part.pm === "night") hour = h === 12 ? 0 : h >= 5 ? h + 12 : h;
  else hour = (h % 12) + (part.pm ? 12 : 0);
  return `${pad(hour)}:${pad(min)}`;
}

// A time at tokens[i]. Returns { time, len }, { unsure, len } or null.
function timeAt(tokens, i, tonight) {
  const w = word(tokens, i);
  const next = word(tokens, i + 1);
  const ap = next === "am" || next === "pm" ? next : "";
  if (w === "noon") return { time: "12:00", len: 1 };
  if (w === "midnight") return { time: "00:00", len: 1 };
  let m = CLOCK.exec(w);
  if (m) {
    const [h, min] = [Number(m[1]), Number(m[2])];
    if (!m[3] && ap) { const t = hm(h, min, ap); return t ? { time: t, len: 2 } : null; } // "7:00 pm"
    const part = m[3] ? null : partOfDay(tokens, i + 1);
    if (part) { const t = withPart(h, min, part); if (t) return { time: t, len: 1 + part.len }; }
    const t = hm(h, min, m[3]);
    return t ? { time: t, len: 1 } : null;
  }
  m = AMPM.exec(w);
  if (m) { const t = hm(Number(m[1]), 0, m[2]); return t ? { time: t, len: 1 } : null; }
  const h = NUM.test(w) ? Number(w) : has(NUMS, w) ? NUMS[w] : -1;
  if (h < 0) return null;
  if (NUM.test(w) && ap) { const t = hm(h, 0, ap); return t ? { time: t, len: 2 } : null; }
  const oclock = next === "o'clock" || next === "oclock" ? 1 : 0;
  const part = partOfDay(tokens, i + 1 + oclock);
  if (part) { const t = withPart(h, 0, part); return t ? { time: t, len: 1 + oclock + part.len } : null; }
  if (word(tokens, i - 1) !== "at" || h > 23) return null;
  // "at 7": morning or evening is not said. Only "tonight" settles it.
  if (tonight && h >= 1 && h <= 11) return { time: `${pad(h + 12)}:00`, len: 1 + oclock };
  return { unsure: true, len: 1 + oclock, back: 1 };
}

// Words before "every ..." that may change when it happens.
const TIMING = /^(not|never|no|don't|dont|except|until|till|from|starting|after|before|once|twice|times|other|(mon|tues|wednes|thurs|fri|satur|sun)days?|days?|weeks?|months?|years?|weekends?|weekdays?)$/;
function repeatAt(words, i) {
  const unit = words[i + 1];
  if (words[i] !== "every" || !(unit === "day" || unit === "week" || has(DAYS, unit))) return null;
  if (words.some((w, k) => k !== i && has(REPEAT, w))) return null;
  return unit === "day" ? { every: "day" } : unit === "week" ? { every: "week" } : { every: "week", day: DAYS[unit] };
}
// Nothing else about timing remains: no day read or hinted before the words, and after them only what was read as a
// time, or for "every week" its weekday.
function aloneAt(tokens, i) {
  const week = tokens[i + 1].word === "week";
  return tokens.slice(0, i).every((x) => !x.day && !TIMING.test(x.word) && !has(DAYS, x.word) && !has(MONTHS, x.word))
    && tokens.slice(i + 2).every((x) => x.used && (!x.day || (week && (x.word === "on" || has(DAYS, x.word)))));
}

export function parse(text, now = new Date()) {
  const raw = typeof text === "string" ? text.trim() : "";
  const tokens = raw ? raw.split(/\s+/).map((s) => ({ s, word: s.toLowerCase().replace(/[.,;!?]+$/, "").replace(/([ap])\.m$/, "$1m"), used: false })) : [];
  const words = tokens.map((x) => x.word);
  const phrase = (from, len) => tokens.slice(from, from + len).map((x) => x.s.replace(/[.,;!?]+$/, "")).join(" ");
  // A repeat that cannot be stored: read nothing, keep every word, and say so.
  const rep = words.findIndex((w) => has(REPEAT, w));
  const repeat = rep >= 0 ? repeatAt(words, rep) : null;
  if (rep >= 0 && !repeat) {
    const len = (words[rep] === "every" || words[rep] === "each") && tokens[rep + 1] ? 2 : 1;
    return { title: raw, date: "", time: "", found: [], unsure: [phrase(rep, len)], repeat };
  }
  if (repeat) tokens[rep].used = tokens[rep + 1].used = true;
  const tonight = words.includes("tonight");
  let date = "";
  let time = "";
  const found = repeat ? ["repeat"] : [];
  const unsure = [];
  const skip = new Set(); // words already reported as not read
  const takeBack = (i, list) => {
    for (let k = i - 1; k >= 0 && !tokens[k].used && list.includes(tokens[k].word); k -= 1) tokens[k].used = true;
  };
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].used || skip.has(i)) continue;
    if (!date) {
      const hit = dateAt(tokens, i, now);
      if (hit && hit.date) {
        date = hit.date;
        for (let k = 0; k < hit.len; k += 1) tokens[i + k].used = true;
        takeBack(i, hit.back);
        for (let k = i + hit.len - 1; k >= 0 && tokens[k].used; k -= 1) if (k >= i || hit.back.includes(tokens[k].word)) tokens[k].day = true;
        found.push("date");
        i += hit.len - 1;
        continue;
      }
      if (hit && hit.unsure) {
        unsure.push(phrase(i, hit.len));
        for (let k = 0; k < hit.len; k += 1) skip.add(i + k);
        continue;
      }
    }
    if (!time) {
      const hit = timeAt(tokens, i, tonight);
      if (hit && hit.time) {
        time = hit.time;
        for (let k = 0; k < hit.len; k += 1) tokens[i + k].used = true;
        takeBack(i, ["at"]);
        found.push("time");
        i += hit.len - 1;
      } else if (hit && hit.unsure) {
        unsure.push(phrase(i - hit.back, hit.len + hit.back));
        for (let k = 0; k < hit.len; k += 1) skip.add(i + k);
      }
    }
  }
  const doubt = time ? unsure.filter((u) => !/^at \S+( o'?clock)?$/i.test(u)) : unsure;
  if (repeat && (doubt.length || !aloneAt(tokens, rep))) return { title: raw, date: "", time: "", found: [], unsure: [phrase(rep, 2)], repeat: null };
  // A repeat starts today, or on its weekday, when no day was typed.
  if (repeat && !date) date = plus(now, repeat.day === undefined ? 0 : ((repeat.day - now.getDay() + 6) % 7) + 1);
  const title = tokens.filter((x) => !x.used).map((x) => x.s).join(" ").trim();
  // Once a time is read, an earlier "at 7" is no longer a doubt about the time.
  return { title: title || raw, date, time, found, unsure: doubt, repeat };
}

// Spending looks back (MP-5a): the day money was spent. Reads days only, never a time. A weekday or a date
// without a year means the latest one that has come (today counts; "last" means before today). A day still to
// come is returned as read, so the caller can refuse it. "last week" and repeats are not read.
export function parsePast(text, now = new Date()) {
  const tokens = String(text || "").trim().split(/\s+/).filter(Boolean).map((s) => ({ s, word: s.toLowerCase().replace(/[.,;!?]+$/, ""), used: false }));
  const today = ymd(now);
  const unsure = [];
  let date = "";
  const take = (from, len, back) => {
    for (let k = from; k < from + len; k += 1) tokens[k].used = true;
    for (let k = from - 1; k >= 0 && !tokens[k].used && back.includes(tokens[k].word); k -= 1) tokens[k].used = true;
  };
  for (let i = 0; i < tokens.length && !date; i += 1) {
    const [w, n1, n2, n3] = [0, 1, 2, 3].map((k) => word(tokens, i + k));
    if (has(REPEAT, w) || (w === "last" && /^(week|month|year)$/.test(n1))) { unsure.push(tokens[i].s); continue; }
    if (w === "yesterday") { date = plus(now, -1); take(i, 1, []); continue; }
    if (w === "day" && n1 === "before" && n2 === "yesterday") { date = plus(now, -2); take(i, 3, ["the"]); continue; }
    if (count(w) && /^(day|days|week|weeks)$/.test(n1) && n2 === "ago") { date = plus(now, -count(w) * (n1[0] === "w" ? 7 : 1)); take(i, 3, []); continue; }
    const hit = dateAt(tokens, i, now);
    if (!hit) continue;
    if (hit.unsure) { unsure.push(tokens.slice(i, i + hit.len).map((x) => x.s).join(" ")); i += hit.len - 1; continue; }
    date = hit.date;
    const prev = word(tokens, i - 1);
    const typed = tokens.slice(i, i + hit.len).map((x) => x.word);
    if (has(DAYS, w) && prev !== "next") {
      date = plus(now, -(((now.getDay() - DAYS[w] + 7) % 7) || (prev === "last" ? 7 : 0)));
    } else if (date > today && !["tomorrow", "in", "next", "day"].includes(w) && !typed.some((x) => ISO.test(x) || YEAR.test(x) || /\/\d{4}$/.test(x))) {
      // a day and a month, or a day alone: the one before
      const [y, m, d] = date.split("-").map(Number);
      const monthNamed = typed.some((x) => has(MONTHS, x) || SLASH.test(x));
      date = real(monthNamed ? y - 1 : y, monthNamed ? m - 1 : m - 2, d) || "";
      if (!date) unsure.push(tokens[i].s);
    }
    if (date) take(i, hit.len, has(DAYS, w) ? [...hit.back, "last"] : hit.back);
  }
  return { title: tokens.filter((x) => !x.used).map((x) => x.s).join(" "), date, unsure };
}
