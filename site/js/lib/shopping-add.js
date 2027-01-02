// The "add to the shopping list" capability, for cards that ask for it (manifest.needs: "shopping").
// Owned by the core: a card never sees the shopping piece, it only calls add(texts). The items go
// into the Shopping list card's `log` piece, as one atomic update, with the same rules as typing
// them there: an item already on the list is not added twice, a ticked one comes back unticked.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";

const MAX = 120;
const key = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");

// `made` names what changed, so an add can be undone: a new item, or a ticked one that came back.
function addOp(cur, text, id) {
  const same = log.fold(cur).find((i) => key(i.text) === key(text));
  if (same && same.done) return { log: log.append(cur, { op: "edit", id: same.id, patch: { done: false } }), added: true, made: { id: same.id, revived: true } };
  if (same) return { log: cur, added: false };
  const fresh = id || log.newId();
  return { log: log.append(cur, { op: "add", id: fresh, item: { text } }), added: true, made: { id: fresh, revived: false } };
}

// Several items in one change (the usual shop), with the same rules.
export function addMany(cur, texts) {
  return texts.reduce((next, text) => addOp(next, text).log, cur);
}

// Returns { ok: false, reason: "no-card" } when the owner has no Shopping list card,
// otherwise { ok: true, added, skipped, made }. The add box passes the card's `pid`, the `id` of its one item
// (the same on a retry) and `io`.
export async function add(texts, { pid: asked = "", id = "", io = pieces } = {}) {
  let pid = asked;
  if (!pid) {
    const card = layout.cards().find((c) => c && c.type === "shopping" && !c.removed);
    if (!card) return { ok: false, reason: "no-card" };
    pid = card.pieceId || `p-${card.cid}`;
    if (!card.pieceId) layout.update(card.cid, { pieceId: pid });
  }
  const clean = [...new Set((texts || []).map((t) => String(t).trim().slice(0, MAX)).filter(Boolean))];
  let added = 0;
  let made = [];
  try {
    await io.handle(pid, "shopping", "log").update((cur) => {
      added = 0;
      made = [];
      let next = cur && Array.isArray(cur.ops) ? cur : log.emptyLog();
      for (const t of clean) {
        const r = addOp(next, t, id);
        next = r.log;
        if (r.added) { added += 1; made.push(r.made); }
      }
      return next;
    });
  } catch (err) {
    return { ok: false, reason: "save" };
  }
  io.notify(pid);
  return { ok: true, added, skipped: clean.length - added, made };
}
