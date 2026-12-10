// Runs with: jsc -m scripts/test_news_map.js (node in CI). The country map (ZP-N2): the place matcher, the file check and the
// shipped Natural Earth files (site/data/maps). Prints the largest file size and the Crimea and Donbas facts.
import { matchPlaces, validMap, mapUrl, find, ALIASES, credit } from "../site/js/lib/news-map.js";
import "./jsc_strings.js";

let failed = 0;
function eq(l, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", l, a === b ? "" : `got ${a} wanted ${b}`); }
const index = JSON.parse(read("site/data/maps/index.json"));
const file = (iso) => JSON.parse(read(`site/data/maps/${iso}.json`));

eq("credit names the source and the licence", credit(), "Natural Earth, public domain");
eq("whole word only: Niger is not Nigeria", find("Nigeria votes", "Niger"), -1);
eq("whole word found", find("Aid for Niger today", "Niger"), 8);
eq("mapUrl accepts two lowercase letters", mapUrl("ua"), "/data/maps/ua.json");
for (const bad of ["../x", "UA", "u", "ua/../x", "u.a", ""]) eq(`mapUrl refuses ${JSON.stringify(bad)}`, mapUrl(bad), "");

eq("a country in the headline", matchPlaces("Floods hit Kenya after heavy rain", index), { iso: "ke", regions: [] });
eq("a region alone picks its country", matchPlaces("Drone strike reported in Kharkiv overnight", index), { iso: "ua", regions: ["Kharkiv"] });
eq("a country and two regions", matchPlaces("Russia says it hit Kharkiv and Sumy", index).iso, "ru");
eq("country wins over a region of another country", matchPlaces("Ukraine: shelling in Kherson and Kharkiv", index), { iso: "ua", regions: ["Kherson", "Kharkiv"] });
eq("an alias: US", matchPlaces("US jobs report beats forecast", index).iso, "us");
eq("an alias: Britain", matchPlaces("Britain raises rates", index).iso, "gb");
eq("a lowercase 'us' is not the country", matchPlaces("tell us about it", index), null);
eq("Washington alone draws nothing (the capital, not the state)", matchPlaces("Washington says talks will go on", index), null);
eq("Gaza maps to Palestine through the alias", matchPlaces("Aid trucks reach Gaza", index).iso, "ps");
eq("Jordan alone draws nothing", matchPlaces("Jordan scores twice in the final", index), null);
eq("no place no map", matchPlaces("Central bank holds rates", index), null);
eq("empty and wrong input", [matchPlaces("", index), matchPlaces("Kenya", null), matchPlaces(5, index)], [null, null, null]);
eq("aliases hold only two-letter codes", Object.keys(ALIASES).every((k) => /^[a-z]{2}$/.test(k)), true);

// The file check refuses anything that is not plain path data.
const good = { v: 1, iso: "xx", name: "X", w: 100, h: 50, outline: "M0 0L10 0L10 10Z", regions: [{ n: "A", d: "M0 0L5 0L5 5Z" }], disputed: [] };
eq("a good file passes", validMap(good) && validMap(good).iso, "xx");
eq("the clean copy is a different object", validMap(good) !== good, true);
eq("a script in a path is refused", validMap({ ...good, outline: "M0 0<script>" }), null);
eq("a letter other than M L Z is refused", validMap({ ...good, outline: "M0 0C1 1 2 2 3 3" }), null);
eq("a bad region is dropped, not the file", validMap({ ...good, regions: [{ n: "A", d: "M0 0onload=1" }, good.regions[0]] }).regions.length, 1);
eq("a bad iso is refused", validMap({ ...good, iso: "../a" }), null);
eq("a huge size is refused", validMap({ ...good, w: 99999 }), null);
eq("wrong version is refused", validMap({ ...good, v: 2 }), null);
eq("not an object is refused", [validMap(null), validMap("x"), validMap(5)], [null, null, null]);

// The shipped data.
let largest = ["", 0], total = 0, bad = [];
for (const c of index.countries) {
  const raw = read(`site/data/maps/${c.iso}.json`);
  total += raw.length;
  if (raw.length > largest[1]) largest = [c.iso, raw.length];
  if (raw.length > 60000) bad.push(c.iso);
  if (!validMap(JSON.parse(raw))) bad.push(`${c.iso}:invalid`);
}
eq("every shipped file is valid and under 60 KB", bad, []);
print(`maps: ${index.countries.length} countries, ${total} bytes, largest ${largest[0]} ${largest[1]} bytes`);
const ua = file("ua");
eq("Ukraine has its 25 regions", ua.regions.length, 25);
eq("Crimea is drawn as disputed in the Ukraine file", ua.disputed.some((d) => d.n === "Crimea" && /Claimed by Ukraine/.test(d.note)), true);
eq("Donbas areas are drawn as disputed in the Ukraine file", ua.disputed.filter((d) => d.n === "Ukraine" && /Self admin/.test(d.note)).length, 2);
eq("Crimea is drawn as disputed in the Russia file too", file("ru").disputed.some((d) => d.n === "Crimea"), true);
eq("no em dash in any index name", JSON.stringify(index).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
