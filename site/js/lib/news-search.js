// Search over the stories already on the phone (docs/news-design.md 4.2). Pure functions: no storage, no
// network. A query matches when every word appears in the title or summary, ignoring case and accents.
// Filters: place (its name must appear), outlet, topic and age in days. Nothing here leaves the device.
import { byId } from "./news-sources.js";

export const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function words(q) {
  return norm(q).split(/[^a-z0-9Ѐ-ӿ֐-׿؀-ۿ]+/).filter((w) => w.length > 0).slice(0, 8);
}

// opts: { q, place, outlet, topic, days, now }. Stories: { feed, title, summary, link, time }.
export function search(stories, opts = {}) {
  const need = words(opts.q);
  const place = norm(opts.place || "");
  const now = opts.now || Date.now();
  const cutoff = opts.days ? now - opts.days * 86400000 : 0;
  const seen = new Set();
  const out = [];
  for (const s of stories) {
    if (!s || !s.link || seen.has(s.link)) continue;
    const f = byId(s.feed);
    if (!f) continue;
    if (opts.outlet && f.key !== opts.outlet) continue;
    if (opts.topic && f.topic !== opts.topic) continue;
    if (cutoff && s.time && s.time < cutoff) continue;
    const hay = norm(`${s.title} ${s.summary || ""}`);
    if (place && !hay.includes(place)) continue;
    if (need.length && !need.every((w) => hay.includes(w))) continue;
    seen.add(s.link);
    out.push(s);
  }
  return out.sort((a, b) => b.time - a.time);
}

// The topics and outlets that exist among the chosen feeds, for the filter lists.
export function facets(feedIds) {
  const topics = new Set();
  const outlets = new Map();
  for (const id of feedIds) {
    const f = byId(id);
    if (!f) continue;
    topics.add(f.topic);
    outlets.set(f.key, f.outlet);
  }
  return { topics: [...topics].sort(), outlets: [...outlets].map(([key, name]) => ({ key, name })).sort((a, b) => a.name.localeCompare(b.name)) };
}
