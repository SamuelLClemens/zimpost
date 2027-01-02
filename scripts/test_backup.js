// Run with: jsc -m scripts/test_backup.js (Node in CI). ZP-B1: back up everything and restore.
// Cases: round trip of seeded data (100 percent of rows), no read of the secret store and no secret
// value in the file, refusal of bad files, a failed write that puts the old data back.
// Every value here is made up for the test; none is a real key or link.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const ok = (c, n) => { if (!c) { bad++; print("FAIL " + n); } };

// Any attempt to open a database from here is a failure: backup must never touch IndexedDB itself
// (the real pieces module is replaced by a stand-in below), least of all the secret store.
const opened = [];
globalThis.indexedDB = { open(name) { opened.push(name); throw new Error("no idb in this test"); } };
const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };

const backup = await import("../site/js/lib/backup.js");

// ---------- seeded data
const FAKE_KEY = "test-app-key-value-not-real";
const FAKE_LINK = "https://calendar.google.com/test-only/fake-private.ics";
const mkStore = (seed) => {
  const d = JSON.parse(JSON.stringify(seed));
  let failOn = null;
  return {
    d, failWrites: (k) => { failOn = k; },
    get: (k, f = null) => (k in d ? d[k] : f),
    set: (k, v) => { if (failOn === k) return false; d[k] = JSON.parse(JSON.stringify(v)); return true; },
    remove: (k) => { delete d[k]; return true; },
  };
};
const card = (cid, type, extra = {}) => ({ cid, pieceId: null, type, collapsed: false, size: "compact", span: 1, config: {}, ...extra });
const seed = {
  schema: 14, units: "f", fmt: { a: 1 }, quiz: { state: "done", preset: "x" },
  layout: { schema: 1, mode: "stack", cards: [card("c-weather", "weather", { config: { placeId: "pl-aa" } }), card("c-notes", "notes", { hidden: true }), card("c-todo", "todo", { removed: 1700000000000 })] },
  places: [{ id: "pl-aa", name: "Testville", lat: 10.5, lon: 20.25, country: "Testland" }],
  place: { id: "pl-aa", name: "Testville", lat: 10.5, lon: 20.25 },
  calendars: [{ id: "cal-1", name: "Family", colour: "sky", kind: "link", enabled: true, secretNote: FAKE_LINK }],
  secrets: { appKey: FAKE_KEY, links: { "cal-1": FAKE_LINK } },
  weather: { cached: "big cache" }, calcache: { "cal-1": { events: [] } },
};
const rec = (pid, type, data) => ({ pid, type, sid: "me", owner: "me", schema: 1, rev: 3, level: "private", grants: [], kind: "doc", updated: 1700000000001, data });
const seedPieces = [rec("p-notes", "notes", { text: "Buy <b>milk</b> & \"eggs\"" }), rec("p-list", "list", { items: [{ t: "a", done: true }, { t: "b", done: false }] }), rec("p-bud", "budget", { rows: Array.from({ length: 50 }, (_, i) => ({ i, amt: i * 1.5 })) })];
const mkPieces = (recs) => {
  let all = JSON.parse(JSON.stringify(recs));
  return { get all() { return all; }, allRecords: async () => JSON.parse(JSON.stringify(all)), replaceAll: async (r) => { all = JSON.parse(JSON.stringify(r)); return true; } };
};

// The safety copies (lib/safety-copy.js) in memory: no database is opened here.
const mkCopies = () => { const all = new Map(); return { all, keys: async () => [...all.keys()], get: async (id) => all.get(id) || null, put: async (r) => { all.set(r.id, r); }, del: async (id) => { all.delete(id); }, promote: async () => { all.set("before", { ...all.get("next"), id: "before" }); all.delete("next"); } }; };

