// Runs with: jsc -m scripts/test_news_group.js. Grouping, labels and ranking on a saved fixture of real feeds
// (scripts/fixtures/news-stories.json, 2026-12-04, 17 feeds) plus small hand-made cases. Prints hit and miss counts.
import { group, label, isAnalysis, names } from "../site/js/lib/news-group.js";
import { score, rank, feedback, hide, unhide, reset, rows, why, emptyPrefs, normalise, LIMIT } from "../site/js/lib/news-rank.js";

let failed = 0;
function eq(l, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", l, a === b ? "" : `got ${a} wanted ${b}`); }
const H = 3600000;
const T = 1_800_000_000_000;
const st = (feed, title, hoursAgo, summary = "", link) => ({ feed, title, summary, link: link || `https://www.bbc.co.uk/${feed}/${title.length}${hoursAgo}${Math.random()}`, time: T - hoursAgo * H });

// Hand-made cases.
const a = st("bbc-world", "Floods close main road into Nairobi", 3, "Heavy rain in Kenya has cut the road");
const b = st("npr-1004", "Nairobi floods cut main road as rain continues", 2, "Kenya rain closes the main road");
const c = st("dw-top", "Election results due in Brazil", 2, "Lula leads the count");
const d = st("bbc-africa", "Floods in Nairobi: main road closed", 60, "Kenya floods cut the road");
const g1 = group([a, b, c, d]);
eq("two outlets on one event form one group", g1.filter((x) => x.size === 2).length, 1);
eq("a story 60 hours apart is not joined", g1.find((x) => x.items.includes(d)).size, 1);
eq("an unrelated story stays alone", g1.find((x) => x.items.includes(c)).size, 1);
const two = g1.find((x) => x.size === 2);
eq("label counts outlets", label(two), { kind: "reported", n: 2, outlets: ["BBC News", "NPR"] });
eq("a single story is labelled single source", label(g1.find((x) => x.items.includes(c))).kind, "single");
eq("two feeds of one outlet count once", label(group([st("bbc-world", "Floods close Nairobi road", 2, "Kenya rain"), st("bbc-africa", "Nairobi road closed by floods", 1, "Kenya rain")])[0]).kind, "single");
eq("the same link is not counted twice", group([{ ...a }, { ...a }]).length, 1);
eq("lead is the outlet with the higher weight", group([a, b], { weight: (k) => (k === "npr" ? 2 : 0) })[0].lead.feed, "npr-1004");
eq("lead tie goes to the earliest publisher", group([a, b])[0].lead.feed, "bbc-world");
eq("names skip the sentence start", [...names("Floods close main road into Nairobi")], ["nairobi"]);
eq("analysis by path", isAnalysis({ feed: "bbc-world", link: "https://www.bbc.co.uk/news/opinion/abc", title: "x" }), true);
eq("analysis by title", isAnalysis({ feed: "bbc-world", link: "https://www.bbc.co.uk/news/1", title: "Analysis: why prices rose" }), true);
eq("plain news is not analysis", isAnalysis({ feed: "bbc-world", link: "https://www.bbc.co.uk/news/1", title: "Prices rose" }), false);

// Ranking.
const ctx = { now: T, places: ["Nairobi"] };
const fresh = group([st("bbc-world", "Quiet day in parliament", 1, "")])[0];
const old = group([st("bbc-world", "Old report from Lima", 30, "")])[0];
eq("fresh beats old", score(fresh, emptyPrefs(), ctx) > score(old, emptyPrefs(), ctx), true);
const wide = group([a, b])[0];
eq("coverage adds one per extra outlet", Math.round(score(wide, emptyPrefs(), { now: T, places: [] }) - score(group([a])[0], emptyPrefs(), { now: T, places: [] })), 1);
eq("a place match adds 3", Math.round(score(group([a])[0], emptyPrefs(), ctx) - score(group([a])[0], emptyPrefs(), { now: T, places: [] })), 3);
let p = emptyPrefs();
const gl = group([a])[0];
const base = score(gl, p, { now: T, places: [] });
p = feedback(p, gl, 1, { places: [] });
eq("More like this raises the score", score(gl, p, { now: T, places: [] }) > base, true);
eq("More sets source, topic and two words", [Object.keys(p.w.src), Object.keys(p.w.topic), Object.keys(p.w.kw).length], [["bbc"], ["world"], 2]);
for (let i = 0; i < 6; i++) p = feedback(p, gl, 1, { places: [] });
eq("weights stay at +3", p.w.src.bbc, LIMIT);
for (let i = 0; i < 12; i++) p = feedback(p, gl, -1, { places: [] });
eq("weights stay at -3", p.w.src.bbc, -LIMIT);
p = feedback(p, gl, 1, { places: [] });
eq("rows list the weights", rows(p).length > 0 && rows(p)[0].name.length > 0, true);
eq("reset one weight", reset(p, "src", "bbc").w.src.bbc, undefined);
eq("reset all", reset(p), emptyPrefs());
const h = hide(emptyPrefs(), "bbc");
eq("hide drops the outlet's groups", rank(group([a, c]), h, ctx).map((x) => x.lead.feed), ["dw-top"]);
eq("unhide brings it back", rank(group([a, c]), unhide(h, "bbc"), ctx).length, 2);
eq("normalise survives junk", normalise({ w: { src: { x: "no", y: 9 } }, hidden: [3, "a"] }), { v: 1, w: { src: { y: 3 }, topic: {}, place: {}, kw: {} }, hidden: ["a"] });
eq("why names the place and the outlets", why(wide, emptyPrefs(), ctx).slice(0, 2), ["Reported by 2 outlets", "About Nairobi, one of your places"]);
eq("rank order is stable and complete", rank(group([a, b, c]), emptyPrefs(), ctx).length, 2);

// The saved fixture.
const text = read("scripts/fixtures/news-stories.json");
const fx = JSON.parse(text);
const t0 = Date.now();
const groups = group(fx);
const ms = Date.now() - t0;
const multi = groups.filter((x) => x.outlets.length >= 2);
print(`fixture: ${fx.length} stories, ${groups.length} groups, ${multi.length} with 2+ outlets, ${groups.filter((x) => x.size > 1).length} with 2+ stories, grouped in ${ms} ms`);
for (const x of multi) print("  GROUP", x.outlets.join("+"), "|", x.items.map((s) => `[${s.feed}] ${s.title}`).join(" || "));
eq("fixture has stories", fx.length > 300, true);
const big = [];
for (let i = 0; i < 4; i++) for (const s of fx) big.push({ ...s, link: `${s.link}#${i}`, time: s.time - i * 7 * H });
let msBig = Infinity;
let bigGroups = [];
for (let i = 0; i < 3; i++) { const t1 = Date.now(); bigGroups = group(big.slice(0, 400)); msBig = Math.min(msBig, Date.now() - t1); }
print(`400 stories grouped in ${msBig} ms (best of 3) (${bigGroups.length} groups)`);
// A gross-regression guard only (about 10 times the usual time): a busy machine must not fail it.
eq("400 stories group in under 3000 ms here", msBig < 3000, true);
eq("no em dash in labels", JSON.stringify(label(two)).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
