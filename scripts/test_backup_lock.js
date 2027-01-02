// Run with Node (CI and locally): node --import ./scripts/node_shims.mjs scripts/test_backup_lock.js
// MP-7 (docs/mp-7-design.md): the locked file, the save checks, the safety copies, restore and crash repair.
// macOS jsc has no Web Crypto, so there this file only says that it did not run.
// Every value here is made up for the test; none is a real key, link, code or phrase.
import "./jsc_shims.js";
if (!(globalThis.crypto && globalThis.crypto.subtle)) { print("test_backup_lock: not run, no Web Crypto here (Node runs it)"); quit(0); }
let bad = 0, n = 0;
const ok = (c, name, extra = "") => { n++; if (!c) { bad++; print("FAIL " + name + " " + extra); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, JSON.stringify(a));

const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
const opened = [];
globalThis.indexedDB = { open(name) { opened.push(name); throw new Error("no idb in this test"); } };
const lock = await import("../site/js/lib/backup-lock.js");
const backup = await import("../site/js/lib/backup.js");
const safety = await import("../site/js/lib/safety-copy.js");
const fs = await import("node:fs");

const PHRASE = "made up test phrase only";
const clip = (id, seed, size = 3000) => ({ id, type: "audio/mp4", ms: 1000, created: 1, blob: new Blob([Uint8Array.from({ length: size }, (_, i) => (i * 7 + seed) % 256)], { type: "audio/mp4" }) });
const rec = (pid, type, data) => ({ pid, type, sid: "me", owner: "me", schema: 1, rev: 1, level: "private", grants: [], kind: "doc", updated: 1700000000000, data });
const card = (cid, type, config = {}) => ({ cid, pieceId: null, type, collapsed: false, size: "compact", span: 1, config });
const note = (extra = {}) => rec("p-notes", "notes", { schema: 1, notes: [{ id: "nt-1", text: "MARKERnote", rev: 1, created: 1, updated: 1, audio: [clip("cl-1", 1), clip("cl-2", 2)], ...extra }] });
const seedStore = () => ({
  layout: { schema: 1, mode: "stack", cards: [card("c-notes", "notes"), card("c-todo", "todo")] },
  places: [{ id: "pl-1", name: "MARKERtown", lat: 1.5, lon: 2.5 }], place: { id: "pl-1", name: "MARKERtown", lat: 1.5, lon: 2.5 },
  calendars: [{ id: "cal-1", name: "MARKERcal", colour: "sky", kind: "link", enabled: true }], units: "f",
  secrets: { appKey: "SECRET-not-real-key" },
});
const mkStore = (seed) => {
  const d = seed;
  let failOn = null;
  return { d, failWrites: (k) => { failOn = k; }, get: (k, f = null) => (k in d ? d[k] : f), set: (k, v) => { if (failOn === k) return false; d[k] = JSON.parse(JSON.stringify(v)); return true; }, remove: (k) => { delete d[k]; return true; } };
};
const dup = (records) => records.map((r) => {
  const blobs = [];
  return JSON.parse(JSON.stringify(r, (k, v) => (v instanceof Blob ? { $b: blobs.push(v) - 1 } : v)), (k, v) => (v && typeof v.$b === "number" ? blobs[v.$b] : v));
});
const mkPieces = (recs) => {
  let all = dup(recs);
  const p = { broken: false, refuse: 0, get all() { return all; }, set all(v) { all = dup(v); },
    allRecords: async ({ strict = false } = {}) => { if (p.broken && strict) throw new Error("unreadable"); return p.broken ? [] : dup(all); },
    replaceAll: async (r) => { if (p.refuse > 0) { p.refuse -= 1; return false; } all = dup(r); return true; } };
  return p;
};
const mkCopies = () => {
  const all = new Map();
  const c = { all, fail: new Set(), keys: async () => [...all.keys()], get: async (id) => { if (c.fail.has("get")) throw new Error("x"); const r = all.get(id); return r ? { ...r, config: JSON.parse(JSON.stringify(r.config)), pieces: dup(r.pieces) } : null; },
    put: async (r) => { if (c.fail.has("put:" + r.id)) throw new Error("QuotaExceededError"); all.set(r.id, { ...r, config: JSON.parse(JSON.stringify(r.config)), pieces: dup(r.pieces) }); },
    del: async (id) => { if (c.fail.has("del")) throw new Error("x"); all.delete(id); },
    promote: async () => { if (!all.has("next")) throw new Error("x"); all.set("before", { ...all.get("next"), id: "before" }); all.delete("next"); } };
  return c;
};
const bytesOf = async (blob) => Array.from(new Uint8Array(await blob.arrayBuffer()));
const snapshot = async (store, pieces) => JSON.stringify([safety.fingerprint(pieces.all, safety.configOf(store)), await Promise.all(pieces.all.flatMap((r) => ((r.data && r.data.notes) || []).flatMap((x) => (x.audio || []).map((a) => bytesOf(a.blob)))))]);
const code = async (fn) => { try { await fn(); return "no error"; } catch (e) { return e.code || e.why || e.message; } };

// ---------- T2: codes and phrases
for (const p of ["Password12345678", "12345678password", "Sunshine!2024!2024", "my-1234-5678-9012".replace("my-", "welcome")]) eq(lock.phraseProblem(p), "common", "one word with digits refused: " + p);
for (const p of ["made up test phrase only", "kettle harbour violin 7", "correcthorsebatterystaple2024"]) eq(lock.phraseProblem(p), null, "a long phrase stays accepted: " + p);
const codes = new Set(Array.from({ length: 10000 }, () => lock.newCode()));
eq(codes.size, 10000, "T2 10,000 codes hold no repeat");
ok([...codes].every((c) => /^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){3}$/.test(c)), "T2 code shape");
const realRandom = crypto.getRandomValues.bind(crypto);
let drawn = 0;
Object.defineProperty(crypto, "getRandomValues", { value: (a) => { drawn += a.length; return realRandom(a); }, configurable: true });
lock.newCode();
eq(drawn, 20, "T2 the code is drawn from crypto.getRandomValues");
Object.defineProperty(crypto, "getRandomValues", { value: realRandom, configurable: true });
eq(lock.phraseProblem("short phrase"), "short", "T2 a short phrase is refused");
eq(lock.phraseProblem("aaaaaaaaaaaaaaaaaaaa"), "repeated", "T2 one letter repeated is refused");
eq(lock.phraseProblem("Horse horse horse horse "), null, "T2 trimmed text that is not a whole repeat passes");
eq(lock.phraseProblem("abcd1234abcd1234abcd1234"), "repeated", "T2 a repeated pattern is refused");
eq(lock.phraseProblem(PHRASE), null, "T2 an ordinary phrase passes");
const one = "0L1O-abcde6 FGHJK-MNPQR";
eq(lock.prepare(one), lock.prepare("01 10 ABCDE6FGHJKMNPQR"), "one function: case, spaces, hyphens, O, I and L");
eq(lock.prepare("  " + PHRASE + "  "), PHRASE, "a phrase is only trimmed");