// ---------- round trip
const s1 = mkStore(seed), p1 = mkPieces(seedPieces);
const text = await backup.build({ store: s1, pieces: p1 }, new Date("2026-12-10T10:00:00Z"));
const parsed = backup.parse(text);
ok(parsed.ok, "the file parses");
eq(parsed.counts, { cards: 3, pieces: 3, places: 1, calendars: 1, settings: 3 }, "counts");
const s2 = mkStore({ schema: 14, layout: { schema: 1, mode: "stack", cards: [card("c-old", "notes")] }, places: [], units: "c", extra: "kept-by-restore" }), p2 = mkPieces([rec("p-old", "notes", { text: "old" })]);
const res = await backup.restore(parsed.data, { store: s2, pieces: p2, copies: mkCopies() });
ok(res.ok, "restore ok");
eq(p2.all, seedPieces, "every piece row restored exactly (100 percent)");
eq(s2.d.layout, seed.layout, "layout restored");
eq(s2.d.places, seed.places, "places restored");
eq(s2.d.place, seed.places[0], "first place restored");
eq(s2.d.calendars, [{ id: "cal-1", name: "Family", colour: "sky", kind: "link", enabled: true }], "calendar list restored field by field");
eq([s2.d.units, s2.d.fmt, s2.d.quiz], ["f", { a: 1 }, { state: "done", preset: "x" }], "settings restored");
eq(s2.d.extra, "kept-by-restore", "unrelated config is left alone");
const again = await backup.build({ store: s2, pieces: p2 });
eq(JSON.parse(again).pieces, JSON.parse(text).pieces, "second backup has the same pieces");
eq(JSON.parse(again).layout, JSON.parse(text).layout, "second backup has the same layout");

// ---------- a repeating, promised task (MP-5b) keeps both fields through a backup
{
  const todo = [rec("p-todo", "todo", { schema: 1, ops: [{ op: "add", id: "ev-1", at: 1, item: { text: "Bins", due: "2027-01-04", done: false, repeat: { every: "week", day: 1 }, promise: { who: "Sam" } } }] })];
  const made = await backup.build({ store: mkStore(seed), pieces: mkPieces(todo) });
  const target = mkPieces([]);
  ok((await backup.restore(backup.parse(made).data, { store: mkStore(seed), pieces: target, copies: mkCopies() })).ok, "restore with a repeat");
  eq(target.all, todo, "repeat and promise restored exactly");
}

// ---------- the chosen sky pictures go with the backup; a value of another shape is left out
{
  const pick = { night: "night-joshua", sunset: "sunset-lake" };
  const made = JSON.parse(await backup.build({ store: mkStore({ ...seed, skyPick: pick }), pieces: mkPieces([]) }));
  eq(made.settings.skyPick, pick, "the sky pictures are in the file");
  const withPick = (v) => { const f = JSON.parse(JSON.stringify(made)); f.settings.skyPick = v; return backup.parse(JSON.stringify(f)); };
  eq(withPick(pick).data.settings.skyPick, pick, "the sky pictures are read back");
  for (const v of ["night-joshua", 1, null, ["a"], { night: "../x" }, { night: 4 }]) { const p = withPick(v); eq([p.ok, p.data.settings.skyPick], [true, undefined], "no such picture choice is left out: " + JSON.stringify(v)); }
}

// ---------- the look of Today (Ring or Line) goes with the backup; what is no such choice is left out
{
  const withLook = (v) => { const f = JSON.parse(text); if (v === undefined) delete f.settings.look; else f.settings.look = v; return backup.parse(JSON.stringify(f)); };
  const made = JSON.parse(await backup.build({ store: mkStore({ ...seed, look: "line" }), pieces: mkPieces([]) }));
  eq(made.settings.look, "line", "the look is in the file");
  for (const v of ["ring", "line"]) eq(withLook(v).data.settings.look, v, "look " + v + " is read");
  for (const v of ["<b>", 1, null, {}, "RING"]) { const p = withLook(v); eq([p.ok, p.data.settings.look], [true, undefined], "no such look is left out: " + JSON.stringify(v)); }
  const phone = mkStore({ ...seed, look: "line" });
  ok((await backup.restore(withLook(undefined).data, { store: phone, pieces: mkPieces([]), copies: mkCopies() })).ok, "an older file restores");
  eq(phone.d.look, "line", "an older file without a look keeps the choice made here");
}

