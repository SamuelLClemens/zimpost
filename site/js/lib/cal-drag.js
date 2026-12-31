// Drag to move and stretch events on the time grid (slice B2). Own events only. A mouse drags
// after a few pixels; a finger drags after a short hold (so scrolling the grid still works), and
// the small grip at the foot of a block stretches it at once. Moves snap to 15 minutes; dropping
// on another day column in the Week view moves the event to that day. Nothing is saved until the
// pointer is released, and one drop makes exactly one change through onDrop.
import { ROW, toMin, MIN_LEN } from "./cal-week.js";

const SNAP = 15;
const HOLD_MS = 350;
const p2 = (n) => String(n).padStart(2, "0");
export const hhmm = (min) => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`;
const snap = (min) => Math.round(min / SNAP) * SNAP;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Pure: the new { time, end } for a move by dy pixels (mode "move") or a stretch (mode "size").
function applyDelta(mode, startMin, endMin, dy) {
  const d = snap((dy / ROW) * 60);
  if (mode === "size") {
    const end = clamp(snap(endMin + d), startMin + SNAP, 24 * 60);
    return { time: hhmm(startMin), end: end >= 1440 ? "23:59" : hhmm(end) };
  }
  const len = endMin - startMin;
  const start = clamp(snap(startMin + d), 0, 24 * 60 - len);
  const end = start + len;
  return { time: hhmm(start), end: end >= 1440 ? "23:59" : hhmm(end) };
}

// root: the card body; onDrop(id, { date, time, end }) saves. getItem(id) returns { date, time, end } or null.
export function wireDrag(root, getItem, onDrop, signal) {
  let g = null;
  let timer = 0;
  let swallow = false;

  const cancel = () => {
    clearTimeout(timer);
    if (g && g.el) {
      g.el.classList.remove("cw-drag");
      g.el.style.top = g.top0;
      g.el.style.height = g.h0;
    }
    g = null;
  };

  const begin = () => {
    if (!g) return;
    g.live = true;
    g.el.classList.add("cw-drag");
    try { g.el.setPointerCapture(g.id0); } catch (err) { /* the pointer already ended */ }
    if (g.pointerType === "touch" && navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* ignore */ } }
  };

  root.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    const el = e.target.closest ? e.target.closest(".cw-ev[data-act='edit']") : null;
    if (!el || !root.contains(el)) return;
    const it = getItem(el.dataset.id);
    if (!it || !it.time) return;
    const grip = Boolean(e.target.closest(".cw-grip"));
    const start = toMin(it.time);
    let end = it.end ? toMin(it.end) : start + 60;
    if (end <= start) end = start + 60;
    g = {
      el, id: el.dataset.id, mode: grip ? "size" : "move", y0: e.clientY, startMin: start, endMin: end,
      top0: el.style.top, h0: el.style.height, day: it.date, live: false, pointerType: e.pointerType, id0: e.pointerId,
    };
    if (e.pointerType === "mouse" || grip) {
      if (grip) begin();
    } else {
      timer = setTimeout(begin, HOLD_MS);
    }
  }, { signal });

  root.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id0) return;
    const dy = e.clientY - g.y0;
    if (!g.live) {
      if (g.pointerType === "mouse" && Math.abs(dy) > 4) begin();
      else if (g.pointerType !== "mouse" && Math.abs(dy) > 10) cancel(); // a scroll, not a hold
      if (!g || !g.live) return;
    }
    e.preventDefault();
    const out = applyDelta(g.mode, g.startMin, g.endMin, dy);
    g.out = out;
    g.el.style.top = `${(toMin(out.time) / 60) * ROW}px`;
    g.el.style.height = `${(Math.max(toMin(out.end) - toMin(out.time), MIN_LEN) / 60) * ROW}px`;
    if (g.mode === "move") {
      const col = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains("cw-col")) : null;
      if (col && col.dataset.day) g.day = col.dataset.day;
    }
  }, { signal });

  // A held finger must not turn into a scroll.
  root.addEventListener("touchmove", (e) => { if (g && g.live) e.preventDefault(); }, { passive: false, signal });

  const up = (e) => {
    if (!g || e.pointerId !== g.id0) return;
    clearTimeout(timer);
    const done = g;
    if (done.live && done.out) {
      swallow = true;
      setTimeout(() => { swallow = false; }, 400);
      cancel();
      const was = getItem(done.id);
      if (was && (done.out.time !== hhmm(done.startMin) || done.out.end !== hhmm(done.endMin) || done.day !== was.date)) {
        onDrop(done.id, { date: done.day, time: done.out.time, end: done.out.end });
      }
      return;
    }
    cancel();
  };
  root.addEventListener("pointerup", up, { signal });
  root.addEventListener("pointercancel", () => cancel(), { signal });

  // The click that ends a drag must not open the edit form.
  root.addEventListener("click", (e) => {
    if (!swallow) return;
    e.preventDefault();
    e.stopPropagation();
    swallow = false;
  }, { capture: true, signal });
}
