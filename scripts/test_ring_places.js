// Run with: jsc -m scripts/test_ring_places.js (Node in CI). RING-3: "My location", the ring's own switches, the other
// places on the ring, their separate pruned weather copy, and the town's time zone. Every value is made up.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const ok = (c, n) => { if (!c) { bad++; print("FAIL " + n); } };

const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
globalThis.indexedDB = { open() { throw new Error("no idb in this test"); } };

const { locate } = await import("../site/js/lib/my-location.js");
const { zoneOk } = await import("../site/js/lib/places-time.js");
const cache = await import("../site/js/lib/place-cache.js");
const rp = await import("../site/js/lib/ring-places.js");
const sw = await import("../site/js/lib/ring-switches.js");

// ---------- My location: asked once, rounded inside the callback, never with high accuracy
const seen = [];
const geo = (answer) => ({
  getCurrentPosition(yes, no, options) { seen.push(options); answer(yes, no); },
  watchPosition() { bad++; print("FAIL a watch was started"); },
});
const got = await locate(geo((yes) => yes({ coords: { latitude: 51.123456, longitude: -0.987654, accuracy: 3 } })));
eq(got, { lat: 51.12, lon: -0.99 }, "the position is rounded to 2 decimals and nothing else comes back");
eq(seen.length, 1, "asked once");
eq(seen[0].enableHighAccuracy, false, "no high accuracy");
ok(seen[0].timeout > 0 && seen[0].timeout <= 20000, "there is a time limit");
const why = async (g) => { try { await locate(g); return "no error"; } catch (err) { return err.code; } };
eq(await why(geo((yes, no) => no({ code: 1 }))), "denied", "permission refused");
eq(await why(geo((yes, no) => no({ code: 3 }))), "timeout", "no answer in time");
eq(await why(geo((yes, no) => no({ code: 2 }))), "unavailable", "no position");
eq(await why(geo((yes) => yes({ coords: { latitude: NaN, longitude: 2 } }))), "unavailable", "a position that is no number");
eq(await why(null), "none", "a browser without the function");
ok(!JSON.stringify(disk).includes("51.1"), "asking stores nothing by itself");

// ---------- time zones
ok(zoneOk("Europe/Zurich") && zoneOk("Pacific/Auckland"), "real zones");
for (const z of ["Mars/Olympus", "", undefined, null, 5, "<b>"]) ok(!zoneOk(z), "not a zone: " + z);

// ---------- which places get a row
const town = (id, name, lat = 10, lon = 20) => ({ id, name, lat, lon });
const all = [town("pl-1", "One"), town("pl-2", "Two"), { id: "pl-x", name: "Broken" }, town("pl-3", "Three"), town("pl-4", "Four"), town("pl-5", "Five")];
eq(rp.others(all, all[0]).map((p) => p.id), ["pl-2", "pl-3", "pl-4"], "three others, without the ring's own and without a broken one");
eq(rp.others(all, null), [], "without a town on the ring there are no rows");

// ---------- one row: the place's own time, its temperature, and how old it is
const now = Date.parse("2027-01-01T11:30:00Z");
const fresh = { key: "k", temp: 7.4, zone: "Pacific/Auckland", at: now - 5 * 60000 };
const r = rp.rowOf(town("pl-2", "Two"), fresh, now, true, "2027-01-01");
eq([r.min, r.date, r.other, r.temp, r.age], [30, "2027-01-02", true, 7.4, null], "across the date line the row says another day");
const west = rp.rowOf(town("pl-3", "Three"), { ...fresh, zone: "Pacific/Honolulu" }, now, true, "2027-01-01");
eq([west.date, west.other, west.min], ["2027-01-01", false, 90], "the same day west of it");
eq(rp.rowOf(town("pl-2", "Two"), { ...fresh, zone: undefined }, now, true, "2027-01-01").min, null, "no zone: no time, never the phone's");
eq(rp.rowOf(town("pl-2", "Two"), { ...fresh, zone: "Nowhere/Zone" }, now, true, "2027-01-01").min, null, "a bad zone does not throw");
eq(rp.rowOf(town("pl-2", "Two"), null, now, true, "2027-01-01").temp, null, "no reading: no temperature");
eq(rp.rowOf(town("pl-2", "Two"), { ...fresh, at: now - 3 * 3600000 }, now, true, "2027-01-01").age, 180, "an old reading says its age");
eq(rp.rowOf(town("pl-2", "Two"), fresh, now, false, "2027-01-01").age, 5, "offline says the age");
// A clock change: the town's own rules apply (Europe/Zurich jumps from 02:00 to 03:00 on 2027-03-28).
const zr = (iso) => rp.rowOf(town("pl-2", "Two"), { ...fresh, zone: "Europe/Zurich" }, Date.parse(iso), true, "2027-03-28").min;
eq([zr("2027-03-28T00:59:00Z"), zr("2027-03-28T01:00:00Z")], [119, 180], "clock change");