// ---------- save: lock, self check, limits
const store = mkStore(seedStore());
const pieces = mkPieces([note(), rec("p-list", "list", { items: ["MARKERlist"] })]);
const deps = { store, pieces };
const written = JSON.stringify(store.d);
const made = await backup.buildLocked(PHRASE, PHRASE, deps, new Date("2026-12-10T10:00:00Z"), "test");
eq(made.leftOut, 0, "nothing left out");
eq(made.counts.pieces, 2, "counts");
eq(JSON.stringify(store.d), written, "saving writes nothing");
// T1, T6: nothing readable, as text or base64
const asLatin = Buffer.from(made.bytes).toString("latin1");
for (const m of ["MARKERnote", "MARKERtown", "MARKERcal", "MARKERlist", "SECRET-not-real-key", "audio/mp4"]) {
  ok(!asLatin.includes(m), "T1 not in the file: " + m);
  for (let off = 0; off < 3; off++) ok(!asLatin.includes(Buffer.from("xxx".slice(0, off) + m).toString("base64").slice(off ? 4 : 0, -4)), "T1 not in the file as base64: " + m);
}
ok(!asLatin.includes(PHRASE), "T4 the phrase is not in the file");
const read = await backup.readFile(made.bytes, PHRASE);
ok(read.ok && read.locked && read.recordings === 2, "the locked file opens");
ok(!JSON.stringify(read.data).includes("SECRET-not-real"), "T6 no secret after opening");
eq(opened, [], "T6 no database opened");
const got = read.data.pieces[0].data.notes[0].audio;
eq(await bytesOf(got[0].blob), await bytesOf(note().data.notes[0].audio[0].blob), "T16 recording 1 byte for byte");
eq(await bytesOf(got[1].blob), await bytesOf(note().data.notes[0].audio[1].blob), "T16 recording 2 byte for byte");
eq((await backup.readFile(made.bytes)).needsPassphrase, true, "asks for the passphrase");
ok(/does not open/.test((await backup.readFile(made.bytes, "another made up phrase")).why), "wrong passphrase is refused");
const wrapped = new TextEncoder().encode(lock.asText(made.bytes));
ok((await backup.readFile(wrapped, PHRASE)).ok, "the .json form opens too");

