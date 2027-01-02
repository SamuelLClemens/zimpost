// Shopping list widget (slice 8). Items live in this card's `log` piece: an append-only list of
// operations (lib/cal-log.js), so two tabs, and later two phones, merge without losing an item.
// Every change is one atomic piece update, and the other tab repaints when it hears about it.
// Touches only host and ctx.
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import * as log from "../lib/cal-log.js";
import { saveText, stamp } from "../lib/download.js";
import * as snack from "../lib/snack.js";
import { listHtml, escapeMenu } from "../lib/list-row.js";
import { usual } from "../lib/usual-shop.js";
import { addMany } from "../lib/shopping-add.js";
import { swipe, takeBack, unsaved } from "../lib/row-swipe.js";

export const manifest = {
  id: "shopping",
  title: "Shopping list",
  icon: "cart",
  group: "home",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: {} },
  configFields: [],
  data: "log",
  refresh: { visible: false },
  sharing: "shareable",
};

const MAX = 120;
const key = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");
let seq = 0;

// Adds one item, inside the atomic update. A ticked item with the same name comes back unticked;
// an unticked one is not added twice.
function addOp(cur, text) {
  const same = log.fold(cur).find((i) => key(i.text) === key(text));
  if (same && same.done) return log.append(cur, { op: "edit", id: same.id, patch: { done: false } });
  if (same) return cur;
  return log.append(cur, { op: "add", id: log.newId(), item: { text } });
}

export function toMarkdown(items, now = new Date()) {
  const lines = ["# Shopping list", "", `Exported ${now.toLocaleString()}`, ""];
  for (const i of items) lines.push(`- [${i.done ? "x" : " "}] ${i.text}`);
  return lines.join("\n") + "\n";
}

