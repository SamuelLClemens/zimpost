// Run with Node (CI and locally): node --import ./scripts/node_shims.mjs scripts/test_backup_review.js
// MP-7, the findings of the independent security review: one group per finding (F1 to F10). Each group failed
// before its fix. macOS jsc has no Web Crypto, so there this file only says that it did not run.
// Every value here is made up for the test; none is a real key, link, code or phrase.
import "./jsc_shims.js";
if (!(globalThis.crypto && globalThis.crypto.subtle)) { print("test_backup_review: not run, no Web Crypto here (Node runs it)"); quit(0); }
let bad = 0, n = 0;
const ok = (c, name, extra = "") => { n++; if (!c) { bad++; print("FAIL " + name + " " + extra); } };
const group = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + " threw", String(e && (e.why || e.message) || e)); } };

const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
globalThis.indexedDB = { open() { throw new Error("no idb in this test"); } };
disk["myday.store"] = "{not json";   // F7: this first start cannot read the stored text
const store = await import("../site/js/lib/store.js");
const lock = await import("../site/js/lib/backup-lock.js");
const backup = await import("../site/js/lib/backup.js");
const safety = await import("../site/js/lib/safety-copy.js");

const PHRASE = "made up test phrase only";
const J = (v) => JSON.parse(JSON.stringify(v));
const dup = (records) => records.map((r) => {
  const blobs = [];
  return JSON.parse(JSON.stringify(r, (k, v) => (v instanceof Blob ? { $b: blobs.push(v) - 1 } : v)), (k, v) => (v && typeof v.$b === "number" ? blobs[v.$b] : v));
});
const rec = (pid, data, updated = 1) => ({ pid, type: "notes", sid: "me", owner: "me", schema: 1, rev: 1, level: "private", grants: [], kind: "doc", updated, data });
const mkStore = (d = {}) => {
  const s = { d, fail: "", held: false, isHeld: () => s.held, get: (k, f = null) => (k in d ? d[k] : f), set: (k, v) => { if (s.fail === k) return false; d[k] = J(v); return true; }, remove: (k) => { delete d[k]; return true; } };
  return s;
};
const mkPieces = (recs) => {
  let all = dup(recs);
  const sig = (list) => JSON.stringify(list.map((r) => [r.pid, r.rev, r.updated]).sort());
  const p = { refuse: 0, get all() { return all; }, set all(v) { all = dup(v); },
    allRecords: async () => dup(all),
    replaceAll: async (r, expected) => { if (p.refuse > 0) { p.refuse -= 1; return false; } if (expected && sig(expected) !== sig(all)) return "changed"; all = dup(r); return true; } };
  return p;
};
const mkCopies = () => {
  const all = new Map();
  const out = (r) => (r ? { ...r, config: J(r.config), pieces: dup(r.pieces) } : null);
  const c = { all, fail: new Set(), during: null,
    get: async (id) => { if (c.fail.has("get")) throw new Error("x"); return out(all.get(id)); },
    put: async (r) => { if (c.fail.has("put:" + r.id)) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } all.set(r.id, out(r)); if (c.during) c.during(); },
    del: async (id) => { if (c.fail.has("del")) throw new Error("x"); all.delete(id); },
    promote: async () => { if (c.fail.has("promote") || !all.has("next")) throw new Error("x"); all.set("before", { ...all.get("next"), id: "before" }); all.delete("next"); } };
  return c;
};
const rig = (recs, d = { layout: { schema: 1, mode: "stack", cards: [] }, places: [], calendars: [] }) => ({ store: mkStore(d), pieces: mkPieces(recs), copies: mkCopies() });
const has = (v, word) => JSON.stringify(v).includes(word);
const inCopies = (x, word) => has([...x.copies.all.values()], word);
const fileData = (word) => ({ layout: { schema: 1, mode: "grid", cards: [] }, pieces: [rec("p-1", { text: word })], places: [], calendars: [], settings: {} });
const putCopy = (x, id, recs, at = Date.now()) => x.copies.all.set(id, { id, day: "x", at, config: J(x.store.d), pieces: dup(recs) });

