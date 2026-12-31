// Stocks card helpers (slices 11 and 12): pure functions, no network, no DOM access.
// The picks, and one closing price a day per pick, live on this phone only (the card's doc piece).
// Nothing here ranks, scores or advises. Analyst ratings arrive from the server as the provider's own
// labelled counts and are shown as quoted data (scripts/check_advice.py guards the wording).
import { esc } from "./dom.js";

export const MAX_PICKS = 10;
const MAX_DAYS = 400;
const SYMBOL = /^[A-Z0-9][A-Z0-9.-]{0,9}$/;

export function emptyDoc() {
  return { schema: 1, picks: [], names: {}, days: {}, last: null };
}

export function cleanSymbol(text) {
  const s = String(text || "").trim().toUpperCase();
  return SYMBOL.test(s) ? s : "";
}

export function normalise(doc) {
  const d = doc && typeof doc === "object" ? doc : {};
  const picks = (Array.isArray(d.picks) ? d.picks : []).map(cleanSymbol).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i).slice(0, MAX_PICKS);
  // Company names picked from the name search, kept beside the symbol (additive; older docs have none).
  const names = {};
  for (const s of picks) if (d.names && typeof d.names[s] === "string" && d.names[s].trim()) names[s] = d.names[s].trim().slice(0, 80);
  return { schema: 1, sma: SMA_CHOICES.includes(d.sma) ? d.sma : 0, picks, names, days: d.days && typeof d.days === "object" ? d.days : {}, last: d.last && Array.isArray(d.last.items) ? d.last : null };
}

export function addPick(doc, text, name) {
  const s = cleanSymbol(text);
  if (!s) return { error: "bad" };
  const d = normalise(doc);
  if (d.picks.includes(s)) return { error: "dup", doc: d };
  if (d.picks.length >= MAX_PICKS) return { error: "full", doc: d };
  d.picks.push(s);
  if (typeof name === "string" && name.trim()) d.names[s] = name.trim().slice(0, 80);
  return { doc: d };
}

export function removePick(doc, symbol) {
  const d = normalise(doc);
  d.picks = d.picks.filter((s) => s !== symbol);
  delete d.days[symbol];
  delete d.names[symbol];
  return d;
}

// One closing price per market day per pick, kept for this phone's own chart. The day's last reading
// replaces the earlier one. Not a provider history: the line starts the day the pick was added.
export function recordDay(doc, items, ymd) {
  const d = normalise(doc);
  for (const it of items) {
    if (!it || typeof it.price !== "number" || !d.picks.includes(it.symbol)) continue;
    const list = Array.isArray(d.days[it.symbol]) ? d.days[it.symbol] : [];
    // The day of the quote's own trade time (UTC date, the same calendar day as the market close for
    // every major exchange), not the day on this phone; the phone's day is the fallback.
    const day = Number.isFinite(it.t) && it.t > 0 ? new Date(it.t * 1000).toISOString().slice(0, 10) : ymd;
    const at = list.findIndex((p) => p[0] === day);
    if (at >= 0) list[at] = [day, it.price]; else list.push([day, it.price]);
    list.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    d.days[it.symbol] = list.slice(-MAX_DAYS);
  }
  return d;
}

export const fmtPrice = (n) => (typeof n === "number" ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "n/a");
export const fmtVolume = (n) => (typeof n === "number" ? (n >= 1000 ? `${(n / 1000).toFixed(1)} billion` : `${n.toFixed(n >= 10 ? 0 : 1)} million`) : "n/a");

// Provider market capitalisation is in millions of the quote currency.
export const fmtCap = (n) => (typeof n === "number" && n > 0 ? (n >= 1e6 ? `${(n / 1e6).toFixed(2)} trillion` : n >= 1000 ? `${(n / 1000).toFixed(1)} billion` : `${n.toFixed(0)} million`) : "n/a");

export const SMA_CHOICES = [5, 10, 20, 50];

export function setIndicator(doc, days) {
  const d = normalise(doc);
  d.sma = SMA_CHOICES.includes(days) ? days : 0;
  return d;
}

// A simple average of the last N closing readings kept on this phone. Mechanical, no judgement:
// it only says whether the latest reading is above or below that average.
export function sma(points, n) {
  if (!n || !Array.isArray(points) || points.length < n) return null;
  const tail = points.slice(-n);
  const avg = tail.reduce((a, p) => a + p[1], 0) / n;
  const last = tail[n - 1][1];
  return { n, avg, last, side: last > avg ? "above" : last < avg ? "below" : "at" };
}