// T9
const small = async (t) => (await backup.buildLocked(PHRASE, PHRASE, { store: mkStore({}), pieces: mkPieces([rec("p-x", "notes", { text: t })]) })).bytes.length;
eq(await small("a"), await small("a much longer text ".repeat(100)), "T9 two small backups have the same size");

// the second entry must open the file
ok(/did not open/.test(await code(() => backup.buildLocked(PHRASE, PHRASE + "x", deps))), "T15 a different second entry gives no file");
// T16
pieces.broken = true;
ok(/could not be read/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, deps))), "T16 a failing read stops the save");
pieces.broken = false;
ok(/more than 10000 saved pieces/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, { store, pieces: mkPieces(Array.from({ length: 10001 }, (_, i) => rec("p" + i, "notes", null))) }))), "T16 10,001 pieces stop the save");
const big = await backup.buildLocked(PHRASE, PHRASE, { ...deps, max: 1024 * 1024 + 100 });
eq(big.leftOut, 2, "recordings over the size limit are left out and counted");
ok(/too large/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, { ...deps, max: 400 }))), "too large even without recordings stops the save");
// MP-5c: a deleted recording never pushes a live one out of the file
const binRec = note({ audio: [{ ...clip("cl-1", 1), deletedAt: 1700000000000 }, clip("cl-2", 2)] });
const withBin = (max) => backup.buildLocked(PHRASE, PHRASE, { store, pieces: mkPieces([binRec]), ...(max ? { max } : {}) });
const audioIds = async (made) => (await backup.readFile(made.bytes, PHRASE)).data.pieces[0].data.notes[0].audio.map((c) => c.id).join();
eq(await audioIds(await withBin()), "cl-1,cl-2", "with room, a deleted recording is saved too");
const tight = await withBin(1024 * 1024 + 5000);
eq([tight.leftOut, await audioIds(tight)], [0, "cl-2"], "near the limit the deleted one is left out, the live one stays");
const tiny = await withBin(1024 * 1024 + 100);
eq(tiny.leftOut, 1, "only live recordings are counted as left out");
// T6: a private calendar link stops the save and names the card
const fake = "https://calendar.google.com/calendar/" + "ical/x/priv" + "ate-test/basic.ics";
const linked = mkStore(seedStore());
linked.d.layout.cards[1].config = { note: fake };
ok(/in your todo card/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, { store: linked, pieces }))), "T6 a link in a card setting stops the save");
ok(/in your notes card/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, { store, pieces: mkPieces([rec("p-n", "notes", { text: fake })]) }))), "T6 a link in a note stops the save");
ok((await backup.buildLocked(PHRASE, PHRASE, { store, pieces: mkPieces([rec("p-n", "notes", { text: "see https://example.com/historical.html" })]) })).bytes.length > 0, "an ordinary web address does not stop the save");