// F1: a failed or interrupted restore or undo never overwrites "before"
for (const [name, arm] of [["pieces", (x) => { x.pieces.refuse = 9; }], ["marker", (x) => { x.store.fail = "restoring"; }]]) {
  await group("F1", async () => {
    const x = rig([rec("p-1", { text: "AFTER" })]);
    await safety.ensureDaily(x);
    putCopy(x, "before", [rec("p-1", { text: "ORIGINAL" })]);
    arm(x);
    const r = await backup.undo("before", x);
    ok(!r.ok && has(x.copies.all.get("before"), "ORIGINAL"), "F1 failed undo (" + name + ") keeps before", JSON.stringify(r));
    ok(!x.copies.all.has("next"), "F1 no leftover third copy after " + name);
  });
}
await group("F1 interrupted", async () => {
  const x = rig([rec("p-1", { text: "AFTER" })]);
  await safety.ensureDaily(x);
  putCopy(x, "before", [rec("p-1", { text: "ORIGINAL" })]);
  x.pieces.replaceAll = async () => { throw new Error("app closed"); };
  try { await backup.undo("before", x); } catch (e) { /* the app stopped */ }
  ok(has(x.copies.all.get("before"), "ORIGINAL"), "F1 an interrupted undo keeps before");
  ok(x.copies.all.has("next") && x.store.d.restoring, "F1 the new copy waits under next, with the marker");
});
await group("F1 success", async () => {
  const x = rig([rec("p-1", { text: "MINE" })]);
  const r = await backup.restore(fileData("FILE"), x);
  ok(r.ok && has(x.copies.all.get("before"), "MINE") && !x.copies.all.has("next"), "F1 after success next became before", JSON.stringify(r));
});
await group("F1 held", async () => {
  const x = rig([rec("p-1", { text: "RESTORED" })]);
  putCopy(x, "before", [rec("p-1", { text: "ORIGINAL" })]);
  x.store.held = true;
  const r = await backup.undo("before", x);
  ok(!r.ok && has(x.copies.all.get("before"), "ORIGINAL") && !x.copies.all.has("yesterday"), "F1 a held window writes no copy", JSON.stringify(r));
});

// F2: a failed repair, then repair keeps recordings and anything saved after the marker
await group("F2", async () => {
  const x = rig([rec("p-1", { text: "OLD" })]);
  const at = 1000;
  putCopy(x, "before", [rec("p-1", { text: "OLD" })], at);
  x.store.d.restoring = { yes: true, at };
  x.pieces.refuse = 1;
  ok((await safety.repair(x)) === false && x.store.d.restoring, "F2 a failed repair answers false and keeps the marker");
  const clip = { id: "cl-9", blob: new Blob(["voice"], { type: "audio/mp4" }) };
  x.pieces.all = [...x.pieces.all, rec("p-2", { text: "TYPED-AFTERWARDS" }, at + 5), rec("p-v", { schema: 1, notes: [{ id: "n1", text: "v", audio: [clip] }] }, 2)];
  ok((await safety.repair(x)) === true, "F2 repair succeeds");
  ok(has(x.pieces.all, "TYPED-AFTERWARDS"), "F2 text typed after the marker stays");
  ok(x.pieces.all.some((r) => r.pid === "p-v"), "F2 a recording on the phone stays");
  ok(!x.store.d.restoring, "F2 the marker is gone");
});
await group("F2 next", async () => {
  const x = rig([rec("p-1", { text: "FILE" })]);
  const at = 5000;
  putCopy(x, "before", [rec("p-1", { text: "ORIGINAL" })], 100);
  putCopy(x, "next", [rec("p-1", { text: "PRE-RESTORE" })], at);
  x.store.d.restoring = { yes: true, at };
  ok((await safety.repair(x)) === true && has(x.pieces.all, "PRE-RESTORE"), "F2 repair reads next");
  ok(has(x.copies.all.get("before"), "ORIGINAL") && !x.copies.all.has("next"), "F2 before stays, next goes");
});
await group("F2 newer live piece keeps the old one reachable", async () => {
  const at = 5000;
  const x = rig([rec("p-1", { text: "EDITED-ON-TOP" }, at + 1)]);
  putCopy(x, "next", [rec("p-1", { text: "PRE-RESTORE" })], at);
  x.store.d.restoring = { yes: true, at };
  ok((await safety.repair(x)) === true && has(x.pieces.all, "EDITED-ON-TOP"), "F2 the newer live piece wins");
  ok(has(x.copies.all.get("before"), "PRE-RESTORE"), "F2 and the copy of it stays as before");
});