export async function render(host, ctx) {
  const uid = `shp-${++seq}`;
  let items = [];
  let note = "";
  let openId = null; // the row whose "..." menu is open
  let foldOpen = false; // the "N done" fold
  let raw = log.emptyLog(); // the stored log: the usual shop reads its history
  let usualOpen = false;
  const skipped = new Set(); // usual items the person unticked
  host.innerHTML = '<div class="shp"></div>';
  const root = host.firstChild;

  async function load() {
    raw = (await ctx.piece.read()) || log.emptyLog();
    items = log.fold(raw);
  }

  const change = async (fn) => {
    try {
      raw = await ctx.piece.update((cur) => fn(cur || log.emptyLog()));
      items = log.fold(raw);
      note = unsaved(host) ? t("list.unsaved") : ""; // kept in memory only: never called saved
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  function paint() {
    const field = root.querySelector("input[type='text']");
    const draft = field ? field.value : "";
    const hadFocus = field && document.activeElement === field;
    const open = items.filter((i) => !i.done);
    const done = items.filter((i) => i.done);
    const empty = !items.length ? "The list is empty. Type an item and tap Add." : open.length ? "" : "All ticked. Type an item and tap Add.";
    const list = (empty ? `<p class="wcard-note">${empty}</p>` : "") + listHtml("shp", [...open, ...done], null, openId, foldOpen);
    const often = usual(raw);
    if (!often.length) { usualOpen = false; skipped.clear(); }
    const picked = often.filter((x) => !skipped.has(x)).length;
    const shop = !often.length ? "" : !usualOpen ? `<button class="btn-quiet shp-usual" type="button" data-act="usual">${esc(t("shp.usual"))}</button>`
      : `<div class="shp-sheet" role="group" aria-label="${esc(t("shp.usual"))}">${often.map((x, i) => `<label><input type="checkbox" data-pick="${i}"${skipped.has(x) ? "" : " checked"}> <span dir="auto">${esc(x)}</span></label>`).join("")}
        <div class="shp-tools"><button class="btn" type="button" data-act="usual-add"${picked ? "" : " disabled"}>${esc(t("shp.addN", { n: picked }))}</button><button class="btn-quiet" type="button" data-act="usual">${esc(t("sheet.cancel"))}</button></div></div>`;
    const tools = items.length ? `<div class="shp-tools">
      ${done.length ? `<button class="btn-quiet" type="button" data-act="clear">Clear ticked (${done.length})</button>` : ""}
      <button class="btn-quiet" type="button" data-act="export">Export</button></div>` : "";
    root.innerHTML = `<form class="shp-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">Item to buy</label>
      <input id="${uid}" type="text" maxlength="${MAX}" placeholder="Milk, bread..." enterkeyhint="done"${note ? ` aria-invalid="true" aria-describedby="${uid}-err"` : ""}>
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint shp-note" id="${uid}-err" role="alert">${esc(note)}</p>` : ""}${shop}${list}${tools}`;
    const input = root.querySelector("input[type='text']");
    input.value = draft;
    mark(input);
    if (hadFocus) input.focus();
    const rows = open.slice(0, 3).map((i) => ["span", i.text]);
    if (open.length > 3) rows.push(["em", `${open.length - 3} more`]);
    ctx.summary(open.length ? `${open.length} to buy` : (done.length ? "All ticked" : "List empty"), false, !open.length && !done.length, open.length ? { as: "list", parts: rows } : null);
  }

  // A half-typed item counts as unsaved input: an update waits instead of reloading.
  const mark = (input) => { if (input.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty; };

  root.addEventListener("input", (event) => {
    if (event.target.type !== "text") return;
    mark(event.target);
    if (note) { note = ""; const n = root.querySelector(".shp-note"); if (n) n.remove(); event.target.removeAttribute("aria-invalid"); event.target.removeAttribute("aria-describedby"); }
  });

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = root.querySelector("input[type='text']");
    const text = input.value.trim().slice(0, MAX);
    if (!text) { note = t("shp.empty"); paint(); root.querySelector("input[type='text']").focus(); return; }
    const ok = await change((cur) => addOp(cur, text));
    // Another tab may have repainted while saving: clear the field only if it still holds this item.
    const live = root.querySelector("input[type='text']");
    if (ok && live && live.value.trim().slice(0, MAX) === text) { live.value = ""; mark(live); }
    paint();
    root.querySelector("input[type='text']").focus();
  });

  root.addEventListener("change", async (event) => {
    const box = event.target;
    if (box.dataset.pick !== undefined) {
      const text = box.parentNode.textContent.trim();
      if (box.checked) skipped.delete(text); else skipped.add(text);
      paint();
      const back = root.querySelector(`[data-pick="${box.dataset.pick}"]`);
      if (back) back.focus();
      return;
    }
    if (box.dataset.act !== "tick") return;
    await change((cur) => log.append(cur, { op: "edit", id: box.dataset.id, patch: { done: box.checked } }));
    paint();
  });

  // Remove and Undo: removed items stay in the log (the bin screen lists them); Undo restores them by id.
  async function removeItems(gone, text) {
    if (!gone.length) return;
    const ok = await change((cur) => gone.reduce((l, i) => log.append(l, { op: "del", id: i.id }), cur));
    if (!ok) return;
    // Undo is a restore: the item comes back whole and in its first position (lib/cal-log.js).
    offerUndo(text, (cur) => log.restore(cur, gone.map((x) => x.id)));
  }
  // The Undo bar; after a save that reached memory only it says so instead of what was done.
  function offerUndo(text, back) {
    snack.show(note || text, async () => {
      await change(back);
      paint();
    }, { after: host.closest(".wcard") || host });
  }
  // Runs one change and offers to take back exactly what it wrote.
  async function undoable(fn, text) {
    let made = [];
    const ok = await change((cur) => { const next = fn(cur); made = next.ops.slice(cur.ops.length); return next; });
    if (ok && made.length) offerUndo(text, (cur) => takeBack(cur, made));
  }
  const short = (text) => (text.length > 30 ? text.slice(0, 30) + "..." : text);

  swipe(root, async (what, id) => {
    const i = items.find((x) => x.id === id);
    if (!i) return;
    openId = null;
    if (what === "del") await removeItems([i], `Removed "${short(i.text)}"`);
    else await undoable((cur) => log.append(cur, { op: "edit", id, patch: { done: !i.done } }), t(i.done ? "list.isNotDone" : "list.isDone", { text: short(i.text) }));
    paint();
  });
  // After a remove the focus goes to the next row's "..." button, else to the add line, so Undo is a few Tabs away.
  const refocus = () => { const t = root.querySelector(".lr-more") || root.querySelector("input[type='text']"); if (t) t.focus(); };

  root.addEventListener("toggle", (event) => { if (event.target.classList && event.target.classList.contains("lr-fold")) foldOpen = event.target.open; }, true);
  root.addEventListener("keydown", (event) => { if (escapeMenu(event, root, () => { openId = null; paint(); })) event.preventDefault(); });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    const act = btn.dataset.act;
    const id = btn.dataset.id;
    if (act === "usual") {
      usualOpen = !usualOpen;
      skipped.clear();
      paint();
      const next = root.querySelector('[data-act="usual-add"]') || root.querySelector('[data-act="usual"]');
      if (next) next.focus();
    } else if (act === "usual-add") {
      const texts = usual(raw).filter((x) => !skipped.has(x));
      usualOpen = false;
      await undoable((cur) => addMany(cur, texts), t("shp.added", { n: texts.length }));
      paint();
      refocus();
    } else if (act === "menu") {
      openId = openId === id ? null : id;
      paint();
      const back = [...root.querySelectorAll(".lr-more")].find((b) => b.dataset.id === id);
      const first = root.querySelector(".lr-menu .lr-act");
      if (openId && first) first.focus(); else if (back) back.focus();
    } else if (act === "toggle") {
      const i = items.find((x) => x.id === id);
      openId = null;
      if (i) await change((cur) => log.append(cur, { op: "edit", id, patch: { done: !i.done } }));
      paint();
    } else if (act === "del") {
      const i = items.find((x) => x.id === id);
      openId = null;
      if (i) await removeItems([i], `Removed "${short(i.text)}"`);
      paint();
      refocus();
    } else if (act === "clear") {
      const gone = items.filter((i) => i.done);
      await removeItems(gone, `Cleared ${gone.length} ticked`);
      paint();
      refocus();
    } else if (act === "export") {
      await saveText(`zimpost-shopping-${stamp()}.md`, toMarkdown(items));
    }
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    await load();
    paint();
  });

  await load();
  paint();
}
