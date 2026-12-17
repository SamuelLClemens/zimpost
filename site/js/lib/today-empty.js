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
  const name = (el) => (el.querySelector(".wcard-title") || {}).textContent || el.dataset.type;
  const sync = () => {
    if (!alive() || !stack.isConnected) { stack.removeEventListener("zp-tile", sync); return; }
    const tiles = [...stack.querySelectorAll(".wcard")];
    const idle = tiles.filter((el) => el.dataset.empty === "1" && el.dataset.collapsed === "1" && !shown.has(el.dataset.cid));   // a card the person has open stays
    for (const el of tiles) el.hidden = idle.includes(el);
    const keep = row.open;
    row.hidden = !idle.length;
    row.innerHTML = `<summary><span class="notset-n">${esc(t("today.notSet"))}</span><span class="notset-cnt">${idle.length}</span></summary>
      <ul class="notset-list">${idle.map((el) => `<li><button class="btn-quiet" type="button" data-cid="${esc(el.dataset.cid)}">${esc(name(el))}<span class="notset-why">${esc((el.querySelector(".wcard-sum") || {}).textContent || "")}</span></button></li>`).join("")}</ul>`;
    row.open = keep && idle.length > 0;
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
  });
  stack.addEventListener("zp-tile", sync);
}
