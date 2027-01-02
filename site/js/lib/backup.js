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
//
// Private layers (D4) are in a locked file only when the caller hands them in, and only under the app's code. This
// module never opens the vault, and a restore never writes them: readFile returns them as `private`.
import * as realStore from "./store.js";
import * as realPieces from "./pieces.js";
import * as safety from "./safety-copy.js";
import * as lock from "./backup-lock.js";
import { normalise } from "./private-layers.js";
import { isBlob, notesOf, clipsOf, recorded, keepRecordings, AUDIO, unpackClips, unpackKept } from "./safety-copy.js";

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
const SETTING_KEYS = ["units", "fmt", "quiz", "foldN", "lang", "wxUnits", "newsTextOnly", "foldS", "look", "skyPick", "sunDark", "ringSun", "ringMoon", "ringTemp", "ringPlaces"];
const flat = (v, ok) => isObj(v) && Object.values(v).every(ok);
const SHAPE = {
  lang: (v) => typeof v === "string" && v.length <= 10,
  wxUnits: (v) => flat(v, (x) => typeof x === "string" && x.length <= 10),
  newsTextOnly: (v) => typeof v === "boolean",
  foldS: (v) => flat(v, (x) => x === 0 || x === 1),
  look: (v) => v === "ring" || v === "line",
  sunDark: (v) => typeof v === "boolean",
  ...Object.fromEntries(["ringSun", "ringMoon", "ringTemp", "ringPlaces"].map((k) => [k, (v) => typeof v === "boolean"])), // lib/ring-switches.js
  skyPick: (v) => flat(v, (x) => typeof x === "string" && /^[a-z-]{1,30}$/.test(x)), // lib/sky-choice.js shows only names it knows
};
// Far above real use. The writer and the reader share them, and the writer names what is over.
const MAX = { cards: 500, pieces: 10000, places: 500, calendars: 200 };
const MAX_FOLDS = 2000;
const MAX_SETTING = 200000;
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

// ---------- voice recordings (safety-copy.js finds them and keeps them)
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
  const ids = (list) => (list === undefined ? [] : listOf(list, MAX_FOLDS, (x) => { if (!text(x, 120)) throw bad("fold"); return x; }));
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
function gather(store, records, now) {
  const layout = store.get("layout");
  const settings = {};
  for (const k of SETTING_KEYS) { const v = store.get(k); if (v !== null && v !== undefined) settings[k] = v; }
  return {
    format: FORMAT, version: 1, created: now.toISOString(),
    layout: layout && Array.isArray(layout.cards) ? layout : { schema: 1, mode: "stack", cards: [] },
    pieces: records,
    places: Array.isArray(store.get("places")) ? store.get("places") : [],
    calendars: (Array.isArray(store.get("calendars")) ? store.get("calendars") : []).filter(isObj).map((c) => ({ id: c.id, name: c.name, colour: c.colour, kind: c.kind, enabled: c.enabled !== false })),
    settings,
  };
}

const stop = (why) => Object.assign(bad(why), { why });
const tooLarge = () => stop("Your data is too large for one backup file. No file was saved.");

