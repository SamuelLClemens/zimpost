// Folding helpers (slice A3): the "Fold all / Open all" bar, and folding for Settings groups.
// A Settings group is a `.card` whose first heading becomes the fold button. The state is kept on
// this device (store key "foldS", additive), so it survives a reload and an update. Nodes are
// moved, never copied, so the forms inside keep their listeners and any text typed in them.
import * as store from "./store.js";
import { t } from "./i18n.js";
import { esc } from "./dom.js";
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

export function makeBar(onFold, onOpen) {
  const bar = document.createElement("div");
  bar.className = "fold-bar";
  bar.innerHTML = `<button type="button" class="btn-quiet" data-all="fold">${esc(t("home.foldAll"))}</button>` +
    `<button type="button" class="btn-quiet" data-all="open">${esc(t("home.openAll"))}</button>`;
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-all]");
    if (!b) return;
    if (b.dataset.all === "fold") onFold();
    else onOpen();
  });
  return bar;
}

function saved() {
  const s = store.get("foldS");
  return s && typeof s === "object" ? s : {};
}

export function foldGroups(root) {
  const groups = [];
  [...root.children].forEach((card, i) => {
    const h = card.matches(".card") ? card.querySelector("h2") : null;
    if (!h || h.parentElement !== card) return;
    const id = card.id || "g" + i;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fold-h";
    btn.setAttribute("aria-expanded", "true");
    const body = document.createElement("div");
    body.className = "fold-body";
    const rest = [];
    for (let n = card.firstChild; n; n = n.nextSibling) if (n !== h) rest.push(n);
    rest.forEach((n) => body.append(n));
    h.replaceWith(btn);
    const chev = document.createElement("span");
    chev.className = "fold-chev";
    chev.innerHTML = CHEVRON;
    btn.append(h, chev);
    card.append(body);
    const set = (collapsed, keep) => {
      body.hidden = collapsed;
      card.dataset.collapsed = collapsed ? "1" : "0";
      btn.setAttribute("aria-expanded", String(!collapsed));
      if (keep) return;
      const s = saved();
      s[id] = collapsed ? 1 : 0;
      store.set("foldS", s);
    };
    btn.addEventListener("click", () => set(!body.hidden));
    set(Boolean(saved()[id]), true);
    groups.push(set);
  });
  if (groups.length) {
    root.prepend(makeBar(() => groups.forEach((s) => s(true)), () => groups.forEach((s) => s(false))));
  }
}
