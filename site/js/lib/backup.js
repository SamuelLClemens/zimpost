// Back up everything (ZP-B1): one JSON file with the card layout, every piece (notes, lists, budget,
// days, saved news and the rest), the weather places, the calendar list (names, colours, on or off)
// and a few settings. It stays on this device: the file is handed to the share sheet or a download,
// and restore reads a file the person picks. Nothing is sent anywhere.
//
// What is never in the file, and never read here: the app key, the secret calendar links, sign-in
// tokens (they live in the separate secret store, which this module does not import or open), the
// cached weather, news and calendar events (they are fetched again). The calendar list is copied field
// by field (id, name, colour, kind, on or off), so a link typed into a name field is the only way a
// value could ride along; restore therefore tells the person to type the links again.
//
// Restore validates every field of the file before anything is written, refuses a file it cannot
// read with a plain message, shows the counts for a confirm step, and keeps the current data until
// the new data is written (a failed write puts the old data back).
//
// Voice recordings (Blobs on notes) travel as { $blob: base64, type } in the same place; a restore
// never removes a recording that is already on this device.
import * as realStore from "./store.js";
import * as realPieces from "./pieces.js";

export const FORMAT = "zimpost-backup";
export const MAX_BYTES = 100 * 1024 * 1024;   // about 70 MB of recordings
const MAX_PIECE_BYTES = 5 * 1024 * 1024;
const ID = /^[A-Za-z0-9._:-]{1,80}$/;
const CID = /^c-[a-z0-9-]{1,40}$/;
const TYPE = /^[a-z0-9-]{1,30}$/;
const CAL_ID = /^[a-z0-9-]{1,40}$/;
const COLOURS = new Set(["sky", "navy", "purple", "green", "teal", "pink", "slate", "sun"]);
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
// What the person chose. Keys are only ever added: an older app skips the ones it does not know, and a file without
// them still restores. A value of a new key with the wrong shape is skipped, never a reason to refuse the file.
const SETTING_KEYS = ["units", "fmt", "quiz", "foldN", "lang", "wxUnits", "newsTextOnly", "foldS", "look", "skyPick"];
const flat = (v, ok) => isObj(v) && Object.values(v).every(ok);
const SHAPE = {
  lang: (v) => typeof v === "string" && v.length <= 10,
  wxUnits: (v) => flat(v, (x) => typeof x === "string" && x.length <= 10),
  newsTextOnly: (v) => typeof v === "boolean",
  foldS: (v) => flat(v, (x) => x === 0 || x === 1),
  look: (v) => v === "ring" || v === "line",
  skyPick: (v) => flat(v, (x) => typeof x === "string" && /^[a-z-]{1,30}$/.test(x)), // lib/sky-choice.js shows only names it knows
};
const MAX = { cards: 60, pieces: 2000, places: 40, calendars: 40 };
const NOT_BACKUP = "That file is not a Zimpost backup. Nothing was changed.";

const bad = (why) => Object.assign(new Error(why), { backup: true });
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Copies a JSON value, refusing anything that is not plain data (depth and key limits).
function clean(v, depth = 0) {
  if (depth > 14) throw bad("too deep");
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") { if (!Number.isFinite(v)) throw bad("number"); return v; }
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1));
  if (isObj(v)) {
    const out = {};
    for (const k of Object.keys(v)) {
      if (BAD_KEYS.has(k)) throw bad("key");
      out[k] = clean(v[k], depth + 1);
    }
    return out;
  }
  throw bad("type");
}

// ---------- voice recordings: data.notes[].audio[].blob (lib/note-doc.js), the only Blobs in a piece
const isBlob = (v) => typeof Blob === "function" && v instanceof Blob;
const notesOf = (rec) => (rec && isObj(rec.data) && Array.isArray(rec.data.notes) ? rec.data.notes : []);
const clipsOf = (n) => (n && Array.isArray(n.audio) ? n.audio : []);
const recorded = (n) => clipsOf(n).filter((c) => c && isBlob(c.blob));

async function toMarker(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { $blob: btoa(bin), type: blob.type };
}

