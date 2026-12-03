// Notes widget (slice 8): a list of notes, one editor, Markdown export. Data is one `doc` piece
// (see lib/note-doc.js). Typing saves itself after a short pause, on leaving the field and when the
// app goes to the background. While the editor is open the card is marked unsaved, so an update
// never reloads the page under the person's hands. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as nd from "../lib/note-doc.js";
import { saveText, stamp } from "../lib/download.js";

export const manifest = {
  id: "notes",
  title: "Notes",
  icon: "note",
  group: "me",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: false },
  sharing: "shareable",
};

const SAVE_MS = 700;
const SHORT = 5;
let seq = 0;

export async function render(host, ctx) {
  const uid = `nts-${++seq}`;
  const st = { doc: nd.emptyDoc(), open: null, baseRev: 0, saved: "", timer: 0, chain: Promise.resolve(), confirm: false, undo: null, all: false };
  host.innerHTML = '<div class="nts"></div>';
  const root = host.firstChild;

  const area = () => root.querySelector("textarea");
  const say = (text) => { const el = root.querySelector(".nts-status"); if (el) el.textContent = text; };
  const dirty = (on) => { if (on) root.dataset.dirty = "1"; else delete root.dataset.dirty; };

  async function load() {
    st.doc = (await ctx.piece.read()) || nd.emptyDoc();
  }

  function summarise() {
    const n = nd.live(st.doc).length;
    ctx.summary(n ? `${n} note${n === 1 ? "" : "s"}` : "No notes yet");
  }

  async function saveNow() {
    const el = area();
    const id = st.open;
    if (!id || !el) return;
    const text = el.value;
    if (text === st.saved) return;
    if (!text.trim() && !nd.find(st.doc, id)) { st.saved = text; return; } // empty new note: nothing to keep yet
    const base = st.baseRev;
    st.doc = await ctx.piece.update((d) => nd.save(d, id, text, base));
    const n = nd.find(st.doc, id);
    if (n) st.baseRev = n.rev;
    st.saved = text;
    if (st.open === id && area() && area().value === text) say("Saved on this phone");
    summarise();
  }

  // Saves run one after another, never two at once.
  function flush() {
    clearTimeout(st.timer);
    st.timer = 0;
    st.chain = st.chain.then(saveNow).catch(() => say("Not saved. Check the phone's storage and try again."));
    return st.chain;
  }

  function listView() {
    const notes = nd.live(st.doc);
    const shown = st.all ? notes : notes.slice(0, SHORT);
    const rows = shown.map((n) => {
      const copy = n.copyOf ? '<span class="nts-tag">Copy kept from another tab</span>' : "";
      const pre = nd.preview(n.text);
      return `<li><button class="nts-item" type="button" data-act="open" data-id="${esc(n.id)}">
        ${copy}<strong class="nts-t">${esc(nd.title(n.text))}</strong>${pre ? `<span class="nts-p">${esc(pre)}</span>` : ""}
        <span class="nts-when">${esc(nd.when(n.updated))}</span></button></li>`;
    }).join("");
    const more = notes.length > SHORT
      ? `<button class="btn-quiet nts-more" type="button" data-act="all">${st.all ? "Show fewer" : `Show all ${notes.length}`}</button>` : "";
    const undo = st.undo ? `<p class="nts-undo" role="status">Note deleted. <button class="btn-quiet" type="button" data-act="undo">Undo</button></p>` : "";
    root.innerHTML = `<div class="nts-top"><button class="btn" type="button" data-act="new">New note</button>
      <button class="btn-quiet" type="button" data-act="export"${notes.length ? "" : " disabled"}>Export</button></div>${undo}
      ${rows ? `<ul class="nts-list">${rows}</ul>${more}` : '<p class="wcard-note">No notes yet. Tap New note to write one.</p>'}`;
    dirty(false);
  }

  function editorView(focus) {
    const n = st.open ? nd.find(st.doc, st.open) : null;
    root.innerHTML = `<div class="nts-ed">
      <label class="lst-sr" for="${uid}">Note text</label>
      <textarea id="${uid}" rows="10" placeholder="Write here. The first line is the title."></textarea>
      <p class="hint nts-status" aria-live="polite">${n ? "Saved on this phone" : "Saves as you type"}</p>
      <div class="nts-actions"><button class="btn" type="button" data-act="done">Done</button>
      <button class="btn-quiet nts-del" type="button" data-act="del">${st.confirm ? "Tap to delete" : "Delete"}</button></div></div>`;
    const el = area();
    el.value = n ? n.text : "";
    st.saved = el.value;
    st.baseRev = n ? n.rev : 0;
    el.addEventListener("input", () => {
      say("Saving...");
      clearTimeout(st.timer);
      st.timer = setTimeout(flush, SAVE_MS);
    });
    el.addEventListener("blur", flush);
    dirty(true);
    if (focus) el.focus();
  }

  function paint(focus) {
    if (st.open) editorView(focus); else listView();
    summarise();
  }

  async function close() {
    await flush();
    const id = st.open;
    const n = id ? nd.find(st.doc, id) : null;
    if (n && !n.text.trim()) st.doc = await ctx.piece.update((d) => nd.remove(d, id));
    st.open = null;
    st.confirm = false;
    paint();
  }

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn || !root.contains(btn)) return;
    const act = btn.dataset.act;
    if (act === "new") { st.open = nd.newId(); st.undo = null; paint(true); }
    else if (act === "open") { st.open = btn.dataset.id; st.undo = null; paint(true); }
    else if (act === "done") await close();
    else if (act === "all") { st.all = !st.all; paint(); }
    else if (act === "export") await saveText(`zimpost-notes-${stamp()}.md`, nd.toMarkdown(st.doc));
    else if (act === "del") {
      if (!st.confirm) { st.confirm = true; btn.textContent = "Tap to delete"; return; }
      clearTimeout(st.timer);
      const id = st.open;
      await st.chain;
      if (nd.find(st.doc, id)) { st.doc = await ctx.piece.update((d) => nd.remove(d, id)); st.undo = id; }
      st.open = null;
      st.confirm = false;
      paint();
    } else if (act === "undo" && st.undo) {
      const id = st.undo;
      st.undo = null;
      st.doc = await ctx.piece.update((d) => nd.restore(d, id));
      paint();
    }
  });

  // Listeners on the page outlive this card when the screen re-renders; each checks it still exists.
  const off = () => {
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onHide);
    stop();
  };
  function onHide(e) {
    if (!root.isConnected) { off(); return; }
    if (document.visibilityState === "hidden" || e.type === "pagehide") flush();
  }
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);
  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { off(); return; }
    await load();
    if (!st.open) { paint(); return; }
    // The editor shows another tab's newer text only when nothing is waiting to be saved here.
    const el = area();
    const n = nd.find(st.doc, st.open);
    if (el && n && !st.timer && el.value === st.saved && n.text !== st.saved) {
      el.value = n.text;
      st.saved = n.text;
      st.baseRev = n.rev;
      say("Updated from another tab");
    }
    summarise();
  });

  await load();
  paint();
}
