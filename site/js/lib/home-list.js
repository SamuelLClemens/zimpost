// "What shows on Home" (slice A4): every card in the layout with a show switch and up and down
// arrows. Hiding keeps the card and its data (`hidden: true` on the layout card, additive); only
// Home skips it. Unknown card types are listed as "Update needed" and can still be moved.
import * as layout from "./layout.js";
import * as places from "./places.js";
import * as registry from "./registry.js";
import * as exporter from "./export.js";
import * as store from "./store.js";
import { sheetHtml, readSheet } from "./sheet.js";
import { saveText, stamp } from "./download.js";
import { esc } from "./dom.js";

const TITLES = {
  glance: "At a glance", weather: "Weather", calendar: "Calendar", notes: "Notes",
  shopping: "Shopping list", todo: "To-do", calm: "Calm", budget: "Budget", mycal: "My days", news: "News", stocks: "Stocks", habits: "Habits", people: "People", meals: "Meals", sports: "Sports", tools: "Tools",
};

function titleOf(card) {
  if (card.type === "weather") {
    const p = places.forCard(card);
    return p && p.name ? "Weather: " + p.name : "Weather";
  }
  return TITLES[card.type] || "Update needed (" + card.type + ")";
}

function rows() {
  const all = layout.cards().filter((c) => !c.removed);
  return all.map((c, i) => {
    const t = esc(titleOf(c));
    const on = !c.hidden;
    return '<li class="wl-row" data-cid="' + esc(c.cid) + '">' +
      '<label class="wl-show"><input type="checkbox" data-show' + (on ? " checked" : "") + ' aria-label="Show ' + t + ' on Home"> <span>' + t + "</span></label>" +
      '<span class="wl-steps">' +
      '<button type="button" class="btn-quiet pl-btn" data-step="-1"' + (i === 0 ? " disabled" : "") + ' aria-label="Move ' + t + ' up">\u2191</button>' +
      '<button type="button" class="btn-quiet pl-btn" data-step="1"' + (i === all.length - 1 ? " disabled" : "") + ' aria-label="Move ' + t + ' down">\u2193</button>' +
      "</span>" +
      '<span class="wl-acts">' +
      '<label class="wl-wide"><input type="checkbox" data-wide' + (Number(c.span) === 2 ? " checked" : "") + ' aria-label="Wide card for ' + t + '"> <span>Wide</span></label>' +
      '<button type="button" class="btn-quiet pl-btn" data-edit hidden aria-label="Edit ' + t + '">Edit</button>' +
      '<button type="button" class="btn-quiet pl-btn" data-remove aria-label="Remove ' + t + '">Remove</button>' +
      "</span></li>";
  }).join("");
}

const DAY = 24 * 60 * 60 * 1000;

function removedRows() {
  const gone = layout.cards().filter((c) => c.removed);
  if (!gone.length) return "";
  return '<h3 class="wl-sub">Removed</h3><ul class="wl-list">' + gone.map((c) => {
    const left = Math.max(1, Math.ceil((layout.UNDO_MS - (Date.now() - c.removed)) / DAY));
    const t = esc(titleOf(c));
    return '<li class="wl-row" data-cid="' + esc(c.cid) + '"><span class="wl-show"><span>' + t + '</span></span>' +
      '<span class="wl-acts"><button type="button" class="btn-quiet pl-btn" data-undo aria-label="Undo remove ' + t + '">Undo (' + left + " d)</button></span></li>";
  }).join("") + "</ul>";
}

function galleryRows() {
  const live = new Set(layout.cards().filter((c) => !c.removed).map((c) => c.type));
  const free = Object.keys(TITLES).filter((k) => k !== "weather" && !live.has(k) && registry.known(k));
  if (!free.length) return "";
  return '<h3 class="wl-sub">Add a card</h3><ul class="wl-list">' + free.map((k) =>
    '<li class="wl-row"><span class="wl-show"><span>' + esc(TITLES[k]) + '</span></span><span class="wl-acts"><button type="button" class="btn-quiet pl-btn" data-add="' + esc(k) + '" aria-label="Add ' + esc(TITLES[k]) + '">Add</button></span></li>').join("") + "</ul>";
}

