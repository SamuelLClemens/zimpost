// The logic behind the onboarding quiz (PLAN 6.4). Pure: no DOM, no storage. It reads the data in
// presets.js and turns answers into a layout. Cards keep their cid and data; cards the preset does
// not show get `removed` (30 day undo, the same field layout.remove uses).
import { PRESETS, PRESET_ORDER, QUESTIONS, CARD_TYPES, FIRST_RUN_TILES } from "./presets.js";
import { cleanSymbol } from "./stocks-data.js";

// The effects (score and fx) of every answer given, in question order.
function chosen(answers) {
  const out = [];
  for (const q of QUESTIONS) {
    const a = answers && answers[q.id];
    if (q.kind === "choice") {
      const o = q.options.find((x) => x.value === a);
      if (o) out.push(o);
    } else if (q.kind === "multi" && a && typeof a === "object") {
      for (const it of q.items) if (typeof a[it.id] === "boolean") out.push(a[it.id] ? it.on : it.off);
    }
  }
  return out;
}

// The highest score wins; a tie goes to the earlier preset, so no answers at all give Morning brief.
export function pickPreset(answers) {
  const total = Object.fromEntries(PRESET_ORDER.map((k) => [k, 0]));
  for (const o of chosen(answers)) for (const [k, n] of Object.entries(o.score || {})) if (k in total) total[k] += n;
  let best = PRESET_ORDER[0];
  for (const k of PRESET_ORDER) if (total[k] > total[best]) best = k;
  return best;
}

export function buildSpec(answers) {
  const preset = pickPreset(answers);
  const order = PRESETS[preset].cards.map((c) => c.type);
  const collapsed = {};
  const size = {};
  const config = {};
  for (const c of PRESETS[preset].cards) { collapsed[c.type] = Boolean(c.collapsed); if (c.size) size[c.type] = c.size; }
  const hidden = new Set();
  const first = [];
  const notes = [];
  for (const o of chosen(answers)) {
    const fx = o.fx || {};
    for (const t of fx.hide || []) { hidden.add(t); const i = order.indexOf(t); if (i >= 0) order.splice(i, 1); }
    for (const t of fx.show || []) { hidden.delete(t); if (!order.includes(t)) { order.push(t); collapsed[t] = false; } }
    Object.assign(size, fx.size || {});
    for (const [t, c] of Object.entries(fx.config || {})) config[t] = { ...(config[t] || {}), ...c };
    if (fx.first) first.push(...fx.first);
    if (o.note) notes.push(o.note);
  }
  // "First" cards come last so they win: they sit just under At a glance, open.
  const top = first.filter((t, i) => !hidden.has(t) && first.indexOf(t) === i);
  for (const t of top) { const i = order.indexOf(t); if (i >= 0) order.splice(i, 1); collapsed[t] = false; }
  const at = order[0] === "glance" ? 1 : 0;
  order.splice(at, 0, ...top);
  return { preset, order: order.filter((t) => CARD_TYPES.includes(t)), collapsed, size, config, notes };
}

function freshCid(list, type) {
  let n = 1;
  let cid = `c-${type}`;
  while (list.some((c) => c.cid === cid)) cid = `c-${type}-${++n}`;
  return cid;
}

// A new array of cards, never touching the input. Cards of a type this build does not know stay at the end.
export function arrange(cards, spec, now = Date.now()) {
  const list = (cards || []).map((c) => ({ ...c, config: { ...(c.config || {}) } }));
  const used = new Set();
  const out = [];
  for (const type of spec.order) {
    let group = list.filter((c) => c.type === type);
    if (!group.length) {
      const c = { cid: freshCid(list, type), pieceId: null, type, collapsed: false, size: "compact", span: 1, config: {} };
      list.push(c);
      group = [c];
    }
    for (const c of group) {
      delete c.removed;
      delete c.hidden;
      if (type in spec.collapsed) c.collapsed = spec.collapsed[type];
      if (spec.size[type]) c.size = spec.size[type];
      if (spec.config[type]) c.config = { ...c.config, ...spec.config[type] };
      used.add(c);
      out.push(c);
    }
  }
  const rest = list.filter((c) => !used.has(c));
  for (const c of rest) if (CARD_TYPES.includes(c.type) && !c.removed) c.removed = now;
  return [...out, ...rest];
}

const shown = (c) => c && !c.removed && !c.hidden;

// Types in display order, once each (several weather cards count as one entry).
function shownTypes(cards) {
  const seen = [];
  for (const c of cards) if (shown(c) && !seen.includes(c.type)) seen.push(c.type);
  return seen;
}

