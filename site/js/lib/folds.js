// Folded headings on the News screen and the Sports card. One key, "foldN" = { news: [ids], sports: [ids] }, lists what
// is folded on this device; it is not part of any piece, so it is never shared. An id that nothing shows today (a
// removed place, a league not followed) is kept. Also loads the fold styles, which stay out of the boot bundle.
import * as store from "./store.js";

const KEY = "foldN";
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);

function read() {
  const v = store.get(KEY);
  return { news: strings(v && v.news), sports: strings(v && v.sports) };
}

// area: "news" or "sports". Read again on every call, so both screens always see the latest choice.
export const folded = (area) => new Set(read()[area]);

// Folds or opens exactly the ids given. A failed write stays in memory for this visit (store.js shows the bar).
export function setFolded(area, ids, on) {
  const all = read();
  const set = new Set(all[area]);
  for (const id of ids) { if (on) set.add(id); else set.delete(id); }
  store.set(KEY, { ...all, [area]: [...set] });
}

// Resolves when the styles are in (or failed), so a caller draws its headings at their final size and nothing shifts.
let style = null;
export function loadStyle() {
  if (!style) style = new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("../../css/news-media.css", import.meta.url).href;
    link.dataset.folds = "1";
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  });
  return style;
}

// The two buttons above a list of headings (the same words as on Today).
export const foldBarHtml = (fold, open) => `<div class="sec-foldall"><button type="button" class="btn-quiet" data-foldall="fold">${fold}</button><button type="button" class="btn-quiet" data-foldall="open">${open}</button></div>`;
