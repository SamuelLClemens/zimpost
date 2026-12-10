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
export const regionOf = (s) => (REGIONS[topicOf(s)] ? t(`news.region.${REGIONS[topicOf(s)]}`) : "");

// "Opinion", "Analysis", "Live" or "": from the path of the link or the start of the title, as the feed gave them.
export function typeOf(s) {
  const path = String(s.link || "").replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (/\/live(\/|-|$)/i.test(path) || /^live\s*:/i.test(s.title || "")) return t("news.type.live");
  if (/\/(opinion|commentary|editorial|viewpoint|comment)(\/|$)/i.test(path) || /^(opinion|comment|editorial)\s*:/i.test(s.title || "")) return t("news.type.opinion");
  if (isAnalysis(s)) return t("news.type.analysis");
  return "";
}

const push = (map, key, g) => { if (!map.has(key)) map.set(key, []); map.get(key).push(g); };
const asList = (map, order) => [...map.entries()].sort((a, b) => (order ? order.indexOf(a[0]) - order.indexOf(b[0]) : a[0].localeCompare(b[0]))).map(([heading, groups]) => ({ heading, groups }));

// groups: ranked groups (news-group.js shape). Returns [{ heading, groups }]; heading "" means no heading.
export function build(id, groups, { places = [] } = {}) {
  if (id === "top") return [{ heading: "", groups: groups.slice(0, TOP_LIMIT) }];
  if (id === "world") {
    const m = new Map();
    for (const g of groups) { const r = regionOf(g.lead); if (r) push(m, r, g); }
    return asList(m, REGION_ORDER.map((k) => t(`news.region.${k}`)));
  }
  if (id === "places") {
    const m = new Map();
    for (const g of groups) {
      const hit = placesIn(g.lead, places)[0] || g.items.map((s) => placesIn(s, places)[0]).find(Boolean);
      if (hit) push(m, hit, g);
    }
    return asList(m);
  }
  if (id === "topics") {
    const m = new Map();
    for (const g of groups) { const t = topicOf(g.lead); if (t && !regionOf(g.lead)) push(m, t[0].toUpperCase() + t.slice(1), g); }
    return asList(m);
  }
  return [];
}