// What the quiz would change, by card type: add, remove, fold, open, size; and whether the order changes.
export function diff(before, after) {
  const changes = [];
  const types = [...new Set([...shownTypes(after), ...shownTypes(before)])];
  for (const type of types) {
    const b = before.filter((c) => c.type === type && shown(c));
    const a = after.filter((c) => c.type === type && shown(c));
    if (!b.length && a.length) changes.push({ type, kind: "add" });
    else if (b.length && !a.length) changes.push({ type, kind: "remove" });
    else if (b.length && a.length) {
      if (b[0].collapsed !== a[0].collapsed) changes.push({ type, kind: a[0].collapsed ? "fold" : "open" });
      if (b[0].size !== a[0].size) changes.push({ type, kind: "size" });
    }
  }
  const keep = (t, other) => shownTypes(other).includes(t);
  const orderChanged = shownTypes(before).filter((t) => keep(t, after)).join() !== shownTypes(after).filter((t) => keep(t, before)).join();
  return { changes, orderChanged };
}

// A short fingerprint of what Home shows. Saved after the quiz; if it differs later, the owner customised Home.
export function signature(cards) {
  return (cards || []).filter(shown).map((c) => `${c.cid}:${c.collapsed ? 1 : 0}:${c.size || ""}`).join("|");
}

// ---- First run (ZP-UI6). Pure, additive. ----
// "Add all": for each picked type, make sure Today has a card of it. A type that has a visible card is left
// exactly as it is (the same object, no field touched). A type whose cards are all in the 30-day bin comes
// back with its data. A type with no card at all gets a new one at the end. Nothing is removed, reordered,
// folded or replaced, so running it twice gives the same cards as running it once.
export function addAll(cards, picked) {
  const list = Array.isArray(cards) ? cards.slice() : [];
  const added = [];
  const restored = [];
  for (const id of FIRST_RUN_TILES.map((t) => t.id)) {
    if (!picked.includes(id)) continue;
    const mine = list.map((c, i) => [c, i]).filter(([c]) => c && c.type === id);
    if (mine.some(([c]) => !c.removed && !c.hidden)) continue;
    if (mine.length) {
      const [c, i] = mine[0];
      const back = { ...c };
      delete back.removed;
      delete back.hidden;
      list[i] = back;
      restored.push(id);
    } else {
      const tile = FIRST_RUN_TILES.find((t) => t.id === id);
      list.push({ cid: freshCid(list, id), pieceId: null, type: id, collapsed: tile.card.collapsed, size: tile.card.size, span: 1, config: {} });
      added.push(id);
    }
  }
  return { cards: list, added, restored };
}

// Typed tickers: split on commas, spaces and semicolons; letters, digits, dot and dash only. At most `max`.
export function parseTickers(text, max = 5) {
  const symbols = [];
  const bad = [];
  for (const raw of String(text || "").split(/[\s,;]+/).filter(Boolean)) {
    const s = cleanSymbol(raw);
    if (!s) bad.push(raw.slice(0, 12));
    else if (!symbols.includes(s)) symbols.push(s);
  }
  return { symbols: symbols.slice(0, max), bad, over: symbols.length > max };
}

// A calendar link must be https and on an allowed host (the host list is given, so this file stays pure).
// The answer names the problem by code and never repeats any part of the link.
export function checkCalendarLink(value, allowedHosts) {
  const text = String(value || "").trim();
  if (!text) return { error: "empty" };
  // A plain pattern, not the URL class, so the same code runs under the jsc test. It accepts only
  // https://host[:port][/path], so a user-info part (name@host) is refused.
  const m = /^https:\/\/([A-Za-z0-9.-]+)(?::[0-9]{1,5})?(?:[/?#]|$)/.exec(text);
  if (!m) return { error: "https" };
  const host = m[1].toLowerCase();
  if (!allowedHosts.includes(host)) return { error: "host" };
  return { host, link: text };
}

// A fresh install only (MP-4): after unticking a tile, Today shows the picked cards and no other. The rest are switched off
// (`hidden`, the same field Settings uses), never removed, so their data stays and one tick brings each back.
// "Add all", nothing picked, or a type this build does not know: left as it is.
export function onlyPicked(cards, picked) {
  if (!picked.length || FIRST_RUN_TILES.every((t) => picked.includes(t.id))) return cards;
  return cards.map((c) => (c && CARD_TYPES.includes(c.type) && !picked.includes(c.type) && !c.removed && !c.hidden ? { ...c, hidden: true } : c));
}
