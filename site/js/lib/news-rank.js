// Ranking and "Why am I seeing this?" (docs/news-design.md 3). Pure functions; the weights live in the
// card's private piece (prefs) and never leave the phone.
//   score = freshness + coverage + match + learned
//   freshness = 6 * 0.5 ^ (age_hours / 8); coverage = min(outlets - 1, 4);
//   match = 3 (saved place in the story), else 2 (a topic with a positive weight), else 0;
//   learned = the sum of the weights for source, topic, places and keywords, each kept in [-3, +3].
import { byId, OUTLETS } from "./news-sources.js";
import { wordSet, names } from "./news-group.js";

export const LIMIT = 3;
export const emptyPrefs = () => ({ v: 1, w: { src: {}, topic: {}, place: {}, kw: {} }, hidden: [] });

export function normalise(p) {
  const out = emptyPrefs();
  if (!p || typeof p !== "object") return out;
  for (const k of Object.keys(out.w)) {
    const src = p.w && p.w[k];
    if (src && typeof src === "object") for (const [key, n] of Object.entries(src)) if (Number.isFinite(n) && n !== 0) out.w[k][key] = Math.max(-LIMIT, Math.min(LIMIT, n));
  }
  if (Array.isArray(p.hidden)) out.hidden = p.hidden.filter((x) => typeof x === "string");
  if (p.learned === true) out.learned = true;
  return out;
}

const clamp = (n) => Math.max(-LIMIT, Math.min(LIMIT, n));
const outletKey = (s) => { const f = byId(s.feed); return f ? f.key : s.feed; };
const topicOf = (s) => { const f = byId(s.feed); return f ? f.topic : ""; };
const flat = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function placesIn(story, places) {
  const hay = flat(`${story.title} ${story.summary || ""}`);
  return (places || []).filter((p) => p && flat(p).trim() && hay.includes(flat(p).trim()));
}

// Two keywords: names in the title first, then the longest other words.
function keywords(story) {
  const nm = [...names(story.title)];
  const rest = [...wordSet(story.title)].filter((w) => !nm.includes(w)).sort((a, b) => b.length - a.length);
  return [...nm, ...rest].slice(0, 2);
}

export function weightOf(prefs, outlet) { return (prefs.w.src[outlet]) || 0; }

export function score(g, prefs, ctx = {}) {
  const now = ctx.now || Date.now();
  const s = g.lead;
  const age = s.time ? Math.max(0, (now - s.time) / 3600000) : 24;
  const freshness = 6 * Math.pow(0.5, age / 8);
  const coverage = Math.min(g.outlets.length - 1, 4);
  const hit = placesIn(s, ctx.places);
  const topic = topicOf(s);
  const match = hit.length ? 3 : (prefs.w.topic[topic] || 0) > 0 ? 2 : 0;
  const words = wordSet(`${s.title} ${s.summary || ""}`);
  let learned = clamp(prefs.w.src[outletKey(s)] || 0) + clamp(prefs.w.topic[topic] || 0);
  for (const p of hit) learned += clamp(prefs.w.place[flat(p)] || 0);
  for (const [k, n] of Object.entries(prefs.w.kw)) if (words.has(k)) learned += clamp(n);
  return freshness + coverage + match + learned;
}

// Best first; hidden outlets are dropped before grouping, but a group whose lead is hidden is dropped too.
export function rank(groups, prefs, ctx = {}) {
  const now = ctx.now || Date.now();
  return groups.filter((g) => !prefs.hidden.includes(outletKey(g.lead)))
    .map((g) => ({ g, sc: score(g, prefs, { ...ctx, now }) }))
    .sort((a, b) => b.sc - a.sc || (b.g.lead.time || 0) - (a.g.lead.time || 0))
    .map((x) => x.g);
}

// The order unless the person switched the learned one on (DS-2B): newest first, hidden sources still left out.
export function newest(groups, prefs) {
  return groups.filter((g) => !prefs.hidden.includes(outletKey(g.lead))).sort((a, b) => (b.lead.time || 0) - (a.lead.time || 0));
}

// More (+1) or Less (-1) like this: the source, the topic, the places and the two strongest keywords.
export function feedback(prefs, g, delta, ctx = {}) {
  const next = normalise(prefs);
  const s = g.lead;
  const bump = (bucket, key) => { if (!key) return; const n = clamp((next.w[bucket][key] || 0) + delta); if (n) next.w[bucket][key] = n; else delete next.w[bucket][key]; };
  bump("src", outletKey(s));
  bump("topic", topicOf(s));
  for (const p of placesIn(s, ctx.places)) bump("place", flat(p));
  for (const k of keywords(s)) bump("kw", k);
  return next;
}

export function hide(prefs, outlet) {
  const next = normalise(prefs);
  if (!next.hidden.includes(outlet)) next.hidden.push(outlet);
  return next;
}
export function unhide(prefs, outlet) {
  const next = normalise(prefs);
  next.hidden = next.hidden.filter((x) => x !== outlet);
  return next;
}
// Resets one weight (bucket, key) or everything (no arguments). Hidden sources stay unless all is reset.
// The learned-order switch is a setting, not something learned: it stays.
export function reset(prefs, bucket, key) {
  if (!bucket) return prefs && prefs.learned ? { ...emptyPrefs(), learned: true } : emptyPrefs();
  const next = normalise(prefs);
  if (next.w[bucket]) delete next.w[bucket][key];
  return next;
}

// The learned weights as rows for the Manage list.
export function rows(prefs) {
  const out = [];
  const label = { src: "Source", topic: "Topic", place: "Place", kw: "Word" };
  for (const bucket of Object.keys(prefs.w)) for (const [key, n] of Object.entries(prefs.w[bucket])) {
    const nice = bucket === "src" && OUTLETS[key] ? OUTLETS[key].outlet : key;
    out.push({ bucket, key, name: nice, kind: label[bucket], weight: n });
  }
  return out.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.name.localeCompare(b.name));
}

// Plain reasons, as in the design: outlets, places, learned weights, age.
export function why(g, prefs, ctx = {}) {
  const now = ctx.now || Date.now();
  const s = g.lead;
  const out = [];
  out.push(g.outlets.length >= 2 ? `Reported by ${g.outlets.length} outlets` : "Reported by one outlet so far");
  for (const p of placesIn(s, ctx.places)) out.push(`About ${p}, one of your places`);
  const t = topicOf(s);
  if ((prefs.w.topic[t] || 0) > 0) out.push(`You asked for more from: ${t}`);
  if ((prefs.w.src[outletKey(s)] || 0) > 0) out.push("You asked for more from this source");
  if ((prefs.w.src[outletKey(s)] || 0) < 0) out.push("You asked for less from this source, but it is still recent");
  const words = wordSet(`${s.title} ${s.summary || ""}`);
  const kw = Object.keys(prefs.w.kw).filter((k) => words.has(k) && prefs.w.kw[k] > 0);
  if (kw.length) out.push(`You asked for more about: ${kw.slice(0, 3).join(", ")}`);
  if (s.time) {
    const h = Math.round((now - s.time) / 3600000);
    out.push(h < 1 ? "Published within the last hour" : h < 24 ? `Published ${h} hour${h === 1 ? "" : "s"} ago` : `Published ${Math.round(h / 24)} day${Math.round(h / 24) === 1 ? "" : "s"} ago`);
  }
  return out;
}
