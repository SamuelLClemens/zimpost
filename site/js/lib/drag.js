// Long-press reorder on Home (slice 4). Press and hold a card title (about half a second, without moving)
// and the card lifts; drag up or down, release to drop. A short press or a scroll is left alone, and the
// up and down arrows in Settings stay as the keyboard way. The new order is saved in the layout.
import * as layout from "./layout.js";

const HOLD_MS = 450;
const SLOP = 10;

// `first` (optional) is the press that brought this file in (cards.js, ENG-1): it is taken up as if heard here.
export function enableDrag(stack, first) {
  let timer = null;
  let st = null;

  const cards = () => [...stack.querySelectorAll(":scope > .wcard")];
  const isGrid = () => getComputedStyle(stack).gridTemplateColumns.split(" ").length > 1;
  const cancelHold = () => { clearTimeout(timer); timer = null; };

  function lift(card, x, y) {
    st = { card, startX: x, startY: y, y, active: true };
    card.classList.add("is-lifted");
    stack.classList.add("is-sorting");
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (err) { /* no haptics */ } }
  }

  function drop() {
    if (!st) return;
    const { card } = st;
    const box = card.getBoundingClientRect();
    const mid = box.top + box.height / 2;
    const midX = box.left + box.width / 2;
    const others = cards().filter((c) => c !== card);
    // One column (phone): compare heights only. Grid (wide screens): reading order, so a card is "after"
    // the drop point when its row is below, or it is in the same row and its middle lies to the right.
    const before = others.find((c) => {
      const r = c.getBoundingClientRect();
      if (!isGrid()) return mid < r.top + r.height / 2;
      return mid < r.top || (mid < r.bottom && midX < r.left + r.width / 2);
    }) || null;
    card.classList.remove("is-lifted");
    card.dataset.justDragged = "1";
    setTimeout(() => { delete card.dataset.justDragged; }, 400);
    card.style.removeProperty("--drag-y");
    card.style.removeProperty("--drag-x");
    stack.classList.remove("is-sorting");
    if (before) stack.insertBefore(card, before); else stack.appendChild(card);
    layout.moveBefore(card.dataset.cid, before ? before.dataset.cid : null);
    st = null;
  }

  const down = (e) => {
    const head = e.target.closest(".wcard-head");
    if (!head || e.target.closest("button, a, input, select, textarea") || (e.pointerType === "mouse" && e.button !== 0)) return;
    const card = head.closest(".wcard");
    const x0 = e.clientX; const y0 = e.clientY; const id = e.pointerId;
    cancelHold();
    timer = setTimeout(() => {
      timer = null;
      try { head.setPointerCapture(id); } catch (err) { /* capture is optional */ }
      lift(card, x0, y0);
    }, HOLD_MS);
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      if (!st) { if (Math.abs(ev.clientX - x0) > SLOP || Math.abs(ev.clientY - y0) > SLOP) { cancelHold(); cleanup(); } return; }
      st.y = ev.clientY;
      card.style.setProperty("--drag-y", `${st.y - st.startY}px`);
      if (isGrid()) card.style.setProperty("--drag-x", `${ev.clientX - st.startX}px`);
    };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      cancelHold(); drop(); cleanup();
    };
    const cleanup = () => {
      head.removeEventListener("pointermove", move);
      head.removeEventListener("pointerup", up);
      head.removeEventListener("pointercancel", up);
      document.removeEventListener("pointermove", move);
    };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    document.addEventListener("pointermove", move);
  };
  stack.addEventListener("pointerdown", down);
  if (first) down(first);

  // Once the card is lifted the page must not scroll under the finger.
  stack.addEventListener("touchmove", (e) => { if (st) e.preventDefault(); }, { passive: false });
  stack.addEventListener("contextmenu", (e) => { if (st || timer) e.preventDefault(); });
}
