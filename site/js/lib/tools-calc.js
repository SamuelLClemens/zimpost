// Pure helpers for the Tools card (slice E4). No storage, no network, no DOM.
export const UNITS = {
  length: { label: "Length", base: "m", units: { m: ["Metre", 1], km: ["Kilometre", 1000], cm: ["Centimetre", 0.01], mi: ["Mile", 1609.344], ft: ["Foot", 0.3048], in: ["Inch", 0.0254] } },
  mass: { label: "Weight", base: "kg", units: { kg: ["Kilogram", 1], g: ["Gram", 0.001], lb: ["Pound", 0.45359237], oz: ["Ounce", 0.028349523125] } },
  volume: { label: "Volume", base: "l", units: { l: ["Litre", 1], ml: ["Millilitre", 0.001], gal: ["US gallon", 3.785411784], cup: ["US cup", 0.2365882365], tbsp: ["Tablespoon", 0.01478676478], tsp: ["Teaspoon", 0.00492892159] } },
  temp: { label: "Temperature", units: { c: ["Celsius"], f: ["Fahrenheit"], k: ["Kelvin"] } },
};

export function convert(cat, value, from, to) {
  const c = UNITS[cat];
  if (!c || !Number.isFinite(value) || !c.units[from] || !c.units[to]) return null;
  if (cat === "temp") {
    const k = from === "c" ? value + 273.15 : from === "f" ? (value - 32) * 5 / 9 + 273.15 : value;
    return to === "c" ? k - 273.15 : to === "f" ? (k - 273.15) * 9 / 5 + 32 : k;
  }
  return value * c.units[from][1] / c.units[to][1];
}

// Tip and split. Amounts in the currency's main unit; rounded to cents only for display.
export function tip(bill, pct, people) {
  if (!Number.isFinite(bill) || bill < 0 || !Number.isFinite(pct) || pct < 0) return null;
  const n = Math.max(1, Math.min(99, Math.floor(people) || 1));
  const t = bill * pct / 100;
  return { tip: t, total: bill + t, each: (bill + t) / n, people: n };
}

// Unbiased random integer in [0, n) from the browser's crypto source (rejection sampling).
export function randInt(n, rng = (a) => crypto.getRandomValues(a)) {
  if (!(n >= 1)) return 0;
  const buf = new Uint32Array(1);
  const lim = Math.floor(4294967296 / n) * n;
  do rng(buf); while (buf[0] >= lim);
  return buf[0] % n;
}

export function options(text) {
  return String(text || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 50);
}

export function clock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function fmt(n) {
  if (n === null || !Number.isFinite(n)) return "";
  return String(Number(n.toPrecision(7)));
}
