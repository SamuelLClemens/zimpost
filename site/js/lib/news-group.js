// Groups stories about the same event (docs/news-design.md 2.2). Pure: no DOM, no storage, no network.
// Two stories join when they share a name or place, their title and summary words overlap by at least
// 0.2 (Jaccard) and they were published within 36 hours of each other. Groups count outlets, not feeds.
import { byId } from "./news-sources.js";

// 0.2, tuned on a saved fixture of real feeds in slice 9b (the design started at 0.3; see the PR for the counts).
export const JACCARD = 0.2;
export const WINDOW_MS = 36 * 3600 * 1000;

const STOP = new Set(("the and for with from that this have has had are was were will would could should about after before over into out off its his her their our your you they them but not new says say said "
  + "who what when where why how more than also just been being his she him can may one two more most some any all amid as at by in of on or to up is it be an a").split(/\s+/));
// Capitalised words that are not names.
const NOT_NAMES = new Set("monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december live watch video update latest analysis opinion how why what who when this the after before as".split(" "));

const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");

// Lower case words of 3 or more letters (numbers of any length), without common words.
export function wordSet(text) {
  const out = new Set();
  for (const w of strip(text).toLowerCase().split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w)) continue;
    if (w.length >= 3 || /^\d+$/.test(w)) out.add(w);
  }
  return out;
}

// Names: capitalised words of the original title (the first word counts only when it is all capitals),
// plus any of the owner's place names found in the title.
// `known` (optional): names seen capitalised inside other titles; a first word counts as a name only when it is in it.
export function names(title, places = [], known = null) {
  const out = new Set();
  const toks = strip(title).split(/[^A-Za-z0-9]+/).filter(Boolean);
  toks.forEach((t, i) => {
    const low = t.toLowerCase();
    if (low.length < 3 || NOT_NAMES.has(low) || STOP.has(low)) return;
    const cap = /^[A-Z]/.test(t);
    if (!cap) return;
    if (i === 0 && !/^[A-Z0-9]{3,}$/.test(t) && !(known && known.has(low))) return;
    out.add(low);
  });
  const hay = strip(title).toLowerCase();
  for (const p of places) {
    const n = strip(p).toLowerCase().trim();
    if (n && hay.includes(n)) for (const w of n.split(/[^a-z0-9]+/)) if (w.length >= 3) out.add(w);
  }
  return out;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both);
}

const outletOf = (s) => { const f = byId(s.feed); return f ? f.key : s.feed; };

// stories: { feed, title, summary, link, time }. opts.places: names. opts.weight(outletKey): learned weight.
// Returns groups: { lead, items (newest first), outlets (keys, lead's outlet first), size }, newest group first.
export function group(stories, opts = {}) {
  const places = opts.places || [];
  const weight = opts.weight || (() => 0);
  const seen = new Set();
  const uniq = [];
  for (const s of stories) {
    if (!s || !s.link || seen.has(s.link)) continue;
    seen.add(s.link);
    uniq.push(s);
  }
  // Names seen capitalised away from the start of a title, so "Nairobi floods ..." still counts Nairobi.
  const known = new Set();
  for (const s of uniq) strip(s.title).split(/[^A-Za-z0-9]+/).filter(Boolean).forEach((t, i) => { if (i > 0 && /^[A-Z]/.test(t)) known.add(t.toLowerCase()); });
  const list = uniq.map((s) => ({ s, words: wordSet(`${s.title} ${s.summary || ""}`), names: names(s.title, places, known), time: s.time || 0 }));
  const parent = list.map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return parent[i]; };
  // Only stories that share a name are compared: an index from name to stories keeps 400 stories fast.
  const byName = new Map();
  list.forEach((x, i) => { for (const n of x.names) { if (!byName.has(n)) byName.set(n, []); byName.get(n).push(i); } });
  for (let i = 0; i < list.length; i++) {
    const cand = new Set();
    for (const n of list[i].names) for (const j of byName.get(n)) if (j > i) cand.add(j);
    for (const j of cand) {
      const a = list[i]; const b = list[j];
      if (find(i) === find(j)) continue;
      if (a.time && b.time && Math.abs(a.time - b.time) > WINDOW_MS) continue;
      let share = false;
      for (const n of a.names) if (b.names.has(n)) { share = true; break; }
      if (!share) continue;
      if (jaccard(a.words, b.words) < (opts.jaccard || JACCARD)) continue;
      parent[find(j)] = find(i);
    }
  }
  const buckets = new Map();
  list.forEach((x, i) => { const r = find(i); if (!buckets.has(r)) buckets.set(r, []); buckets.get(r).push(x.s); });
  const out = [];
  for (const items of buckets.values()) {
    items.sort((a, b) => (b.time || 0) - (a.time || 0));
    const keys = [...new Set(items.map(outletOf))];
    // Lead: the outlet with the highest weight (ties: the earliest publisher), then its newest story.
    const first = (k) => Math.min(...items.filter((s) => outletOf(s) === k).map((s) => s.time || Infinity));
    const best = [...keys].sort((x, y) => weight(y) - weight(x) || first(x) - first(y))[0];
    const lead = items.find((s) => outletOf(s) === best);
    out.push({ lead, items, outlets: [best, ...keys.filter((k) => k !== best)], size: items.length });
  }
  return out.sort((a, b) => (b.lead.time || 0) - (a.lead.time || 0));
}

// "analysis": the feed topic, a path word in the link, or a title that starts with the word.
export function isAnalysis(s) {
  const f = byId(s.feed);
  if (f && f.topic === "analysis") return true;
  const path = String(s.link || "").replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (/\/(opinion|analysis|commentary|editorial|viewpoint|comment)(\/|$)/i.test(path)) return true;
  return /^(opinion|analysis|comment|editorial)\s*:/i.test(s.title || "");
}

// The label of a group: "Reported by N: A, B" or "Single source so far".
export function label(g) {
  const n = g.outlets.length;
  const nameOf = (k) => { const o = byId(g.items.find((s) => outletOf(s) === k).feed); return o ? o.outlet : k; };
  if (n >= 2) return { kind: "reported", n, outlets: g.outlets.map(nameOf) };
  return { kind: "single", n: 1, outlets: g.outlets.map(nameOf) };
}