async function packClips(rec) {
  for (const n of notesOf(rec)) for (const c of recorded(n)) c.blob = await toMarker(c.blob);   // rec is a copy
  return rec;
}

function unpackClips(rec) {
  for (const n of notesOf(rec)) {
    for (const c of clipsOf(n)) {
      const m = c && c.blob;
      if (typeof Blob !== "function" || !isObj(m) || typeof m.$blob !== "string" || !/^audio\//.test(m.type)) continue;
      let bin;
      try { bin = atob(m.$blob); } catch (err) { throw bad("recording"); }
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      c.blob = new Blob([bytes], { type: m.type });
    }
  }
  return rec;
}

// The file's pieces plus every recording on this device that they lack: the clip, and where needed
// the note, folder or piece that holds it. Recordings never change, so the device copy wins.
function keepRecordings(filePieces, devicePieces) {
  const out = filePieces.slice();
  for (const dev of devicePieces) {
    const voiced = notesOf(dev).filter((n) => recorded(n).length);
    if (!voiced.length) continue;
    const i = out.findIndex((p) => p.pid === dev.pid);
    if (i < 0) { out.push({ ...dev, data: { ...dev.data, notes: voiced } }); continue; }
    const data = isObj(out[i].data) ? out[i].data : {};
    const notes = notesOf(out[i]).slice();
    let folders = Array.isArray(data.folders) ? data.folders : [];
    for (const mine of voiced) {
      const j = notes.findIndex((n) => n && n.id === mine.id);
      if (j < 0) {
        notes.push(mine);
        const f = (dev.data.folders || []).find((x) => x && x.id === mine.folder);
        if (f && !folders.some((x) => x && x.id === f.id)) folders = [...folders, f];
        continue;
      }
      const left = new Map(recorded(mine).map((c) => [c.id, c]));
      const audio = clipsOf(notes[j]).map((c) => { const d = c && left.get(c.id); if (d) left.delete(c.id); return d || c; });
      notes[j] = { ...notes[j], audio: [...audio, ...left.values()], deleted: notes[j].deleted === true && mine.deleted === true };
    }
    out[i] = { ...out[i], data: { ...data, schema: 1, notes, ...(folders.length ? { folders } : {}) } };
  }
  return out;
}

const text = (v, max) => (typeof v === "string" && v.length <= max ? v : null);

function cleanCard(c) {
  if (!isObj(c) || typeof c.cid !== "string" || !CID.test(c.cid) || typeof c.type !== "string" || !TYPE.test(c.type)) throw bad("card");
  const out = {
    cid: c.cid, pieceId: typeof c.pieceId === "string" && ID.test(c.pieceId) ? c.pieceId : null, type: c.type,
    collapsed: c.collapsed === true, size: c.size === "full" ? "full" : "compact", span: Number(c.span) === 2 ? 2 : 1,
    config: isObj(c.config) ? clean(c.config) : {},
  };
  if (c.hidden === true) out.hidden = true;
  if (typeof c.removed === "number" && Number.isFinite(c.removed)) out.removed = c.removed;
  return out;
}

function cleanLayout(l) {
  if (!isObj(l) || !Array.isArray(l.cards) || l.cards.length > MAX.cards) throw bad("layout");
  const seen = new Set();
  const cards = l.cards.map((c) => {
    const k = cleanCard(c);
    if (seen.has(k.cid)) throw bad("card");
    seen.add(k.cid);
    return k;
  });
  const out = { schema: 1, mode: l.mode === "grid" ? "grid" : "stack", cards };
  if (l.ordered === true) out.ordered = true;   // the person moved a card: Today keeps their order
  return out;
}

function cleanPiece(p) {
  if (!isObj(p) || typeof p.pid !== "string" || !ID.test(p.pid) || typeof p.type !== "string" || !TYPE.test(p.type)) throw bad("piece");
  if (JSON.stringify(p, (k, v) => (k === "$blob" ? "" : v)).length > MAX_PIECE_BYTES) throw bad("piece size");   // recordings count toward MAX_BYTES only
  // Personal values are fixed, whatever the file says (sharing is not built yet).
  return {
    pid: p.pid, type: p.type, sid: "me", owner: "me", schema: 1,
    rev: Number.isInteger(p.rev) && p.rev >= 0 ? p.rev : 0, level: "private", grants: [],
    kind: text(p.kind, 20) || "doc", updated: Number.isFinite(p.updated) ? p.updated : Date.now(),
    data: p.data === undefined ? null : clean(p.data),
  };
}

function cleanPlace(p) {
  if (!isObj(p) || typeof p.id !== "string" || !ID.test(p.id) || !text(p.name, 120) || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) ||
    Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) throw bad("place");
  return clean(p);
}