// F3: a write that lands while the copy is written is never replaced
await group("F3", async () => {
  const x = rig([rec("p-1", { text: "OLD" })]);
  await safety.ensureDaily(x);
  x.copies.during = () => { x.copies.during = null; x.pieces.all = [...x.pieces.all, rec("p-3", { text: "SAVED-MEANWHILE" })]; };
  const r = await backup.restore(fileData("FILE"), x);
  ok(!r.ok && /Something changed, try again/.test(r.why), "F3 the restore says something changed", JSON.stringify(r));
  ok(has(x.pieces.all, "SAVED-MEANWHILE") && !x.store.d.restoring, "F3 the write is on the phone and no marker is left");
});

// F5: limits well above real use, the item that stops a save is named, the header holds thousands of recordings
const clipsRec = (count, type = "audio/mp4") => rec("p-n", { schema: 1, notes: [{ id: "n1", text: "t", audio: Array.from({ length: count }, (_, i) => ({ id: "cl-" + i, blob: new Blob([new Uint8Array(8).fill(i)], { type }) })) }] });
const save = (d, recs) => backup.buildLocked(PHRASE, PHRASE, { store: mkStore(d), pieces: mkPieces(recs) });
const why = async (fn) => { try { await fn(); return ""; } catch (e) { return e.why || e.message; } };
const place = (i, over = {}) => ({ id: "pl-" + i, name: "Town " + i, lat: 1, lon: 1, ...over });
const card = (i) => ({ cid: "c-" + i, pieceId: null, type: "todo", config: {} });
await group("F5 limits", async () => {
  const made = await save({ places: Array.from({ length: 41 }, (_, i) => place(i)), layout: { cards: Array.from({ length: 61 }, (_, i) => card(i)) } }, []);
  const r = await backup.readFile(made.bytes, PHRASE);
  ok(r.ok && r.counts.places === 41 && r.counts.cards === 61, "F5 41 places and 61 cards save and open");
  ok(/Town 1\b/.test(await why(() => save({ places: [place(0), place(1, { lat: 900 })] }, []))), "F5 a bad place is named");
  ok(/places/.test(await why(() => save({ places: Array.from({ length: 501 }, (_, i) => place(i)) }, []))), "F5 too many places is said as places");
  ok(/notes card/.test(await why(() => save({}, [rec("p-big", { text: "x".repeat(5 * 1024 * 1024 + 10) })]))), "F5 a piece that is too large is named");
});
await group("F5 recordings", async () => {
  for (const count of [401, 5000]) {
    const made = await save({}, [clipsRec(count)]);
    ok(made.leftOut === 0, "F5 " + count + " recordings are all kept", String(made.leftOut));
    const r = await backup.readFile(made.bytes, PHRASE);
    ok(r.ok && r.recordings === count, "F5 " + count + " recordings open", r.why);
  }
  const over = await save({}, [clipsRec(5001)]);
  ok(over.leftOut === 5001 && over.leftWhy === "count", "F5 over the count limit says count", JSON.stringify([over.leftOut, over.leftWhy]));
  const big = await backup.buildLocked(PHRASE, PHRASE, { store: mkStore({}), pieces: mkPieces([clipsRec(3)]), max: 1024 * 1024 + 10 });
  ok(big.leftOut === 3 && big.leftWhy === "size", "F5 over the size limit says size", String(big.leftWhy));
});

// F6: the self check reads the file as a restore does; an unknown recording type is stored as empty
await group("F6", async () => {
  for (const type of ["video/quicktime", "application/ogg"]) {
    const made = await save({}, [clipsRec(1, type)]);
    const r = await backup.readFile(made.bytes, PHRASE);
    ok(r.ok && r.recordings === 1 && r.data.pieces[0].data.notes[0].audio[0].blob.type === "", "F6 " + type + " saves and opens", r.why);
    ok(r.ok && r.data.pieces[0].data.notes[0].audio[0].blob.size === 8, "F6 " + type + " keeps its bytes");
  }
  const twice = rec("p-n", { schema: 1, notes: [{ id: "n1", text: "t", audio: [{ id: "a", blob: { $part: 7 } }] }] });
  ok((await why(() => save({}, [twice]))) !== "", "F6 a file that a restore would refuse is not saved");
});

