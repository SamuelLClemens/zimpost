// Runs with: jsc -m scripts/test_quiz.js. The preset logic of the onboarding quiz (slice 6): which preset an answer set
// picks, the cards each preset produces, additive behaviour (cids and data kept, removal with 30-day undo), the diff.
import { pickPreset, buildSpec, arrange, diff, signature, addAll, parseTickers, checkCalendarLink, onlyPicked } from "../site/js/lib/quiz-plan.js";
import { PRESETS, PRESET_ORDER, QUESTIONS, CARD_TYPES, FIRST_RUN_TILES } from "../site/js/lib/presets.js";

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

// ---- First run (ZP-UI6): addAll is additive and runs twice with the same result ----
const SIX = ["weather", "calendar", "todo", "shopping", "stocks", "news"];
eq("six first-run tiles in order", FIRST_RUN_TILES.map((t) => t.id), SIX);
eq("every tile is a known card type", FIRST_RUN_TILES.every((t) => CARD_TYPES.includes(t.id)), true);
const mk = (type, extra) => ({ cid: `c-${type}`, pieceId: null, type, collapsed: false, size: "compact", span: 1, config: { keep: type }, ...extra });
const had = SIX.map((t) => mk(t)).concat([mk("glance"), mk("calm", { collapsed: true })]);
const snap = JSON.stringify(had);
const r1 = addAll(had, SIX);
eq("a full layout is returned unchanged, object for object", r1.cards.every((c, i) => c === had[i]) && r1.cards.length === had.length, true);
eq("nothing added or restored when all six exist", [r1.added, r1.restored], [[], []]);
eq("input array and cards are never touched", JSON.stringify(had), snap);
const lone = [mk("weather", { collapsed: true, size: "full" })];
const r2 = addAll(lone, SIX);
eq("a layout with one card gets the other five", r2.cards.map((c) => c.type), ["weather", "calendar", "todo", "shopping", "stocks", "news"]);
eq("the existing card keeps its fold, size and config", r2.cards[0], lone[0]);
eq("added list", r2.added, ["calendar", "todo", "shopping", "stocks", "news"]);
const r3 = addAll(r2.cards, SIX);
eq("running twice makes no duplicates", [r3.cards.length, r3.added, r3.restored], [6, [], []]);
eq("running twice leaves every card identical", r3.cards.every((c, i) => c === r2.cards[i]), true);
const binned = had.map((c) => (c.type === "news" ? { ...c, removed: 5 } : c));
const r4 = addAll(binned, ["news"]);
eq("a binned card comes back with its cid, piece and config", (() => { const c = r4.cards.find((x) => x.type === "news"); return [c.removed === undefined, c.cid, c.config.keep, r4.cards.length]; })(), [true, "c-news", "news", binned.length]);
eq("the binned input is not changed", binned.find((c) => c.type === "news").removed, 5);
eq("a type that was not picked is left alone", addAll(lone, ["weather"]).cards, lone);
eq("a second weather card (another place) counts as one", addAll([mk("weather"), mk("weather", { cid: "c-wx-1" })], ["weather"]).cards.length, 2);
eq("a fresh cid avoids clashes", (() => { const x = addAll([mk("glance", { cid: "c-news" })], ["news"]); return x.cards.map((c) => c.cid); })(), ["c-news", "c-news-2"]);
eq("unknown card types stay", addAll([{ cid: "c-future", type: "future", config: { a: 1 } }], ["news"]).cards[0], { cid: "c-future", type: "future", config: { a: 1 } });
const many = [mk("weather"), mk("todo"), mk("budget"), mk("notes", { removed: 5 }), { cid: "c-future", type: "future" }];
const only = onlyPicked(many, ["todo"]);
eq("fresh install: only the picked cards stay shown", only.map((c) => Boolean(c.hidden)), [true, false, true, false, false]);
eq("fresh install: nothing is removed or lost", only.map((c) => [c.cid, c.removed]), many.map((c) => [c.cid, c.removed]));
eq("fresh install: the input cards are not changed", many.some((c) => c.hidden), false);
eq("fresh install: nothing picked hides nothing", onlyPicked(many, []), many);
eq("fresh install: Add all hides nothing", onlyPicked(many, SIX), many);
eq("tickers split on commas and spaces", parseTickers("aapl, msft;  goog").symbols, ["AAPL", "MSFT", "GOOG"]);
eq("tickers: duplicates dropped, bad kept apart", (() => { const p = parseTickers("AAPL aapl $$ BRK.B"); return [p.symbols, p.bad]; })(), [["AAPL", "BRK.B"], ["$$"]]);
eq("tickers: at most five", parseTickers("A B C D E F G").symbols.length, 5);
const HOSTS = ["calendar.google.com", "outlook.office365.com"];
eq("link: empty", checkCalendarLink("  ", HOSTS), { error: "empty" });
eq("link: http is refused", checkCalendarLink("http://calendar.google.com/x", HOSTS), { error: "https" });
eq("link: not a link", checkCalendarLink("hello", HOSTS), { error: "https" });
eq("link: a host that is not allowed", checkCalendarLink("https://example.com/x.ics", HOSTS), { error: "host" });
eq("link: allowed host", checkCalendarLink("https://calendar.google.com/calendar/ical/x/basic.ics", HOSTS).host, "calendar.google.com");
eq("an error answer never holds the link", JSON.stringify(checkCalendarLink("https://example.com/secret-part.ics", HOSTS)).includes("secret-part"), false);
eq("no em dash in the first-run data", JSON.stringify(FIRST_RUN_TILES).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
