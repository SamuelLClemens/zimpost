// Run with: jsc -m scripts/test_backup_malformed.js (Node in CI). ZP2-8: malformed backup files.
// Import (backup.parse) must refuse or clean every input without throwing and without touching
// Object.prototype. Every value is made up for the test.
import "./jsc_shims.js";
let bad = 0, n = 0;
const ok = (c, name) => { n++; if (!c) { bad++; print("FAIL " + name); } else print("ok  " + name); };
const globalThisProtoBefore = Object.getOwnPropertyNames(Object.prototype).sort().join();

globalThis.indexedDB = { open() { throw new Error("no idb in this test"); } };
const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
const backup = await import("../site/js/lib/backup.js");

const card = (cid, type, extra = {}) => ({ cid, pieceId: null, type, collapsed: false, size: "compact", span: 1, config: {}, ...extra });
const rec = (pid, type, data) => ({ pid, type, sid: "me", owner: "me", schema: 1, rev: 1, level: "private", grants: [], kind: "doc", updated: 1700000000000, data });
const good = () => ({
  format: "zimpost-backup", version: 1, created: "2026-12-10T10:00:00.000Z",
  layout: { schema: 1, mode: "stack", cards: [card("c-notes", "notes")] },
  pieces: [rec("p-notes", "notes", { text: "hello" })], places: [], calendars: [], settings: { units: "c" },
});
const text = (o) => JSON.stringify(o);

// Every refused text is kept and tried again inside a locked file (MP-7, threat 13).
const refusedTexts = [];

// Never throws, and says "Nothing was changed" when it refuses.
const attempt = (raw, name) => {
  let r;
  try { r = backup.parse(raw); } catch (e) { bad++; print("FAIL " + name + ": threw " + e.message); return null; }
  return r;
};
const refused = (raw, name) => { if (typeof raw === "string" && raw.length < 7 * 1024 * 1024) refusedTexts.push([raw, name]); const r = attempt(raw, name); ok(r && r.ok === false && /Nothing was changed/.test(r.why), "refused: " + name); };
const polluted = () => ({}).polluted !== undefined || [].polluted !== undefined || Object.getOwnPropertyNames(Object.prototype).sort().join() !== globalThisProtoBefore;

ok(attempt(text(good()), "good file") && backup.parse(text(good())).ok, "control: a good file parses");

// ---- wrong schema version and format
refused(text({ ...good(), version: 3 }), "version 3");
refused(text({ ...good(), version: "1" }), "version as text");
refused(text({ ...good(), version: 0 }), "version 0");
const noVersion = good(); delete noVersion.version;
refused(text(noVersion), "no version");
refused(text({ ...good(), format: "other" }), "wrong format name");

// ---- size
refused("x".repeat(backup.MAX_BYTES + 1), "file over the size limit");
refused(" ".repeat(backup.MAX_BYTES) + text(good()), "good file padded past the limit");
refused(undefined, "undefined input");
refused(null, "null input");
refused(12345, "number input");
refused({ format: "zimpost-backup", version: 1 }, "an object instead of text");

// ---- not JSON, truncated
refused("", "empty file");
refused("not json at all", "plain text");
refused("<html><body>hi</body></html>", "markup");
refused("\u0000\u0001\u0002", "control characters");
const full = text(good());
for (const cut of [1, 20, Math.floor(full.length / 2), full.length - 1]) refused(full.slice(0, cut), "truncated at " + cut + " of " + full.length);
refused("[]", "top level array");
refused("null", "top level null");
refused("42", "top level number");
refused('"zimpost-backup"', "top level string");

// ---- unknown widget: a well-formed type is kept (the shell shows "Update needed"); a malformed one is refused
const future = good(); future.layout.cards.push(card("c-future", "widget-from-a-later-release"));
const fr = attempt(text(future), "unknown but well-formed widget");
ok(fr && fr.ok && fr.data.layout.cards.some((c) => c.type === "widget-from-a-later-release"), "unknown widget type is kept for the Update needed card");
for (const t of ["Widget With Spaces", "<script>", "../x", "a".repeat(31), "", 5, null]) {
  const o = good(); o.layout.cards[0].type = t;
  refused(text(o), "card type " + JSON.stringify(t));
}
const oddPiece = good(); oddPiece.pieces[0].type = "WIDGET!";
refused(text(oddPiece), "piece type with symbols");

