// Runs with: jsc -m scripts/test_news_search.js. Pure search over stories; no network.
import { search, words, facets, norm } from "../site/js/lib/news-search.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
const NOW = Date.parse("2026-12-04T12:00:00Z");
const day = 86400000;
const S = [
  { feed: "bbc-world", title: "Floods hit Bangkok after record rain", summary: "Thailand's capital", link: "https://www.bbc.com/a", time: NOW - day },
  { feed: "npr-1007", title: "A new telescope sees the early universe", summary: "NASA and partners", link: "https://www.npr.org/b", time: NOW - 5 * day },
  { feed: "bbc-tech", title: "Café chips: a shortage ends", summary: "Semiconductor supply", link: "https://www.bbc.com/c", time: NOW - 20 * day },
  { feed: "bbc-world", title: "Floods hit Bangkok after record rain", summary: "duplicate link", link: "https://www.bbc.com/a", time: NOW - day },
];
eq("words split and lowercase", words("  Floods, BANGKOK! "), ["floods", "bangkok"]);
eq("accents ignored", norm("Café"), "cafe");
eq("subject search", search(S, { q: "floods", now: NOW }).map((s) => s.link), ["https://www.bbc.com/a"]);
eq("every word must match", search(S, { q: "floods telescope", now: NOW }).length, 0);
eq("place filter", search(S, { place: "Bangkok", now: NOW }).length, 1);
eq("subject and place together", search(S, { q: "rain", place: "Bangkok", now: NOW }).length, 1);
eq("topic filter", search(S, { topic: "science", now: NOW }).map((s) => s.feed), ["npr-1007"]);
eq("outlet filter", search(S, { outlet: "npr", now: NOW }).length, 1);
eq("days filter drops old", search(S, { days: 3, now: NOW }).length, 1);
eq("14 days keeps 5 day old, drops 20", search(S, { days: 14, now: NOW }).length, 2);
eq("accent-insensitive query", search(S, { q: "cafe", now: NOW }).length, 1);
eq("newest first, no duplicates", search(S, { now: NOW }).map((s) => s.link), ["https://www.bbc.com/a", "https://www.npr.org/b", "https://www.bbc.com/c"]);
eq("unknown feed is skipped", search([{ feed: "nope", title: "x", link: "https://x", time: 1 }], {}).length, 0);
eq("facets", facets(["bbc-world", "bbc-tech", "npr-1007"]), { topics: ["science", "technology", "world"], outlets: [{ key: "bbc", name: "BBC News" }, { key: "npr", name: "NPR" }] });
if (failed) throw new Error(`${failed} failed`);
print("all passed");
