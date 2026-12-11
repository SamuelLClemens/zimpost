// The card layout (layout.v1, PLAN 6.3): personal, per device, array order is display order.
// `ordered: true` (additive) is set when the person moves a card; until then Today shows the look D order.
// Cards of a type this build does not know are kept untouched, so a rollback never loses them.
import * as store from "./store.js";

export function cards() {
  const layout = store.get("layout");
  return layout && Array.isArray(layout.cards) ? layout.cards : [];
}

// Changes one card in place and saves the whole layout. Unknown fields on any card are kept.
export function update(cid, changes) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards)) return null;
  const card = layout.cards.find((c) => c.cid === cid);
  if (!card) return null;
  Object.assign(card, changes);
  store.set("layout", layout);
  return card;
}

// Moves a card one place up (-1) or down (1) in display order. Returns true when it moved.
export function move(cid, step) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards)) return false;
  const i = layout.cards.findIndex((c) => c.cid === cid);
  const j = i + (step < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= layout.cards.length) return false;
  const [c] = layout.cards.splice(i, 1);
  layout.cards.splice(j, 0, c);
  layout.ordered = true;
  store.set("layout", layout);
  return true;
}

// Remove with 30-day undo (slice 4): the card gets `removed: <ms>` and Home skips it; its data stays.
// After 30 days purge() drops the card from the layout (the piece data is left alone).
export const UNDO_MS = 30 * 24 * 60 * 60 * 1000;

export function remove(cid) {
  return update(cid, { removed: Date.now() });
}

export function restore(cid) {
  const layout = store.get("layout");
  const card = layout && Array.isArray(layout.cards) ? layout.cards.find((c) => c.cid === cid) : null;
  if (!card) return false;
  delete card.removed;
  store.set("layout", layout);
  return true;
}

export function purge(now = Date.now()) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards)) return 0;
  const keep = layout.cards.filter((c) => !(c.removed && now - c.removed > UNDO_MS));
  const gone = layout.cards.length - keep.length;
  if (gone) { layout.cards = keep; store.set("layout", layout); }
  return gone;
}

// Adds a card of a type. A removed card of the same type comes back with its data; otherwise a new card.
export function add(type, defaults = {}) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards)) return null;
  const back = layout.cards.find((c) => c.type === type && c.removed);
  if (back) { delete back.removed; delete back.hidden; store.set("layout", layout); return back; }
  let n = 1;
  let cid = `c-${type}`;
  while (layout.cards.some((c) => c.cid === cid)) cid = `c-${type}-${++n}`;
  const card = { cid, pieceId: null, type, collapsed: false, size: defaults.size || "compact", span: 1, config: { ...(defaults.config || {}) } };
  layout.cards.push(card);
  store.set("layout", layout);
  return card;
}

// Puts a card just before another (beforeCid) or at the end (null). Used by long-press reorder.
export function moveBefore(cid, beforeCid) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards)) return false;
  const i = layout.cards.findIndex((c) => c.cid === cid);
  if (i < 0 || cid === beforeCid) return false;
  const [c] = layout.cards.splice(i, 1);
  const j = beforeCid ? layout.cards.findIndex((x) => x.cid === beforeCid) : -1;
  if (j < 0) layout.cards.push(c); else layout.cards.splice(j, 0, c);
  layout.ordered = true;
  store.set("layout", layout);
  return true;
}

// Replaces the whole card list in one save (the quiz, slice 6). The caller builds the new list from the old
// cards, so every cid, pieceId and unknown field survives; other layout fields are kept.
export function setCards(next) {
  const layout = store.get("layout");
  if (!layout || !Array.isArray(layout.cards) || !Array.isArray(next)) return false;
  layout.cards = next;
  store.set("layout", layout);
  return true;
}
