// "Not set up yet" on Today (ZP-TILES-INFO): a card that has nothing in it yet (its summary was sent with the
// `empty` flag, cards.js) steps out of the tile grid and into one quiet row under the tiles. The row lists those
// cards by name; a tap on a name puts the card back, open, so it can be filled in. Nothing is removed or written:
// the card stays in the layout and on its other pages, and a tile with data is never folded away.
import { esc } from "./dom.js";
import { t } from "./i18n.js";

export function mount(stack, alive) {
  const row = document.createElement("details");
  row.className = "notset";
  row.hidden = true;
  stack.after(row);
  const shown = new Set();
  let last = null;
  const name = (el) => (el.querySelector(".wcard-title") || {}).textContent || el.dataset.type;
  const sync = () => {
    if (!alive() || !stack.isConnected) { stack.removeEventListener("zp-tile", sync); return; }
    const tiles = [...stack.querySelectorAll(".wcard")];
    const idle = tiles.filter((el) => el.dataset.empty === "1" && el.dataset.collapsed === "1" && !shown.has(el.dataset.cid));   // a card the person has open stays
    for (const el of tiles) el.hidden = idle.includes(el);
    row.hidden = !idle.length;
    // Redraw only when the names or their lines changed: a running timer reports every second, and a redraw would
    // drop keyboard focus or a tap.
    const sig = idle.map((el) => `${el.dataset.cid}|${(el.querySelector(".wcard-sum") || {}).textContent || ""}`).join("\n");
    if (sig === last) return;
    last = sig;
    const keep = row.open;
    const focused = document.activeElement && row.contains(document.activeElement) ? document.activeElement.dataset.cid : null;
    row.innerHTML = `<summary><span class="notset-n">${esc(t("today.notSet"))}</span><span class="notset-cnt">${idle.length}</span><span class="notset-names">${esc(idle.map(name).join(", "))}</span></summary>
      <ul class="notset-list">${idle.map((el) => `<li><button class="btn-quiet" type="button" data-cid="${esc(el.dataset.cid)}">${esc(name(el))}<span class="notset-why">${esc((el.querySelector(".wcard-sum") || {}).textContent || "")}</span></button></li>`).join("")}</ul>`;
    row.open = keep && idle.length > 0;
    const again = focused && row.querySelector(`button[data-cid="${CSS.escape(focused)}"]`);
    if (again) again.focus({ preventScroll: true });
  };
  row.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-cid]");
    if (!btn) return;
    const el = stack.querySelector(`.wcard[data-cid="${CSS.escape(btn.dataset.cid)}"]`);
    if (!el) return;
    shown.add(btn.dataset.cid);
    sync();
    if (el.dataset.collapsed === "1") el.querySelector(".wcard-head").click();
    el.scrollIntoView({ block: "nearest" });
    const fold = el.querySelector(".wcard-fold");
    if (fold) fold.focus({ preventScroll: true });
  });
  stack.addEventListener("zp-tile", sync);
}
