// Runs with: jsc -m scripts/test_search.js. App search, the pure part: folding, matching, ranking, snippets. No storage, no network.
import { fold, words, score, snippet, rank } from "../site/js/lib/search-match.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
eq("fold drops accents and capitals", fold("Café ÉCOLE").s, "cafe ecole");
eq("fold keeps a map to the original", fold("Café").map, [0, 1, 2, 3]);
eq("words split, fold and cap at 5", words("  Dentist, APPOINTMENT! a b c d e f ").length, 5);
eq("words fold accents", words("Café"), ["cafe"]);
eq("a long word is cut at 40", words("x".repeat(60))[0].length, 40);
const I = [
  { kind: "note", title: "Trip to Lisbon", body: "Book the dentist before the trip", sort: -2 },
  { kind: "note", title: "Dentist", body: "Tuesday at nine", sort: -1 },
  { kind: "note", title: "Groceries", body: "milk eggs", sort: 0 },
  { kind: "event", title: "Café with Dana", body: "", extra: "", sort: 0 },
];
eq("every word must match", rank(I, "dentist trip").map((x) => x.title), ["Trip to Lisbon"]);
eq("title hit ranks above body hit", rank(I, "dentist").map((x) => x.title), ["Dentist", "Trip to Lisbon"]);
eq("accents and capitals are ignored", rank(I, "CAFE").map((x) => x.title), ["Café with Dana"]);
eq("a word may match inside a longer word", rank(I, "groc").length, 1);
eq("a word start beats the middle of a word", score({ title: "Tent", body: "" }, ["ten"]) > score({ title: "Dentist", body: "" }, ["ten"]), true);
eq("an empty query finds nothing", rank(I, "   "), []);
eq("no match, no result", rank(I, "zebra"), []);
eq("punctuation only finds nothing", rank(I, "?!"), []);
const segs = snippet("Book the dentist before the trip to Lisbon and pay the invoice", ["dentist", "trip"]);
eq("snippet marks every hit", segs.filter((s) => s.hit).map((s) => s.text), ["dentist", "trip"]);
eq("snippet keeps the text whole", segs.map((s) => s.text).join(""), "Book the dentist before the trip to Lisbon and pay the invoice");
const long = "x ".repeat(100) + "needle " + "y ".repeat(100);
const ls = snippet(long, ["needle"], 60);
eq("a long text is cut around the hit with dots", [ls[0].text.startsWith("..."), ls[ls.length - 1].text.endsWith("..."), ls.some((s) => s.hit && s.text === "needle")], [true, true, true]);
eq("snippet marks inside the original spelling", snippet("Un Café noir", ["cafe"]).filter((s) => s.hit).map((s) => s.text), ["Café"]);
eq("an emoji does not break the marks", snippet("😀 call Dana", ["dana"]).filter((s) => s.hit).map((s) => s.text), ["Dana"]);
if (failed) { print(failed + " failed"); throw new Error("search tests failed"); }
print("search: all ok");
