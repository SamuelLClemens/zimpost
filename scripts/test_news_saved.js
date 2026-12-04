// Runs with: jsc -m scripts/test_news_saved.js. Saved stories (slice 9d): save, note, remove with Undo and the
// tombstone, search and filter, export (Markdown and JSON) and the import round trip.
import * as sv from "../site/js/lib/news-saved.js";

let failed = 0;
function eq(l, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", l, a === b ? "" : `got ${a} wanted ${b}`); }
const NOW = Date.parse("2026-12-04T10:00:00Z");
const feed = { id: "bbc-africa", outlet: "BBC News" };
const story = (n, over = {}) => ({ feed: "bbc-africa", title: `Floods close road ${n}`, summary: "Heavy rain since Sunday", link: `https://www.bbc.co.uk/news/${n}`, time: NOW - 3600000, ...over });

let list = [];
const a = sv.newItem(story(1), feed, NOW);
list = sv.add(list, a);
eq("save adds one", sv.live(list).length, 1);
eq("the same link is not saved twice", sv.add(list, sv.newItem(story(1), feed, NOW)).length, 1);
eq("a non-https link is refused", sv.add([], sv.newItem(story(2, { link: "http://x.example/a" }), feed, NOW)).length, 0);
eq("record fields", [a.url, a.outlet, a.published, a.saved, a.note, a.archive.state], ["https://www.bbc.co.uk/news/1", "BBC News", "2026-12-04T09:00:00Z", "2026-12-04T10:00:00Z", "", "unchecked"]);
eq("lookup off starts as off", sv.newItem(story(3), feed, NOW, false).archive.state, "off");
eq("id shape", /^sv-[0-9a-f]{12}$/.test(a.id), true);

list = sv.setNote(list, a.id, "check before the trip");
eq("note is kept", list[0].note, "check before the trip");
list = sv.setArchive(list, a.id, { state: "found", url: "https://web.archive.org/web/2026/x", at: "2026-12-03T05:45:00Z", checked: "2026-12-04T10:00:00Z" });
eq("archive state is stored", [list[0].archive.state, list[0].archive.rechecked], ["found", false]);

list = sv.add(list, sv.newItem(story(2, { title: "Central bank holds rates" }), feed, NOW + 1000));
eq("search by title word", sv.find(list, { q: "central" }).map((r) => r.title), ["Central bank holds rates"]);
eq("search reaches the note", sv.find(list, { q: "trip" }).length, 1);
eq("search ignores case and accents", sv.find(list, { q: "FLOODS" }).length, 1);
eq("filter with a note", sv.find(list, { filter: "note" }).length, 1);
eq("filter archive copy", sv.find(list, { filter: "copy" }).length, 1);
eq("filter no archive copy", sv.find(list, { filter: "nocopy" }).map((r) => r.title), ["Central bank holds rates"]);
eq("newest first", sv.find(list).map((r) => r.title)[0], "Central bank holds rates");

const gone = sv.remove(list, a.id, NOW);
eq("a removed item is hidden", sv.live(gone).length, 1);
eq("Undo brings it back with its note", sv.live(sv.undo(gone, a.id)).find((r) => r.id === a.id).note, "check before the trip");
eq("inside the window nothing is purged", sv.purge(gone, NOW + 5000)[0].title, "Floods close road 1");
eq("after 10 s only a tombstone stays", sv.purge(gone, NOW + 11000)[0], { id: a.id, removed: NOW });
eq("the same link can be saved again after removal", sv.add(sv.purge(gone, NOW + 11000), sv.newItem(story(1), feed, NOW)).length, 3);
eq("saved items have no 14 day limit", sv.live(sv.purge(list, NOW + 400 * 86400000)).length, 2);

const none = sv.setArchive(sv.add([], sv.newItem(story(5), feed, NOW)), sv.live(sv.add([], sv.newItem(story(5), feed, NOW)))[0].id, {});
const n1 = [{ ...none[0], archive: { state: "none", url: null, at: null, checked: "2026-12-02T10:00:00Z", rechecked: false } }];
eq("a none item is re-checked once after 24 h", sv.dueRecheck(n1, NOW).length, 1);
eq("not before 24 h", sv.dueRecheck([{ ...n1[0], archive: { ...n1[0].archive, checked: "2026-12-04T09:00:00Z" } }], NOW).length, 0);
eq("only once", sv.dueRecheck([{ ...n1[0], archive: { ...n1[0].archive, rechecked: true } }], NOW).length, 0);

const md = sv.toMarkdown(list, NOW);
eq("markdown has headline, link and note", [md.includes("## Floods close road 1"), md.includes("- Link: https://www.bbc.co.uk/news/1"), md.includes("Note: check before the trip"), md.includes("- Archive copy: https://web.archive.org/web/2026/x")], [true, true, true, true]);
eq("markdown has no em dash", md.includes(String.fromCharCode(0x2014)), false);
const js = sv.toJson(list, NOW);
const back = sv.fromJson(js, []);
eq("export then import round trip", [back.added, back.skipped, back.error, sv.live(back.list).map((r) => r.title).sort()], [2, 0, "", ["Central bank holds rates", "Floods close road 1"]]);
eq("round trip keeps note and archive", [back.list.find((r) => r.url.endsWith("/1")).note, back.list.find((r) => r.url.endsWith("/1")).archive.state], ["check before the trip", "found"]);
const again = sv.fromJson(js, back.list);
eq("importing twice adds nothing", [again.added, again.skipped, sv.live(again.list).length], [0, 2, 2]);
eq("a foreign file is refused", sv.fromJson('{"x":1}', list).error.length > 0, true);
eq("bad JSON is refused", sv.fromJson("{nope", list).list, list);
const evil = JSON.stringify({ app: "zimpost-saved", items: [{ url: "javascript:alert(1)", title: "x" }, { url: "https://ok.example/a", title: "ok", archive: { state: "found", url: "javascript:x" } }] });
const ev = sv.fromJson(evil, []);
eq("unsafe links are dropped on import", [ev.added, ev.skipped, ev.list[0].archive.url], [1, 1, null]);
eq("no saved link in the page URL", sv.toJson(list, NOW).includes("%"), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
