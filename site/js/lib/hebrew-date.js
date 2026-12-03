// Hebrew date for a civil day, from the browser's own calendar data (Intl, no library, no network).
// The civil day maps to the Hebrew date that holds during its daytime: the Hebrew day really begins
// at the evening before, so on the evening of a civil day the Hebrew date has already moved on.
const latin = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric" });
const script = new Intl.DateTimeFormat("he-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric" });

function parts(formatter, date) {
  const out = {};
  for (const p of formatter.formatToParts(date)) out[p.type] = p.value;
  return out;
}

// ds is a local "YYYY-MM-DD". Returns { day, month, year, text, hebrew } (month in English, hebrew in Hebrew script).
export function hebrewOn(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  const date = new Date(y, m - 1, d, 12);
  const p = parts(latin, date);
  return {
    day: Number(p.day),
    month: p.month,
    year: Number(p.year),
    text: `${p.day} ${p.month} ${p.year}`,
    hebrew: script.format(date),
  };
}

// "Kislev 5787" for one month, "Kislev - Tevet 5787" or across years "Elul 5787 - Tishri 5788" for a span.
export function hebrewSpan(firstDs, lastDs) {
  const a = hebrewOn(firstDs);
  const b = hebrewOn(lastDs);
  const midDs = firstDs.slice(0, 8) + "15"; // a span inside one civil month counts its middle only if the span reaches it
  const mid = midDs >= firstDs && midDs <= lastDs ? hebrewOn(midDs) : a;
  const months = [a.month];
  if (mid.month !== a.month) months.push(mid.month);
  if (b.month !== months[months.length - 1]) months.push(b.month);
  if (a.year === b.year) return `${months.join(", ")} ${a.year}`;
  return `${a.month} ${a.year} to ${b.month} ${b.year}`;
}
