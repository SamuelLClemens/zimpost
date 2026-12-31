// Runs with: jsc -m scripts/test_stocks_range.js (macOS, no Node). The stock page helpers of ZP-UI5 in
// site/js/lib/stocks-data.js: the range switch picks readings from the phone's own list (no network), and the
// direction mark never depends on colour. Prices and dates here are invented.
import "./jsc_shims.js";
import * as sd from "../site/js/lib/stocks-data.js";
import * as note from "../site/js/lib/stocks-note.js";

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}

const days = [];
for (let i = 0; i < 40; i++) days.push([new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), 100 + i]);
eq("ranges are Day, Week, Month, All", sd.RANGES.map((r) => r[1]), ["Day", "Week", "Month", "All"]);
eq("week keeps the last 7 days", sd.rangePoints(days, "week").length, 7);
eq("week ends on the last reading", sd.rangePoints(days, "week").pop(), days[39]);
eq("month keeps the last 30 days", sd.rangePoints(days, "month").length, 30);
eq("all keeps every reading", sd.rangePoints(days, "all").length, 40);
eq("day returns the whole list (the page draws the quote's range instead)", sd.rangePoints(days, "day").length, 40);
eq("an unknown range keeps everything", sd.rangePoints(days, "year").length, 40);
eq("no readings", sd.rangePoints([], "week"), []);
eq("not a list", sd.rangePoints(null, "week"), []);
eq("a damaged row is dropped", sd.rangePoints([["2026-12-01", 5], "x", null, ["2026-12-02", "bad"]], "all"), [["2026-12-01", 5]]);
eq("a gap in the days still counts calendar days", sd.rangePoints([["2026-11-01", 1], ["2026-11-20", 2], ["2026-12-01", 3]], "week"), [["2026-12-01", 3]]);
eq("up mark", sd.dirMark("up"), { arrow: "▲", word: "Up" });
eq("down mark", sd.dirMark("down"), { arrow: "▼", word: "Down" });
eq("flat mark", sd.dirMark("flat"), { arrow: "▬", word: "Unchanged" });
eq("the three arrows differ", new Set(["up", "down", "flat"].map((d) => sd.dirMark(d).arrow)).size, 3);
eq("a change keeps its sign in text, up", sd.fmtChange({ change: 1.32, pct: 0.73 }), { text: "+1.32 (+0.73%)", dir: "up" });
eq("a change keeps its sign in text, down", sd.fmtChange({ change: -0.84, pct: -1.36 }), { text: "-0.84 (-1.36%)", dir: "down" });

// DS-2C: the line under the graph names the range, the date and the source; old readings are called old.
const quote = { low: 10, high: 12, price: 11, t: Date.UTC(2026, 11, 16, 15) / 1000 };
eq("day note", note.chartNote("day", quote, [], 0), "Day range 10.00 to 12.00, 16 Dec 2026. Source: Finnhub.");
eq("day note without figures", note.chartNote("day", { price: 11 }, [], 0), "");
eq("day note takes the fetch date when the quote has none", note.chartNote("day", { low: 10, high: 12, price: 11 }, [], Date.UTC(2026, 11, 15)), "Day range 10.00 to 12.00, 15 Dec 2026. Source: Finnhub.");
eq("line note", note.chartNote("all", quote, days.slice(0, 3), 0), "Closing readings 1 Nov 2026 to 3 Nov 2026, from 100.00 to 102.00. Source: Finnhub, kept on this phone.");
eq("too few readings, no note", note.chartNote("week", quote, days.slice(0, 2), 0), "");
eq("old after a day", [note.isOld(1000, 1000 + note.OLD_MS + 1), note.isOld(1000, 2000), note.isOld(0, note.OLD_MS * 9)], [true, false, false]);

if (failed) throw new Error(`${failed} failed`);
print("all passed");
