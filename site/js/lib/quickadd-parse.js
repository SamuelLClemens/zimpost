// Quick add reader (ZP-QUICKADD-1). Pure: no network, no AI, no storage, English only.
// parse("Dentist Friday 9am", now) -> { title, date, time, found }
//   date "YYYY-MM-DD" or "", time "HH:MM" or "", found lists what was read: ["date", "time"].
// Only words that were understood leave the title; every other word stays, in the order typed. When nothing
// would be left, the whole text stays as the title, so typed text is never dropped.
// Words read: today, tomorrow, tonight (today), weekday names (an upcoming day, never today: say "today"),
// "next"/"on" before a weekday, ISO dates (2026-12-18), times (9am, 9:30pm, 9 am, 14:30, noon, midnight),
// "at" before a time. Short weekdays that are also common words (mon, sat, sun) are not read.

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const DAYS = {
  sunday: 0, monday: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6,
};
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const CLOCK = /^(\d{1,2}):(\d{2})(am|pm)?$/;
const AMPM = /^(\d{1,2})(am|pm)$/;

function hm(h, m, ap) {
  if (m > 59) return "";
  if (ap) { if (h < 1 || h > 12) return ""; h = (h % 12) + (ap === "pm" ? 12 : 0); }
  else if (h > 23) return "";
  return `${pad(h)}:${pad(m)}`;
}

// A time at tokens[i], or null. Returns { time, len }.
function timeAt(tokens, i) {
  const w = tokens[i].word;
  if (w === "noon") return { time: "12:00", len: 1 };
  if (w === "midnight") return { time: "00:00", len: 1 };
  let m = CLOCK.exec(w);
  if (m) { const t = hm(Number(m[1]), Number(m[2]), m[3]); return t ? { time: t, len: 1 } : null; }
  m = AMPM.exec(w);
  if (m) { const t = hm(Number(m[1]), 0, m[2]); return t ? { time: t, len: 1 } : null; }
  const next = tokens[i + 1] && tokens[i + 1].word;
  if (/^\d{1,2}$/.test(w) && (next === "am" || next === "pm")) { const t = hm(Number(w), 0, next); return t ? { time: t, len: 2 } : null; }
  return null;
}

function dateOf(word, now) {
  if (word === "today" || word === "tonight") return ymd(now);
  if (word === "tomorrow") { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); return ymd(d); }
  if (Object.prototype.hasOwnProperty.call(DAYS, word)) {
    const ahead = ((DAYS[word] - now.getDay() + 6) % 7) + 1; // 1..7, never today
    return ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead));
  }
  const m = ISO.exec(word);
  if (m) {
    const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const d = new Date(y, mo - 1, da);
    if (d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === da) return ymd(d);
  }
  return "";
}

export function parse(text, now = new Date()) {
  const raw = typeof text === "string" ? text.trim() : "";
  const tokens = raw ? raw.split(/\s+/).map((s) => ({ s, word: s.toLowerCase().replace(/[.,;!?]+$/, ""), used: false })) : [];
  let date = "";
  let time = "";
  const found = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].used) continue;
    const w = tokens[i].word;
    if (!date) {
      const hit = dateOf(w, now);
      if (hit) {
        date = hit;
        tokens[i].used = true;
        const prev = tokens[i - 1];
        if (prev && !prev.used && (prev.word === "on" || (prev.word === "next" && Object.prototype.hasOwnProperty.call(DAYS, w)))) prev.used = true;
        found.push("date");
        continue;
      }
    }
    if (!time) {
      const hit = timeAt(tokens, i);
      if (hit) {
        time = hit.time;
        for (let k = 0; k < hit.len; k += 1) tokens[i + k].used = true;
        const prev = tokens[i - 1];
        if (prev && !prev.used && prev.word === "at") prev.used = true;
        found.push("time");
      }
    }
  }
  const title = tokens.filter((x) => !x.used).map((x) => x.s).join(" ").trim();
  return { title: title || raw, date, time, found };
}