function inner() {
  return '<ul class="wl-list" id="wl-rows">' + rows() + "</ul>" + removedRows() + galleryRows() +
    '<h3 class="wl-sub">Back up the layout</h3><p class="hint">The file holds the order and settings of your cards, nothing you typed in them.</p>' +
    '<div class="wl-tools"><button type="button" class="btn-quiet" data-export>Save layout file</button>' +
    '<label class="btn-quiet wl-file">Load layout file<input type="file" accept="application/json,.json" data-import class="sr-only"></label></div>' +
    '<div id="wl-confirm"></div><div id="wl-sheet"></div><p class="hint" id="wl-status" role="status"></p>';
}

export function homeListHtml() {
  return '<section class="card" id="whatshows"><h2 class="pl-h">What shows on Home</h2>' +
    '<p class="hint">Switch a card off to hide it from Home. Wide makes a card two columns wide on large screens. Remove puts it aside for 30 days; Undo brings it back with its data. To change the order, use the arrows here, or press and hold a card title on Home and drag it.</p>' +
    '<div id="wl-body">' + inner() + "</div></section>";
}

export function bindHomeList(root) {
  const sec = root.querySelector("#whatshows");
  if (!sec) return;
  layout.purge();
  const body = sec.querySelector("#wl-body");
  const say = (t) => { const el = body.querySelector("#wl-status"); if (el) el.textContent = t; };
  const decorate = () => body.querySelectorAll("#wl-rows [data-cid]").forEach(async (row) => {
    const card = layout.cards().find((c) => c.cid === row.dataset.cid);
    if (!card || !registry.known(card.type)) return;
    try {
      const m = (await registry.load(card.type)).manifest;
      if (m.configFields && m.configFields.length) row.querySelector("[data-edit]").hidden = false;
    } catch (err) { /* no edit button for a card that cannot load */ }
  });
  const paint = (focusSel) => {
    body.innerHTML = inner();
    decorate();
    const f = focusSel && [].concat(focusSel).map((q) => body.querySelector(q)).find(Boolean);
    if (f) f.focus({ preventScroll: true });
  };
  paint();
  const cidOf = (el) => { const r = el.closest("[data-cid]"); return r ? r.dataset.cid : null; };

  body.addEventListener("change", async (e) => {
    if (e.target.matches("[data-show]")) {
      layout.update(cidOf(e.target), { hidden: !e.target.checked });
      say(e.target.checked ? "Shown on Home." : "Hidden from Home.");
    } else if (e.target.matches("[data-wide]")) {
      layout.update(cidOf(e.target), { span: e.target.checked ? 2 : 1 });
      say(e.target.checked ? "Wide on large screens." : "Normal width.");
    } else if (e.target.matches("[data-import]")) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const res = file.size > 200000 ? { ok: false, why: "That file is too large to be a layout." } : exporter.parse(await file.text());
      const box = body.querySelector("#wl-confirm");
      if (!res.ok) { box.innerHTML = ""; say(res.why); return; }
      body._pending = res.cards;
      box.innerHTML = '<p class="hint" role="alert">Replace your layout with ' + res.cards.length + ' cards? Your card data stays on this phone.</p>' +
        '<button type="button" class="btn" data-apply>Replace layout</button> <button type="button" class="btn-quiet" data-nope>Cancel</button>';
    }
  });

  body.addEventListener("submit", (e) => {
    e.preventDefault();
    const cid = body.querySelector("#wl-sheet").dataset.cid;
    const card = layout.cards().find((c) => c.cid === cid);
    if (card) { layout.update(cid, { config: { ...(card.config || {}), ...readSheet(e.target) } }); say("Saved. It shows on Home."); }
    body.querySelector("#wl-sheet").innerHTML = "";
  });

  // A card whose code cannot load (offline, mid-update) says so instead of failing silently.
  const manifestOf = async (type) => {
    try { return (await registry.load(type)).manifest; } catch (err) { say("That card could not load. Check the connection and try again."); return null; }
  };
  // Typing in the edit sheet counts as unsaved input, so an update waits for Save or Cancel.
  body.addEventListener("input", (e) => { const f = e.target.closest("#wl-sheet form"); if (f) f.dataset.dirty = "1"; });
  body.addEventListener("keydown", (e) => {
    const sheet = body.querySelector("#wl-sheet");
    if (e.key !== "Escape" || !sheet || !sheet.contains(e.target) || !sheet.firstChild) return;
    const back = body.querySelector('[data-cid="' + sheet.dataset.cid + '"] [data-edit]');
    sheet.innerHTML = "";
    if (back) back.focus();
  });

  body.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || !body.contains(b)) return;
    const cid = cidOf(b);
    if (b.dataset.step) {
      const vis = layout.cards().filter((c) => !c.removed);
      const i = vis.findIndex((c) => c.cid === cid);
      const step = Number(b.dataset.step);
      if (i < 0 || (step < 0 && i === 0) || (step > 0 && i === vis.length - 1)) return;
      if (step < 0) layout.moveBefore(cid, vis[i - 1].cid);
      else layout.moveBefore(cid, i + 2 < vis.length ? vis[i + 2].cid : null);
      const row = '[data-cid="' + cid + '"] [data-step';
      paint([row + '="' + b.dataset.step + '"]:not([disabled])', row + "]:not([disabled])"]);
      say("Moved.");
    } else if (b.hasAttribute("data-remove")) {
      layout.remove(cid); paint(); say("Removed. Undo is under Removed for 30 days.");
    } else if (b.hasAttribute("data-undo")) {
      layout.restore(cid); paint(); say("Back on Home.");
    } else if (b.dataset.add) {
      const m = await manifestOf(b.dataset.add);
      if (!m) return;
      layout.add(b.dataset.add, m.defaults || {}); paint(); say("Added. It is at the end of Home.");
    } else if (b.hasAttribute("data-edit")) {
      const card = layout.cards().find((c) => c.cid === cid);
      const m = card && await manifestOf(card.type);
      if (!m) return;
      const cfg = { ...((m.defaults || {}).config || {}), ...(card.config || {}) };
      const sheet = body.querySelector("#wl-sheet");
      sheet.dataset.cid = cid;
      sheet.innerHTML = '<h3 class="wl-sub">Edit ' + esc(m.title) + "</h3>" + sheetHtml(m.configFields, cfg, "sh-" + cid);
      const first = sheet.querySelector("input"); if (first) first.focus();
    } else if (b.hasAttribute("data-cancel")) {
      body.querySelector("#wl-sheet").innerHTML = "";
    } else if (b.hasAttribute("data-export")) {
      const r = await saveText("zimpost-layout-" + stamp() + ".json", exporter.build(layout.cards()), "application/json");
      say(r === "cancelled" ? "Cancelled." : "Layout file ready.");
    } else if (b.hasAttribute("data-nope")) {
      body._pending = null; body.querySelector("#wl-confirm").innerHTML = "";
    } else if (b.hasAttribute("data-apply") && body._pending) {
      const old = layout.cards();
      const next = body._pending.map((c) => { const o = old.find((x) => x.cid === c.cid); return o && o.pieceId ? { ...c, pieceId: o.pieceId } : c; });
      // Cards the file does not list are not lost: removed ones keep their Undo, shown ones become removed (30-day Undo).
      const inFile = new Set(next.map((c) => c.cid));
      const left = old.filter((o) => !inFile.has(o.cid)).map((o) => (o.removed ? o : { ...o, removed: Date.now() }));
      const lay = store.get("layout") || {};
      store.set("layout", { ...lay, cards: [...next, ...left] });
      body._pending = null; paint(); say(left.length ? "Layout replaced. Cards not in the file can be restored with Undo." : "Layout replaced.");
    }
  });
}
