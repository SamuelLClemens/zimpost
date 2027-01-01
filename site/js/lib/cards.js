// The card shell (PLAN 6.2), owned by the core: header, minimize, the error body and "Update needed".
// Each card mounts on its own, so one card that fails never stops the others.
import * as layout from "./layout.js";
import * as registry from "./registry.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";
import { icon } from "./icons.js";
import { api } from "./api.js";
import * as calendar from "./calendar-sources.js";
import * as places from "./places.js";
import * as units from "./units.js";
import { tapUnits } from "./wx-units-tap.js";
import { tapFormats } from "./fmt-tap.js";
import { makeBar } from "./fold-groups.js";
import { inOrder } from "./steady.js";

const GROUPS = ["today", "money", "world", "home", "me"];
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

// One unit switch for the whole stack: a tap on any printed unit changes that family in every
// card ("zim:units"), and the focus goes back to the same switch so a keyboard user stays put.
// One controller per page host, so a kept page (unsaved text) and a new one never cancel each other.
const unitsAborts = new WeakMap();
function wireUnitTaps(root) {
  if (unitsAborts.has(root)) unitsAborts.get(root).abort();
  const unitsAbort = new AbortController();
  unitsAborts.set(root, unitsAbort);
  const wrapNow = tapUnits(root, units.get, (fam, span) => {
    const i = [...root.querySelectorAll(".u-tap")].indexOf(span);
    units.toggle(fam);
    window.dispatchEvent(new CustomEvent("zim:units"));
    wrapNow();
    const again = root.querySelectorAll(".u-tap")[i];
    if (again) again.focus({ preventScroll: true });
  }, unitsAbort.signal);
  tapFormats(root, unitsAbort.signal);
}

// `only` (optional) is a predicate on a layout card: the Calendar, Lists and More pages show a part of the stack.
// opts.rank (optional) gives a card a sort number; it is used only while the person has not moved a card.
// opts.barLast puts Fold all / Open all after the stack instead of before it.
// opts.tiles (Today, ZP-TODAY-B) draws every card as a tile in two columns; a tap opens the card at full width and
// another closes it. That open state is only this view: it is never written to the layout, so the other pages
// keep their own folded or open cards. The Fold all bar is not drawn.
export function renderStack(root, only, opts = {}) {
  root.innerHTML = '<div class="stack"></div>';
  wireUnitTaps(root);
  const stack = root.firstChild;
  if (opts.tiles) stack.dataset.tiles = "1";
  if (opts.single) stack.dataset.single = "1";   // a card page (ZP-RD1): one card, always open, no fold bar, no drag
  const foldAll = (collapsed) => stack.querySelectorAll(".wcard").forEach((el) => {
    layout.update(el.dataset.cid, { collapsed });
    fold(el, collapsed);
  });
  if (!opts.tiles && !opts.single) {
    const bar = makeBar(() => foldAll(true), () => foldAll(false));
    if (opts.barLast) root.appendChild(bar); else root.prepend(bar);
  }
  const all = layout.cards();
  const moved = (store.get("layout") || {}).ordered === true;
  const list = opts.rank && !moved ? all.map((c, i) => [c, i]).sort((a, b) => opts.rank(a[0]) - opts.rank(b[0]) || a[1] - b[1]).map((p) => p[0]) : all;
  const drawing = [];
  for (const card of list) {
    if (card.hidden || card.removed) continue;
    if (only && !only(card)) continue;
    const el = shell(card, opts.tiles === true, opts.single === true);
    stack.appendChild(el);
    let begun;
    const started = new Promise((ok) => { begun = ok; });
    drawing.push({ el, started, drawn: mount(el, card.cid, begun) });
  }
  if (!opts.tiles) inOrder(drawing);   // a tile keeps its height, so Today needs no order
  if (!opts.single) stack.addEventListener("pointerdown", press);
}

// Long-press reorder (drag.js) is not needed to draw a stack: it comes with the first press on one, or when Today
// is idle (ENG-1, boot budget). Each press that came before it is handed on, unless its finger has already left.
const sortable = new WeakMap();
function press(e) {
  const stack = e.currentTarget;
  let up = false;
  const end = () => { up = true; };
  for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, end, { once: true, capture: true });
  import("./drag.js").then((m) => {
    if (!sortable.has(stack)) { stack.removeEventListener("pointerdown", press); sortable.set(stack, m.enableDrag(stack)); }
    if (!up) sortable.get(stack)(e);
  }, () => {});
}

