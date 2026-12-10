// Country map for a news story (ZP-N2, docs/news-design.md 14.2 W2). The shapes are Natural Earth (public
// domain), converted once by scripts/build-maps.py into site/data/maps/<iso2>.json and served by Zimpost itself:
// no tile host, no outside call. The map is built with createElementNS and textContent only; the path strings
// from the file are checked against a strict pattern first, so nothing from a file or a feed is parsed as markup.
// Pure parts (matchPlaces, validMap, mapUrl) have no DOM and are tested in scripts/test_news_map.js.
import { t } from "./i18n.js";

export const credit = () => t("news.map.credit");
const SVG = "http://www.w3.org/2000/svg";
const PATH_RE = /^[MLZ0-9 \-]{1,200000}$/;
const ISO_RE = /^[a-z]{2}$/;
const MAX_REGIONS_SHOWN = 6;

// Names a headline uses that Natural Earth spells differently. Matched case-sensitively, whole words only.
export const ALIASES = {
  us: ["US", "U.S.", "USA", "United States"], gb: ["UK", "U.K.", "Britain", "England", "Scotland", "Wales", "Northern Ireland"],
  tr: ["Türkiye", "Turkiye"], mm: ["Burma"], ci: ["Ivory Coast"], cz: ["Czechia"], ps: ["Gaza", "West Bank"],
  kr: ["South Korea"], kp: ["North Korea"], ru: ["Russia"], ua: ["Ukraine"],
};
// Country names that are also common first names; a bare match would draw the wrong map.
const NOT_COUNTRY = new Set(["Chad", "Jordan"]);
// Region names that, with no country in the text, usually mean something else (a capital, a person, a different place).
const NOT_REGION = new Set(["Washington", "Georgia", "Victoria", "Jersey", "Columbia", "Gaza", "Mexico", "Luxembourg", "Central", "Eastern", "Western", "Northern", "Southern", "Capital", "Federal"]);

const isLetter = (ch) => !!ch && /[\p{L}\p{N}]/u.test(ch);

// First index of `name` in `text` as a whole word (no letter or digit on either side), or -1.
export function find(text, name) {
  if (!name) return -1;
  for (let i = text.indexOf(name); i !== -1; i = text.indexOf(name, i + 1)) {
    if (!isLetter(text[i - 1]) && !isLetter(text[i + name.length])) return i;
  }
  return -1;
}

export function mapUrl(iso) { return ISO_RE.test(iso) ? `/data/maps/${iso}.json` : ""; }

// index: the parsed data/maps/index.json. Returns { iso, regions: [canonical names] } or null.
// A country named in the text wins (the earliest mention). Otherwise a region name that belongs to one country only.
export function matchPlaces(text, index) {
  if (!index || !Array.isArray(index.countries) || typeof text !== "string" || !text) return null;
  let best = null;
  const countryNames = new Set();
  for (const c of index.countries) {
    if (!ISO_RE.test(c.iso)) continue;
    const names = [c.name, ...(Array.isArray(c.alt) ? c.alt : []), ...(ALIASES[c.iso] || [])];
    for (const n of names) {
      if (typeof n !== "string") continue;
      countryNames.add(n);
      if (NOT_COUNTRY.has(n)) continue;
      const at = find(text, n);
      if (at !== -1 && (!best || at < best.at)) best = { iso: c.iso, at };
    }
  }
  const regions = new Map();           // iso -> [canonical region names]
  const regionIdx = index.regions && typeof index.regions === "object" ? index.regions : {};
  for (const [name, val] of Object.entries(regionIdx)) {
    if (name.length < 4 || NOT_REGION.has(name) || countryNames.has(name) || find(text, name) === -1) continue;
    const list = Array.isArray(val) ? val : [val];
    const at = find(text, name);
    const owners = list.map((v) => String(v).split("|")).filter((p) => ISO_RE.test(p[0]));
    const wanted = best ? owners.filter((p) => p[0] === best.iso) : owners.length === 1 ? owners : [];
    for (const p of wanted) {
      if (!regions.has(p[0])) regions.set(p[0], []);
      const canon = p[1] || name;
      if (!regions.get(p[0]).some((r) => r.name === canon)) regions.get(p[0]).push({ name: canon, at });
    }
  }
  let iso = best && best.iso;
  if (!iso && regions.size) iso = [...regions.entries()].sort((a, b) => Math.min(...a[1].map((r) => r.at)) - Math.min(...b[1].map((r) => r.at)))[0][0];
  if (!iso) return null;
  const names = (regions.get(iso) || []).sort((a, b) => a.at - b.at).map((r) => r.name).slice(0, MAX_REGIONS_SHOWN);
  return { iso, regions: names };
}

