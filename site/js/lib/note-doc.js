// Notes live in one `doc` piece (PLAN 9.4): { schema: 1, notes: [ { id, text, rev, created, updated,
// deleted?, copyOf? } ] }. Deleted notes stay as tombstones so a later merge cannot bring them back
// by mistake. Every function here returns a new doc; the old one is never changed.

export function emptyDoc() {
  return { schema: 1, notes: [] };
}

const norm = (doc) => (doc && Array.isArray(doc.notes) ? doc : emptyDoc());

export function newId() {
  const rnd = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("")
    : Math.random().toString(16).slice(2, 10);
  return `nt-${rnd}`;
}

export function find(doc, id) {
  return norm(doc).notes.find((n) => n.id === id) || null;
}

// The notes to show, newest change first.
export function live(doc) {
  return norm(doc).notes.filter((n) => !n.deleted).sort((a, b) => b.updated - a.updated);
}

// First line with text, without Markdown heading marks.
export function title(text) {
  const line = String(text || "").split("\n").map((l) => l.replace(/^#+\s*/, "").trim()).find(Boolean);
  return line ? line.slice(0, 80) : "Empty note";
}

export function preview(text) {
  const lines = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.slice(1).join(" ").slice(0, 120);
}

// Saves `text` for note `id`, typed on top of version `baseRev`. When another tab saved different
// text in between, this save wins (last write) and the other text is kept as a visible conflict
// copy, so nothing typed is lost (CLAUDE.md, sharing and sync rules).
export function save(doc, id, text, baseRev, now = Date.now(), folder = "") {
  const d = norm(doc);
  const notes = d.notes.slice();
  const i = notes.findIndex((n) => n.id === id);
  if (i < 0) {
    notes.push({ id, text, rev: 1, created: now, updated: now, ...(folder ? { folder } : {}) });
    return { ...d, schema: 1, notes };
  }
  const cur = notes[i];
  if (cur.text === text && !cur.deleted) return d;
  if (cur.rev !== baseRev && !cur.deleted && cur.text !== text && cur.text.trim()) {
    notes.push({ id: newId(), text: cur.text, rev: 1, created: now, updated: cur.updated, copyOf: id });
  }
  notes[i] = { ...cur, text, rev: cur.rev + 1, updated: now, deleted: false };
  return { ...d, schema: 1, notes };
}

export function remove(doc, id, now = Date.now()) {
  const d = norm(doc);
  return { ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, deleted: true, rev: n.rev + 1, updated: now } : n)) };
}

export function restore(doc, id, now = Date.now()) {
  const d = norm(doc);
  return { ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, deleted: false, rev: n.rev + 1, updated: now } : n)) };
}

// "Delete for good" (the bin): the deleted notes named are emptied of text, recordings and folder. The tombstone
// stays, so a later merge cannot bring them back. Every other note is untouched.
export function purge(doc, ids, now = Date.now()) {
  const d = norm(doc);
  const gone = new Set(ids);
  return { ...d, notes: d.notes.map((n) => (gone.has(n.id) ? { id: n.id, text: "", rev: n.rev + 1, created: n.created, updated: now, deleted: true } : n)) };
}

// Voice notes (slice 8b) hang on a note as `audio: [ { id, type, ms, created, blob } ]`. The blob is
// stored in the piece on this device and leaves it only inside a backup file the person saves. `save` keeps them (it spreads the note).
// A deleted recording stays in the same list with `deletedAt` for at least 30 days (MP-5c), so the backup, the
// safety copies and an older copy of the app carry it without knowing the mark.
// One clock reading is never trusted: the Notes card also counts the separate days on which it saw the deleted
// recording (`seenDay`, `seenDays`). A clock that jumps forward counts one day, one that goes back counts none.
const DAY_MS = 24 * 3600 * 1000;
const KEEP_MS = 30 * DAY_MS;
const SEEN_DAYS = 31; // 31 different dates after the deletion are at least 30 whole days
const dayOf = (ms) => Math.floor(ms / DAY_MS);
const allClips = (n) => (n && Array.isArray(n.audio) ? n.audio : []);
const expired = (c, now) => typeof c.deletedAt === "number" && now - c.deletedAt > KEEP_MS && c.seenDays >= SEEN_DAYS;

// The clip without its deletion mark.
export function unmarked({ deletedAt, seenDay, seenDays, ...c }) {
  return c;
}

function observed(c, now) {
  const day = dayOf(now);
  if (!c.deletedAt || c.seenDay === day) return c;
  const count = Number.isInteger(c.seenDays) ? c.seenDays : 0;
  return { ...c, seenDay: day, seenDays: day > c.seenDay ? count + 1 : count };
}

export function clips(n) {
  return allClips(n).filter((c) => !c.deletedAt);
}

// Deleted recordings that can still be restored, newest first.
export function binnedClips(n) {
  return allClips(n).filter((c) => c.deletedAt).sort((a, b) => b.deletedAt - a.deletedAt);
}

// A note with no text, recording (deleted ones count until they expire), label or status is empty and is dropped
// when the editor closes.
export function isEmpty(n) {
  return !n || (!String(n.text || "").trim() && allClips(n).length === 0 && !n.status && !(n.labels && n.labels.length));
}