function shell(card, tile, single) {
  const el = document.createElement("section");
  el.className = "wcard";
  el.dataset.type = card.type;
  el.dataset.boot = "1";
  el.dataset.cid = card.cid;
  el.dataset.group = "me";
  el.dataset.span = Number(card.span) === 2 ? "2" : "1";
  const bodyId = `body-${card.cid}`;
  el.innerHTML = `
    <header class="wcard-head">
      <span class="wcard-icon" aria-hidden="true"></span>
      <div class="wcard-titles"><${tile ? "h3" : "h2"} class="wcard-title">${esc(card.type)}</${tile ? "h3" : "h2"}><p class="wcard-sum"></p></div>
      <button class="wcard-fold" type="button" aria-controls="${esc(bodyId)}">${CHEVRON}</button>
    </header>
    <div class="wcard-body" id="${esc(bodyId)}"></div>`;
  const toggle = () => {
    if (single) return;
    if (tile) { fold(el, el.dataset.collapsed !== "1"); return; }
    const now = layout.cards().find((c) => c.cid === card.cid);
    const collapsed = !(now && now.collapsed);
    layout.update(card.cid, { collapsed });
    fold(el, collapsed);
  };
  // The whole title line folds and opens the card, not only the chevron. Links, fields and other buttons
  // inside the line keep their own action, and the tap that ends a long-press drag is ignored.
  el.querySelector(".wcard-head").addEventListener("click", (event) => {
    if (event.target.closest("a, input, select, textarea, [role=button], .u-tap, .f-tap, button:not(.wcard-fold)")) return;
    if (el.dataset.justDragged === "1") return;
    toggle();
  });
  fold(el, tile ? true : single ? false : Boolean(card.collapsed));
  if (tile) el.querySelector(".wcard-titles").insertAdjacentHTML("beforeend", `<a class="wcard-open" href="#/c/${esc(card.cid)}" >${esc(t("shell.openPageShort"))}</a>`);
  return el;
}

function fold(el, collapsed) {
  const title = el.querySelector(".wcard-title").textContent;
  const btn = el.querySelector(".wcard-fold");
  el.dataset.collapsed = collapsed ? "1" : "0";
  el.querySelector(".wcard-body").hidden = collapsed;
  btn.setAttribute("aria-expanded", String(!collapsed));
  btn.setAttribute("aria-label", t(collapsed ? "home.expand" : "home.minimize", { title }));
  el.dispatchEvent(new CustomEvent("zp-tile", { bubbles: true }));
}

function head(el, title, iconKind, group) {
  delete el.dataset.boot;
  el.querySelector(".wcard-title").textContent = title;
  const open = el.querySelector(".wcard-open");
  if (open) open.setAttribute("aria-label", t("shell.openPage", { title }));
  el.querySelector(".wcard-icon").innerHTML = iconKind ? icon(iconKind) : "";
  el.dataset.group = GROUPS.includes(group) ? group : "me";
  fold(el, el.dataset.collapsed === "1");
}

// `ready` marks a line that is a real reading (not "Loading..." or a hint), so the Today summary may quote it.
// `empty` marks a card with nothing in it yet (no data, not set up); Today folds those into one "Not set up yet" row.
// `face` gives a Today tile the shape of its content (MP-1c): {as, parts: [[tag, words]], marks: [0|1]}.
function summary(el, text, ready, empty, face, dress) {
  const sum = el.querySelector(".wcard-sum");
  const f = el.closest("[data-tiles]") ? face : null;
  sum.textContent = f ? "" : text || "";
  if (f) {
    el.dataset.face = f.as;
    for (const [tag, words] of f.parts) {
      const node = document.createElement(tag);
      node.textContent = words;
      sum.append(node, " ");
    }
    if (f.marks) {
      const row = document.createElement("i");
      row.setAttribute("aria-hidden", "true");
      for (const mark of f.marks) {
        const [n, day] = [].concat(mark);
        const bar = row.appendChild(document.createElement("i"));
        bar.className = n ? `on n${Math.min(n, 3)}` : "";
        if (day) bar.dataset.d = day;
      }
      sum.append(row);
    }
  } else delete el.dataset.face;
  if (dress && !f) dress(sum); // a widget may add small pictures to its own plain line
  if (ready && text) sum.dataset.ready = "1"; else delete sum.dataset.ready;
  if (empty) el.dataset.empty = "1"; else delete el.dataset.empty;
  el.dispatchEvent(new CustomEvent("zp-tile", { bubbles: true }));
}

