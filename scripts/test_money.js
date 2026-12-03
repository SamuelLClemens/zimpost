// Runs with: jsc -m scripts/test_money.js (macOS, no Node). Money maths, categories, the month
// totals against a hand sum, the target, and a CSV round trip read back by a strict CSV reader.
import * as m from "../site/js/lib/money.js";
import * as bd from "../site/js/lib/budget-data.js";
import * as log from "../site/js/lib/cal-log.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}

// Parsing: integer minor units, no float error, nothing rounded away.
eq("12 USD", m.parseAmount("12", "USD"), { minor: 1200 });
eq("12.5 USD", m.parseAmount("12.5", "USD"), { minor: 1250 });
eq("12,50 EUR", m.parseAmount("12,50", "EUR"), { minor: 1250 });
eq("0.1 + 0.2 stays exact", m.parseAmount("0.1", "USD").minor + m.parseAmount("0.2", "USD").minor, 30);
eq("19.99 USD", m.parseAmount("19.99", "USD"), { minor: 1999 });
eq("1,234.56 USD", m.parseAmount("1,234.56", "USD"), { minor: 123456 });
eq("1.234,56 EUR", m.parseAmount("1.234,56", "EUR"), { minor: 123456 });
eq("a single 1,234 is decimals, refused", m.parseAmount("1,234", "ILS").error, "decimals");
eq("1 234 with a space", m.parseAmount("1 234", "ILS"), { minor: 123400 });
eq("1,234,567", m.parseAmount("1,234,567", "USD"), { minor: 123456700 });
eq("1500 JPY", m.parseAmount("1500", "JPY"), { minor: 1500 });
eq("1.5 JPY refused", m.parseAmount("1.5", "JPY"), { error: "decimals", digits: 0 });
eq("12.345 USD refused", m.parseAmount("12.345", "USD").error, "decimals");
eq("0.125 USD refused", m.parseAmount("0.125", "USD").error, "decimals");
eq("1.234 KWD", m.parseAmount("1.234", "KWD"), { minor: 1234 });
eq("zero refused", m.parseAmount("0", "USD").error, "zero");
eq("negative refused", m.parseAmount("-5", "USD").error, "bad");
eq("letters refused", m.parseAmount("12abc", "USD").error, "bad");
eq("empty", m.parseAmount("  ", "USD").error, "empty");
eq("huge refused", m.parseAmount("99999999999999", "USD").error, "big");
eq("toDecimal USD", m.toDecimal(1250, "USD"), "12.50");
eq("toDecimal 5 cents", m.toDecimal(5, "USD"), "0.05");
eq("toDecimal JPY", m.toDecimal(1500, "JPY"), "1500");

// Conversion: rates per 1 USD.
const rates = { USD: 1, EUR: 0.9, ILS: 3.6, JPY: 150 };
eq("100 USD in ILS", m.convert(10000, "USD", "ILS", rates), 36000);
eq("36 ILS in USD", m.convert(3600, "ILS", "USD", rates), 1000);
eq("1500 JPY in USD", m.convert(1500, "JPY", "USD", rates), 1000);
eq("no rate is null", m.convert(100, "GBP", "USD", rates), null);

// A test month, summed by hand: ILS 45.90 + 120.00 + 3,200.00 (rent, monthly) + 18.50 + 7.25
// = 3,391.65 ILS, plus 10.00 USD = 36.00 ILS, total 3,427.65 ILS. GBP has no rate and is reported.
const ops = [
  { kind: "exp", date: "2026-11-03", minor: 4590, cur: "ILS", cat: "food", note: "Lunch", monthly: false },
  { kind: "exp", date: "2026-11-05", minor: 12000, cur: "ILS", cat: "transport", note: "Rav-Kav", monthly: false },
  { kind: "exp", date: "2026-11-01", minor: 320000, cur: "ILS", cat: "home", note: "Rent", monthly: true },
  { kind: "exp", date: "2026-11-20", minor: 1850, cur: "ILS", cat: "food", note: "lunch", monthly: false },
  { kind: "exp", date: "2026-11-20", minor: 725, cur: "ILS", cat: "food", note: "Coffee", monthly: false },
  { kind: "exp", date: "2026-11-21", minor: 1000, cur: "USD", cat: "shopping", note: "App", monthly: false },
  { kind: "exp", date: "2026-11-22", minor: 500, cur: "GBP", cat: "other", note: "=SUM(A1)", monthly: false },
  { kind: "exp", date: "2026-12-01", minor: 99900, cur: "ILS", cat: "food", note: "Next month", monthly: false },
];
let L = log.emptyLog();
ops.forEach((item, i) => { L = log.append(L, { op: "add", id: `ev-${i}`, item }); });
const made = bd.addCat(L, "  Gifts  ");
L = made.log;
const again = bd.addCat(L, "gifts");
eq("same category name is found, not added twice", again.id, made.id);
const parts = bd.split(log.fold(L));
const cats = bd.allCats(parts.cats);
eq("custom category kept", cats.map((c) => c.label), ["Food", "Home and bills", "Transport", "Shopping", "Other", "Gifts"]);
eq("first custom slot is 1", cats[5].slot, 1);
const nov = bd.inMonth(parts.exps, "2026-11");
const t = m.totals(nov, "ILS", rates, (e) => bd.lookup(cats, e.cat).id);
eq("month total equals the hand sum", t.total, 342765);
eq("food", t.byCat.food, 4590 + 1850 + 725);
eq("category sums add up to the total", Object.values(t.byCat).reduce((a, b) => a + b, 0), t.total);
eq("GBP reported, not guessed", t.missing, { GBP: 500 });