// Adds a recording; creates the note when it does not exist yet. Bumps rev like any change.
export function addClip(doc, id, clip, now = Date.now(), folder = "") {
  const d = norm(doc);
  const notes = d.notes.slice();
  const i = notes.findIndex((n) => n.id === id);
  if (i < 0) {
    notes.push({ id, text: "", rev: 1, created: now, updated: now, audio: [clip], ...(folder ? { folder } : {}) });
  } else {
    const cur = notes[i];
    notes[i] = { ...cur, audio: [...allClips(cur), clip], rev: cur.rev + 1, updated: now };
  }
  return { ...d, schema: 1, notes };
}

function changeClip(doc, id, clipId, now, fn) {
  const d = norm(doc);
  return { ...d, notes: d.notes.map((n) => (n.id === id
    ? { ...n, audio: allClips(n).map((c) => (c.id === clipId ? fn(c) : c)), rev: n.rev + 1, updated: now } : n)) };
}

// Deleting a recording only marks it; `restoreClip` takes the mark off.
export function removeClip(doc, id, clipId, now = Date.now()) {
  return changeClip(doc, id, clipId, now, (c) => (c.deletedAt ? c : { ...c, deletedAt: now, seenDay: dayOf(now), seenDays: 0 }));
}

export function restoreClip(doc, id, clipId, now = Date.now()) {
  return changeClip(doc, id, clipId, now, unmarked);
}

// The only place a recording leaves for good by itself: more than 30 days after it was deleted, and only once it
// was seen deleted on enough separate days. Also records today's sighting; returns the same doc when there is
// nothing to record. The text does not change, so no revision is bumped (no false conflict copy).
export function expireClips(doc, now = Date.now()) {
  const d = norm(doc);
  let changed = false;
  const notes = d.notes.map((n) => {
    const seen = allClips(n).map((c) => observed(c, now));
    const kept = seen.filter((c) => !expired(c, now));
    if (kept.length === allClips(n).length && kept.every((c, i) => c === n.audio[i])) return n;
    changed = true;
    const next = { ...n, audio: kept };
    return isEmpty(next) ? { ...next, deleted: true } : next;
  });
  return changed ? { ...d, notes } : doc;
}

// Folders (additive, schema stays 1): `doc.folders: [ { id, name, deleted? } ]` and `note.folder` (an id;
// absent means "Notes", the unfiled list). Two ready-made folders always exist and cannot be removed;
// they are not stored until a note uses them. An old copy of the app ignores both fields and keeps the notes.
export const PRESETS = [
  { id: "fd-comedy", name: "Comedy", preset: true },
  { id: "fd-gone", name: "If I am gone", preset: true, private: true },
];
const PRIVATE_FOLDER = "fd-gone";

export function folders(doc) {
  const own = (norm(doc).folders || []).filter((f) => f && f.id && !f.deleted && !PRESETS.some((p) => p.id === f.id));
  return [...PRESETS, ...own];
}

export function folderName(doc, id) {
  const f = folders(doc).find((x) => x.id === id);
  return f ? f.name : "";
}

function newFolderId() {
  return `fd-${newId().slice(3)}`;
}

export function addFolder(doc, name, now = Date.now()) {
  const d = norm(doc);
  const clean = String(name || "").trim().slice(0, 40);
  if (!clean) return d;
  const taken = folders(d).some((f) => f.name.toLowerCase() === clean.toLowerCase());
  if (taken) return d;
  return { ...d, schema: 1, folders: [...(d.folders || []), { id: newFolderId(), name: clean, created: now }] };
}

// Removing a folder never removes a note: its notes go back to the unfiled list.
export function removeFolder(doc, id, now = Date.now()) {
  const d = norm(doc);
  if (PRESETS.some((p) => p.id === id)) return d;
  return {
    ...d,
    folders: (d.folders || []).map((f) => (f.id === id ? { ...f, deleted: true } : f)),
    notes: d.notes.map((n) => (n.folder === id ? { ...n, folder: "", rev: n.rev + 1, updated: now } : n)),
  };
}

export function moveNote(doc, id, folder, now = Date.now()) {
  const d = norm(doc);
  const to = folder && folders(d).some((f) => f.id === folder) ? folder : "";
  return { ...d, notes: d.notes.map((n) => (n.id === id && (n.folder || "") !== to ? { ...n, folder: to, rev: n.rev + 1, updated: now } : n)) };
}

// Notes of one view: "all" (everything except the private folder), "" (unfiled) or a folder id.
export function inView(doc, view) {
  return live(doc).filter((n) => (view === "all" ? n.folder !== PRIVATE_FOLDER : (n.folder || "") === view));
}

const when = (ms) => new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// All live notes as one Markdown file. Note text is written as typed (it may already be Markdown).
// `view` picks the notes ("all" leaves the private folder out; it exports only when opened on purpose).
export function toMarkdown(doc, now = Date.now(), view = "all") {
  const parts = [`# Notes from Zimpost`, ``, `Exported ${when(now)}`];
  for (const n of inView(doc, view)) {
    const meta = [
      ...(Array.isArray(n.labels) && n.labels.length ? [`Labels: ${n.labels.join(", ")}`] : []),
      ...(n.status ? [`Status: ${n.status}`] : []),
    ];
    parts.push(``, `---`, ``, n.text.trim() || "(empty note)", ``, ...(meta.length ? [...meta, ``] : []), ...(clips(n).length ? [`*${clips(n).length} voice note${clips(n).length === 1 ? "" : "s"} stay on the phone and are not in this file.*`, ``] : []), `*Updated ${when(n.updated)}*`);
  }
  return parts.join("\n") + "\n";
}

export { when };