// The readable form. The app no longer saves it (MP-7, locked files only); tests use it to make old files.
export async function build(deps = {}, now = new Date(), report = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  const max = deps.max || MAX_BYTES;
  let records;
  try { records = await pieces.allRecords({ strict: true }); } catch (err) { report.unread = true; records = await pieces.allRecords(); }
  const file = gather(store, records, now);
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

// One setting as a restore reads it; throws when it cannot.
function readSetting(k, value) {
  const v = k === "foldN" ? cleanFolds(value) : clean(value);
  if (JSON.stringify(v).length > MAX_SETTING) throw bad("setting");
  return v;
}

// Names what would make a restore refuse the file, or "" when nothing is found.
function culprit(file) {
  const counts = [["cards", "cards on Home", file.layout.cards], ["pieces", "saved pieces", file.pieces],
    ["places", "weather places", file.places], ["calendars", "calendars", file.calendars]];
  for (const [key, word, list] of counts) if (list.length > MAX[key]) return `There are more than ${MAX[key]} ${word} on this phone, so no file was made.`;
  const name = (v) => String((v && v.name) || "").slice(0, 40);
  const checks = [
    ...file.layout.cards.map((c) => [`The ${c && c.type} card on Home`, () => cleanCard(c)]),
    ...file.pieces.map((p) => [`Something in your ${p && p.type} card`, () => cleanPiece(p)]),
    ...file.places.map((p) => [`The weather place ${name(p)}`, () => cleanPlace(p)]),
    ...file.calendars.map((c) => [`The calendar ${name(c)}`, () => cleanCalendar(c)]),
    ...Object.entries(file.settings).map(([k, v]) => [`The setting ${k}`, () => readSetting(k, v)]),
  ];
  for (const [what, check] of checks) {
    try { check(); } catch (err) { return `${what} is too large or cannot be read back, so no file was made.`; }
  }
  return "";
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
        const v = readSetting(k, top.settings[k]);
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

// Private calendar links never go into a file (threat 6). Returns the name of the card or piece that holds one.
const PRIVATE_LINK = [/calendar\.google\.com\/calendar\/ical\/[^\s"'\\]*private-/i, /outlook\.(office365|live)\.com\/owa\/calendar\//i, /\/private-[0-9a-f]{16,}\//i];
const CARD_LINK = /(webcal:\/\/|https?:\/\/[^\s"'\\]+\.ics\b)/i;

function linkHolder(file) {
  const holds = (v, more) => { const s = JSON.stringify(v) || ""; return [...PRIVATE_LINK, ...more].some((re) => re.test(s)); };
  const card = file.layout.cards.find((c) => holds(c, [CARD_LINK]));
  if (card) return `${card.type} card`;
  const piece = file.pieces.find((p) => holds(p, []));
  if (piece) return `${piece.type} card`;
  if (holds([file.places, file.calendars], [CARD_LINK])) return "places or calendar list";
  if (holds(file.private, [CARD_LINK])) return "private layers";
  return holds(file.settings, [CARD_LINK]) ? "settings" : "";
}

const MAX_CLIPS = 5000;   // the header lists every part and is at most 65,536 bytes
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Makes a locked file from what is on this phone and opens it again with `second` (the passphrase as typed the
// second time), comparing item by item and reading it as a restore does. Returns { bytes, counts, leftOut,
// leftWhy: "count" or "size" }. Throws { why } when it cannot.
export async function buildLocked(passphrase, second, deps = {}, now = new Date(), app = "") {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  const max = deps.max || MAX_BYTES;
  let records;
  try { records = unpackKept(await pieces.allRecords({ strict: true })); } catch (err) { throw stop("Your saved data could not be read, so no file was made. Close Zimpost, open it and try again."); }
  const file = gather(store, records, now);
  file.version = 2;
  file.app = app;
  if (deps.private) {
    if (!lock.isAppCode(passphrase)) throw stop("Private layers go only into a file locked with the app's code. No file was saved.");
    file.private = normalise(deps.private);
  }
  const holder = linkHolder(file);
  if (holder) throw stop(`A private calendar link is written in your ${holder}. Remove it, then save again. No file was saved.`);

  const clips = records.flatMap((rec) => notesOf(rec).flatMap(recorded));
  const sizeOf = (list) => list.reduce((sum, c) => sum + c.blob.size, 0);
  const over = (list, spare) => (list.length > MAX_CLIPS ? "count" : list.length && sizeOf(list) > max - 1024 * 1024 - spare ? "size" : "");
  // Near a limit, deleted recordings (note-doc.js) are left out first, so they never push out a live one.
  const live = clips.filter((c) => !c.deletedAt);
  const dropDeleted = live.length < clips.length && over(clips, new Blob([JSON.stringify(file)]).size) !== "";
  const wanted = dropDeleted ? live : clips;
  const bytes = sizeOf(wanted);
  const leftWhy = over(wanted, 0);
  const leftOut = leftWhy ? wanted.length : 0;
  if (leftOut) file.omitted = leftOut;   // the restore says so
  const excluded = new Set(leftOut ? clips : clips.filter((c) => !wanted.includes(c)));
  const blobs = [];
  file.recordings = [];
  for (const rec of records) {
    for (const n of notesOf(rec)) {
      if (excluded.size && clipsOf(n).length) n.audio = clipsOf(n).filter((c) => !excluded.has(c));
      for (const c of recorded(n)) {
        const data = new Uint8Array(await c.blob.arrayBuffer());
        const part = blobs.push(data);
        // A type a restore does not know is stored as none: the recording itself is kept.
        file.recordings.push({ id: c.id, type: AUDIO.test(c.blob.type) ? c.blob.type : "", length: data.length, part });
        c.blob = { $part: part };
      }
    }
  }
  const main = JSON.stringify(file);
  const size = new Blob([main]).size;
  if (size + (leftOut ? 0 : bytes) > max) throw tooLarge();
  // The same checks a restore makes: a file that could never be restored is not saved.
  const unread = "Something saved on this phone is too large or cannot be read back, so no file was made.";
  const why = culprit(file);
  if (why) throw stop(why);
  if (!parse(main).ok) throw stop(unread);
  const made = await lock.lock(main, blobs, passphrase);
  let again = null;
  try { again = await lock.open(made, second); } catch (err) { again = null; }
  if (!again || again.main !== main || again.recordings.length !== blobs.length || !blobs.every((b, i) => same(b, again.recordings[i]))) {
    throw stop("The finished file did not open with what you typed, so it was thrown away. Try again.");
  }
  const back = whole(again);
  if (!back.ok) throw stop(unread);
  return { bytes: made, leftOut, leftWhy, counts: back.counts };
}

const WHY = {
  damaged: "This file is damaged. Nothing was changed.",
  newer: "This backup needs a newer Zimpost. Nothing was changed.",
  wrong: "This passphrase does not open this file. Nothing was changed.",
};

// Puts each recording back on its clip. Every part is named once; anything else refuses the file.
function attach(data, list, parts) {
  if (!Array.isArray(list) || list.length !== parts.length) throw bad("recordings");
  const byPart = new Map(list.map((r) => [r && r.part, r]));
  let used = 0;
  for (const rec of data.pieces) {
    for (const n of notesOf(rec)) {
      for (const c of clipsOf(n)) {
        const m = c && c.blob;
        if (!isObj(m) || m.$part === undefined) continue;
        const info = byPart.get(m.$part);
        byPart.delete(m.$part);
        const got = parts[m.$part - 1];
        if (!info || !got || info.id !== c.id || info.length !== got.length || typeof info.type !== "string" || !AUDIO.test(info.type)) throw bad("recording");
        c.blob = new Blob([got], { type: info.type });
        used += 1;
      }
    }
  }
  if (used !== parts.length) throw bad("recordings");
}

// An opened locked file, checked and with its recordings back: what a restore reads.
function whole(got) {
  const res = parse(got.main);
  if (!res.ok) return res;
  try {
    const top = JSON.parse(got.main);
    attach(res.data, top.recordings || [], got.recordings);
    if (top.private !== undefined && !(isObj(top.private) && Array.isArray(top.private.entries))) throw bad("private");
    const omitted = Number.isInteger(top.omitted) && top.omitted > 0 ? top.omitted : 0;
    return { ...res, locked: true, created: String(top.created || ""), recordings: got.recordings.length, omitted, private: top.private ? normalise(top.private) : null };
  } catch (err) {
    return { ok: false, why: "The backup file has something that cannot be read. Nothing was changed." };
  }
}

const countClips = (records) => records.flatMap((rec) => notesOf(rec).flatMap(recorded)).length;

// Reads a picked file's bytes. Returns { needsPassphrase: true } for a locked file without one, else what parse
// returns, plus `locked`, `created` and `recordings`. Writes nothing.
export async function readFile(bytes, passphrase = null) {
  const sealed = lock.lockedBytes(bytes);
  if (!sealed) {
    const text = new TextDecoder().decode(bytes);
    const res = parse(text);
    if (!res.ok) return res;
    let created = "";
    try { created = String(JSON.parse(text).created || ""); } catch (err) { created = ""; }
    return { ...res, locked: false, created, recordings: countClips(res.data.pieces) };
  }
  if (passphrase === null) return { ok: false, needsPassphrase: true };
  let got;
  try { got = await lock.open(sealed, passphrase); } catch (err) { return { ok: false, why: WHY[err.code] || WHY.damaged }; }
  return whole(got);
}

// How many recordings an old file lists as empty that this phone does not have either.
export function emptyRecordings(data, devicePieces) {
  const here = new Set(devicePieces.flatMap((rec) => notesOf(rec).flatMap((n) => recorded(n).map((c) => c.id))));
  return data.pieces.flatMap((rec) => notesOf(rec).flatMap(clipsOf)).filter((c) => c && !isBlob(c.blob) && !here.has(c.id)).length;
}

const UNREAD = "Your current data could not be read, so it was not replaced. Nothing was changed.";

// What is on this phone now, recordings stored as text by an older app turned back into recordings.
async function present(store, pieces) {
  return { config: safety.configOf(store), pieces: unpackKept(await pieces.allRecords({ strict: true })) };
}

// Writes a checked backup over what is on this phone, keeping it first as the "before" copy (safety-copy.js).
// Returns { ok: true } or { ok: false, why }.
export async function restore(data, deps = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  await safety.ensureDaily(deps);
  return safety.locked(async () => {
    let current;
    try { current = await present(store, pieces); } catch (err) { return { ok: false, why: UNREAD }; }
    const writes = { layout: data.layout, places: data.places, place: data.places.length ? data.places[0] : undefined, calendars: data.calendars };
    for (const k of SETTING_KEYS) if (k in data.settings) writes[k] = data.settings[k];
    return safety.apply(keepRecordings(data.pieces, current.pieces), writes, current, deps);
  });
}

// Puts a safety copy ("yesterday" or "before") back. Recordings on the phone are never removed.
export async function undo(id, deps = {}) {
  const store = deps.store || realStore;
  const pieces = deps.pieces || realPieces;
  await safety.ensureDaily(deps);
  return safety.locked(async () => {
    const copy = await safety.read(id, deps);
    if (!copy) return { ok: false, why: "That safety copy is not there any more. Nothing was changed." };
    let current;
    try { current = await present(store, pieces); } catch (err) { return { ok: false, why: UNREAD }; }
    const writes = Object.fromEntries(safety.CONFIG_KEYS.map((k) => [k, copy.config[k]]));
    const res = await safety.apply(keepRecordings(copy.pieces, current.pieces), writes, current, deps);
    // Back to a copy from before the start that could not read the setup: the flag has done its work.
    if (res.ok && store.get("damaged") && copy.at < safety.damagedAt(store)) store.remove("damaged");
    return res;
  });
}

export function copyCounts(copy) {
  const layout = copy.config.layout;
  const n = (v) => (Array.isArray(v) ? v.length : 0);
  return {
    cards: layout ? n(layout.cards) : 0, pieces: copy.pieces.length, places: n(copy.config.places), calendars: n(copy.config.calendars),
    settings: SETTING_KEYS.filter((k) => k in copy.config).length,
  };
}