// ---------- damaged and altered files (T10, T11, T12)
const flip = (at) => { const b = made.bytes.slice(); b[at] ^= 1; return b; };
const headerLen = new DataView(made.bytes.buffer, made.bytes.byteOffset).getUint32(8);
const header = JSON.parse(new TextDecoder().decode(made.bytes.subarray(12, 12 + headerLen)));
const p0 = 12 + headerLen;
for (const [at, where] of [[0, "magic"], [9, "header length"], [14, "header"], [p0 + 3, "first IV"], [p0 + 12 + 10, "first part"], [made.bytes.length - 40, "last part"], [made.bytes.length - 1, "checksum"]]) {
  const r = await backup.readFile(flip(at), PHRASE);
  ok(!r.ok && /Nothing was changed/.test(r.why), "T10 one flipped bit refused: " + where, r.why);
}
const reseal = async (head, parts) => {
  const h = new TextEncoder().encode(JSON.stringify(head));
  const len = Buffer.alloc(4); len.writeUInt32BE(h.length);
  const body = Buffer.concat([Buffer.from("ZPLOCK01"), len, Buffer.from(h), ...parts.map((p) => Buffer.from(p))]);
  return new Uint8Array(Buffer.concat([body, Buffer.from(await crypto.subtle.digest("SHA-256", body))]));
};
const cut = [];
for (let i = 0, at = p0; i < header.parts.length; i++) { cut.push(made.bytes.subarray(at, at + 12 + header.parts[i])); at += 12 + header.parts[i]; }
ok((await backup.readFile(await reseal(header, cut), PHRASE)).ok, "control: resealed unchanged still opens");
const realDerive = crypto.subtle.deriveKey.bind(crypto.subtle);
let derived = 0;
crypto.subtle.deriveKey = (...a) => { derived++; return realDerive(...a); };
for (const rounds of [1, 599999, 2000001, "600000", -600000]) {
  const r = await backup.readFile(await reseal({ ...header, kdf: { ...header.kdf, rounds } }, cut), PHRASE);
  ok(!r.ok, "T11 rounds refused: " + rounds);
}
eq(derived, 0, "T11 refused before any key work");
crypto.subtle.deriveKey = realDerive;
const [a, b, c] = cut;
const [la, lb, lc] = header.parts;
for (const [parts, lens, name] of [[[a, b], [la, lb], "a part removed"], [[a, b, b], [la, lb, lb], "a part repeated"], [[a, c, b], [la, lc, lb], "parts swapped"]]) {
  const r = await backup.readFile(await reseal({ ...header, parts: lens }, parts), PHRASE);
  ok(!r.ok && /Nothing was changed/.test(r.why), "T12 refused: " + name);
}
ok(/newer Zimpost/.test((await backup.readFile(await reseal({ ...header, version: 2 }, cut), PHRASE)).why), "a newer version says so");

// the fixed test file (published test phrase) opens in every later release
const fixed = new Uint8Array(fs.readFileSync("scripts/fixtures/backup-locked-v1.zplock"));
const old = await backup.readFile(fixed, "zimpost published test phrase");
ok(old.ok && old.recordings === 1 && old.data.pieces[0].data.notes[0].text === "fixed test note", "the fixed version 1 file opens");