// ---- prototype pollution keys, at every depth
const withKey = (where) => {
  const o = good();
  where(o);
  return text(o);
};
const rawKeys = ["__proto__", "constructor", "prototype"];
for (const k of rawKeys) {
  const payload = k === "__proto__" ? '{"polluted":"yes"}' : '{"polluted":"yes"}';
  // Built as text so JSON.parse creates an own property named like the key.
  const base = text(good());
  refused(base.replace('"text":"hello"', `"text":"hello","${k}":${payload}`), `${k} key in a piece`);
  refused(base.replace('"config":{}', `"config":{"${k}":${payload}}`), `${k} key in a card config`);
  refused(base.replace('"units":"c"', `"units":{"${k}":${payload}}`), `${k} key in a setting`);
  refused(base.replace('"text":"hello"', `"text":{"a":[{"b":{"${k}":${payload}}}]}`), `${k} key deep in nested data`);
}
// A top-level or layout-level own key with a dangerous name is dropped, never merged.
const topKey = attempt(text(good()).replace('{"format"', '{"__proto__":{"polluted":"yes"},"format"'), "top-level __proto__ key");
ok(topKey && (topKey.ok || /Nothing was changed/.test(topKey.why)), "top-level __proto__ key handled");
ok(!polluted(), "Object.prototype and Array.prototype are untouched after every case");
ok(!("polluted" in {}), "a fresh object has no polluted property");

// ---- depth and structure limits
let deep = { v: 1 }; for (let i = 0; i < 40; i++) deep = { d: deep };
const deepPiece = good(); deepPiece.pieces[0].data = deep;
refused(text(deepPiece), "data nested 40 levels deep");
const dupCard = good(); dupCard.layout.cards.push(dupCard.layout.cards[0]);
refused(text(dupCard), "duplicate card id");
const manyCards = good(); manyCards.layout.cards = Array.from({ length: 501 }, (_, i) => card("c-" + i, "notes"));
refused(text(manyCards), "501 cards");
const bigPiece = good(); bigPiece.pieces[0].data = { text: "x".repeat(5 * 1024 * 1024 + 10) };
refused(text(bigPiece), "one piece over 5 MB");
const hugeSetting = good(); hugeSetting.settings.fmt = { s: "x".repeat(200001) };
refused(text(hugeSetting), "setting over 200,000 characters");
const wrongTypes = good(); wrongTypes.layout = "cards";
refused(text(wrongTypes), "layout as text");
const nullPieces = good(); nullPieces.pieces = null;
refused(text(nullPieces), "pieces null");
const badSettings = good(); badSettings.settings = ["units"];
refused(text(badSettings), "settings as a list");

// ---- fixed values and unknown extras are cleaned, not trusted
const extra = good();
extra.pieces[0].sid = "someone-else"; extra.pieces[0].level = "public"; extra.pieces[0].owner = "x"; extra.injected = { a: 1 };
extra.settings.notASetting = "x";
const er = attempt(text(extra), "extras");
ok(er && er.ok && er.data.pieces[0].sid === "me" && er.data.pieces[0].level === "private" && er.data.pieces[0].owner === "me", "sharing fields forced to personal values");
ok(er && er.ok && !("injected" in er.data) && !("notASetting" in er.data.settings), "unknown top-level and setting keys are dropped");

// ---- the same bad content, locked with a made-up phrase: still refused (Node only: jsc has no Web Crypto)
if (globalThis.crypto && globalThis.crypto.subtle) {
  const lock = await import("../site/js/lib/backup-lock.js");
  const phrase = "made up test phrase only";
  // The slow key work is done once per use: this checks what is inside a file, not the key (test_backup_lock does).
  const derive = crypto.subtle.deriveKey.bind(crypto.subtle);
  const kept = {};
  crypto.subtle.deriveKey = (...args) => (kept[args[4][0]] ||= derive(...args));
  for (const [raw, name] of refusedTexts) {
    const r = await backup.readFile(await lock.lock(raw, [], phrase), phrase);
    ok(r.ok === false && /Nothing was changed/.test(r.why), "refused inside a locked file: " + name);
  }
  ok(!polluted(), "prototypes are untouched after the locked cases");
}

print(bad === 0 ? "test_backup_malformed: all passed (" + n + " checks)" : bad + " FAILED");
if (bad) throw new Error("test_backup_malformed failed");
quit(0);
