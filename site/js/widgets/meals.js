// Meals and recipes (slice E7). A weekly plan (lunch and dinner for seven days) and a book of
// recipes the owner types in. "Add to the shopping list" sends ingredients to the Shopping list
// card through the core capability ctx.shopping. No network, no scraped recipe text.
// Data is one `doc` piece (lib/meals-data.js). Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as md from "../lib/meals-data.js";

export const manifest = {
  id: "meals",
  title: "Meals",
  icon: "meals",
  group: "home",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: true, config: {} },
  configFields: [],
  needs: ["shopping"],
  data: "doc",
  refresh: { visible: false },
  sharing: "shareable",
};

const SAVE_FAIL = "Not saved. Check the phone's storage and try again.";
let seq = 0;

const dayLabel = (d) => d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

export async function render(host, ctx) {
  const uid = `mls-${++seq}`;
  let doc = md.normalise(null);
  let view = "week";
  let offset = 0; // weeks from this week
  let editing = null; // null, "new" or a recipe id
  let confirming = false;
  let note = "";
  host.innerHTML = '<div class="mls"></div>';
  const root = host.firstChild;

  const days = () => {
    const s = md.weekStart(new Date());
    return md.weekDays(new Date(s.getFullYear(), s.getMonth(), s.getDate() + offset * 7));
  };
  const keys = () => days().map(md.ymd);

  async function load() { doc = md.normalise(await ctx.piece.read()); }

  async function change(fn) {
    try {
      doc = md.normalise(await ctx.piece.update((cur) => fn(md.prune(cur, new Date()))));
      return true;
    } catch (err) {
      note = SAVE_FAIL;
      return false;
    }
  }

  function summary() {
    const today = md.ymd(new Date());
    const dinner = (doc.plan[today] || {}).dinner;
    const planned = Object.values(doc.plan).filter((s) => s && (s.lunch || s.dinner)).length;
    if (dinner) ctx.summary(`Dinner: ${md.slotLabel(doc, dinner)}`);
    else ctx.summary(planned ? `${planned} day${planned === 1 ? "" : "s"} planned` : (doc.recipes.length ? `${doc.recipes.length} recipe${doc.recipes.length === 1 ? "" : "s"}` : "No meals yet"), false, !planned && !doc.recipes.length);
  }

  function weekHtml() {
    const ks = keys();
    const ds = days();
    const today = md.ymd(new Date());
    const rows = ds.map((d, i) => {
      const k = ks[i];
      const slot = (s, label) => {
        const id = `${uid}-${k}-${s}`;
        return `<div class="mls-slot"><label for="${id}">${label}</label>
          <input id="${id}" type="text" list="${uid}-dl" maxlength="80" data-day="${k}" data-slot="${s}" placeholder="Nothing planned" value="${esc(md.slotLabel(doc, (doc.plan[k] || {})[s]))}" autocomplete="off"></div>`;
      };
      return `<li class="mls-day${k === today ? " is-today" : ""}"><h3 class="mls-dh">${esc(k === today ? "Today, " + dayLabel(d) : dayLabel(d))}</h3>${slot("lunch", "Lunch")}${slot("dinner", "Dinner")}</li>`;
    }).join("");
    const options = doc.recipes.map((r) => `<option value="${esc(r.name)}"></option>`).join("");
    const need = md.weekIngredients(doc, ks);
    const range = `${dayLabel(ds[0])} to ${dayLabel(ds[6])}`;
    return `<div class="mls-nav"><button class="btn-quiet" type="button" data-act="prev" aria-label="Previous week">Previous</button>
      <span class="mls-range" aria-live="polite">${esc(offset === 0 ? "This week" : range)}</span>
      <button class="btn-quiet" type="button" data-act="next" aria-label="Next week">Next</button></div>
      ${offset !== 0 ? `<p class="wcard-note">${esc(range)} <button class="btn-quiet" type="button" data-act="now">This week</button></p>` : ""}
      <ul class="mls-days">${rows}</ul><datalist id="${uid}-dl">${options}</datalist>
      <div class="mls-tools"><button class="btn" type="button" data-act="week-shop"${need.length ? "" : " disabled"}>Add this week's ingredients to the shopping list${need.length ? ` (${need.length})` : ""}</button></div>
      ${doc.recipes.length ? "" : '<p class="wcard-note">Add a recipe under Recipes, then pick it here. You can also type any meal.</p>'}`;
  }

  function listHtml() {
    const rows = doc.recipes.map((r) => `<li><button class="mls-item" type="button" data-act="open" data-id="${esc(r.id)}">
      <span class="mls-t">${esc(r.name)}</span><span class="mls-p">${r.ingredients.length} ingredient${r.ingredients.length === 1 ? "" : "s"}</span></button></li>`).join("");
    return `<div class="mls-tools"><button class="btn" type="button" data-act="new">New recipe</button></div>
      ${rows ? `<ul class="mls-list">${rows}</ul>` : '<p class="wcard-note">No recipes yet. Tap New recipe and type one in.</p>'}`;
  }

  function editHtml() {
    const r = editing === "new" ? { id: "", name: "", ingredients: [], method: "" } : doc.recipes.find((x) => x.id === editing);
    if (!r) { editing = null; return listHtml(); }
    return `<form class="mls-form" autocomplete="off" data-id="${esc(r.id)}">
      <label for="${uid}-n">Recipe name</label>
      <input id="${uid}-n" name="name" type="text" maxlength="80" value="${esc(r.name)}" required>
      <label for="${uid}-i">Ingredients, one per line</label>
      <textarea id="${uid}-i" name="ingredients" rows="6" placeholder="2 onions&#10;500 g rice">${esc(r.ingredients.join("\n"))}</textarea>
      <label for="${uid}-m">Method (optional)</label>
      <textarea id="${uid}-m" name="method" rows="5" maxlength="4000">${esc(r.method)}</textarea>
      <div class="mls-tools"><button class="btn" type="submit">Save</button>
        <button class="btn-quiet" type="button" data-act="cancel">Cancel</button>
        ${r.id ? `<button class="btn-quiet" type="button" data-act="shop" data-id="${esc(r.id)}">Add ingredients to the shopping list</button>
        <button class="btn-quiet mls-del" type="button" data-act="del" data-id="${esc(r.id)}">${confirming ? "Tap again to delete" : "Delete recipe"}</button>` : ""}</div></form>`;
  }

  function paint() {
    const hadFocus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : "";
    const tabs = `<div class="mls-tabs" role="group" aria-label="Meals view">
      <button class="btn-quiet" type="button" data-act="view" data-view="week" aria-pressed="${view === "week"}">Week</button>
      <button class="btn-quiet" type="button" data-act="view" data-view="recipes" aria-pressed="${view === "recipes"}">Recipes (${doc.recipes.length})</button></div>`;
    const body = view === "week" ? weekHtml() : (editing ? editHtml() : listHtml());
    root.innerHTML = `${tabs}${note ? `<p class="hint" role="status">${esc(note)}</p>` : ""}${body}`;
    if (hadFocus) { const el = root.querySelector("#" + CSS.escape(hadFocus)); if (el) el.focus(); }
    summary();
  }

  async function sendToShopping(items) {
    if (!ctx.shopping || !items.length) { note = "Nothing to add."; return; }
    const r = await ctx.shopping.add(items);
    if (!r.ok) note = r.reason === "no-card" ? "The Shopping list card is not on your Home. Add it first." : SAVE_FAIL;
    else note = r.added ? `Added ${r.added} item${r.added === 1 ? "" : "s"} to the shopping list${r.skipped ? ` (${r.skipped} already there)` : ""}.` : "Everything was already on the shopping list.";
  }

  root.addEventListener("input", (e) => { root.dataset.dirty = "1"; });

  root.addEventListener("change", async (e) => {
    const el = e.target;
    if (!el.dataset || !el.dataset.slot) return;
    const typed = el.value.trim();
    const match = doc.recipes.find((r) => r.name.toLowerCase() === typed.toLowerCase());
    delete root.dataset.dirty;
    await change((cur) => md.setSlot(cur, el.dataset.day, el.dataset.slot, match ? match.id : typed));
    note = "";
    paint();
  });

  root.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const rec = { id: f.dataset.id || undefined, name: f.elements.name.value, ingredients: f.elements.ingredients.value, method: f.elements.method.value };
    let err = "";
    const ok = await change((cur) => { const r = md.saveRecipe(cur, rec); err = r.error || ""; return r.doc; });
    if (ok && err) note = err === "full" ? "The recipe book is full." : "Type a recipe name.";
    else if (ok) { editing = null; note = ""; delete root.dataset.dirty; }
    paint();
  });

  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    note = "";
    if (act !== "del") confirming = false;
    if (act === "view") { view = b.dataset.view; editing = null; delete root.dataset.dirty; }
    else if (act === "prev") offset -= 1;
    else if (act === "next") offset += 1;
    else if (act === "now") offset = 0;
    else if (act === "new") editing = "new";
    else if (act === "open") editing = b.dataset.id;
    else if (act === "cancel") { editing = null; delete root.dataset.dirty; }
    else if (act === "del" && !confirming) confirming = true;
    else if (act === "del") { confirming = false; await change((cur) => md.removeRecipe(cur, b.dataset.id)); editing = null; delete root.dataset.dirty; }
    else if (act === "shop") { const r = doc.recipes.find((x) => x.id === b.dataset.id); await sendToShopping(r ? r.ingredients : []); }
    else if (act === "week-shop") await sendToShopping(md.weekIngredients(doc, keys()));
    paint();
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    if (root.dataset.dirty) return; // never repaint over a half-typed recipe
    await load();
    paint();
  });

  await load();
  paint();
}
