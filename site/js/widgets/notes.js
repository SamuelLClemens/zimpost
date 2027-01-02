// Notes widget (slice 8): a list of notes, one editor, Markdown export. Data is one `doc` piece
// (see lib/note-doc.js). Typing saves itself after a short pause, on leaving the field and when the
// app goes to the background. While the editor is open the card is marked unsaved, so an update
// never reloads the page under the person's hands. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as nd from "../lib/note-doc.js";
import { saveText, stamp } from "../lib/download.js";
import * as rc from "../lib/recorder.js";
import { line } from "../lib/line-icons.js";
import { chipHtml } from "../lib/list-row.js";
import * as ns from "../lib/note-set.js";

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
const ICONS = { "fd-comedy": "mic", "fd-gone": "coffin" };
const icon = (folder) => line(ICONS[folder] || "note");
const chipFor = (folder) => chipHtml.replace(/<svg.*<\/svg>/, icon(folder));
let styles = false; // css/notes-plus.css, asked for once
function loadStyles() {
  if (styles) return;
  styles = true;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("../../css/notes-plus.css", import.meta.url).href;
  document.head.append(link);
}
let seq = 0;

export async function render(host, ctx) {
  loadStyles();
  const uid = `nts-${++seq}`;
  const st = { doc: nd.emptyDoc(), open: null, baseRev: 0, saved: "", timer: 0, chain: Promise.resolve(), confirm: false, undo: null, all: false, rec: null, recDone: null, urls: [], view: "all", newIn: "", adding: false, rmFolder: false, filter: { status: "", label: "" }, status: "", labels: "", warned: "", pending: 0 };
  host.innerHTML = '<div class="nts"></div>';
  const root = host.firstChild;

  const area = () => root.querySelector("textarea");
  const say = (text) => { const el = root.querySelector(".nts-status"); if (el) el.textContent = text; };
  const dirty = (on) => { if (on) root.dataset.dirty = "1"; else delete root.dataset.dirty; };

  async function load() {
    st.doc = (await ctx.piece.read()) || nd.emptyDoc();
    // Counts today for each deleted recording; those deleted long enough ago leave (note-doc.js).
    if (st.doc !== nd.expireClips(st.doc)) st.doc = await ctx.piece.update((d) => nd.expireClips(d));
  }

  // The editor follows a newer revision only when its text is the text it knows, so another tab's words are never
  // overwritten without a copy.
  const follow = (n) => { if (n && n.text === st.saved) st.baseRev = n.rev; };

  // Never only "Saved" while a typed label was left out.
  const savedText = () => ns.labelWarning((root.querySelector(".nts-labels") || {}).value) || "Saved on this phone";

  // "Saved" only when the text, status and labels on screen are all stored.
  function report() {
    const el = area();
    if (el && !st.pending && el.value === st.saved) say(nd.find(st.doc, st.open) ? savedText() : "Saves as you type");
  }

  // Starts a write at once, so a reload right after cannot lose it; `st.chain` then waits for it too.
  function write(fn, done, failed) {
    const saving = ctx.piece.update(fn).then((d) => { st.doc = d; done(); }, failed);
    st.chain = Promise.all([st.chain, saving]);
    return st.chain;
  }

  const failure = () => say("Not saved. Check the phone's storage and try again.");

  // Status and labels, as they are chosen or typed. They make the note when it has no text yet.
  function writeMeta() {
    const id = st.open;
    const sel = root.querySelector(".nts-state");
    const input = root.querySelector(".nts-labels");
    if (!id || !sel || !input) return;
    const status = sel.value;
    const labels = input.value;
    const change = {};
    if (status !== st.status) change.status = status;
    if (labels !== st.labels) change.labels = labels;
    if (!("status" in change) && !("labels" in change)) return;
    st.status = status;
    st.labels = labels;
    const folder = st.newIn;
    st.pending += 1;
    say("Saving...");
    write((d) => ns.setMeta(d, id, change, folder), () => { st.pending -= 1; summarise(); report(); },
      () => { st.pending -= 1; st.status = st.labels = null; failure(); });
  }

  // Minutes are saved as they are typed. A value that cannot be saved is said, and what the field had before stays.
  // The list is not repainted, so a tap on another button is not lost.
  function writeMinutes(input) {
    const id = input.dataset.id;
    const warning = ns.minutesWarning(input.value);
    const value = warning ? input.defaultValue : input.value;
    const note = root.querySelector(".nts-minwarn");
    if (note) note.textContent = warning;
    input.setAttribute("aria-invalid", String(!!warning));
    return write((d) => ns.setMinutes(d, id, value), () => {
      const total = root.querySelector(".nts-total");
      if (total) total.textContent = ns.totalText(st.doc);
    }, () => {});
  }

  // The field is left: it shows what is saved. A rejected value stays on screen beside its warning.
  async function settleMinutes(input) {
    await writeMinutes(input);
    if (!ns.minutesWarning(input.value)) {
      const item = ns.items(st.doc).find((x) => x.id === input.dataset.id);
      input.value = input.defaultValue = item && item.min ? String(item.min) : "";
    }
    if (!st.open) dirty(false);
  }

  function summarise() {
    const n = nd.inView(st.doc, "all").length;
    ctx.summary(n ? `${n} note${n === 1 ? "" : "s"}` : "No notes yet", false, !n);
  }

  async function saveNow() {
    const el = area();
    const id = st.open;
    if (!id || !el) return;
    const text = el.value;
    if (text === st.saved) return;
    if (!text.trim() && !nd.find(st.doc, id)) { st.saved = text; return; } // empty new note: nothing to keep yet
    const base = st.baseRev;
    st.doc = await ctx.piece.update((d) => nd.save(d, id, text, base, Date.now(), st.newIn));
    const n = nd.find(st.doc, id);
    if (n) st.baseRev = n.rev;
    st.saved = text;
    if (st.open === id) report();
    summarise();
  }

  // Saves run one after another, never two at once.
  function flush() {
    clearTimeout(st.timer);
    st.timer = 0;
    writeMeta();
    st.chain = st.chain.then(saveNow).catch(failure);
    return st.chain;
  }

  function listView() {
    const fl = nd.folders(st.doc);
    if (st.view !== "all" && st.view !== "" && !fl.some((f) => f.id === st.view)) st.view = "all";
    const inFolder = nd.inView(st.doc, st.view);
    const names = ns.allLabels(inFolder);
    if (st.filter.label && !names.includes(st.filter.label)) st.filter.label = "";
    const notes = ns.filter(inFolder, st.filter);
    const shown = st.all ? notes : notes.slice(0, SHORT);
    const rows = shown.map((n) => {
      const copy = n.copyOf ? '<span class="nts-tag">Copy kept from another tab</span>' : "";
      const pre = nd.preview(n.text);
      const nc = nd.clips(n).length;
      const voice = nc ? `<span class="nts-tag">${nc} voice note${nc === 1 ? "" : "s"}</span>` : "";
      const head = n.text.trim() ? nd.title(n.text) : (nc ? "Voice note" : "Empty note");
      const tags = ns.tagsHtml(n);
      return `<li><button class="nts-item" type="button" data-act="open" data-id="${esc(n.id)}">
        ${chipFor(n.folder)}<span class="nts-main">${copy}${voice}<strong class="nts-t" dir="auto">${esc(head)}</strong>${pre ? `<span class="nts-p" dir="auto">${esc(pre)}</span>` : ""}${tags}
        <span class="nts-when">${esc(nd.when(n.updated))}</span></span></button></li>`;
    }).join("");
    const more = notes.length > SHORT
      ? `<button class="btn-quiet nts-more" type="button" data-act="all">${st.all ? "Show fewer" : `Show all ${notes.length}`}</button>` : "";
    const chip = (id, name, count) => `<button class="nts-chip" type="button" data-act="view" data-view="${esc(id)}" aria-pressed="${st.view === id}">${id === "all" ? "" : icon(id)}${esc(name)} <span class="nts-n">${count}</span></button>`;
    const bar = `<div class="nts-folders" role="group" aria-label="Folders">${chip("all", "All", nd.inView(st.doc, "all").length)}${chip("", "Notes", nd.inView(st.doc, "").length)}${fl.map((f) => chip(f.id, f.name, nd.inView(st.doc, f.id).length)).join("")}
      <button class="nts-chip nts-add" type="button" data-act="addfolder">New folder</button></div>`;
    const form = st.adding ? `<form class="nts-fform" data-act-form="folder"><label class="lst-sr" for="${uid}-f">Folder name</label>
      <input id="${uid}-f" type="text" maxlength="40" placeholder="Folder name" autocomplete="off"><button class="btn" type="submit">Add folder</button>
      <button class="btn-quiet" type="button" data-act="cancelfolder">Cancel</button></form>` : "";
    const cur = fl.find((f) => f.id === st.view);
    const info = cur && cur.private ? '<p class="hint">Stays on this phone. Not shown in All and not in the All export. Export it from here on purpose.</p>' : "";
    const rm = cur && !cur.preset
      ? `<button class="btn-quiet" type="button" data-act="rmfolder">${st.rmFolder ? "Tap to remove (notes move to Notes)" : "Remove folder"}</button>` : "";
    const undo = st.undo ? `<p class="nts-undo" role="status">Note deleted. <button class="btn-quiet" type="button" data-act="undo">Undo</button></p>` : "";
    // New note leads; Export and the folder's remove button are the quiet tools under the list.
    const none = inFolder.length ? "No notes match this filter." : "No notes here yet. Tap New note to write one.";
    const set = st.view === ns.COMEDY ? ns.setHtml(st.doc, uid) : "";
    root.innerHTML = `<div class="nts-top"><button class="btn" type="button" data-act="new">New note</button></div>${bar}${form}${info}${undo}${ns.filterHtml(inFolder, st.filter)}
      ${rows ? `<div class="lr-sheet"><ul class="nts-list">${rows}</ul>${more}</div>` : `<p class="wcard-note">${none}</p>`}${set}
      <div class="nts-tools"><button class="btn-quiet" type="button" data-act="export"${inFolder.length ? "" : " disabled"}>Export</button>${rm}</div>`;
    dirty(false);
    if (st.adding) { const f = root.querySelector(".nts-fform input"); if (f) f.focus(); }
  }

  function editorView(focus) {
    const n = st.open ? nd.find(st.doc, st.open) : null;
    root.innerHTML = `<div class="nts-ed">
      <label class="lst-sr" for="${uid}">Note text</label>
      <textarea id="${uid}" rows="10" placeholder="Write here. The first line is the title."></textarea>
      <label class="nts-fsel">Folder <select data-act="move">${[{ id: "", name: "Notes" }, ...nd.folders(st.doc)].map((f) => `<option value="${esc(f.id)}"${(n ? n.folder || "" : st.newIn) === f.id ? " selected" : ""}>${esc(f.name)}</option>`).join("")}</select></label>
      ${ns.metaHtml(n, uid)}
      <p class="hint nts-status" aria-live="polite">${n ? "Saved on this phone" : "Saves as you type"}</p>
      ${rc.supported() ? `<div class="nts-voice"><button class="btn-quiet nts-rec" type="button" data-act="rec">Record a voice note</button>
      <span class="hint nts-rstat" data-no-units role="status" aria-live="polite"></span></div>` : '<p class="hint">Voice notes need a browser that can record. Use the keyboard microphone to dictate text.</p>'}
      <ul class="nts-clips"></ul>
      <div class="nts-binned"></div>
      <div class="nts-actions"><button class="btn" type="button" data-act="done">Done</button>
      <button class="btn-quiet nts-del" type="button" data-act="del">${st.confirm ? "Tap to delete" : "Delete"}</button></div></div>`;
    const el = area();
    el.value = n ? n.text : "";
    st.saved = el.value;
    st.baseRev = n ? n.rev : 0;
    st.status = root.querySelector(".nts-state").value;
    st.labels = root.querySelector(".nts-labels").value;
    el.addEventListener("input", () => {
      say("Saving...");
      clearTimeout(st.timer);
      st.timer = setTimeout(flush, SAVE_MS);
    });
    el.addEventListener("blur", flush);
    dirty(true);
    paintClips();
    if (focus) el.focus();
  }

  function dropUrls() { st.urls.forEach((u) => URL.revokeObjectURL(u)); st.urls = []; }

  // The recordings of the open note, each a player and a delete button. Audio plays from a local
  // object URL made from the stored blob; nothing is fetched.
  function paintClips() {
    const ul = root.querySelector(".nts-clips"); // the first list: the live recordings
    if (!ul) return;
    dropUrls();
    const n = st.open ? nd.find(st.doc, st.open) : null;
    ul.innerHTML = nd.clips(n).map((c) => {
      let url = "";
      try { url = URL.createObjectURL(c.blob); st.urls.push(url); } catch (err) { /* damaged clip: no player */ }
      return `<li class="nts-clip"><audio controls preload="metadata" src="${esc(url)}"></audio>
        <span class="hint" data-no-units>${esc(rc.fmtMs(c.ms))}</span>
        <button class="btn-quiet" type="button" data-act="clipdel" data-cid="${esc(c.id)}" aria-label="Delete this recording">Delete recording</button></li>`;
    }).join("");
    paintBinned(n);
  }

  function paintBinned(n) {
    const box = root.querySelector(".nts-binned");
    if (!box) return;
    const rows = nd.binnedClips(n).map((c) => `<li class="nts-clip"><span class="hint" data-no-units>${esc(rc.fmtMs(c.ms))}, deleted ${esc(nd.when(c.deletedAt))}</span>
      <button class="btn-quiet" type="button" data-act="clipback" data-cid="${esc(c.id)}">Restore recording</button></li>`).join("");
    box.innerHTML = rows ? `<p class="hint">Deleted recordings stay here for at least 30 days.</p><ul class="nts-clips">${rows}</ul>` : "";
  }

  const rstat = (text) => { const el = root.querySelector(".nts-rstat"); if (el) el.textContent = text; };
  const recBtn = () => root.querySelector(".nts-rec");

  // Saves a finished recording onto its note, in line with the text saves so no revision clashes.
  function saveClip(id, r) {
    if (!r || !r.blob || !r.blob.size) { rstat("Nothing was recorded."); return st.chain; }
    const clip = { id: `cl-${nd.newId().slice(3)}`, type: r.type, ms: r.ms, created: Date.now(), blob: r.blob };
    st.chain = st.chain.then(async () => {
      st.doc = await ctx.piece.update((d) => nd.addClip(d, id, clip, Date.now(), st.newIn));
      const n = nd.find(st.doc, id);
      if (n && st.open === id) { st.baseRev = n.rev; paintClips(); }
      summarise();
    }).catch(() => rstat("The recording could not be saved. Check the phone's storage."));
    return st.chain;
  }

  async function toggleRec() {
    if (st.rec) { st.rec.stop(); return; }
    const id = st.open;
    const btn = recBtn();
    if (btn) btn.disabled = true;
    let ctl;
    try {
      ctl = await rc.start({ onTick: (ms) => rstat(`Recording ${rc.fmtMs(ms)} of ${rc.fmtMs(rc.MAX_MS)}`) });
    } catch (err) {
      rstat(rc.friendlyError(err));
      if (btn) btn.disabled = false;
      return;
    }
    // The note or the card was closed while the phone asked for the microphone: release it, keep nothing.
    if (st.open !== id || !root.isConnected) { ctl.stop(); ctl.done.catch(() => {}); return; }
    st.rec = ctl;
    if (btn) { btn.disabled = false; btn.textContent = "Stop recording"; }
    rstat("Recording 0:00");
    st.recDone = ctl.done.then(async (r) => {
      st.rec = null;
      const b = recBtn();
      if (b) b.textContent = "Record a voice note";
      await flush();
      await saveClip(id, r);
      rstat(r.capped ? "Stopped at 10 minutes and saved on this phone." : "Saved on this phone.");
    });
  }

  async function stopRec() {
    if (!st.rec) return;
    st.rec.stop();
    await st.recDone;
  }

  function paint(focus) {
    if (st.open) editorView(focus); else listView();
    summarise();
  }

  async function close() {
    await stopRec();
    await flush();
    // Labels that will not be saved: say so and stay once; Done again closes.
    const typed = (root.querySelector(".nts-labels") || {}).value;
    const warning = ns.labelWarning(typed);
    if (warning && st.warned !== typed) { st.warned = typed; say(warning); return; }
    const id = st.open;
    const n = id ? nd.find(st.doc, id) : null;
    if (n && nd.isEmpty(n)) st.doc = await ctx.piece.update((d) => nd.remove(d, id));
    st.open = null;
    st.confirm = false;
    dropUrls();
    paint();
  }

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn || !root.contains(btn)) return;
    const act = btn.dataset.act;
    if (act === "new") { st.open = nd.newId(); st.newIn = st.view === "all" ? "" : st.view; st.undo = null; paint(true); }
    else if (act === "view") { st.view = btn.dataset.view; st.all = false; st.rmFolder = false; st.adding = false; paint(); }
    else if (act === "addfolder") { st.adding = true; paint(); }
    else if (act === "cancelfolder") { st.adding = false; paint(); }
    else if (act === "rmfolder") {
      if (!st.rmFolder) { st.rmFolder = true; paint(); return; }
      const id = st.view;
      st.doc = await ctx.piece.update((d) => nd.removeFolder(d, id));
      st.view = "all";
      st.rmFolder = false;
      paint();
    }
    else if (act === "open") { st.open = btn.dataset.id; st.undo = null; paint(true); }
    else if (act === "done") await close();
    else if (act === "rec") await toggleRec();
    else if (act === "clipdel" || act === "clipback") {
      const id = st.open;
      const cid = btn.dataset.cid;
      const change = act === "clipdel" ? nd.removeClip : nd.restoreClip;
      await st.chain;
      st.doc = await ctx.piece.update((d) => change(d, id, cid));
      follow(nd.find(st.doc, id));
      paintClips();
      summarise();
      say(act === "clipdel" ? "Recording deleted. You can restore it below for at least 30 days." : "Recording restored.");
    }
    else if (act === "setup" || act === "setdown" || act === "setdrop") {
      const id = btn.dataset.id;
      await st.chain;
      st.doc = await ctx.piece.update((d) => (act === "setdrop" ? ns.dropFromSet(d, id) : ns.moveInSet(d, id, act === "setup" ? -1 : 1)));
      paint();
      // The same button again; at the top or bottom it is off, so the other arrow.
      const own = [...root.querySelectorAll(".nts-bit button")].filter((b) => b.dataset.id === id && !b.disabled);
      const next = own.find((b) => b.dataset.act === act) || own[0] || root.querySelector("[data-set-add], .nts-bit button:not([disabled])");
      if (next) next.focus();
    }
    else if (act === "setexport") { await st.chain; await saveText(`zimpost-set-list-${stamp()}.txt`, ns.setText(st.doc)); }
    else if (act === "all") { st.all = !st.all; paint(); }
    else if (act === "export") await saveText(`zimpost-notes-${stamp()}.md`, nd.toMarkdown(st.doc, Date.now(), st.view));
    else if (act === "del") {
      if (!st.confirm) { st.confirm = true; btn.textContent = "Tap to delete"; return; }
      clearTimeout(st.timer);
      const id = st.open;
      await stopRec();
      await st.chain;
      if (nd.find(st.doc, id)) { st.doc = await ctx.piece.update((d) => nd.remove(d, id)); st.undo = id; }
      st.open = null;
      st.confirm = false;
      dropUrls();
      paint();
    } else if (act === "undo" && st.undo) {
      const id = st.undo;
      st.undo = null;
      st.doc = await ctx.piece.update((d) => nd.restore(d, id));
      paint();
    }
  });

  root.addEventListener("input", (event) => {
    const min = event.target.closest(".nts-min");
    if (min) { dirty(true); writeMinutes(min); } else if (event.target.closest(".nts-state, .nts-labels")) writeMeta();
  });
  root.addEventListener("change", async (event) => {
    const min = event.target.closest(".nts-min");
    if (min) { await settleMinutes(min); return; }
    if (event.target.closest(".nts-state, .nts-labels")) { await flush(); return; }
    const pick = event.target.closest("select[data-filter]");
    if (pick) {
      const key = pick.dataset.filter;
      st.filter[key] = pick.value;
      st.all = false;
      paint();
      const again = root.querySelector(`select[data-filter="${key}"]`);
      if (again) again.focus();
      return;
    }
    const add = event.target.closest("select[data-set-add]");
    if (add && add.value) {
      const id = add.value;
      await st.chain;
      st.doc = await ctx.piece.update((d) => ns.addToSet(d, id));
      paint();
      const next = root.querySelector("[data-set-add]") || [...root.querySelectorAll(".nts-min")].find((i) => i.dataset.id === id);
      if (next) next.focus();
      return;
    }
    const sel = event.target.closest('select[data-act="move"]');
    if (!sel || !st.open) return;
    const id = st.open;
    const to = sel.value;
    await flush();
    if (nd.find(st.doc, id)) {
      st.doc = await ctx.piece.update((d) => nd.moveNote(d, id, to));
      follow(nd.find(st.doc, id));
      say(`Moved to ${to ? nd.folderName(st.doc, to) : "Notes"}`);
    } else { st.newIn = to; }
    summarise();
  });
  root.addEventListener("submit", async (event) => {
    const form = event.target.closest(".nts-fform");
    if (!form) return;
    event.preventDefault();
    const name = form.querySelector("input").value;
    st.doc = await ctx.piece.update((d) => nd.addFolder(d, name));
    const made = nd.folders(st.doc).find((f) => f.name.toLowerCase() === name.trim().toLowerCase());
    if (made) st.view = made.id;
    st.adding = false;
    paint();
  });

  // Listeners on the page outlive this card when the screen re-renders; each checks it still exists.
  const off = () => {
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onHide);
    if (st.rec) st.rec.stop();
    dropUrls();
    stop();
  };
  function onHide(e) {
    if (!root.isConnected) { off(); return; }
    if (document.visibilityState === "hidden" || e.type === "pagehide") {
      // The phone ends a recording when the app goes to the background: keep what was recorded.
      if (st.rec) st.rec.stop();
      flush();
    }
  }
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);
  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { off(); return; }
    await load();
    if (!st.open) { if (!root.dataset.dirty) paint(); else summarise(); return; }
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