// Target: monthly and daily (daily leaves the rent out).
eq("monthly target", bd.targetStatus({ per: "month", minor: 400000 }, { month: t.total, ym: "2026-11", today: "2026-12-03" }),
  { per: "month", left: 57235, pct: 86, target: 400000 });
const daily = m.totals(nov.filter((e) => !e.monthly), "ILS", rates).total;
eq("daily target over a whole past month", bd.targetStatus({ per: "day", minor: 1000 }, { month: t.total, daily, todayMinor: 0, ym: "2026-11", today: "2026-12-03" }),
  { per: "day", days: 30, avg: Math.round(daily / 30), diff: 1000 - Math.round(daily / 30), today: null, target: 1000 });
eq("days elapsed in the current month", bd.daysElapsed("2026-12", "2026-12-03"), 3);

// Frequent titles: case-insensitive, latest spelling, most used first.
const ft = bd.frequentTitles(parts.exps);
eq("lunch counted twice, latest spelling", ft[0], { title: "lunch", n: 2, cat: "food" });

// Categories: the limit, and a removed one reads as Other.
let C = log.emptyLog();
for (const n of ["A", "B", "C", "D", "E", "F"]) C = bd.addCat(C, n).log;
eq("seventh category refused", bd.addCat(C, "G").full, true);
const firstId = bd.split(log.fold(C)).cats[0].id;
C = log.append(C, { op: "del", id: firstId });
const back = bd.addCat(C, "G");
eq("a freed slot is reused", bd.split(log.fold(back.log)).cats.find((c) => c.id === back.id).slot, 1);
eq("removed category reads as Other", bd.lookup(bd.allCats(bd.split(log.fold(C)).cats), firstId).id, "other");

// Region guess.
eq("he-IL -> ILS", bd.guessCurrency("he-IL"), "ILS");
eq("de-AT -> EUR", bd.guessCurrency("de-AT"), "EUR");
eq("en -> USD", bd.guessCurrency("en"), "USD");

// CSV round trip through a strict RFC 4180 reader.
function readCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r" && text[i + 1] === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; i++; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const tricky = [
  { date: "2026-11-03", minor: 4590, cur: "ILS", category: "Food", note: 'Pizza, "large"', monthly: false },
  { date: "2026-11-01", minor: 320000, cur: "ILS", category: "Home and bills", note: "Rent\nNovember", monthly: true },
  { date: "2026-11-22", minor: 500, cur: "GBP", category: "Other", note: "=SUM(A1)", monthly: false },
  { date: "2026-11-23", minor: 1500, cur: "JPY", category: "+Gifts", note: "", monthly: false },
];
const csv = m.toCsv(tricky);
eq("starts with a byte order mark", csv.charCodeAt(0), 0xfeff);
eq("CRLF line ends", csv.split("\r\n").length, 6);
const rows = readCsv(csv.slice(1));
eq("header", rows[0], m.CSV_HEAD);
eq("row count", rows.length, 5);
eq("quotes and comma survive", rows[1][4], 'Pizza, "large"');
eq("newline survives", rows[2][4], "Rent\nNovember");
eq("monthly flag survives", rows[2][5], "yes");
eq("formula is neutralised", rows[3][4], "'=SUM(A1)");
eq("category formula is neutralised", rows[4][3], "'+Gifts");
eq("JPY amount", rows[4][1], "1500");
const back2 = rows.slice(1).map((r) => m.parseAmount(r[1], r[2]).minor);
eq("amounts read back exactly", back2, tricky.map((r) => r.minor));

if (failed) throw new Error(`${failed} failed`);
print("all passed");