// F7: the "damaged" flag outlives the start that set it, and yesterday stays
await group("F7", async () => {
  ok(store.get("damaged") === true, "F7 the flag is in the store");
  ok(JSON.parse(disk["myday.store"]).damaged === true, "F7 and on disk, for the next start");
  const x = rig([rec("p-1", { text: "A" })]);
  x.copies.all.set("yesterday", { id: "yesterday", day: "2020-01-01", at: 1, config: { places: ["GOODPLACES"] }, pieces: [] });
  x.store.d.damaged = true;
  await safety.ensureDaily(x);
  ok(inCopies(x, "GOODPLACES"), "F7 a later start does not replace yesterday");
  const r = await backup.undo("yesterday", x);
  ok(r.ok && !x.store.d.damaged, "F7 undoing ends the flag", JSON.stringify(r));
});

await group("F7 no earlier copy", async () => {
  const x = rig([rec("p-1", { text: "A" })]);
  x.store.d.damaged = true;
  await safety.ensureDaily(x);
  ok(x.copies.all.has("yesterday") && !x.store.d.damaged, "F7 with no earlier copy the flag goes, so no copy of the damaged start is held up as the good one");
});

// F8: no "Delete for good" during a restore; repair has a way out when its copy is gone
await group("F8", async () => {
  const x = rig([rec("p-1", { text: "A" })]);
  x.store.d.restoring = { yes: true, at: 7 };
  putCopy(x, "next", [rec("p-1", { text: "ORIGINAL" })], 7);
  x.copies.put = async () => { throw new Error("full"); };
  ok((await safety.forget("p-1", ["zz"], x)) === false && x.copies.all.has("next"), "F8 delete for good is refused while the marker is there");
  const y = rig([rec("p-1", { text: "LIVE" })]);
  y.store.d.restoring = { yes: true, at: 9 };
  putCopy(y, "before", [rec("p-1", { text: "SOME-OLDER-COPY" })], 3);
  ok((await safety.repair(y)) === "nocopy", "F8 repair says its copy is missing, and does not use an older one");
  ok(has(y.pieces.all, "LIVE") && y.store.d.restoring, "F8 and writes nothing");
  ok((await safety.keepLive(y)) === true && !y.store.d.restoring && has(y.pieces.all, "LIVE"), "F8 the way out keeps what is on the phone");
  const z = rig([]);
  z.store.d.restoring = { yes: true, at: 9 };
  z.copies.fail.add("get");
  ok((await safety.repair(z)) === false && (await safety.keepLive(z)) === false && z.store.d.restoring, "F8 copies that cannot be read are not 'missing'");
});

// F10: omitted recordings are recorded in the file; phrases; the reason a copy failed
await group("F10 omitted", async () => {
  const made = await backup.buildLocked(PHRASE, PHRASE, { store: mkStore({}), pieces: mkPieces([clipsRec(3)]), max: 1024 * 1024 + 10 });
  const r = await backup.readFile(made.bytes, PHRASE);
  ok(r.ok && r.omitted === 3, "F10 the file says how many were left out", JSON.stringify(r.omitted));
});
await group("F10 phrases", async () => {
  for (const p of ["1234567890123456", "abcdefghijklmnop", "qwertyuiopasdfgh", "9876543210987654", "aaaaaaaaaaaaaaab", "passwordpassword1", "abababababababcd", "aabbaaabbbaabbab"]) ok(lock.phraseProblem(p) !== null, "F10 refused: " + p);
  for (const p of [PHRASE, "Horse horse horse horse ", "correct horse battery staple", "zimpost published test phrase"]) ok(lock.phraseProblem(p) === null, "F10 allowed: " + p, String(lock.phraseProblem(p)));
});
await group("F10 trouble", async () => {
  const x = rig([rec("p-1", { text: "A" })]);
  x.copies.fail.add("put:yesterday");
  await safety.ensureDaily(x);
  ok(safety.trouble.failed && safety.trouble.room === true, "F10 a full phone is known as room");
  x.copies.fail.clear();
  x.copies.fail.add("get");
  await safety.ensureDaily(x);
  ok(safety.trouble.failed && safety.trouble.room === false, "F10 another failure does not blame room");
});

print(bad === 0 ? "test_backup_review: all passed (" + n + " checks)" : bad + " FAILED of " + n);
if (bad) throw new Error("test_backup_review failed");
quit(0);
