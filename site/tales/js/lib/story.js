// Story format v1 (story.json, fetched when opened, never bundled). Text is data: it only ever reaches
// the page through textContent. Library: stories/index.json lists the ids.
import { parseTiming } from "./timing.js";

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const LINE_ID = /^[a-z][a-z0-9-]{0,19}$/;
export const validId = (id) => typeof id === "string" && ID.test(id);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("fetch");
  return res.json();
}

// Reject anything that does not have the v1 shape; return a clean copy or null.
export function parseStory(raw, expectId) {
  if (!raw || raw.v !== 1 || raw.id !== expectId || !raw.title || !Array.isArray(raw.pages) || !raw.pages.length) return null;
  const seen = new Set();
  const pages = [];
  for (const p of raw.pages) {
    if (!p || !Array.isArray(p.lines) || !p.lines.length) return null;
    const lines = [];
    for (const l of p.lines) {
      if (!l || !LINE_ID.test(String(l.id)) || seen.has(l.id) || !l.text || typeof l.text !== "object") return null;
      seen.add(l.id);
      lines.push({ id: l.id, text: l.text });
    }
    pages.push({ id: String(p.id), lines });
  }
  const ids = pages.flatMap((p) => p.lines.map((l) => l.id));
  const timing = raw.timing ? parseTiming(raw.timing, ids) : null;
  return { id: raw.id, title: raw.title, source: String(raw.source || ""), pages, timing, madeUp: Boolean(raw.timing && raw.timing.made_up) };
}

export async function loadStory(id) {
  if (!validId(id)) throw new Error("id");
  const story = parseStory(await getJson(`stories/${id}/story.json`), id);
  if (!story) throw new Error("shape");
  return story;
}

export async function loadLibrary() {
  const idx = await getJson("stories/index.json");
  const ids = idx && Array.isArray(idx.stories) ? idx.stories.filter(validId) : [];
  const out = [];
  for (const id of ids) {
    try { out.push(await loadStory(id)); } catch (err) { /* a broken story is left out of the list */ }
  }
  return out;
}

// Which language a localized value is shown in: the wanted one, else the first present ("" when none).
export function langOf(map, lang) {
  if (!map || typeof map !== "object") return "";
  if (typeof map[lang] === "string") return lang;
  return Object.keys(map).find((k) => typeof map[k] === "string") || "";
}

// The text of a localized value (a plain string stays as it is), falling back as langOf does.
export function pick(map, lang) {
  if (typeof map === "string") return map;
  const k = langOf(map, lang);
  return k ? map[k] : "";
}
