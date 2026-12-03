// Money maths for the budget (slice 15). An amount is an integer count of minor units (cents,
// agorot) plus an ISO 4217 code, never a float, so totals equal a hand sum exactly. Conversion
// happens only when a total is shown, from cached rates, and an amount with no rate is left out and
// reported, never guessed. Pure functions: no page, no storage. Tested by scripts/test_money.js.

// Currencies offered in the pickers. Any other code still works if a rate exists for it.
export const CURRENCIES = ["USD", "EUR", "GBP", "ILS", "CAD", "AUD", "NZD", "CHF", "JPY", "CNY", "HKD",
  "SGD", "INR", "THB", "KRW", "SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "TRY", "ZAR", "BRL", "MXN", "AED"];

// ISO 4217 minor-unit exponents that are not 2. Kept as a table so the maths never depends on Intl.
const EXPONENT = { JPY: 0, KRW: 0, VND: 0, CLP: 0, ISK: 0, PYG: 0, UGX: 0, BHD: 3, KWD: 3, JOD: 3, OMR: 3, TND: 3 };
export const digits = (cur) => (Object.prototype.hasOwnProperty.call(EXPONENT, cur) ? EXPONENT[cur] : 2);
const TEN = [1, 10, 100, 1000];

// Larger than any household amount, and far inside the exact range of a JavaScript number.
export const MAX_MINOR = 1e13;

export const isCode = (cur) => typeof cur === "string" && /^[A-Z]{3}$/.test(cur);

// Reads what the person typed: "12", "12.5", "12,50", "1,234.56", "1.234,56", "1 234". Returns
// { minor } or { error } with a reason the card can show. Nothing is rounded away: more decimals
// than the currency has is an error, not a silent cut.
export function parseAmount(text, cur) {
  const d = digits(cur);
  const s = String(text == null ? "" : text).replace(/[\s']/g, "");
  if (!s) return { error: "empty" };
  if (!/^[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) return { error: "bad" };
  const at = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  let whole = s;
  let frac = "";
  if (at >= 0) {
    const sep = s[at];
    const other = sep === "." ? "," : ".";
    const before = s.slice(0, at);
    const after = s.slice(at + 1);
    // A phone's decimal keypad has one separator key, the decimal mark, so a single "." or "," is
    // always decimals ("12.345" USD is refused, never read as twelve thousand). Only a pasted
    // "1,234,567" with the same mark repeated is read as thousands.
    if (before.includes(sep)) {
      if (!/^[0-9]{1,3}([.,][0-9]{3})*$/.test(s)) return { error: "bad" };
      whole = s.replace(/[.,]/g, "");
    } else {
      if (!/^[0-9]*$/.test(after)) return { error: "bad" };
      whole = before.split(other).join("");
      frac = after;
      if (!/^[0-9]*$/.test(whole)) return { error: "bad" };
    }
  }
  if (frac.length > d) return { error: "decimals", digits: d };
  whole = whole.replace(/^0+(?=[0-9])/, "") || "0";
  if (whole.length > 13) return { error: "big" };
  const minor = Number(whole) * TEN[d] + (d ? Number(frac.padEnd(d, "0")) : 0);
  if (!Number.isSafeInteger(minor) || minor > MAX_MINOR) return { error: "big" };
  if (minor <= 0) return { error: "zero" };
  return { minor };
}

// Exact decimal text from minor units: 1250 USD -> "12.50", 1250 JPY -> "1250". Used in the CSV.
export function toDecimal(minor, cur) {
  const d = digits(cur);
  const neg = minor < 0;
  const abs = String(Math.abs(Math.round(minor)));
  if (!d) return (neg ? "-" : "") + abs;
  const padded = abs.padStart(d + 1, "0");
  return `${neg ? "-" : ""}${padded.slice(0, -d)}.${padded.slice(-d)}`;
}

// Text for the screen, in the person's own number style. whole: drop the minor digits (big totals).
export function format(minor, cur, whole = false) {
  const d = digits(cur);
  const frac = whole ? 0 : d;
  const value = whole ? Math.round(minor / TEN[d]) : minor / TEN[d];
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, minimumFractionDigits: frac, maximumFractionDigits: frac }).format(value);
  } catch (err) {
    return `${whole ? String(value) : toDecimal(minor, cur)} ${cur}`;
  }
}

// rates: units of each currency per 1 USD (the open.er-api.com shape). Returns integer minor units
// in `to`, rounded half away from zero, or null when either rate is missing.
export function convert(minor, from, to, rates) {
  if (from === to) return minor;
  const a = rates && rates[from];
  const b = rates && rates[to];
  if (!(a > 0) || !(b > 0)) return null;
  const v = (minor / TEN[digits(from)]) * (b / a) * TEN[digits(to)];
  return Math.sign(v) * Math.round(Math.abs(v));
}

// Totals for a list of expenses ({ minor, cur, cat }) in the display currency `home`. Amounts are
// summed exactly per category and currency first, then each sum is converted once, so the total is
// always the sum of the category figures. missing: per currency, what could not be converted.
export function totals(exps, home, rates, catOf = (e) => e.cat) {
  const raw = new Map();
  for (const e of exps) {
    if (!Number.isSafeInteger(e.minor) || e.minor <= 0 || !isCode(e.cur)) continue;
    const k = `${catOf(e)}|${e.cur}`;
    raw.set(k, (raw.get(k) || 0) + e.minor);
  }
  const byCat = {};
  const missing = {};
  let total = 0;
  let count = 0;
  for (const [k, minor] of raw) {
    const [cat, cur] = k.split("|");
    const v = convert(minor, cur, home, rates);
    if (v === null) { missing[cur] = (missing[cur] || 0) + minor; continue; }
    byCat[cat] = (byCat[cat] || 0) + v;
    total += v;
    count++;
  }
  return { total, byCat, missing, count };
}

// CSV that opens in Excel, Numbers and Google Sheets: UTF-8 with a byte order mark, CRLF lines,
// quoted cells. A text cell that starts like a formula gets a leading apostrophe, so a spreadsheet
// never runs something typed into Details (CSV injection).
const BOM = String.fromCharCode(0xfeff);
export const CSV_HEAD = ["Date", "Amount", "Currency", "Category", "Details", "Monthly"];

export function csvCell(value, text = true) {
  let s = String(value == null ? "" : value);
  if (text && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows) {
  const lines = [CSV_HEAD.map((h) => csvCell(h)).join(",")];
  for (const r of rows) {
    lines.push([csvCell(r.date), csvCell(toDecimal(r.minor, r.cur), false), csvCell(r.cur),
      csvCell(r.category), csvCell(r.note), csvCell(r.monthly ? "yes" : "")].join(","));
  }
  return BOM + lines.join("\r\n") + "\r\n";
}
