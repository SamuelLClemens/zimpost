// The sections of the News screen (ZP-N1, docs/news-design.md 14.2 W6): which stories go under Top,
// World, My places and Topics, and the type label of a story (Opinion, Analysis, Live) shown only when the
// feed's own category or the link path says so. Pure functions: no storage, no network.
import { byId } from "./news-sources.js";
import { placesIn } from "./news-rank.js";
import { isAnalysis } from "./news-group.js";
import { t } from "./i18n.js";

// [id, string key]: the words come from the layer when the tab is drawn.
export const SECTIONS = [["top", "news.section.top"], ["world", "news.section.world"], ["places", "news.section.places"], ["topics", "news.section.topics"], ["saved", "news.section.saved"]];
export const TOP_LIMIT = 20;

// Feed topics that name a region or the whole world. "World" holds the general ones.
const REGIONS = {
  world: "world", top: "world", all: "world", news: "world",
  europe: "europe", asia: "asia", africa: "africa", "middle east": "middleEast",
  "us and canada": "usCanada", "latin america": "latinAmerica", uk: "uk", national: "newZealand",
};
const REGION_ORDER = ["world", "europe", "asia", "middleEast", "africa", "usCanada", "latinAmerica"];
const topicOf = (s) => { const f = byId(s.feed); return f ? f.topic : ""; };
export function regionOf(s) {
  const k = REGIONS[topicOf(s)];
  return k ? t(`news.region.${k}`) : "";
}

// "Opinion", "Analysis", "Live" or "": from the path of the link or the start of the title, as the feed gave them.
export function typeOf(s) {
  const path = String(s.link || "").replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (/\/live(\/|-|$)/i.test(path) || /^live\s*:/i.test(s.title || "")) return t("news.type.live");
  if (/\/(opinion|commentary|editorial|viewpoint|comment)(\/|$)/i.test(path) || /^(opinion|comment|editorial)\s*:/i.test(s.title || "")) return t("news.type.opinion");
  if (isAnalysis(s)) return t("news.type.analysis");
  return "";
}

// A section's id is stable across languages and repaints (folding keeps it): never the translated heading.
const push = (map, key, id, heading, g) => { if (!map.has(key)) map.set(key, { id, heading, groups: [] }); map.get(key).groups.push(g); };
const byHeading = (map) => [...map.values()].sort((a, b) => a.heading.localeCompare(b.heading));

// groups: ranked groups (news-group.js shape). Returns [{ id, heading, groups }]; heading "" means no heading and no id.
// places holds the names; placeIds maps a name to the place's own id (the name stands in when there is none).
export function build(id, groups, { places = [], placeIds = new Map() } = {}) {
  if (id === "top") return [{ heading: "", groups: groups.slice(0, TOP_LIMIT) }];
  if (id === "world") {
    const m = new Map();
    for (const g of groups) { const k = REGIONS[topicOf(g.lead)]; if (k) push(m, k, `world:${k}`, regionOf(g.lead), g); }
    return [...m.entries()].sort((a, b) => REGION_ORDER.indexOf(a[0]) - REGION_ORDER.indexOf(b[0])).map(([, sec]) => sec);
  }
  if (id === "places") {
    const m = new Map();
    for (const g of groups) {
      const hit = placesIn(g.lead, places)[0] || g.items.map((s) => placesIn(s, places)[0]).find(Boolean);
      if (hit) push(m, hit, `places:${placeIds.get(hit) || hit}`, hit, g);
    }
    return byHeading(m);
  }
  if (id === "topics") {
    const m = new Map();
    for (const g of groups) { const topic = topicOf(g.lead); if (topic && !regionOf(g.lead)) push(m, topic, `topics:${topic}`, topic[0].toUpperCase() + topic.slice(1), g); }
    return byHeading(m);
  }
  return [];
}
