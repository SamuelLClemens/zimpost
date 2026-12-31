// Runs with: jsc -m scripts/test_fresh.js (macOS) or node via check.py. FRESH-1: floors, ages, back-off,
// shared requests and failed responses. No network; symbols and places are made up.
import "./jsc_shims.js";
import { stamp, isFresh, ageText, once, waiting, failed, passed } from "../site/js/lib/fresh.js";
import { setStrings } from "../site/js/lib/i18n.js";
import { mergeItems } from "../site/js/widgets/stocks.js";

let bad = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) bad++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}

const NOW = 1800000000000;
const MIN = 60000;
setStrings({ "age.now": "just now", "age.min": "{n} min ago", "age.hours": "{n} h ago" });

eq("server age wins over a wrong phone or server clock", stamp({ age: 5000, fetchedAt: 1 }, NOW), NOW - 5000);
eq("an old record keeps its fetchedAt", stamp({ fetchedAt: 42 }, NOW), 42);
eq("inside the floor is fresh", isFresh(NOW - 14 * MIN, 15 * MIN, NOW), true);
eq("past the floor is stale", isFresh(NOW - 15 * MIN, 15 * MIN, NOW), false);
eq("a negative age is stale", isFresh(stamp({ age: -5000 }, NOW), 15 * MIN, NOW), false);
eq("no stamp is stale", isFresh(undefined, 15 * MIN, NOW), false);
eq("ages", [ageText(NOW, NOW), ageText(NOW - 5 * MIN, NOW), ageText(NOW - 60 * MIN, NOW)], ["just now", "5 min ago", "1 h ago"]);
eq("after a day the age is a date", /ago|now/.test(ageText(NOW - 1500 * MIN, NOW)), false);

failed("a", "rate_limited", NOW);
eq("a refusal pauses", [waiting("a", NOW + 59000), waiting("a", NOW + 61000)], ["rate_limited", ""]);
failed("a", "rate_limited", NOW);
eq("the pause doubles", waiting("a", NOW + 119000), "rate_limited");
for (let i = 0; i < 20; i++) failed("a", "rate_limited", NOW);
eq("the pause is capped at 15 min", waiting("a", NOW + 15 * MIN + 1), "");
eq("a clock moved back does not pause for ever", waiting("a", NOW - 60 * MIN), "");
passed("a");
eq("success clears the pause", waiting("a", NOW), "");
failed("b", "offline", NOW);
failed("b", "no_key", NOW);
eq("offline and no key never pause", waiting("b", NOW), "");

(async () => {
  let runs = 0;
  let release;
  const slow = () => { runs++; return new Promise((r) => { release = r; }); };
  const one = once("k", slow);
  const two = once("k", slow, true);
  await null;
  release(7);
  eq("one request is shared", [await one, await two, runs], [7, 7, 1]);
  const boom = () => { runs++; throw Object.assign(new Error("x"), { code: "rate_limited" }); };
  const code = (p) => p.then(() => "ok", (e) => e.code);
  runs = 0;
  eq("a failure is passed on", await code(once("f", boom)), "rate_limited");
  eq("an automatic retry waits, with no request", [await code(once("f", boom)), runs], ["rate_limited", 1]);
  eq("a tap asks again", [await code(once("f", boom, true)), runs], ["rate_limited", 2]);

  const old = [{ symbol: "AAA", price: 1, ratings: { n: 1 } }, { symbol: "BBB", price: 2, at: 5 }];
  const got = mergeItems(old, [{ symbol: "AAA", price: 3, age: 1000 }, { symbol: "BBB", error: "fetch_failed" }, { symbol: "CCC", error: "no_data" }], 9, NOW);
  eq("a symbol is updated with its own time, detail kept", got[0], { symbol: "AAA", price: 3, ratings: { n: 1 }, at: NOW - 1000 });
  eq("a failed symbol keeps its reading and time", got[1], { symbol: "BBB", price: 2, at: 5 });
  eq("a failed symbol with no reading says so", got[2], { symbol: "CCC", error: "no_data" });
  eq("an empty reply keeps everything, old records dated by fetchedAt", mergeItems(old, [], 9, NOW).map((i) => i.at), [9, 5]);
  if (bad) throw new Error(`${bad} FAILED`);
  print("fresh: all ok");
})().catch((err) => { print("FAIL", String(err)); throw err; });
