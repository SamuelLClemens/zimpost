// The string layer (ZP-I18N1). Words the person reads live in strings/<lang>.json, never in a JS global.
//   t(key, vars)   text by key; {name} placeholders; a value may be {one, other, ...} and then vars.n picks the form
//   n(value, opts), d(date, opts)   numbers and dates through Intl
// A key missing from the active language falls back to the English file and is counted (stats()). A key that
// is in no file shows readable words made from its last part, never an empty label and never the raw key.
// Only languages in LANGS exist for people. The language comes from one validated value (pickLang): anything
// read from the link or from storage is checked against the list before use. The page is English only today;
// the right-to-left proof is a test fixture (scripts/browser/test_rtl.py), not a language.
export const LANGS = ["en"];
const RTL = new Set(["he", "ar", "fa", "ur"]);

let lang = "en";
let table = {};
let base = {};
const missing = new Map();
const cache = new Map();
let loading = null;

export const dirOf = (code) => (RTL.has(String(code).split("-")[0]) ? "rtl" : "ltr");

// The first candidate that is on the allowlist, else English. Candidates are untrusted text.
export function pickLang(...candidates) {
  for (const c of candidates) {
    const v = typeof c === "string" ? c.toLowerCase() : "";
    if (LANGS.includes(v)) return v;
  }
  return "en";
}

// Sets lang and dir on the document from one validated value.
export function applyDocument(code, doc = typeof document !== "undefined" ? document : null) {
  const v = pickLang(code);
  if (doc && doc.documentElement) {
    doc.documentElement.lang = v;
    doc.documentElement.dir = dirOf(v);
  }
  return v;
}

const shaped = (o) => o && typeof o === "object" && !Array.isArray(o) &&
  Object.values(o).every((v) => typeof v === "string" || (v && typeof v === "object" && Object.values(v).every((x) => typeof x === "string")));

// For tests and for a page that already holds the table. English is kept as the fallback table.
export function setStrings(obj, code = "en") {
  if (!shaped(obj)) throw new Error("strings: bad shape");
  const v = pickLang(code);
  table = obj;
  if (v === "en") base = obj;
  lang = v;
  cache.clear();
}

// Loads strings/<lang>.json from our own origin (relative to this file). One retry. Resolves true when
// the strings are in; false when they are not (the readable fallback then shows).
export function load(code = "en", fetcher = (typeof fetch === "function" ? fetch : null)) {
  const v = pickLang(code);
  const here = (import.meta && import.meta.url) || "";   // a plain string swap: no URL class needed
  const url = here ? here.replace(/js\/lib\/i18n\.js.*$/, `strings/${v}.json`) : `strings/${v}.json`;
  loading = (async () => {
    for (let i = 0; i < 2 && fetcher; i += 1) {
      try {
        const res = await fetcher(url);   // default credentials, so the preload tag in the page is the same request
        if (res.ok) { setStrings(await res.json(), v); return true; }
      } catch (err) { /* offline or blocked: try once more, then the readable fallback */ }
    }
    lang = v;
    return false;
  })();
  return loading;
}
export const ready = () => loading || Promise.resolve(Object.keys(table).length > 0);

// Words from the last part of the key ("shell.retryNow" gives "Retry now"), then the values that were passed,
// so "Version 2203d1f873" and "Expand Weather" still read. Only when a key is in no file at all.
const readable = (key, vars) => {
  const last = String(key).split(".").pop().replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim();
  const words = last ? last[0].toUpperCase() + last.slice(1).toLowerCase() : "Text";
  const values = Object.values(vars).filter((v) => typeof v === "string" || typeof v === "number");
  return values.length ? `${words} ${values.join(" ")}` : words;
};

function pick(entry, vars) {
  if (typeof entry === "string") return entry;
  const form = new Intl.PluralRules(lang === "en" ? "en" : lang).select(Number(vars.n));
  return entry[form] !== undefined ? entry[form] : entry.other;
}

export function t(key, vars = {}) {
  let entry = table[key];
  if (entry === undefined) {
    entry = base[key];
    missing.set(key, (missing.get(key) || 0) + 1);
  }
  if (entry === undefined) return readable(key, vars);
  return String(pick(entry, vars)).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

// Regional format: English follows the device's own region setting as before; another language uses its own.
const fmtLocale = (locale) => locale || (lang === "en" ? undefined : lang);
function formatter(kind, locale, opts) {
  const k = `${kind}|${locale || ""}|${lang}|${JSON.stringify(opts || {})}`;
  if (!cache.has(k)) cache.set(k, kind === "n" ? new Intl.NumberFormat(fmtLocale(locale), opts) : new Intl.DateTimeFormat(fmtLocale(locale), opts));
  return cache.get(k);
}
export const n = (value, opts, locale) => formatter("n", locale, opts).format(value);
export const d = (date, opts, locale) => formatter("d", locale, opts).format(date);

// Fills the fixed words of a page that is plain HTML: data-i18n="key" sets the text, data-i18n-attr="aria-label:key;title:key"
// sets attributes. Text goes in with textContent and setAttribute, never as HTML.
export function applyStatic(root) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
  root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    for (const pair of el.getAttribute("data-i18n-attr").split(";")) {
      const i = pair.indexOf(":");
      if (i > 0) el.setAttribute(pair.slice(0, i).trim(), t(pair.slice(i + 1).trim()));
    }
  });
}

// A region name (a country) in the page language; English follows the device like the dates do.
export function region(code) {
  try { return new Intl.DisplayNames(fmtLocale(), { type: "region" }).of(code) || code; } catch (err) { return code; }
}

export const stats = () => ({ lang, keys: Object.keys(table).length, missing: [...missing.keys()], missingCount: [...missing.values()].reduce((a, b) => a + b, 0) });
