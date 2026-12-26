// The ring's drawing (site/js/lib/ring-draw.js), no page needed. Run: jsc -m scripts/test_ring_draw.js
// Every plan is one piece, also 31 plans and 12 at the same time; each piece lies inside the band at its own height.
import { plansOnRing } from "../site/js/lib/ring-calc.js";
import * as draw from "../site/js/lib/ring-draw.js";

let bad = 0;
const ok = (cond, what) => { if (!cond) { bad += 1; print("FAIL " + what); } };
const day = (n, start, end) => Array.from({ length: n }, (_, i) => ({ start: start(i), end: end(i), title: `Plan ${i}` }));

for (const [w, name] of [[288, "320"], [375, "375"], [640, "1440"]]) for (const inside of [true, false]) {
  const g = draw.geometry(w, inside, inside);
  ok(g.inner <= g.r && g.r < g.R && g.R + (inside ? g.lift + g.disc : 0) <= w / 2, `${name}: picture, band and sun line lie in each other and in the box`);
  for (const [what, plans] of [
    ["31 in a row", day(31, (i) => i * 45, (i) => i * 45 + 45)],
    ["12 at once", day(12, () => 600, () => 660)],
    ["points without an end", day(9, (i) => 540 + i, () => null)],
    ["past midnight and since yesterday", [{ start: 1380, end: 1560, title: "Night" }, { start: 0, end: 4000, title: "Fair" }]],
    ["none", []],
  ]) {
    const list = plansOnRing(plans);
    for (const star of [null, list[0] || null]) for (const picked of [true, false]) {
      const out = draw.blocks(g, list, star, picked, 620);
      ok((out.match(/class="rg-ev"/g) || []).length === plans.length, `${name}, ${what}: ${plans.length} pieces`);
      ok(!/NaN|undefined|Infinity/.test(out), `${name}, ${what}: only real numbers`);
      ok(!/Plan|Night|Fair/.test(out), `${name}, ${what}: no name in the drawing`);
    }
    for (const p of list) {
      const [lo, hi] = draw.laneOf(g, p, false);
      ok(lo >= g.r && hi <= g.R && hi > lo, `${name}, ${what}: a lane inside the band (${lo} to ${hi})`);
    }
    for (const p of list) for (const o of list) {
      if (p === o || p.a >= o.b || o.a >= p.b) continue;
      const [a, b] = [draw.laneOf(g, p, false), draw.laneOf(g, o, false)];
      ok(a[1] <= b[0] + 0.01 || b[1] <= a[0] + 0.01, `${name}, ${what}: plans at the same time do not cover each other`);
    }
  }
}
const g = draw.geometry(375, true, true);
const none = draw.inside(g, { temps: [], rain: [], now: 600, em: 16, large: false, tempText: String, hourText: String });
ok((none.match(/<text/g) || []).length === 4 && !/rg-temp|rg-rain/.test(none), "no reading: the four hours and nothing invented");
const holes = draw.inside(g, { temps: Array.from({ length: 24 }, (_, h) => (h < 8 ? null : h)), rain: Array(24).fill(null), now: 600, em: 16, large: false, tempText: String, hourText: String });
ok(!/NaN|null/.test(holes), "hours without a reading leave a gap");
if (bad) { print(`${bad} FAILED`); throw new Error("test_ring_draw failed"); }
print("ring draw ok");
