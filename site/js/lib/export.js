// Layout export and import (slice 4). The file holds the card layout only: types, order, folded state,
// size and card settings. It holds no piece data, no places, no keys. Import validates every field, keeps
// card types this build does not know, and asks before replacing anything (the caller confirms).
export const FORMAT = "zimpost-layout";
const CID = /^c-[a-z0-9-]{1,40}$/;
const TYPE = /^[a-z0-9-]{1,30}$/;

export function build(cards) {
  const list = cards.filter((c) => c && !c.removed).map((c) => {
    const out = { cid: c.cid, type: c.type, collapsed: Boolean(c.collapsed), size: c.size || "compact", span: Number(c.span) || 1, config: c.config && typeof c.config === "object" ? c.config : {} };
    if (c.hidden) out.hidden = true;
    return out;
  });
  return JSON.stringify({ format: FORMAT, version: 1, cards: list }, null, 2);
}

// Returns { ok: true, cards } or { ok: false, why }.
export function parse(text) {
  let data;
  try { data = JSON.parse(text); } catch (err) { return { ok: false, why: "That file is not a Zimpost layout." }; }
  if (!data || data.format !== FORMAT || !Array.isArray(data.cards)) return { ok: false, why: "That file is not a Zimpost layout." };
  if (data.cards.length === 0 || data.cards.length > 60) return { ok: false, why: "The layout has no cards or too many." };
  const seen = new Set();
  const cards = [];
  for (const c of data.cards) {
    if (!c || typeof c.cid !== "string" || !CID.test(c.cid) || typeof c.type !== "string" || !TYPE.test(c.type) || seen.has(c.cid)) {
      return { ok: false, why: "The layout file has a card that cannot be read. Nothing was changed." };
    }
    seen.add(c.cid);
    const card = { cid: c.cid, pieceId: null, type: c.type, collapsed: Boolean(c.collapsed), size: c.size === "full" ? "full" : "compact", span: Number(c.span) === 2 ? 2 : 1, config: c.config && typeof c.config === "object" && !Array.isArray(c.config) ? c.config : {} };
    if (c.hidden) card.hidden = true;
    cards.push(card);
  }
  return { ok: true, cards };
}
