// Today's loading shapes (MP-1c). Each tile waits at the height it had last time on this phone, and the parts that
// had nothing to show stay away, so nothing jumps when the cards arrive. Device only: heights, two yes/no facts
// and card ids. No words, never the layout.
import * as store from "./store.js";

const KEY = "device.today-shape";

export function read() {
  const s = store.get(KEY);
  return s && s.w === window.innerWidth && s.h ? s : null;
}

export function mount(stack, alive) {
  const was = read();
  const tiles = () => [...stack.querySelectorAll(".wcard")];
  if (was) {
    for (const el of tiles()) {
      if ((was.empty || []).includes(el.dataset.cid)) el.dataset.empty = "1";   // the card's own report overrules this
      else if (was.h[el.dataset.cid]) el.style.minHeight = `${was.h[el.dataset.cid]}px`;
    }
  }
  let timer = 0;
  const waiting = (el) => el.dataset.boot === "1" || el.dataset.face === "wait" || !el.querySelector(".wcard-sum").textContent;
  const save = () => {
    if (!alive() || !stack.isConnected) return;
    const h = {};
    for (const el of tiles()) if (el.offsetHeight && el.dataset.collapsed === "1" && !waiting(el)) h[el.dataset.cid] = el.offsetHeight;
    const screen = stack.closest("[data-screen]");
    const shown = (sel) => !screen.querySelector(sel)?.closest("section").hidden;
    store.set(KEY, { w: window.innerWidth, h: { ...(read() || {}).h, ...h }, nx: shown(".nx"), later: shown(".later"), eve: shown(".eve"),
      empty: tiles().filter((el) => el.dataset.empty === "1").map((el) => el.dataset.cid) });
  };
  stack.addEventListener("zp-tile", (event) => {
    const el = event.target.closest(".wcard");
    // Content is here (or the person opened the card): the tile takes its own height again.
    if (el && !waiting(el)) el.style.minHeight = "";
    clearTimeout(timer);
    timer = setTimeout(save, 1200);
  });
}
