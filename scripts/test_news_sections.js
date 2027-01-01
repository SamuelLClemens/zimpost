// Runs with: jsc -m scripts/test_news_sections.js. The News screen sections and type labels (ZP-N1) on hand-made cases
// and the saved fixture of real feeds (scripts/fixtures/news-stories.json, 2026-12-04). Prints how many fixture stories carry a type.
import { build, typeOf, regionOf, SECTIONS, TOP_LIMIT } from "../site/js/lib/news-sections.js";
import "./jsc_strings.js";
import { group } from "../site/js/lib/news-group.js";
import { rank, newest, normalise, reset, emptyPrefs } from "../site/js/lib/news-rank.js";
import { drawnSvg, drawnKind } from "../site/js/lib/news-pics.js";

let failed = 0;
function eq(l, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", l, a === b ? "" : `got ${a} wanted ${b}`); }
const T = 1_800_000_000_000;
const st = (feed, title, link, summary = "") => ({ feed, title, summary, link, time: T });

eq("sections are the five of the design", SECTIONS.map((s) => s[0]), ["top", "world", "places", "topics", "saved"]);
eq("live by path", typeOf(st("bbc-world", "x", "https://www.bbc.co.uk/news/live/abc")), "Live");
eq("live by title", typeOf(st("bbc-world", "Live: storm hits", "https://www.bbc.co.uk/news/1")), "Live");
eq("opinion by path", typeOf(st("bbc-world", "x", "https://www.bbc.co.uk/news/opinion/abc")), "Opinion");
eq("analysis by feed topic", typeOf(st("conv-global", "x", "https://theconversation.com/a-1")), "Analysis");
eq("plain news has no type", typeOf(st("bbc-world", "Prices rose", "https://www.bbc.co.uk/news/1")), "");
eq("a word in the title alone is not a type", typeOf(st("bbc-world", "The live music scene", "https://www.bbc.co.uk/news/2")), "");
eq("region of a world feed", regionOf(st("bbc-world", "x", "https://www.bbc.co.uk/1")), "World");
eq("region of a region feed", regionOf(st("bbc-asia", "x", "https://www.bbc.co.uk/1")), "Asia");
eq("a science feed has no region", regionOf(st("bbc-science", "x", "https://www.bbc.co.uk/1")), "");

const s1 = st("bbc-world", "Floods close main road into Nairobi", "https://www.bbc.co.uk/n/1", "Kenya rain");
const s2 = st("bbc-asia", "Typhoon nears the coast", "https://www.bbc.co.uk/n/2");
const s3 = st("bbc-science", "New telescope sees early galaxies", "https://www.bbc.co.uk/n/3");
const s4 = st("bbc-tech", "Chip makers report record sales", "https://www.bbc.co.uk/n/4");
const ranked = rank(group([s1, s2, s3, s4], { places: ["Nairobi"] }), emptyPrefs(), { now: T, places: ["Nairobi"] });
eq("top holds every group", build("top", ranked)[0].groups.length, 4);
eq("top headings are empty", build("top", ranked)[0].heading, "");
eq("world groups by region, World first", build("world", ranked).map((x) => x.heading), ["World", "Asia"]);
eq("topics skip world and region feeds", build("topics", ranked).map((x) => x.heading), ["Science", "Technology"]);
eq("places finds the named place", build("places", ranked, { places: ["Nairobi"] }).map((x) => x.heading), ["Nairobi"]);
eq("world ids are the region keys, not the words", build("world", ranked).map((x) => x.id), ["world:world", "world:asia"]);
eq("topic ids are the raw feed topic", build("topics", ranked).map((x) => x.id), ["topics:science", "topics:technology"]);
eq("place ids are the place's own id", build("places", ranked, { places: ["Nairobi"], placeIds: new Map([["Nairobi", "pl-9"]]) }).map((x) => x.id), ["places:pl-9"]);
eq("top has no id, so it cannot fold", build("top", ranked)[0].id, undefined);
eq("no places gives nothing", build("places", ranked, { places: [] }), []);
eq("saved is not built here", build("saved", ranked), []);
const many = Array.from({ length: 30 }, (_, i) => ({ lead: st("bbc-world", `t${i}`, `https://www.bbc.co.uk/n/${i}`), items: [], outlets: ["bbc"], size: 1 }));
eq("top is capped", build("top", many)[0].groups.length, TOP_LIMIT);

// DS-2B: newest first unless the person switched the learned order on.
const at = (n, h) => ({ lead: { ...st("bbc-world", `n${n}`, `https://www.bbc.co.uk/n/o${n}`), time: T - h * 3600000 }, items: [], outlets: h > 1 ? ["a", "b", "c", "d", "e"] : ["a"], size: 1 });
const order = [at(1, 30), at(2, 1), at(3, 5)];
eq("newest first ignores coverage", newest(order, emptyPrefs()).map((x) => x.lead.title), ["n2", "n3", "n1"]);
eq("newest drops a hidden source", newest(order, { ...emptyPrefs(), hidden: ["bbc"] }).length, 0);
eq("the learned order is off at the start", normalise(null).learned, undefined);
eq("the switch is kept", normalise({ learned: true }).learned, true);
eq("only true switches it on", normalise({ learned: "yes" }).learned, undefined);
eq("reset everything keeps the switch", reset({ ...emptyPrefs(), learned: true }).learned, true);
const KINDS = ["globe", "science", "paper", "business"];
for (const kind of KINDS) eq(`own drawing ${kind} has no text, link, inline style or id`, /^<svg class="nws-draw"[^>]*aria-hidden="true"/.test(drawnSvg(kind)) && !/style=|<style|href|<text|url\(|\sid=|Gradient|\son[a-z]+=/i.test(drawnSvg(kind)), true);
eq("the four drawings differ", new Set(KINDS.map(drawnSvg)).size, 4);
eq("each drawing fills the box it is given", KINDS.every((k) => drawnSvg(k).includes('viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"') && drawnSvg(k).includes('<rect width="320" height="200" fill="#')), true);
eq("an unknown kind draws the paper", drawnSvg("nothing"), drawnSvg("paper"));
eq("drawing by topic", ["bbc-world", "bbc-science", "bbc-business", "bbc-politics", "bbc-health", ""].map(drawnKind), ["globe", "science", "business", "paper", "science", "paper"]);

// The fixture: how many stories carry a type, and every section builds without error.
const fx = JSON.parse(read("scripts/fixtures/news-stories.json"));
const typed = fx.filter((s) => typeOf(s));
const kinds = {};
for (const s of fx) { const t = typeOf(s); if (t) kinds[t] = (kinds[t] || 0) + 1; }
print(`fixture: ${fx.length} stories, ${typed.length} with a type ${JSON.stringify(kinds)}, from ${new Set(typed.map((s) => s.feed)).size} feeds of ${new Set(fx.map((s) => s.feed)).size}`);
const g = rank(group(fx, { places: [] }), emptyPrefs(), { now: Date.now(), places: [] });
for (const [id] of SECTIONS) print(`  ${id}: ${build(id, g, { places: [] }).map((x) => `${x.heading || "-"}:${x.groups.length}`).join(" ")}`);
eq("fixture world section is not empty", build("world", g).some((x) => x.groups.length), true);
eq("no em dash in section names", JSON.stringify(SECTIONS).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