// ---------- safety copies
const day = (d, h = 9) => new Date(2030, 0, d, h);
const s = mkStore(seedStore()), p = mkPieces([note()]), copies = mkCopies();
const all = { store: s, pieces: p, copies };
await safety.ensureDaily(all, day(1));
const first = copies.all.get("yesterday");
p.all = [note({ text: "changed later the same day" })];
await safety.ensureDaily(all, day(1, 20));
eq(copies.all.get("yesterday").at, first.at, "one copy a day: the second opening keeps the first");
p.broken = true;
await safety.ensureDaily(all, day(2));
eq(copies.all.get("yesterday").at, first.at, "an unreadable database never replaces the copy");
ok(safety.trouble.failed, "and it is noted");
p.broken = false;
p.all = [];
await safety.ensureDaily(all, day(2));
eq(copies.all.get("yesterday").at, first.at, "an empty read never replaces a copy with content");
p.all = [note({ text: "day two" })];
copies.fail.add("put:yesterday");
await safety.ensureDaily(all, day(3));
eq(copies.all.get("yesterday").at, first.at, "T18 a full phone keeps the old copy");
copies.fail.clear();
s.d.restoring = { yes: true };
await safety.ensureDaily(all, day(3));
eq(copies.all.get("yesterday").at, first.at, "no copy while a restore is unfinished");
delete s.d.restoring;

// undo, and undo of the undo, item by item (dates: now, so the 7 day rule does not drop "before")
copies.all.clear();
await safety.ensureDaily(all);
const yesterday = await snapshot(s, p);
p.all = [note({ text: "today's work" }), rec("p-new", "list", { items: ["new today"] })];
s.set("look", "line");
const today = await snapshot(s, p);
ok((await backup.undo("yesterday", all)).ok, "undo works");
eq(await snapshot(s, p), yesterday, "undo gives yesterday, item by item");
const again = await backup.undo("yesterday", all);
ok(again.ok && again.same, "a second press changes nothing");
ok((await backup.undo("before", all)).ok, "undo of the undo works");
eq(await snapshot(s, p), today, "undo of the undo gives today, item by item");
// a recording made since the copy is never removed
p.all = [note({ audio: [clip("cl-1", 1), clip("cl-2", 2), clip("cl-new", 9)] })];
ok((await backup.undo("yesterday", all)).ok, "undo with a newer recording");
ok(p.all[0].data.notes[0].audio.some((x) => x.id === "cl-new"), "the newer recording is still on the phone");
// 7 days
await safety.ensureDaily(all, new Date(Date.now() + 8 * 86400000));
ok(!copies.all.has("before"), "the before copy goes after 7 days");

// T18: no room for "before", and a failed write at each step
for (const [name, arm] of [["before copy", (x) => x.copies.fail.add("put:next")], ["marker", (x) => x.store.failWrites("restoring")], ["pieces", (x) => { x.pieces.refuse = 1; }], ["layout", (x) => x.store.failWrites("layout")], ["places", (x) => x.store.failWrites("places")]]) {
  const x = { store: mkStore(seedStore()), pieces: mkPieces([rec("p-old", "notes", { text: "mine" })]), copies: mkCopies() };
  await safety.ensureDaily(x);
  const before = await snapshot(x.store, x.pieces);
  const kept = JSON.stringify(x.copies.all.get("yesterday"));
  x.store.d.layout && arm(x);
  const data = { ...read.data, layout: { schema: 1, mode: "grid", cards: [] }, places: [] };
  const r = await backup.restore(data, x);
  ok(!r.ok && /Nothing was changed|was kept|open it again/.test(r.why), "T18 " + name + " fails and says so", r.why);
  eq(await snapshot(x.store, x.pieces), before, "T18 " + name + ": live data as before");
  eq(JSON.stringify(x.copies.all.get("yesterday")), kept, "T18 " + name + ": the old copy is as before");
}

