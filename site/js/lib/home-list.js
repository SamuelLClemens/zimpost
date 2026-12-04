// "What shows on Home" (slice A4): every card in the layout with a show switch and up and down
// arrows. Hiding keeps the card and its data (`hidden: true` on the layout card, additive); only
// Home skips it. Unknown card types are listed as "Update needed" and can still be moved.
import * as layout from "./layout.js";
import * as places from "./places.js";
import { esc } from "./dom.js";

const TITLES = {
  glance: "At a glance", weather: "Weather", calendar: "Calendar", notes: "Notes",
  shopping: "Shopping list", todo: "To-do", budget: "Budget", mycal: "My days", news: "News",
};

function titleOf(card) {
  if (card.type === "weather") {
    const p = places.forCard(card);
    return p && p.name ? "Weather: " + p.name : "Weather";
  }
  return TITLES[card.type] || "Update needed (" + card.type + ")";
}

function rows() {
  const all = layout.cards();
  return all.map((c, i) => {
    const t = esc(titleOf(c));
    const on = !c.hidden;
    return '<li class="wl-row" data-cid="' + esc(c.cid) + '">' +
      '<label class="wl-show"><input type="checkbox" data-show' + (on ? " checked" : "") + ' aria-label="Show ' + t + ' on Home"> <span>' + t + "</span></label>" +
      '<span class="wl-acts">' +
      '<button type="button" class="btn-quiet pl-btn" data-step="-1"' + (i === 0 ? " disabled" : "") + ' aria-label="Move ' + t + ' up">↑</button>' +
      '<button type="button" class="btn-quiet pl-btn" data-step="1"' + (i === all.length - 1 ? " disabled" : "") + ' aria-label="Move ' + t + ' down">↓</button>' +
      "</span></li>";
  }).join("");
}

export function homeListHtml() {
  return '<section class="card" id="whatshows"><h2 class="pl-h">What shows on Home</h2>' +
    '<p class="hint">Switch a card off to hide it from Home. Nothing is deleted. Use the arrows to change the order.</p>' +
    '<ul class="wl-list" id="wl-rows">' + rows() + '</ul><p class="hint" id="wl-status" role="status"></p></section>';
}

export function bindHomeList(root) {
  const list = root.querySelector("#wl-rows");
  const status = root.querySelector("#wl-status");
  if (!list) return;
  list.addEventListener("change", (e) => {
    const row = e.target.closest("[data-cid]");
    if (!row || !e.target.matches("[data-show]")) return;
    layout.update(row.dataset.cid, { hidden: !e.target.checked });
    status.textContent = e.target.checked ? "Shown on Home." : "Hidden from Home.";
  });
  list.addEventListener("click", (e) => {
    const b = e.target.closest("[data-step]");
    const row = e.target.closest("[data-cid]");
    if (!b || !row) return;
    const cid = row.dataset.cid;
    if (!layout.move(cid, Number(b.dataset.step))) return;
    list.innerHTML = rows();
    status.textContent = "Moved.";
    const again = list.querySelector('[data-cid="' + cid + '"] [data-step="' + b.dataset.step + '"]:not([disabled])') ||
      list.querySelector('[data-cid="' + cid + '"] [data-step]:not([disabled])');
    if (again) again.focus({ preventScroll: true });
  });
}
