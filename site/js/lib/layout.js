// The card layout (layout.v1, PLAN 6.3): personal, per device, array order is display order.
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