// T19: the app stops at each step; the next start gives all old or all new
for (const stopAt of ["restoring", "replaceAll", "layout", "places", "calendars"]) {
  const x = { store: mkStore(seedStore()), pieces: mkPieces([rec("p-old", "notes", { text: "mine" })]), copies: mkCopies() };
  await safety.ensureDaily(x);
  const before = await snapshot(x.store, x.pieces);
  let dead = false;
  const die = () => { dead = true; throw new Error("app closed"); };
  const real = { set: x.store.set, remove: x.store.remove, replaceAll: x.pieces.replaceAll };
  x.store.set = (k, v) => { if (dead) die(); const res = real.set(k, v); if (k === stopAt) die(); return res; };
  x.store.remove = (k) => { if (dead) die(); return real.remove(k); };
  x.pieces.replaceAll = async (r) => { if (dead) die(); const res = await real.replaceAll(r); if (stopAt === "replaceAll") die(); return res; };
  await code(() => backup.restore({ layout: { schema: 1, mode: "grid", cards: [] }, pieces: [rec("p-file", "notes", { text: "file" })], places: [], calendars: [], settings: {} }, x));
  ok(x.store.d.restoring, "T19 the marker is there after stopping at " + stopAt);
  Object.assign(x.store, { set: real.set, remove: real.remove });
  x.pieces.replaceAll = real.replaceAll;
  const refused = await backup.undo("yesterday", x);
  ok(!refused.ok, "no undo while a restore is unfinished (" + stopAt + ")");
  ok(await safety.repair(x), "T19 repair after " + stopAt);
  eq(await snapshot(x.store, x.pieces), before, "T19 all old after " + stopAt);
  ok(!x.store.d.restoring, "T19 the marker is gone after " + stopAt);
}

// T8: delete for good reaches both copies; a copy that cannot be rewritten goes
const log = rec("p-todo", "todo", { schema: 1, ops: [{ id: "a", op: "add", text: "MARKERgone", at: 1 }, { id: "a", op: "del", at: 2 }, { id: "b", op: "add", text: "stays", at: 3 }] });
const f = { copies: mkCopies() };
await f.copies.put({ id: "yesterday", day: "2030-01-01", at: 1, config: {}, pieces: [log] });
await f.copies.put({ id: "before", day: "2030-01-01", at: 1, config: {}, pieces: [log] });
ok(await safety.forget("p-todo", ["a"], f), "T8 forget");
for (const id of ["yesterday", "before"]) {
  const t = JSON.stringify(f.copies.all.get(id));
  ok(!t.includes("MARKERgone") && t.includes("stays"), "T8 gone from " + id);
}
await f.copies.put({ id: "yesterday", day: "2030-01-01", at: 1, config: {}, pieces: [log] });
f.copies.fail.add("put:yesterday");
ok(await safety.forget("p-todo", ["a"], f), "T8 forget with a failing rewrite");
eq([...f.copies.all.keys()].join(), "before", "T8 the copy that cannot be rewritten is deleted, the rewritten one stays");
ok(!JSON.stringify(f.copies.all.get("before")).includes("MARKERgone"), "T8 and holds the item no more");

// old plain file: recordings it does not hold are counted
const plainOld = JSON.parse(await backup.build({ store: mkStore(seedStore()), pieces: mkPieces([note()]) }));
for (const x of plainOld.pieces[0].data.notes[0].audio) x.blob = {};
const parsedOld = await backup.readFile(new TextEncoder().encode(JSON.stringify(plainOld)));
ok(parsedOld.ok && !parsedOld.locked, "an old plain file opens");
eq(backup.emptyRecordings(parsedOld.data, []), 2, "two empty recordings on a clean phone");
eq(backup.emptyRecordings(parsedOld.data, [note()]), 0, "none when the phone has them");

