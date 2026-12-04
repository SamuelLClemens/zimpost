// Runs with: jsc -m scripts/test_calm.js. Pure parts of the Calm card: breathing phases, routines, clock text,
// and the safety rules for the content (no medical claims, no products, every stretch has steps and a time).
import { phaseAt, routine, routineSeconds, clockText } from "../site/js/lib/calm-run.js";
import { STRETCHES, BREATHS, NOTICE } from "../site/js/lib/calm-data.js";

let failed = 0;
function eq(label, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`); }
eq("relax starts in", phaseAt("relax", 0), { name: "in", left: 4, total: 4, cycle: 0 });
eq("relax second 3 is the last in-second", phaseAt("relax", 3).left, 1);
eq("relax second 4 starts out", phaseAt("relax", 4), { name: "out", left: 6, total: 6, cycle: 0 });
eq("relax wraps after 10 s", phaseAt("relax", 10), { name: "in", left: 4, total: 4, cycle: 1 });
eq("box has four phases", [0, 4, 8, 12].map((t) => phaseAt("box", t).name), ["in", "hold", "out", "hold"]);
eq("4-7-8 hold is 7", phaseAt("s478", 4).total, 7);
eq("unknown pattern is null", phaseAt("nope", 3), null);
eq("negative time is clamped", phaseAt("even", -5).name, "in");
eq("routine order", routine("desk").map((s) => s.name)[0], "Neck tilt");
eq("unknown routine is empty", routine("zzz"), []);
eq("routine seconds add up", routineSeconds("desk"), 125);
eq("clock text", [clockText(0), clockText(65), clockText(600), clockText(-3)], ["0:00", "1:05", "10:00", "0:00"]);
let all = "";
for (const r of Object.values(STRETCHES)) for (const s of r.items) {
  if (!(s.secs >= 15 && s.secs <= 60) || !s.steps.length || !s.name) { failed++; print("FAIL stretch shape", s.name); }
  all += ` ${s.name} ${s.steps.join(" ")}`;
}
for (const b of Object.values(BREATHS)) all += ` ${b.label} ${b.note}`;
all += ` ${NOTICE}`;
const banned = /\b(cure|cures|treat|treats|treatment|diagnos\w*|heal|heals|medicine|supplement|pills?|detox|guarantee\w*|painkiller)\b/i;
eq("no medical claims or products in the content", banned.test(all), false);
eq("the notice says stop if it hurts", /stop if anything hurts/i.test(NOTICE), true);
eq("no em dash anywhere", all.includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