function cleanCalendar(c) {
  if (!isObj(c) || typeof c.id !== "string" || !CAL_ID.test(c.id) || (c.kind !== "link" && c.kind !== "google")) throw bad("calendar");
  return {
    id: c.id, name: (text(c.name, 40) || "Calendar").replace(/\s+/g, " ").trim() || "Calendar",
    colour: COLOURS.has(c.colour) ? c.colour : "slate", kind: c.kind, enabled: c.enabled !== false,
  };
}

// Folded headings: two lists of ids. An id may hold spaces (a topic), so only its length is capped.
function cleanFolds(v) {
  const ids = (list) => (list === undefined ? [] : listOf(list, 500, (x) => { if (!text(x, 120)) throw bad("fold"); return x; }));
  if (!isObj(v)) throw bad("fold");
  return { news: ids(v.news), sports: ids(v.sports) };
}

function listOf(v, max, one) {
  if (!Array.isArray(v) || v.length > max) throw bad("list");
  return v.map(one);
}

// Builds the file text from what is on this device now. Throws when a recording cannot be read, or when
// even without recordings the file would be too large to restore (err.why then says so). `report` is
// told when the file does not hold everything: `unread` (the database could not be read, so only what
// is in memory is in it) and `leftOut` (recordings dropped to stay under the size limit).
export async function build(deps = {}, now = new Date(), report = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  const max = deps.max || MAX_BYTES;
  const layout = store.get("layout");
  const settings = {};
  for (const k of SETTING_KEYS) { const v = store.get(k); if (v !== null && v !== undefined) settings[k] = v; }
  let records;
  try { records = await pieces.allRecords({ strict: true }); } catch (err) { report.unread = true; records = await pieces.allRecords(); }
  const file = {
    format: FORMAT, version: 1, created: now.toISOString(),
    layout: layout && Array.isArray(layout.cards) ? layout : { schema: 1, mode: "stack", cards: [] },
    pieces: records,
    places: Array.isArray(store.get("places")) ? store.get("places") : [],
    calendars: (Array.isArray(store.get("calendars")) ? store.get("calendars") : []).filter(isObj).map((c) => ({ id: c.id, name: c.name, colour: c.colour, kind: c.kind, enabled: c.enabled !== false })),
    settings,
  };
  const tooLarge = () => Object.assign(bad("too large"), { why: "Your data is too large for one backup file. No file was saved." });
  const size = (out) => (typeof Blob === "function" ? new Blob([out]).size : out.length);
  const clips = records.flatMap((rec) => notesOf(rec).flatMap(recorded));
  if (clips.reduce((sum, c) => sum + c.blob.size * 4 / 3, 0) < max) {
    // version 2 marks a file with recordings, so that an older app refuses it instead of storing them unusable
    if (clips.length) file.version = 2;
    for (const rec of records) await packClips(rec);   // records are copies
    const out = JSON.stringify(file, null, 2);
    if (size(out) <= max) return out;
    if (!clips.length) throw tooLarge();
  }
  for (const rec of records) for (const n of notesOf(rec)) if (clipsOf(n).length) n.audio = clipsOf(n).filter((c) => !clips.includes(c));
  report.leftOut = clips.length;
  file.version = 1;
  const out = JSON.stringify(file, null, 2);
  if (size(out) > max) throw tooLarge();
  return out;
}