// T3, T5: source checks
const src = (path) => read_(path).replace(/^\s*\/\/.*$/gm, "");
function read_(path) { return fs.readFileSync(path, "utf8"); }
const ui = src("site/js/screens/settings-backup.js");
ok(!/backup\.build\(/.test(ui), "T3 the screen never saves readable text");
for (const file of ["site/js/screens/settings-backup.js", "site/js/lib/backup-lock.js", "site/js/lib/safety-copy.js"]) ok(!/console\.|localStorage|sessionStorage/.test(src(file)), "T5 no log and no direct storage in " + file);

// ---------- D4: private layers, only when chosen and only under the app's code; a restore only ever adds
const CODE = lock.newCode();
const layers = { v: 1, hide: false, show: {}, entries: [{ id: "e1", layer: "mood", date: "2026-12-01", kind: "Good", note: "MARKERprivate" }] };
const withPv = await backup.buildLocked(CODE, CODE, { ...deps, private: layers });
ok(!Buffer.from(withPv.bytes).toString("latin1").includes("MARKERprivate"), "D4 private entries are not readable in the file");
const pvRead = await backup.readFile(withPv.bytes, CODE);
eq(pvRead.private.entries, layers.entries, "D4 the entries come back");
ok(!JSON.stringify(pvRead.data).includes("MARKERprivate"), "D4 they are not part of what a restore writes");
eq((await backup.readFile((await backup.buildLocked(CODE, CODE, deps)).bytes, CODE)).private, null, "D4 not chosen: no private part");
ok(/app's code/.test(await code(() => backup.buildLocked(PHRASE, PHRASE, { ...deps, private: layers }))), "D4 an own phrase never carries private layers");
ok(/in your private layers/.test(await code(() => backup.buildLocked(CODE, CODE, { ...deps, private: { ...layers, entries: [{ ...layers.entries[0], note: fake }] } }))), "T6 a link in a private note stops the save");
ok(old.private === null && parsedOld.private === undefined, "D4 old files still open and hold no private part");

// the vault itself, on a made-up in-memory database: a restore never replaces or removes what is there
const kv = new Map();
let lockAtEnd = false;   // the auto-lock lands as unlock writes its last record
globalThis.indexedDB = { open() {
  const db = { objectStoreNames: { contains: () => true }, close() {}, transaction() {
    const t = {}, writes = [];
    let failed = false;
    t.objectStore = () => ({ get: (id) => ({ result: kv.get(id) }), put: (r) => { writes.push(r); }, add: (r) => { if (kv.has(r.id)) failed = true; writes.push(r); } });
    setTimeout(() => { if (failed) { t.onabort(); return; } writes.forEach((r) => { kv.set(r.id, r); if (lockAtEnd && r.id === "meta" && r.fails === 0) vault.lock(); }); t.oncomplete(); });
    return t;
  } };
  const req = { result: db };
  setTimeout(() => req.onsuccess());
  return req;
} };
const vault = await import("../site/js/lib/private-vault.js");
eq((await vault.bring("1234", layers)).ok, true, "D4 a phone without private layers gets them under the new PIN");
ok(vault.snapshot() === null, "D4 locked again afterwards");
eq((await vault.copy("1234")).data.entries, layers.entries, "D4 vault to vault");
await vault.unlock("1234");
await vault.update((d) => ({ ...d, hide: true, entries: [{ ...d.entries[0], note: "changed on this phone" }, { id: "e2", layer: "habits", date: "2026-12-02", kind: "Water", note: "" }] }));
vault.lock();
const sealed = kv.get("blob");
eq((await vault.bring("9999", layers)).ok, false, "D4 a wrong PIN adds nothing");
ok(kv.get("blob") === sealed, "D4 and writes nothing to the entries");
const added = await vault.bring("1234", { ...layers, entries: [...layers.entries, { id: "e3", layer: "cycle", date: "2026-11-01", kind: "Cramps", note: "" }] });
eq([added.ok, added.added], [true, 1], "D4 one missing entry is added");
const after = (await vault.copy("1234")).data;
eq([after.hide, after.entries.map((e) => e.id).join(), after.entries[0].note], [true, "e1,e2,e3", "changed on this phone"], "D4 nothing on the phone is replaced or removed");
lockAtEnd = true;
eq(await code(() => vault.copy("1234")), "locked", "D4 a lock as the unlock finishes gives no empty copy");
eq(await code(() => vault.bring("1234", layers)), "locked", "D4 and adds nothing");
lockAtEnd = false;
eq((await vault.copy("1234")).data.entries.length, 3, "D4 every entry is still there");
eq(await code(() => vault.bring("12", layers)), "bad_pin", "D4 a PIN of the wrong shape is refused");

print(bad === 0 ? "test_backup_lock: all passed (" + n + " checks)" : bad + " FAILED of " + n);
if (bad) throw new Error("test_backup_lock failed");
quit(0);