// ---------- no secrets, no secret store
for (const v of [FAKE_KEY, FAKE_LINK, "secretNote", "big cache", "calcache"]) ok(!text.includes(v), "file holds no " + v);
ok(!/"keys"|zimpost-secrets|"secrets"|"links"|"appKey"/.test(text), "file names no secret store or field");
eq(opened, [], "no database opened by build or restore");
const src = read("site/js/lib/backup.js").replace(/^\s*\/\/.*$/gm, "");
ok(!/secret-db|secrets\.js|zimpost-secrets|["'`]keys["'`]|indexedDB/.test(src), "backup.js code never names the secret store or IndexedDB");
const ui = read("site/js/screens/settings-backup.js").replace(/^\s*\/\/.*$/gm, "");
ok(!/secret-db|secrets\.js|zimpost-secrets|["'`]keys["'`]|indexedDB/.test(ui), "settings-backup.js never names the secret store or IndexedDB");

// ---------- refusals
const refuse = (t, n) => { const r = backup.parse(t); ok(!r.ok && /Nothing was changed/.test(r.why), "refused: " + n); };
refuse("not json", "not JSON");
refuse("{}", "no format");
refuse(JSON.stringify({ format: "zimpost-layout", version: 1, cards: [] }), "the layout file");
const base = () => JSON.parse(text);
const tweak = (fn) => { const b = base(); fn(b); return JSON.stringify(b); };
refuse(tweak((b) => { b.version = 3; }), "unknown version");
refuse(tweak((b) => { b.layout.cards[0].cid = "<img src=x onerror=alert(1)>"; }), "markup in a card id");
refuse(tweak((b) => { b.layout.cards[1].cid = b.layout.cards[0].cid; }), "duplicate card id");
refuse(tweak((b) => { b.pieces[0].pid = "../../x"; }), "bad piece id");
refuse(tweak((b) => { b.pieces[1].pid = b.pieces[0].pid; }), "duplicate piece id");
refuse(tweak((b) => { b.places[0].lat = "10"; }), "text latitude");
refuse(tweak((b) => { b.places = {}; }), "places not a list");
refuse(tweak((b) => { b.calendars[0].kind = "script"; }), "unknown calendar kind");
refuse(tweak((b) => { b.pieces = new Array(10001).fill(0).map((_, i) => rec("p" + i, "notes", null)); }), "too many pieces");
refuse(text.replace('"text": "Buy', '"__proto__": {"x": 1}, "text": "Buy'), "a __proto__ key");
refuse("x".repeat(backup.MAX_BYTES + 1), "too large");
// Forced personal values and trimmed calendar fields
const forced = backup.parse(tweak((b) => { b.pieces[0].sid = "other"; b.pieces[0].level = "shared"; b.pieces[0].grants = ["x"]; b.calendars[0].name = "  A   b  "; b.calendars[0].colour = "red"; }));
ok(forced.ok, "a changed sid still parses");
eq([forced.data.pieces[0].sid, forced.data.pieces[0].level, forced.data.pieces[0].grants], ["me", "private", []], "piece sharing fields forced to personal values");
eq([forced.data.calendars[0].name, forced.data.calendars[0].colour], ["A b", "slate"], "calendar name and colour cleaned");

// ---------- folded headings
const folds = { news: ["world:asia", "topics:world health", "places:pl-aa"], sports: ["4328"] };
const fs = mkStore({ ...seed, foldN: folds });
const withFolds = backup.parse(await backup.build({ store: fs, pieces: mkPieces([]) }));
eq(withFolds.data.settings.foldN, folds, "folded headings are in the file and read back");
const s5 = mkStore(seed);
ok((await backup.restore(withFolds.data, { store: s5, pieces: mkPieces([]), copies: mkCopies() })).ok, "restore with folds ok");
eq(s5.d.foldN, folds, "folded headings restored");
const s6 = mkStore({ ...seed, foldN: folds });
ok((await backup.restore(parsed.data, { store: s6, pieces: mkPieces([]), copies: mkCopies() })).ok, "an older backup without folds restores");
eq(s6.d.foldN, folds, "an older backup leaves the device's folds alone");
for (const [v, n] of [[[], "a list"], [{ news: "x" }, "text for a list"], [{ news: [1] }, "a number as id"], [{ sports: ["x".repeat(121)] }, "a very long id"], [{ news: new Array(2001).fill("a") }, "too many ids"]]) {
  refuse(tweak((b) => { b.settings.foldN = v; }), "folds as " + n);
}

// ---------- the person's other choices (MP-3)
const chosen = { lang: "en", wxUnits: { wind: "kmh", len: "imp" }, newsTextOnly: true, foldS: { "quiz-card": 1, backup: 0 } };
const sc = mkStore({ ...seed, ...chosen, layout: { ...seed.layout, ordered: true } });
const mine = backup.parse(await backup.build({ store: sc, pieces: mkPieces([]) }));
const s7 = mkStore({});
ok((await backup.restore(mine.data, { store: s7, pieces: mkPieces([]), copies: mkCopies() })).ok, "restore with every choice ok");
eq([s7.d.lang, s7.d.wxUnits, s7.d.newsTextOnly, s7.d.foldS], [chosen.lang, chosen.wxUnits, chosen.newsTextOnly, chosen.foldS], "language, units, text-only news and folded settings restored");
eq(s7.d.layout.ordered, true, "the person's own card order is kept");
const odd = backup.parse(tweak((b) => { b.settings.wxUnits = [1]; b.settings.newsTextOnly = "yes"; b.settings.foldS = { a: 7 }; b.settings.lang = 5; b.settings.notYetKnown = { x: 1 }; }));
ok(odd.ok, "a wrong shape or an unknown setting does not stop a restore");
eq(Object.keys(odd.data.settings).sort(), ["fmt", "quiz", "units"], "wrong shapes and unknown settings are left out");
refuse(text.slice(0, Math.floor(text.length / 2)), "cut off half way");
ok(backup.parse(tweak((b) => { b.pieces = []; })).ok, "a backup with no pieces restores");

// ---------- a failed write keeps the old data
const s3 = mkStore({ schema: 14, layout: { schema: 1, mode: "stack", cards: [card("c-old", "notes")] }, places: [{ id: "pl-old", name: "Old", lat: 1, lon: 2 }], place: { id: "pl-old", name: "Old", lat: 1, lon: 2 } });
const p3 = mkPieces([rec("p-old", "notes", { text: "old" })]);
const snapshot = JSON.stringify([s3.d, p3.all]);
s3.failWrites("places");
const r3 = await backup.restore(parsed.data, { store: s3, pieces: p3, copies: mkCopies() });
ok(!r3.ok && /current data was kept/.test(r3.why), "a failed config write is reported");
eq(JSON.stringify([s3.d, p3.all]), snapshot, "old config and pieces are back after a failed write");
const p4 = mkPieces([rec("p-old", "notes", { text: "old" })]);
p4.replaceAll = async () => false;
const r4 = await backup.restore(parsed.data, { store: mkStore(seed), pieces: p4, copies: mkCopies() });
ok(!r4.ok, "a refused pieces write stops the restore");
eq(p4.all.length, 1, "old pieces stay when the pieces write is refused");

print(bad === 0 ? "test_backup: all passed" : bad + " FAILED");
if (bad) throw new Error("test_backup failed");
// Importing the real pieces module opens a BroadcastChannel, which keeps Node's event loop alive after the
// test is done (CI timed out after 60 s on this). Leave on purpose; jsc and the Node shim both define quit.
quit(0);
