// Shopping list widget (slice 8). Items live in this card's `log` piece: an append-only list of
// operations (lib/cal-log.js), so two tabs, and later two phones, merge without losing an item.
// Every change is one atomic piece update, and the other tab repaints when it hears about it.
// Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";
import { saveText, stamp } from "../lib/download.js";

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
  host.innerHTML = '<div class="shp"></div>';
  const root = host.firstChild;

  async function load() {
    items = log.fold((await ctx.piece.read()) || log.emptyLog());
  }

  const change = async (fn) => {
    try {
      items = log.fold(await ctx.piece.update((cur) => fn(cur || log.emptyLog())));
      note = "";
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
    const row = (i) => `<li class="shp-row${i.done ? " is-done" : ""}">
      <label class="shp-tick"><input type="checkbox" data-act="tick" data-id="${esc(i.id)}"${i.done ? " checked" : ""}>
      <span>${esc(i.text)}</span></label>
      <button class="btn-quiet shp-x" type="button" data-act="del" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">Remove</button></li>`;
    const list = items.length ? `<ul class="shp-list">${[...open, ...done].map(row).join("")}</ul>`
      : '<p class="wcard-note">The list is empty. Type an item and tap Add.</p>';
    const tools = items.length ? `<div class="shp-tools">
      ${done.length ? `<button class="btn-quiet" type="button" data-act="clear">Clear ticked (${done.length})</button>` : ""}
      <button class="btn-quiet" type="button" data-act="export">Export</button></div>` : "";
    root.innerHTML = `<form class="shp-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">Item to buy</label>
      <input id="${uid}" type="text" maxlength="${MAX}" placeholder="Milk, bread..." enterkeyhint="done">
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${list}${tools}`;
    const input = root.querySelector("input[type='text']");
    input.value = draft;
    mark(input);
    if (hadFocus) input.focus();
    ctx.summary(open.length ? `${open.length} to buy` : (done.length ? "All ticked" : "List empty"));
  }

  // A half-typed item counts as unsaved input: an update waits instead of reloading.
  const mark = (input) => { if (input.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty; };

  root.addEventListener("input", (event) => { if (event.target.type === "text") mark(event.target); });

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = root.querySelector("input[type='text']");
    const text = input.value.trim().slice(0, MAX);
    if (!text) { input.focus(); return; }
    const ok = await change((cur) => addOp(cur, text));
    // Another tab may have repainted while saving: clear the field only if it still holds this item.
    const live = root.querySelector("input[type='text']");
    if (ok && live && live.value.trim().slice(0, MAX) === text) { live.value = ""; mark(live); }
    paint();
    root.querySelector("input[type='text']").focus();
  });

  root.addEventListener("change", async (event) => {
    const box = event.target;
    if (box.dataset.act !== "tick") return;
    await change((cur) => log.append(cur, { op: "edit", id: box.dataset.id, patch: { done: box.checked } }));
    paint();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    const act = btn.dataset.act;
    if (act === "del") {
      await change((cur) => log.append(cur, { op: "del", id: btn.dataset.id }));
      paint();
    } else if (act === "clear") {
      // Clears what is ticked at the moment of the change, also items another tab ticked.
      await change((cur) => log.fold(cur).filter((i) => i.done).reduce((l, i) => log.append(l, { op: "del", id: i.id }), cur));
      paint();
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