export function fmtChange(item) {
  if (typeof item.change !== "number" || typeof item.pct !== "number") return { text: "n/a", dir: "flat" };
  const dir = item.change > 0 ? "up" : item.change < 0 ? "down" : "flat";
  const sign = item.change > 0 ? "+" : item.change < 0 ? "-" : "";
  return { text: `${sign}${fmtPrice(Math.abs(item.change))} (${sign}${Math.abs(item.pct).toFixed(2)}%)`, dir };
}

export function asOf(ms) {
  return new Date(ms).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}


// Today's range as a bar: low to high, with marks for open and now. Plain data, labelled.
export function rangeSvg(item) {
  if (![item.low, item.high, item.price].every((n) => typeof n === "number") || item.high <= item.low) return "";
  const span = item.high - item.low;
  const at = (v) => (4 + Math.min(1, Math.max(0, (v - item.low) / span)) * 132).toFixed(1);
  const open = typeof item.open === "number" ? `<path class="stk-open" d="M${at(item.open)} 4v12"><title>Open ${esc(fmtPrice(item.open))}</title></path>` : "";
  return `<svg class="stk-range" viewBox="0 0 140 20" role="img" aria-label="Today's range ${esc(fmtPrice(item.low))} to ${esc(fmtPrice(item.high))}, now ${esc(fmtPrice(item.price))}">
    <rect class="stk-track" x="4" y="8" width="132" height="4" rx="2"/>${open}<circle class="stk-now" cx="${at(item.price)}" cy="10" r="5"><title>Now ${esc(fmtPrice(item.price))}</title></circle></svg>`;
}

// The 52-week range as text, from the provider's own figures.
export function weekRange(item) {
  return typeof item.lo52 === "number" && typeof item.hi52 === "number" ? `${fmtPrice(item.lo52)} to ${fmtPrice(item.hi52)}` : "n/a";
}

// A line from this phone's own daily readings. Needs at least three days to say anything.
export function historySvg(points) {
  if (!Array.isArray(points) || points.length < 3) return "";
  const vals = points.map((p) => p[1]);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = hi - lo || 1;
  const step = 132 / (points.length - 1);
  const path = points.map((p, i) => `${i ? "L" : "M"}${(4 + i * step).toFixed(1)} ${(36 - ((p[1] - lo) / span) * 30).toFixed(1)}`).join("");
  return `<svg class="stk-line" viewBox="0 0 140 40" role="img" aria-label="Closing readings on this phone, ${esc(points[0][0])} to ${esc(points[points.length - 1][0])}, from ${esc(fmtPrice(lo))} to ${esc(fmtPrice(hi))}"><path d="${path}"/></svg>`;
}

// Provider counts as quoted rows: label, count and a bar scaled to the largest count.
export function ratingsRows(ratings) {
  if (!ratings || !Array.isArray(ratings.rows)) return null;
  const max = Math.max(1, ...ratings.rows.map((r) => r.n));
  return ratings.rows.map((r) => ({ label: String(r.label), n: r.n, w: Math.round((r.n / max) * 100) }));
}

// The range switch on the stock page (look D): Day shows today's low to high bar from the provider's quote; Week, Month
// and All draw this phone's own closing readings. Pure: no network, nothing stored. `days` is the card's [date, close] list.
export const RANGES = [["day", "Day", 0], ["week", "Week", 7], ["month", "Month", 30], ["all", "All", 0]];
export function rangePoints(days, range) {
  const list = Array.isArray(days) ? days.filter((p) => Array.isArray(p) && typeof p[1] === "number") : [];
  const r = RANGES.find((x) => x[0] === range);
  if (!r || !r[2] || !list.length) return list;
  const last = new Date(`${list[list.length - 1][0]}T00:00:00Z`).getTime();
  if (!Number.isFinite(last)) return list;
  const cutoff = last - (r[2] - 1) * 86400000;
  return list.filter((p) => new Date(`${p[0]}T00:00:00Z`).getTime() >= cutoff);
}

// The direction as an arrow glyph and a word, always beside the signed figure (never colour alone).
export function dirMark(dir) {
  return dir === "up" ? { arrow: "\u25B2", word: "Up" } : dir === "down" ? { arrow: "\u25BC", word: "Down" } : { arrow: "\u25AC", word: "Unchanged" };
}
