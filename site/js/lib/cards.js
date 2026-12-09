// The card shell (PLAN 6.2), owned by the core: header, minimize, the error body and "Update needed".
// Each card mounts on its own, so one card that fails never stops the others.
import * as layout from "./layout.js";
import * as registry from "./registry.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import { esc } from "./dom.js";
import { icon } from "./icons.js";
import { api } from "./api.js";
import * as calendar from "./calendar-sources.js";
import * as shopping from "./shopping-add.js";
import * as places from "./places.js";
import * as units from "./units.js";
import { tapUnits } from "./wx-units-tap.js";
import { tapFormats } from "./fmt-tap.js";
import { makeBar } from "./fold-groups.js";
import { enableDrag } from "./drag.js";

const GROUPS = ["today", "money", "world", "home", "me"];
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

// One unit switch for the whole stack: a tap on any printed unit changes that family in every
// card ("zim:units"), and the focus goes back to the same switch so a keyboard user stays put.
let unitsAbort = null;
function wireUnitTaps(root) {
  if (unitsAbort) unitsAbort.abort();
  unitsAbort = new AbortController();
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

export function renderStack(root) {
  root.innerHTML = '<div class="stack"></div>';
  wireUnitTaps(root);
  const stack = root.firstChild;
  const foldAll = (collapsed) => stack.querySelectorAll(".wcard").forEach((el) => {
    layout.update(el.dataset.cid, { collapsed });
    fold(el, collapsed);
  });
  root.prepend(makeBar(() => foldAll(true), () => foldAll(false)));
  for (const card of layout.cards()) {
    if (card.hidden || card.removed) continue;
    const el = shell(card);
    stack.appendChild(el);
    mount(el, card.cid);
  }
  enableDrag(stack);
}

function shell(card) {
  const el = document.createElement("section");
  el.className = "wcard";
  el.dataset.cid = card.cid;
  el.dataset.group = "me";
  const bodyId = `body-${card.cid}`;
  el.innerHTML = `
    <header class="wcard-head">
      <span class="wcard-icon" aria-hidden="true"></span>
      <div class="wcard-titles"><h2 class="wcard-title">${esc(card.type)}</h2><p class="wcard-sum"></p></div>
      <button class="wcard-fold" type="button" aria-controls="${esc(bodyId)}">${CHEVRON}</button>
    </header>
    <div class="wcard-body" id="${esc(bodyId)}"></div>`;
  el.querySelector(".wcard-fold").addEventListener("click", () => {
    const now = layout.cards().find((c) => c.cid === card.cid);
    const collapsed = !(now && now.collapsed);
    layout.update(card.cid, { collapsed });
    fold(el, collapsed);
  });
  fold(el, Boolean(card.collapsed));
  return el;
}

function fold(el, collapsed) {
  const title = el.querySelector(".wcard-title").textContent;
  const btn = el.querySelector(".wcard-fold");
  el.dataset.collapsed = collapsed ? "1" : "0";
  el.querySelector(".wcard-body").hidden = collapsed;
  btn.setAttribute("aria-expanded", String(!collapsed));
  btn.setAttribute("aria-label", `${collapsed ? "Expand" : "Minimize"} ${title}`);
}

function head(el, title, iconKind, group) {
  el.querySelector(".wcard-title").textContent = title;
  el.querySelector(".wcard-icon").innerHTML = iconKind ? icon(iconKind) : "";
  el.dataset.group = GROUPS.includes(group) ? group : "me";
  fold(el, el.dataset.collapsed === "1");
}

function summary(el, text) {
  el.querySelector(".wcard-sum").textContent = text || "";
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
    shopping: (manifest.needs || []).includes("shopping") ? { add: shopping.add } : null,
    // The names of the owner's places, only for widgets that ask for it (manifest.needs). Read-only: ids and
    // names, nothing else of a place (no coordinates), as a fresh frozen list each time.
    places: (manifest.needs || []).includes("places")
      ? () => Object.freeze(places.list().map((p) => Object.freeze({ id: String(p.id), name: String(p.name || "") })).filter((p) => p.name))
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
    t: (text) => text,
    summary: (text) => summary(el, text),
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

async function mount(el, cid) {
  const stored = layout.cards().find((c) => c.cid === cid);
  const card = stored && resolved(stored);
  const body = el.querySelector(".wcard-body");
  if (!card) return;
  if (!registry.known(card.type)) {
    head(el, "Update needed", "", "me");
    summary(el, "Update needed");
    body.innerHTML = '<p class="wcard-note">This card comes from a newer version of Zimpost. It is kept and comes back after the next update.</p>';
    return;
  }
  body.innerHTML = '<p class="wcard-note">Loading...</p>';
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
    await mod.render(body, context(el, card, m, piece));
  } catch (err) {
    failed(el, cid);
  }
}

function failed(el, cid) {
  const body = el.querySelector(".wcard-body");
  summary(el, "Could not load");
  body.innerHTML = '<p class="wcard-note">This card could not load.</p><button class="btn-quiet" type="button">Retry</button>';
  body.querySelector("button").addEventListener("click", () => mount(el, cid));
}
