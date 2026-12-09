// Strings live in js/i18n/<lang>.json. The product name is never in a string: write {name} and it is
// filled from js/brand.js. Hebrew switches the page to right to left.
import { NAME, TAGLINE } from "../brand.js";
import * as store from "./store.js";

export const LANGS = ["en", "he"];
let strings = {};
let lang = "en";

export function pickLang() {
  const saved = store.get("lang");
  if (LANGS.includes(saved)) return saved;
  const nav = (typeof navigator !== "undefined" && navigator.language) || "en";
  return nav.toLowerCase().startsWith("he") ? "he" : "en";
}

export async function loadLang(next) {
  const res = await fetch(`js/i18n/${next}.json`);
  if (!res.ok) throw new Error("strings");
  strings = await res.json();
  lang = next;
  document.documentElement.lang = next;
  document.documentElement.dir = next === "he" ? "rtl" : "ltr";
  return next;
}

export function currentLang() { return lang; }

export function t(key, vars = {}) {
  const all = { name: NAME, tagline: TAGLINE, ...vars };
  return String(strings[key] === undefined ? key : strings[key]).replace(/\{(\w+)\}/g, (m, k) => (k in all ? all[k] : m));
}
