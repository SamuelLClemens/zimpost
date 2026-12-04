// Runs with: jsc -m scripts/test_quiz.js. The preset logic of the onboarding quiz (slice 6): which preset an answer set
// picks, the cards each preset produces, additive behaviour (cids and data kept, removal with 30-day undo), the diff.
import { pickPreset, buildSpec, arrange, diff, signature } from "../site/js/lib/quiz-plan.js";
import { PRESETS, PRESET_ORDER, QUESTIONS, CARD_TYPES } from "../site/js/lib/presets.js";

let failed = 0;
function eq(label, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`); }
const all = () => CARD_TYPES.map((t) => ({ cid: `c-${t}`, pieceId: `p-c-${t}`, type: t, collapsed: false, size: "compact", span: 1, config: {} }));
const visible = (cards) => cards.filter((c) => !c.removed && !c.hidden).map((c) => c.type);
const NOW = 1000;
const run = (answers, cards = all()) => arrange(cards, buildSpec(answers), NOW);

eq("no answers gives Morning brief", pickPreset({}), "morning");
eq("all You decide gives Morning brief", pickPreset({ q1: "decide", q3: "decide", q4: "decide", q5: "decide", q7: "decide" }), "morning");
eq("money first gives Money watcher", pickPreset({ q1: "money", q4: "many" }), "money");
eq("home first gives Household hub", pickPreset({ q1: "home", q7: "family" }), "household");
eq("a quiet answer set gives Minimal", pickPreset({ q4: "none", q5: "none", q6: { notes: false, lists: false, spending: false } }), "minimal");
eq("every preset key is listed", Object.keys(PRESETS), PRESET_ORDER);
eq("seven questions", QUESTIONS.length, 7);
for (const q of QUESTIONS.filter((x) => x.kind === "choice")) eq(`${q.id} has You decide`, q.options.some((o) => o.value === "decide"), true);

eq("Morning brief cards", visible(run({})), ["glance", "weather", "calendar", "todo", "news", "calm"]);
eq("Money watcher cards", visible(run({ q1: "money" })).slice(0, 3), ["glance", "stocks", "budget"]);
eq("Household hub has the home cards", visible(run({ q1: "home" })).includes("shopping"), true);
eq("Minimal has three cards", visible(run({ q3: "headlines", q4: "none", q5: "none", q6: { notes: false, lists: false, spending: false } })), ["glance", "weather"]);
eq("Calendar none hides the calendar", visible(run({ q5: "none" })).includes("calendar"), false);
eq("stocks none hides stocks even for money", visible(run({ q1: "money", q4: "none" })).includes("stocks"), false);
eq("stocks few adds the card compact", run({ q4: "few" }).find((c) => c.type === "stocks" && !c.removed).size, "compact");
eq("first card sits under At a glance and is open", visible(run({ q1: "news" })).slice(0, 2), ["glance", "news"]);
eq("news headlines sets size and config", (() => { const c = run({ q3: "headlines" }).find((x) => x.type === "news"); return [c.size, c.config.images]; })(), ["compact", false]);

const before = all();
const after = run({ q1: "money" }, before);
eq("input is not changed", before.every((c) => !c.removed), true);
eq("cids and pieces are kept", after.map((c) => c.cid).sort(), before.map((c) => c.cid).sort());
eq("removed cards carry the timestamp", after.find((c) => c.type === "mycal").removed, NOW);
const gone = run({ q1: "home" }, after);
eq("a removed card comes back with its data", (() => { const c = gone.find((x) => x.type === "mycal"); return [c.removed === undefined, c.pieceId]; })(), [true, "p-c-mycal"]);
eq("an earlier removal time is not reset", (() => { const c = all(); c[7].removed = 5; return run({}, c).find((x) => x.type === "mycal").removed; })(), 5);
eq("unknown card types stay at the end", (() => { const c = all(); c.push({ cid: "c-future", type: "future", config: { a: 1 } }); const r = run({}, c); return [r[r.length - 1].cid, r[r.length - 1].removed]; })(), ["c-future", undefined]);
eq("a missing type is added with a fresh cid", run({ q1: "money" }, all().filter((c) => c.type !== "stocks")).some((c) => c.cid === "c-stocks" && c.type === "stocks"), true);
eq("two weather cards both stay", (() => { const c = all(); c.push({ cid: "c-wx-1", type: "weather", config: { placeId: "pl-x" } }); return visible(run({}, c)).filter((t) => t === "weather").length; })(), 2);

const d = diff(all(), run({ q1: "money" }));
eq("diff lists the removed My days card", d.changes.some((c) => c.type === "mycal" && c.kind === "remove"), true);
eq("diff sees an order change", d.orderChanged, true);
eq("diff of nothing is empty", diff(all(), all()), { changes: [], orderChanged: false });
eq("signature changes when a card folds", (() => { const a = all(); const s = signature(a); a[0].collapsed = true; return s !== signature(a); })(), true);
eq("no em dash in the data", JSON.stringify(PRESETS).includes(String.fromCharCode(0x2014)) || JSON.stringify(QUESTIONS).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
