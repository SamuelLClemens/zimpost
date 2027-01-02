// Swipe on a list row (MP-13 B): toward the line's end is Done, the other way is Delete. The "..." menu stays, so
// nothing needs a swipe. A short swipe, a mostly vertical move, a mouse, and a touch that starts at the screen edge
// (the iPhone back gesture) do nothing. Card drag starts on a card title only, never on a row. Also here: the two
// helpers both lists use around a swipe (take back exactly what an action wrote; is the card's piece unsaved).
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import { t } from "./i18n.js";

const EDGE = 24;
const SLOP = 10;

// What a finished swipe of `dx` pixels on a row of `width` means: "done", "del" or "" (too short).
export function decide(dx, width, rtl = false) {
  if (Math.abs(dx) < Math.max(80, width * 0.35)) return "";
  return (dx > 0) !== rtl ? "done" : "del";
}

// The log without the operations in `made` (an Undo leaves no trace, so a mistaken tick is no purchase).
export function takeBack(log, made) {
  const gone = new Set(made.map((o) => JSON.stringify(o)));
  return { ...log, ops: log.ops.filter((o) => !gone.has(JSON.stringify(o))) };
}

// True while the newest change of this card's piece is in memory only (the write to the phone failed).
export function unsaved(host) {
  const el = host.closest(".wcard");
  const card = el && layout.cards().find((c) => c && c.cid === el.dataset.cid);
  return !!card && pieces.isUnsaved(card.pieceId || `p-${card.cid}`);
}

// Calls act("done" | "del", id) after a full swipe on a row inside `root`.
export function swipe(root, act) {
  let s = null;
  let quietUntil = 0; // the click that ends a swipe must not tick the row

  const reset = () => {
    if (!s) return;
    s.row.classList.remove("is-sw");
    s.row.style.removeProperty("--sw");
    if (s.hint) s.hint.remove();
    s = null;
  };

  root.addEventListener("pointerdown", (e) => {
    reset();
    quietUntil = 0;
    if (e.pointerType === "mouse" || !e.isPrimary || e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
    const main = e.target.closest(".lr-main");
    if (main) s = { row: main.closest(".lr"), id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
  });
  const rtl = () => getComputedStyle(root).direction === "rtl";
  root.addEventListener("pointermove", (e) => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(dy) > SLOP && Math.abs(dy) >= Math.abs(dx)) { s = null; return; }
      if (Math.abs(dx) <= SLOP || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      s.on = true;
      s.row.classList.add("is-sw");
      s.hint = document.createElement("span");
      s.hint.className = "lr-hint";
      s.hint.setAttribute("aria-hidden", "true");
      s.row.append(s.hint);
      try { s.row.setPointerCapture(s.id); } catch (err) { /* capture is optional */ }
    }
    s.row.style.setProperty("--sw", `${dx}px`);
    const what = decide(dx, s.row.offsetWidth, rtl());
    s.hint.textContent = what === "del" ? t("list.delete") : what ? t(s.row.classList.contains("is-done") ? "list.notDone" : "list.done") : "";
    s.hint.classList.toggle("is-del", what === "del");
  });
  root.addEventListener("pointerup", (e) => {
    if (!s || e.pointerId !== s.id) return;
    const { on, row } = s;
    const what = on ? decide(e.clientX - s.x, row.offsetWidth, rtl()) : "";
    reset();
    if (on) quietUntil = Date.now() + 400;
    if (what) act(what, row.dataset.id);
  });
  root.addEventListener("pointercancel", reset);
  root.addEventListener("click", (e) => {
    if (Date.now() < quietUntil) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