// What a widget may use. Nothing else of the app reaches it.
function context(el, card, manifest, piece) {
  const body = el.querySelector(".wcard-body");
  return {
    config: { place: store.get("place"), units: store.get("units", "c"), ...(manifest.defaults || {}).config, ...card.config },
    size: card.size,
    piece: { read: piece.read, write: piece.write, update: piece.update, onChange: piece.onChange },
    api,
    // The calendar capability, only for widgets that ask for it (manifest.needs).
    calendar: (manifest.needs || []).includes("calendar-sources") ? calendar.handle : null,
    // Add items to the Shopping list card, only for widgets that ask for it (manifest.needs).
    shopping: (manifest.needs || []).includes("shopping") ? { add: (texts) => import("./shopping-add.js").then((m) => m.add(texts), () => ({ ok: false, reason: "save" })) } : null,
    // The names of the owner's places, only for widgets that ask for it (manifest.needs). Read-only: ids and
    // names, nothing else of a place (no coordinates), as a fresh frozen list each time.
    places: (manifest.needs || []).includes("places")
      ? () => Object.freeze(places.towns().map((p) => Object.freeze({ id: String(p.id), name: String(p.name || "") })).filter((p) => p.name))
      : () => Object.freeze([]),
    // Device-only state of this card (never part of a piece): reminder fired map, form draft.
    device: {
      get: (key, fallback = null) => { const d = store.get(`device.${card.cid}`); return d && key in d ? d[key] : fallback; },
      set: (key, value) => {
        const d = { ...(store.get(`device.${card.cid}`) || {}) };
        if (value === null || value === undefined) delete d[key]; else d[key] = value;
        store.set(`device.${card.cid}`, d);
      },
    },
    // Per-device card settings (view, which sources show). Saved in the layout, never in a piece.
    setConfig: (patch) => {
      const now = layout.cards().find((c) => c.cid === card.cid);
      layout.update(card.cid, { config: { ...((now && now.config) || {}), ...patch } });
    },
    t: (text) => text,   // widgets keep their own wording until ZP-I18N2
    summary: (text, ready, empty, face, dress) => summary(el, text, ready === true, empty === true, face, dress),
    // The card's own title, such as a weather place's name. Empty text goes back to the widget's title.
    title: (text) => head(el, text || manifest.title, manifest.icon, manifest.group),
    // Weather units per family. A toggle tells every card at once ("zim:units"), so they all agree;
    // each card repaints itself and keeps its open view, pinned hour and open days.
    units: {
      get: units.get,
      toggle: (fam) => {
        units.toggle(fam);
        window.dispatchEvent(new CustomEvent("zim:units"));
      },
    },
    onResize: (fn) => {
      if ("ResizeObserver" in window) new ResizeObserver(() => fn(body.clientWidth)).observe(body);
    },
  };
}

// A weather card shows its own place; the place travels in config like before.
function resolved(card) {
  if (card.type !== "weather") return card;
  return { ...card, config: { ...(card.config || {}), place: places.forCard(card) } };
}

// `begun` (optional) is called when the widget file is here and the card starts to draw itself.
async function mount(el, cid, begun) {
  const stored = layout.cards().find((c) => c.cid === cid);
  const card = stored && resolved(stored);
  const body = el.querySelector(".wcard-body");
  if (!card) return;
  if (!registry.known(card.type)) {
    head(el, t("home.updateNeeded"), "", "me");
    summary(el, t("home.updateNeeded"));
    body.innerHTML = `<p class="wcard-note">${esc(t("home.newerCard"))}</p>`;
    return;
  }
  body.innerHTML = `<p class="wcard-note">${esc(t("home.loading"))}</p>`;
  try {
    const mod = await registry.load(card.type);
    const m = mod.manifest;
    head(el, m.title, m.icon, m.group);
    // The piece id comes from the card id, so two renders at once agree on it.
    const pieceId = card.pieceId || `p-${card.cid}`;
    if (!card.pieceId) layout.update(card.cid, { pieceId });
    const piece = pieces.handle(pieceId, card.type, m.data || "doc");
    piece.ensure().catch(() => {});
    body.innerHTML = "";
    if (begun) begun();
    await mod.render(body, context(el, card, m, piece));
  } catch (err) {
    failed(el, cid);
  }
}

function failed(el, cid) {
  const body = el.querySelector(".wcard-body");
  summary(el, t("home.couldNotLoad"));
  body.innerHTML = `<p class="wcard-note">${esc(t("home.cardCouldNotLoad"))}</p><button class="btn-quiet" type="button">${esc(t("home.retry"))}</button>`;
  body.querySelector("button").addEventListener("click", () => mount(el, cid));
}
