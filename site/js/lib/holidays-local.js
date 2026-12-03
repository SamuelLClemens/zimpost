// Holiday sets that are worked out on the phone, with no network:
//   usa       federal holidays set by statute (5 U.S.C. 6103), plus a few widely kept days
//   christian Western and Orthodox Easter by the standard computus, and the days counted from it
//   muslim    Islamic dates from the browser's Umm al-Qura calendar. ESTIMATED: the real day follows
//             the moon sighting and can differ by one or two days; every Muslim entry carries est.
// Each entry: { text, short, set, est?, minor? }. Dates are local "YYYY-MM-DD".
const pad = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const addDays = (y, m, d, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
const dow = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sunday

// The nth (1-based) given weekday of a month.
function nth(y, m, weekday, n) {
  const first = dow(y, m, 1);
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
}
function lastOf(y, m, weekday) {
  const size = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return size - ((dow(y, m, size) - weekday + 7) % 7);
}

export function easterWestern(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y, m: month, d: day };
}

// Orthodox Easter: Julian computus, then 13 days to the Gregorian date (valid 1900 to 2099).
export function easterOrthodox(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  const [yy, mm, dd] = addDays(y, month, day, 13).split("-").map(Number);
  return { y: yy, m: mm, d: dd };
}

function usa(y, out) {
  const add = (ds, text, short, minor) => (out[ds] = out[ds] || []).push({ text, short, set: "usa", ...(minor ? { minor: true } : {}) });
  add(ymd(y, 1, 1), "New Year's Day", "New Year");
  add(ymd(y, 1, nth(y, 1, 1, 3)), "Martin Luther King Jr. Day", "MLK Day");
  add(ymd(y, 2, 14), "Valentine's Day", "Valentine's", true);
  add(ymd(y, 2, nth(y, 2, 1, 3)), "Washington's Birthday (Presidents Day)", "Presidents Day");
  add(ymd(y, 5, nth(y, 5, 0, 2)), "Mother's Day", "Mother's Day", true);
  add(ymd(y, 5, lastOf(y, 5, 1)), "Memorial Day", "Memorial Day");
  add(ymd(y, 6, nth(y, 6, 0, 3)), "Father's Day", "Father's Day", true);
  add(ymd(y, 6, 19), "Juneteenth", "Juneteenth");
  add(ymd(y, 7, 4), "Independence Day", "July 4");
  add(ymd(y, 9, nth(y, 9, 1, 1)), "Labor Day", "Labor Day");
  add(ymd(y, 10, nth(y, 10, 1, 2)), "Columbus Day (Indigenous Peoples' Day)", "Columbus Day");
  add(ymd(y, 10, 31), "Halloween", "Halloween", true);
  add(ymd(y, 11, 11), "Veterans Day", "Veterans Day");
  add(ymd(y, 11, nth(y, 11, 4, 4)), "Thanksgiving", "Thanksgiving");
  add(ymd(y, 12, 25), "Christmas Day", "Christmas");
}

function christian(y, out) {
  const add = (ds, text, short, minor) => (out[ds] = out[ds] || []).push({ text, short, set: "christian", ...(minor ? { minor: true } : {}) });
  const e = easterWestern(y);
  const from = (n) => addDays(e.y, e.m, e.d, n);
  add(ymd(y, 1, 6), "Epiphany", "Epiphany", true);
  add(from(-46), "Ash Wednesday", "Ash Wed");
  add(from(-7), "Palm Sunday", "Palm Sunday");
  add(from(-3), "Maundy Thursday", "Maundy Thu", true);
  add(from(-2), "Good Friday", "Good Friday");
  add(from(0), "Easter Sunday", "Easter");
  add(from(39), "Ascension Day", "Ascension", true);
  add(from(49), "Pentecost", "Pentecost");
  add(ymd(y, 11, 1), "All Saints' Day", "All Saints", true);
  const fourth = addDays(y, 12, 25, -(dow(y, 12, 25) || 7)); // the Sunday before Christmas
  const [fy, fm, fd] = fourth.split("-").map(Number);
  add(addDays(fy, fm, fd, -21), "First Sunday of Advent", "Advent", true);
  add(ymd(y, 12, 25), "Christmas Day", "Christmas");
  const o = easterOrthodox(y);
  add(ymd(o.y, o.m, o.d), "Orthodox Easter", "Orthodox Easter");
  add(ymd(y, 1, 7), "Orthodox Christmas (Gregorian date)", "Orth. Christmas", true);
}

const ISLAMIC = [
  [1, 1, "Islamic New Year", "Islamic New Year"], [1, 10, "Ashura", "Ashura"],
  [3, 12, "Mawlid (birthday of the Prophet)", "Mawlid"], [9, 1, "Ramadan begins", "Ramadan"],
  [9, 27, "Laylat al-Qadr (commonly observed night)", "Laylat al-Qadr"], [10, 1, "Eid al-Fitr", "Eid al-Fitr"],
  [12, 9, "Day of Arafat", "Arafat"], [12, 10, "Eid al-Adha", "Eid al-Adha"],
];

function muslim(y, out) {
  let fmt;
  try { fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" }); } catch (err) { return; }
  const size = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
  for (let i = 0; i < size; i++) {
    const ds = addDays(y, 1, 1, i);
    const [yy, mm, dd] = ds.split("-").map(Number);
    const parts = {};
    for (const p of fmt.formatToParts(new Date(yy, mm - 1, dd, 12))) parts[p.type] = Number(p.value);
    for (const [m, d, text, short] of ISLAMIC) {
      if (parts.month === m && parts.day === d) (out[ds] = out[ds] || []).push({ text, short, set: "muslim", est: true });
    }
  }
}

const cache = new Map();

// All locally computed entries for a Gregorian year: { "YYYY-MM-DD": [entry, ...] }. Cached per year.
export function localHolidays(year) {
  if (!cache.has(year)) {
    const out = {};
    usa(year, out);
    christian(year, out);
    muslim(year, out);
    cache.set(year, out);
  }
  return cache.get(year);
}

export const SETS = {
  usa: { label: "USA", source: "Federal holidays by statute, 5 U.S.C. 6103 (OPM); widely kept days marked as such." },
  christian: { label: "Christian", source: "Western and Orthodox Easter by the standard computus; other days counted from it or fixed." },
  muslim: { label: "Muslim", source: "Umm al-Qura calendar from the browser. ESTIMATED: moon sighting can move a day by one or two." },
};