// Reads and checks a file's text. Returns { ok: true, data, counts } or { ok: false, why }.
export function parse(raw) {
  if (typeof raw !== "string" || raw.length > MAX_BYTES) return { ok: false, why: "That file is too large to be a Zimpost backup. Nothing was changed." };
  let top;
  try { top = JSON.parse(raw); } catch (err) { return { ok: false, why: NOT_BACKUP }; }
  if (!isObj(top) || top.format !== FORMAT || (top.version !== 1 && top.version !== 2)) return { ok: false, why: NOT_BACKUP };
  try {
    const data = {
      layout: cleanLayout(top.layout),
      pieces: listOf(top.pieces, MAX.pieces, cleanPiece),
      places: listOf(top.places, MAX.places, cleanPlace),
      calendars: listOf(top.calendars, MAX.calendars, cleanCalendar),
      settings: {},
    };
    if (top.settings !== undefined && !isObj(top.settings)) throw bad("settings");
    for (const k of SETTING_KEYS) {
      if (top.settings && top.settings[k] !== undefined) {
        const v = k === "foldN" ? cleanFolds(top.settings[k]) : clean(top.settings[k]);
        if (JSON.stringify(v).length > 20000) throw bad("setting");
        if (!SHAPE[k] || SHAPE[k](v)) data.settings[k] = v;
      }
    }
    const pids = new Set();
    for (const p of data.pieces) { if (pids.has(p.pid)) throw bad("piece"); pids.add(p.pid); unpackClips(p); }
    return { ok: true, data, counts: countsOf(data) };
  } catch (err) {
    if (err && err.backup) return { ok: false, why: "The backup file has something that cannot be read. Nothing was changed." };
    throw err;
  }
}

function countsOf(data) {
  return { cards: data.layout.cards.length, pieces: data.pieces.length, places: data.places.length, calendars: data.calendars.length, settings: Object.keys(data.settings).length };
}

// The same counts for what is on this device now (the preview shows both sides).
export async function currentCounts(deps = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  const layout = store.get("layout");
  const arr = (k) => (Array.isArray(store.get(k)) ? store.get(k).length : 0);
  return {
    cards: layout && Array.isArray(layout.cards) ? layout.cards.length : 0, pieces: (await pieces.allRecords()).length,
    places: arr("places"), calendars: arr("calendars"), settings: SETTING_KEYS.filter((k) => store.get(k) !== null && store.get(k) !== undefined).length,
  };
}

// Writes a checked backup. The config values go first, because each can be put back; the pieces go last,
// in one all-or-nothing step, so a failure never has to rewrite them. Returns { ok: true } or { ok: false, why }.
export async function restore(data, deps = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  const keys = ["layout", "places", "place", "calendars", ...SETTING_KEYS];
  const before = {};
  for (const k of keys) before[k] = store.get(k);
  let oldPieces;
  try { oldPieces = await pieces.allRecords({ strict: true }); } catch (err) { return { ok: false, why: "Your current data could not be read, so it was not replaced. Nothing was changed." }; }
  // An app from before recordings were carried may have stored a new file's recordings as text.
  for (const rec of oldPieces) { try { unpackClips(rec); } catch (err) { /* left as it is */ } }
  const next = keepRecordings(data.pieces, oldPieces);
  const writes = [["layout", data.layout], ["places", data.places], ["calendars", data.calendars]];
  for (const k of SETTING_KEYS) if (k in data.settings) writes.push([k, data.settings[k]]);
  let done = true;
  for (const [k, v] of writes) if (store.set(k, v) === false) { done = false; break; }
  if (done) done = (data.places.length ? store.set("place", data.places[0]) : store.remove("place")) !== false;
  if (done && await pieces.replaceAll(next)) return { ok: true };
  let back = true;
  for (const k of keys) {
    if (JSON.stringify(store.get(k)) === JSON.stringify(before[k])) continue;   // never changed
    const res = before[k] === null || before[k] === undefined ? store.remove(k) : store.set(k, before[k]);
    if (res === false) back = false;
  }
  return { ok: false, why: back ? "Could not save everything, so your current data was kept. Nothing was changed."
    : "Could not save everything. Your notes and lists were not replaced, but some settings may have changed. Free some space and restore again." };
}