// ---------- the separate weather copy
cache.write("pl-1", { key: "a", temp: 1, zone: "Europe/Zurich", at: 1 }, ["pl-1", "pl-2"]);
cache.write("pl-2", { key: "b", temp: 2, zone: "Europe/Zurich", at: 2 }, ["pl-1", "pl-2"]);
ok(cache.KEY in disk && !String(disk["myday.store"]).includes("Europe/Zurich"), "its own storage key, outside the backed-up store");
cache.prune(["pl-2"]);
eq(Object.keys(JSON.parse(disk[cache.KEY])), ["pl-2"], "a removed place leaves the copy");
eq(cache.read("pl-2").temp, 2, "read back");
cache.prune([]);
ok(!(cache.KEY in disk), "nothing left: no key left");
disk[cache.KEY] = "{broken";
eq(cache.read("pl-1"), null, "a broken copy reads as nothing");

// ---------- the switches: absent means on
const store = await import("../site/js/lib/store.js");
eq(sw.SWITCHES.map((k) => sw.on(k)), [true, true, true, true], "all on at first");
sw.set("ringMoon", false);
eq([sw.on("ringMoon"), sw.on("ringSun")], [false, true], "one off, the others stay");
const { CONFIG_KEYS } = await import("../site/js/lib/safety-copy.js");
for (const k of [...sw.SWITCHES, "sunDark"]) ok(CONFIG_KEYS.includes(k), "safety copies keep " + k);

// ---------- a removed or replaced place takes its readings with it (they hold the rounded position)
const places = await import("../site/js/lib/places.js");
const pieces = await import("../site/js/lib/pieces.js");
const { weatherKey } = await import("../site/js/lib/weather.js");
const card = (cid, placeId) => ({ cid, pieceId: "p-" + cid, type: "weather", config: { placeId } });
const reading = (place) => ({ key: weatherKey(place), rec: { fetchedAt: 1 } });
const dataOf = (cid) => pieces.handle("p-" + cid, "weather", "doc").read();
const stay = town("pl-s", "Stay", 10.11, 20.22);
const gone = town("pl-g", "Gone", 30.33, 40.44);
const mine = { ...town("pl-h", "My location", 50.55, 60.66), here: true };
store.set("places", [stay, gone, mine]);
store.set("layout", { cards: [card("c-s", "pl-s"), card("c-g", "pl-g"), card("c-h", "pl-h")] });
for (const [cid, p] of [["c-s", stay], ["c-g", gone], ["c-h", mine], ["c-old", town("x", "x", 70.77, 80.88)]]) await pieces.handle("p-" + cid, "weather", "doc").write(reading(p));
for (const p of [stay, gone, mine]) cache.write(p.id, { key: weatherKey(p), at: 1 }, ["pl-s", "pl-g", "pl-h"]);
eq(places.towns().map((p) => p.id), ["pl-s", "pl-g"], "news never gets the My location place");
await places.remove("pl-g");
eq(await dataOf("c-g"), null, "a removed place: its weather reading goes");
eq(await dataOf("c-old"), null, "and one left by an earlier removal");
ok((await dataOf("c-s"))?.key === weatherKey(stay), "the other place keeps its reading");
eq(Object.keys(JSON.parse(disk[cache.KEY])).sort(), ["pl-h", "pl-s"], "and the ring's copy");
places.addHere({ name: "My location", lat: 1.11, lon: 2.22 });
await places.sweep();
const left = JSON.stringify(await pieces.allRecords()) + disk[cache.KEY];
ok(!left.includes("50.55") && !left.includes("30.33"), "a replaced position is nowhere in the readings");
// The last card stays without a place; its reading still goes.
store.set("places", [stay]);
store.set("layout", { cards: [card("c-s", "pl-s")] });
await places.remove("pl-s");
eq(await dataOf("c-s"), null, "the last card keeps no reading");
ok(!(cache.KEY in disk), "no ring copy left");

if (bad) throw new Error(bad + " failed");
print("test_ring_places OK");
quit(0); // pieces.js keeps a channel open under Node
