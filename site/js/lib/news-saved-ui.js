// The Saved view of the News card (slice 9d): the list with search, filter, notes, Undo, export and import,
// and the two sheets (the first-use Archive note and the public-copy warning). Text goes through esc().
import { esc } from "./dom.js";
import { FILTERS, find, live } from "./news-saved.js";

const when = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");

function archiveText(r) {
  const s = r.archive && r.archive.state;
  if (s === "found") return "Archive copy";
  if (s === "none") return "No archive copy";
  if (s === "off") return "Archive lookup is off";
  return "Archive not checked yet";
}

function itemHtml(r, editing) {
  const a = r.archive || {};
  const meta = [r.outlet, when(r.published)].filter(Boolean).map(esc).join(" . ");
  const copy = a.state === "found" && a.url ? `<a class="btn-quiet nw-act" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Archive copy</a>` : "";
  const ask = a.state !== "found" ? `<button class="btn-quiet nw-act" type="button" data-sv="ask" data-id="${esc(r.id)}">Ask the Archive to save</button>` : "";
  const check = a.state === "none" || a.state === "unchecked" || a.state === "off" ? `<button class="btn-quiet nw-act" type="button" data-sv="check" data-id="${esc(r.id)}">Check the Archive</button>` : "";
  return `<li class="nw-story nw-saved" data-id="${esc(r.id)}">
    <h3 class="nw-title"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a></h3>
    <p class="nw-meta">${meta}${meta ? " . " : ""}${esc(archiveText(r))}</p>
    ${r.summary ? `<p class="nw-sum">${esc(r.summary)}</p>` : ""}
    ${r.note && !editing ? `<p class="nw-note-text">Your note: ${esc(r.note)}</p>` : ""}
    ${editing ? `<div class="field"><label for="nw-n-${esc(r.id)}">Your note</label><textarea id="nw-n-${esc(r.id)}" class="nw-note-in" rows="3" maxlength="1000">${esc(r.note)}</textarea></div>
      <p class="nw-acts"><button class="btn" type="button" data-sv="note-save" data-id="${esc(r.id)}">Save note</button><button class="btn-quiet nw-act" type="button" data-sv="note-cancel" data-id="${esc(r.id)}">Cancel</button></p>` : ""}
    <p class="nw-acts nw-acts-wrap"><a class="btn-quiet nw-act" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open</a>${copy}
      <button class="btn-quiet nw-act" type="button" data-sv="note" data-id="${esc(r.id)}">${r.note ? "Edit note" : "Note"}</button>${ask}${check}
      <button class="btn-quiet nw-act" type="button" data-sv="remove" data-id="${esc(r.id)}">Remove</button></p>
  </li>`;
}

// state: { q, filter, editing (id or ""), undo ({ id, title } or null), message }
export function savedHtml(list, state, archiveOn) {
  const items = find(list, state);
  const total = live(list).length;
  return `<div class="nw-saved-view">
    <h3 class="nw-sub">Saved (${total})</h3>
    <div class="nw-bar nw-bar-wrap">
      <button class="btn-quiet" type="button" data-sv="export-md"${total ? "" : " disabled"}>Export Markdown</button>
      <button class="btn-quiet" type="button" data-sv="export-json"${total ? "" : " disabled"}>Export JSON</button>
      <button class="btn-quiet" type="button" data-sv="import">Import</button>
      <input class="nw-file" type="file" accept="application/json,.json" hidden aria-label="Import saved stories">
    </div>
    <div class="nw-sel"><label for="nw-sq">Search saved stories</label><input id="nw-sq" type="search" maxlength="80" value="${esc(state.q)}" placeholder="Headline, outlet or note"></div>
    <div class="nw-sel"><label for="nw-sf">Show</label><select id="nw-sf">${FILTERS.map(([v, l]) => `<option value="${v}"${v === state.filter ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <label class="nw-switch"><input type="checkbox" id="nw-arch"${archiveOn ? " checked" : ""}> <span>Look for an Internet Archive copy when I save</span></label>
    <p class="nw-fine" role="status">${state.undo ? `Removed. <button class="btn-quiet nw-act" type="button" data-sv="undo" data-id="${esc(state.undo.id)}">Undo</button>` : esc(state.message || "")}</p>
    ${items.length ? `<ol class="nw-list">${items.map((r) => itemHtml(r, state.editing === r.id)).join("")}</ol>` : `<p class="nw-note">${total ? "Nothing matches." : "Nothing saved yet. Tap Save on a story."}</p>`}
    <p class="nw-fine">Saved stories are kept on this phone until you remove them. Export is your backup.</p>
  </div>`;
}

export const archiveNoteHtml = () => `<h3 class="nw-sheet-title">Internet Archive copy</h3>
  <p>When you save a story, Zimpost asks the Internet Archive whether it already has a copy, so you can still read the story if the outlet moves it.</p>
  <p>The Archive sees the story address, coming from Zimpost's server and not from your phone. It learns that someone looked at that page.</p>
  <div class="nw-sheet-row"><button class="btn" type="button" data-sv="note-ok">Keep looking for copies</button><button class="btn-quiet" type="button" data-sv="note-off">Turn it off</button></div>`;

export const publicCopyHtml = (id) => `<h3 class="nw-sheet-title">Ask the Archive to save</h3>
  <p>This asks the Internet Archive to keep a public copy of this page. Anyone can see that it was saved.</p>
  <div class="nw-sheet-row"><button class="btn" type="button" data-sv="ask-go" data-id="${esc(id)}">Open the Archive's page</button></div>`;
