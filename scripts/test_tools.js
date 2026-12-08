// Run with: jsc -m scripts/test_tools.js. Pure helpers of the Tools card (slice E4).
import { UNITS, convert, tip, randInt, options, clock, fmt } from "../site/js/lib/tools-calc.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };
const near = (a, b, n) => { if (a === null || Math.abs(a - b) > 1e-9) { bad++; print("FAIL " + n + ": " + a); } };
near(convert("length", 1, "mi", "km"), 1.609344, "mile to km");
near(convert("mass", 1, "lb", "g"), 453.59237, "pound to gram");
near(convert("volume", 1, "gal", "l"), 3.785411784, "gallon");
near(convert("temp", 100, "c", "f"), 212, "100 C is 212 F");
near(convert("temp", -40, "f", "c"), -40, "-40 both");
near(convert("temp", 0, "c", "k"), 273.15, "kelvin");
eq(convert("length", NaN, "m", "ft"), null, "NaN refused");
eq(convert("length", Infinity, "m", "ft"), null, "Infinity refused");
eq(convert("length", 1, "m", "xx"), null, "unknown unit refused");
eq(convert("nope", 1, "m", "ft"), null, "unknown kind refused");
eq(convert("length", 1, "__proto__", "m"), null, "proto key refused");
eq(Object.keys(UNITS), ["length", "mass", "volume", "temp"], "kinds");
const t = tip(100, 20, 4);
eq([t.tip, t.total, t.each, t.people], [20, 120, 30, 4], "tip split");
eq(tip(-1, 10, 1), null, "negative bill refused");
eq(tip(10, NaN, 1), null, "NaN percent refused");
eq(tip(10, 10, 0).people, 1, "zero people is one");
eq(tip(10, 10, 500).people, 99, "people capped");
eq(tip(10, 10, 2.9).people, 2, "people floored");
// randInt: in range, and rejection sampling drops values in the biased tail.
let ok = true;
for (let i = 0; i < 500; i++) { const v = randInt(6, (a) => { a[0] = (Math.random() * 4294967296) >>> 0; }); if (!(v >= 0 && v < 6 && Number.isInteger(v))) ok = false; }
eq(ok, true, "randInt in range");
eq(randInt(0), 0, "randInt of 0");
const seq = [4294967295, 7]; let k = 0;
eq(randInt(6, (a) => { a[0] = seq[k++]; }), 1, "tail value rejected, next used");
eq(k, 2, "drew twice");
eq(options("a\n\n  b  \n"), ["a", "b"], "options trimmed");
eq(options(Array(80).fill("x").join("\n")).length, 50, "options capped at 50");
eq(options(null), [], "options of null");
eq(clock(65), "1:05", "clock"); eq(clock(0.2), "0:01", "clock rounds up"); eq(clock(-3), "0:00", "clock floor");
eq(fmt(0.1 + 0.2), "0.3", "fmt trims float noise"); eq(fmt(NaN), "", "fmt NaN"); eq(fmt(null), "", "fmt null");
print(bad ? bad + " FAILED" : "tools: all ok");
