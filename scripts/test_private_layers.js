// Runs with: jsc -m scripts/test_private_layers.js. Pure helpers only; the vault is proven in a browser.
import { LAYERS, blankData, normalise, addEntry, removeEntry, visible, onDay, layersOn, lockoutMs, pinOk, merge } from "../site/js/lib/private-layers.js";

let d = blankData();
d = addEntry(d, { layer: "mood", date: "2026-12-03", kind: "Good", note: " ok " }, "a");
d = addEntry(d, { layer: "cycle", date: "2026-12-03", kind: "Cramps" }, "b");
d = addEntry(d, { layer: "cycle", date: "2026-12-03", kind: "Not a kind" }, "c");
d = addEntry(d, { layer: "nope", date: "2026-12-03", kind: "Good" }, "d");
d = addEntry(d, { layer: "mood", date: "03/12/2026", kind: "Good" }, "e");
const hidden = { ...d, hide: true };
const fromFile = { ...blankData(), hide: true, entries: [{ id: "a", layer: "mood", date: "2026-12-03", kind: "Rough", note: "other" }, { id: "z", layer: "habits", date: "2026-11-01", kind: "Water", note: "" }] };
const merged = merge(d, fromFile);
const off = { ...d, show: { ...d.show, cycle: false } };
const checks = [
  ["a restore keeps every entry on the phone as it is", JSON.stringify(merged.entries.slice(0, 2)) === JSON.stringify(d.entries) && merged.hide === false],
  ["and adds only the missing ones", merged.entries.length === 3 && merged.entries[2].id === "z"],
  ["adding twice adds nothing", merge(merged, fromFile).entries.length === 3],
  ["four layers", LAYERS.length === 4],
  ["only valid entries are added", d.entries.length === 2],
  ["note is trimmed", d.entries[0].note === "ok"],
  ["layersOn lists layers in order", JSON.stringify(layersOn(d, "2026-12-03")) === '["mood","cycle"]'],
  ["hidden shows nothing", visible(hidden).length === 0 && layersOn(hidden, "2026-12-03").length === 0],
  ["a switched-off layer is not shown", JSON.stringify(layersOn(off, "2026-12-03")) === '["mood"]'],
  ["other day is empty", onDay(d, "2026-12-04").length === 0],
  ["remove", removeEntry(d, "a").entries.length === 1],
  ["normalise drops damage", normalise({ entries: [{ id: 1 }, null, { id: "z", layer: "mood", date: "2026-01-01", kind: "Good" }], show: 5 }).entries.length === 1],
  ["normalise of junk is blank", normalise("x").entries.length === 0 && normalise(null).hide === false],
  ["no delay for 4 misses, 30 s on the 5th, doubling, capped", lockoutMs(4) === 0 && lockoutMs(5) === 30000 && lockoutMs(6) === 60000 && lockoutMs(40) === 900000],
  ["PIN is 4 to 8 digits", pinOk("1234") && pinOk("12345678") && !pinOk("123") && !pinOk("12a4") && !pinOk("123456789")],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
