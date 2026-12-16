// The "add to the shopping list" capability, for cards that ask for it (manifest.needs: "shopping").
// Owned by the core: a card never sees the shopping piece, it only calls add(texts). The items go
// into the Shopping list card's `log` piece, as one atomic update, with the same rules as typing
// them there: an item already on the list is not added twice, a ticked one comes back unticked.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";

const MAX = 120;
const key = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");

function addOp(cur, text) {
  const same = log.fold(cur).find((i) => key(i.text) === key(text));
  if (same && same.done) return { log: log.append(cur, { op: "edit", id: same.id, patch: { done: false } }), added: true };
  if (same) return { log: cur, added: false };
  return { log: log.append(cur, { op: "add", id: log.newId(), item: { text } }), added: true };
}

// Returns { ok: false, reason: "no-card" } when the owner has no Shopping list card,
// otherwise { ok: true, added, skipped }.
export async function add(texts) {
  const card = layout.cards().find((c) => c && c.type === "shopping" && !c.removed);
  if (!card) return { ok: false, reason: "no-card" };
  const pid = card.pieceId || `p-${card.cid}`;
  if (!card.pieceId) layout.update(card.cid, { pieceId: pid });
  const clean = [...new Set((texts || []).map((t) => String(t).trim().slice(0, MAX)).filter(Boolean))];
  let added = 0;
  try {
    await pieces.handle(pid, "shopping", "log").update((cur) => {
      added = 0;
      let next = cur && Array.isArray(cur.ops) ? cur : log.emptyLog();
      for (const t of clean) {
        const r = addOp(next, t);
        next = r.log;
        if (r.added) added += 1;
      }
      return next;
    });
  } catch (err) {
    return { ok: false, reason: "save" };
  }
  pieces.notify(pid);
  return { ok: true, added, skipped: clean.length - added };
}
