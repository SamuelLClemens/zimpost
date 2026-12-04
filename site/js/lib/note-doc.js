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
export function save(doc, id, text, baseRev, now = Date.now()) {
  const d = norm(doc);
  const notes = d.notes.slice();
  const i = notes.findIndex((n) => n.id === id);
  if (i < 0) {
    notes.push({ id, text, rev: 1, created: now, updated: now });
    return { ...d, schema: 1, notes };
  }
  const cur = notes[i];
  if (cur.text === text && !cur.deleted) return d;
  if (cur.rev !== baseRev && !cur.deleted && cur.text !== text) {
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

// Voice notes (slice 8b) hang on a note as `audio: [ { id, type, ms, created, blob } ]`. The blob is
// stored in the piece on this device and never leaves it. `save` keeps them (it spreads the note).
export function clips(n) {
  return n && Array.isArray(n.audio) ? n.audio : [];
}

// A note with no text and no recording is empty and is dropped when the editor closes.
export function isEmpty(n) {
  return !n || (!String(n.text || "").trim() && clips(n).length === 0);
}

// Adds a recording; creates the note when it does not exist yet. Bumps rev like any change.
export function addClip(doc, id, clip, now = Date.now()) {
  const d = norm(doc);
  const notes = d.notes.slice();
  const i = notes.findIndex((n) => n.id === id);
  if (i < 0) {
    notes.push({ id, text: "", rev: 1, created: now, updated: now, audio: [clip] });
  } else {
    const cur = notes[i];
    notes[i] = { ...cur, audio: [...clips(cur), clip], rev: cur.rev + 1, updated: now };
  }
  return { ...d, schema: 1, notes };
}

export function removeClip(doc, id, clipId, now = Date.now()) {
  const d = norm(doc);
  return { ...d, notes: d.notes.map((n) => (n.id === id
    ? { ...n, audio: clips(n).filter((c) => c.id !== clipId), rev: n.rev + 1, updated: now } : n)) };
}

const when = (ms) => new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// All live notes as one Markdown file. Note text is written as typed (it may already be Markdown).
export function toMarkdown(doc, now = Date.now()) {
  const parts = [`# Notes from Zimpost`, ``, `Exported ${when(now)}`];
  for (const n of live(doc)) {
    parts.push(``, `---`, ``, n.text.trim() || "(empty note)", ``, ...(clips(n).length ? [`*${clips(n).length} voice note${clips(n).length === 1 ? "" : "s"} stay on the phone and are not in this file.*`, ``] : []), `*Updated ${when(n.updated)}*`);
  }
  return parts.join("\n") + "\n";
}

export { when };
