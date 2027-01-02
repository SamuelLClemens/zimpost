// Budget data (slice 15), ported from Mekonging's budget-ui.js without the travel parts. Everything
// lives in the card's `log` piece (lib/cal-log.js), so a shared household budget later carries its
// own categories too. Two kinds of item:
//   expense:  { kind: "exp", date: "YYYY-MM-DD", minor, cur, cat, note, monthly }
//   category: { kind: "cat", date: "", label, slot }   (custom, at most 6; slot picks the colour)
//   Left:     { kind: "safe", date: "", minor, cur, from, until }, fixed id SAFE_ID, at most one. Its
//             position in the log marks where counting starts (lib/money-three.js).
// A monthly expense (rent, a phone plan) is dated the 1st of its month. Removing a category deletes
// only the category; its expenses keep the id and read as Other, so old entries are never rewritten.
// Pure functions, tested by scripts/test_money.js.
import * as log from "./cal-log.js";

const BUILTIN = [
  { id: "food", label: "Food" },
  { id: "home", label: "Home and bills" },
  { id: "transport", label: "Transport" },
  { id: "shopping", label: "Shopping" },
  { id: "other", label: "Other" },
];
export const CUSTOM_MAX = 6;
export const LABEL_MAX = 20;
export const NOTE_MAX = 80;

const norm = (s) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase();

export function split(items) {
  const exps = [];
  const cats = [];
  for (const i of items) (i.kind === "cat" ? cats : exps).push(i);
  return { exps: exps.filter((e) => e.kind === "exp"), cats };
}

// Built-in categories, then the custom ones in the order they were made. Each has a colour class.
export function allCats(catItems) {
  const custom = catItems.slice(0, CUSTOM_MAX).map((c) => ({ id: c.id, label: c.label, slot: c.slot, custom: true }));
  return [...BUILTIN.map((c) => ({ ...c, custom: false })), ...custom];
}

export const colourClass = (cat) => (cat.custom ? `bud-c-x${cat.slot}` : `bud-c-${cat.id}`);

export function lookup(cats, id) {
  return cats.find((c) => c.id === id) || cats.find((c) => c.id === "other");
}

// Inside one atomic piece update: adds a custom category, or finds one with the same name.
// Returns { log, id } or { log, id: null, full: true } at the limit.
export function addCat(cur, label) {
  const name = String(label || "").trim().replace(/\s+/g, " ").slice(0, LABEL_MAX);
  const live = split(log.fold(cur)).cats;
  const same = [...BUILTIN, ...live].find((c) => norm(c.label) === norm(name));
  if (!name) return { log: cur, id: null };
  if (same) return { log: cur, id: same.id };
  if (live.length >= CUSTOM_MAX) return { log: cur, id: null, full: true };
  const used = new Set(live.map((c) => c.slot));
  let slot = 1;
  while (used.has(slot)) slot++;
  const id = log.newId().replace(/^ev-/, "bc-");
  return { log: log.append(cur, { op: "add", id, item: { kind: "cat", date: "", label: name, slot } }), id };
}

export const SAFE_ID = "bud-safe";
// Saving purges the older one in the same change, so one amount exists and it sits at the end of the log.
export const clearSafe = (cur) => log.purge(cur, [SAFE_ID]);
export const setSafe = (cur, { minor, cur: code, from, until }) =>
  log.append(clearSafe(cur), { op: "add", id: SAFE_ID, item: { kind: "safe", date: "", minor, cur: code, from, until } });

// Mekonging's frequentExpenseTitles: titles typed before, most used first, then most recent; the
// latest spelling wins; each remembers the category it was most often filed under.
export function frequentTitles(exps, max = 40) {
  const by = new Map();
  exps.forEach((e, i) => {
    const k = norm(e.note);
    if (!k) return;
    const r = by.get(k) || { n: 0, last: -1, title: "", cats: new Map() };
    r.n++;
    r.last = i;
    r.title = e.note.trim();
    r.cats.set(e.cat, (r.cats.get(e.cat) || 0) + 1);
    by.set(k, r);
  });
  return [...by.values()].sort((a, b) => (b.n - a.n) || (b.last - a.last)).slice(0, max).map((r) => ({
    title: r.title,
    n: r.n,
    cat: [...r.cats].sort((a, b) => b[1] - a[1])[0][0],
  }));
}

// Months are "YYYY-MM".
export const monthOf = (date) => String(date || "").slice(0, 7);
export function shiftMonth(ym, n) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function daysIn(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
// Days of `ym` that have begun by `today` ("YYYY-MM-DD"): all of a past month, none of a future one.
export function daysElapsed(ym, today) {
  const now = monthOf(today);
  if (ym < now) return daysIn(ym);
  if (ym > now) return 0;
  return Number(today.slice(8, 10));
}
export const inMonth = (exps, ym) => exps.filter((e) => monthOf(e.date) === ym);

// Where the month stands against the target. Facts only, no advice.
//   target: { per: "month" | "day", minor } already in the display currency.
//   month: total for the month; daily: total of the month's non-monthly entries; todayMinor: today.
export function targetStatus(target, { month, daily, todayMinor, ym, today }) {
  if (!target || !(target.minor > 0)) return null;
  if (target.per === "day") {
    const days = daysElapsed(ym, today);
    const avg = days ? Math.round(daily / days) : 0;
    return { per: "day", days, avg, diff: target.minor - avg, today: ym === monthOf(today) ? todayMinor : null, target: target.minor };
  }
  return { per: "month", left: target.minor - month, pct: Math.round((month / target.minor) * 100), target: target.minor };
}

// Spending per day for the last `n` days up to `today`, split by category, monthly items left out
// (as in Mekonging). convertOne(e) returns the amount in the display currency or null.
export function trend(exps, today, n, convertOne, catOf) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push({ date: log.addDays(today, -i), total: 0, parts: new Map() });
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const e of exps) {
    if (e.monthly) continue;
    const d = byDate.get(e.date);
    if (!d) continue;
    const v = convertOne(e);
    if (v === null) continue;
    const c = catOf(e);
    d.parts.set(c, (d.parts.get(c) || 0) + v);
    d.total += v;
  }
  return days;
}

// The currency a person most likely counts in, from the language setting's region. A guess only:
// the card's Currency section changes it.
const REGION = { IL: "ILS", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", CH: "CHF", JP: "JPY",
  CN: "CNY", HK: "HKD", SG: "SGD", IN: "INR", TH: "THB", KR: "KRW", SE: "SEK", NO: "NOK", DK: "DKK",
  PL: "PLN", CZ: "CZK", HU: "HUF", TR: "TRY", ZA: "ZAR", BR: "BRL", MX: "MXN", AE: "AED" };
const EURO = new Set(["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"]);
export function guessCurrency(lang) {
  const m = /[-_]([A-Za-z]{2})\b/.exec(String(lang || ""));
  const r = m ? m[1].toUpperCase() : "";
  return REGION[r] || (EURO.has(r) ? "EUR" : "USD");
}