const intIn = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const str = (s, max) => typeof s === "string" && s.length <= max;

// Checks a parsed country file. Returns a clean copy (only the fields drawn) or null; never returns the input object.
export function validMap(m) {
  if (!m || typeof m !== "object" || m.v !== 1 || !ISO_RE.test(m.iso) || !intIn(m.w, 1, 2000) || !intIn(m.h, 1, 2000)) return null;
  if (!str(m.name, 80) || !str(m.outline, 200000) || !PATH_RE.test(m.outline)) return null;
  const regions = [];
  for (const r of Array.isArray(m.regions) ? m.regions.slice(0, 400) : []) {
    if (r && str(r.n, 80) && str(r.d, 200000) && PATH_RE.test(r.d)) regions.push({ n: r.n, d: r.d });
  }
  const disputed = [];
  for (const r of Array.isArray(m.disputed) ? m.disputed.slice(0, 40) : []) {
    if (r && str(r.d, 200000) && PATH_RE.test(r.d)) disputed.push({ n: str(r.n, 80) ? r.n : "", note: str(r.note, 160) ? r.note : "", d: r.d, line: r.line === true });
  }
  return { iso: m.iso, name: m.name, w: m.w, h: m.h, outline: m.outline, regions, disputed, trimmed: m.trimmed === true };
}

function el(doc, tag, attrs, text) {
  const n = doc.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}

function centre(d) {
  const nums = d.match(/-?\d+/g) || [];
  const xs = [], ys = [];
  nums.forEach((v, i) => (i % 2 ? ys : xs).push(Number(v)));
  return xs.length ? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] : [0, 0];
}

// Builds <figure class="nwm"> for a validated map. `shade` is the list of region names to fill.
export function renderMap(doc, map, shade = []) {
  const on = new Set(shade);
  const fig = doc.createElement("figure");
  fig.className = "nwm";
  const svg = el(doc, "svg", { viewBox: `0 0 ${map.w} ${map.h}`, class: "nwm-svg", role: "img", preserveAspectRatio: "xMidYMid meet" });
  svg.setAttribute("aria-label", shade.length ? t("news.map.ariaShaded", { name: map.name, places: shade.join(", ") }) : t("news.map.aria", { name: map.name }));
  svg.appendChild(el(doc, "path", { d: map.outline, class: "nwm-out", "fill-rule": "evenodd" }));
  for (const r of map.regions) svg.appendChild(el(doc, "path", { d: r.d, class: on.has(r.n) ? "nwm-reg nwm-on" : "nwm-reg", "fill-rule": "evenodd" }));
  for (const r of map.disputed) {
    svg.appendChild(el(doc, "path", { d: r.d, class: r.line ? "nwm-dis nwm-dline" : "nwm-dis", "fill-rule": "evenodd" }));
    if (!r.line) { const [x, y] = centre(r.d); svg.appendChild(el(doc, "text", { x, y, class: "nwm-dlabel", "text-anchor": "middle" }, t("news.map.disputed"))); }
  }
  fig.appendChild(svg);
  const cap = doc.createElement("figcaption");
  const parts = [t("news.map.capName", { name: map.name })];
  if (shade.length) parts.push(t("news.map.capPlaces", { places: shade.join(", ") }));
  const names = [...new Set(map.disputed.filter((r) => !r.line).map((r) => (r.n === map.name ? t("news.map.eastAreas") : r.n)).filter(Boolean))];
  if (map.disputed.length) parts.push(t(names.length ? "news.map.capDisputedAreas" : "news.map.capDisputed", { areas: names.join(", ") }));
  parts.push(t(map.trimmed ? "news.map.capBordersTrimmed" : "news.map.capBorders", { credit: credit() }));
  cap.textContent = parts.join(" ");
  fig.appendChild(cap);
  return fig;
}
