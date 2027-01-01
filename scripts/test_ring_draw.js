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
const none = draw.inside(g, { temps: [], wet: [], now: 600, em: 16, large: false, tempText: String, hourText: String });
ok((none.match(/<text/g) || []).length === 4 && !/rg-temp|rg-rain/.test(none), "no reading: the four hours and nothing invented");
const holes = draw.inside(g, { temps: Array.from({ length: 24 }, (_, h) => (h < 8 ? null : h)), wet: [], now: 600, em: 16, large: false, tempText: String, hourText: String });
ok(!/NaN|null/.test(holes), "hours without a reading leave a gap");
// The moon never covers the sun, whatever their places and heights, also either side of midnight.
for (const w of [288, 375, 640]) {
  const g2 = draw.geometry(w, true, true);
  for (let now = 0; now < 1440; now += 45) for (const offset of [-60, -8, 0, 8, 60]) for (const [ha, hb] of [[70, 70], [0, 0], [70, 30], [20, 25]]) {
    const body = (alt) => ({ rises: [], sets: [], allUp: true, alt: () => alt });
    const moon = { rises: [(now + offset + 1440) % 1440], sets: [], allUp: false, alt: () => hb };
    for (const m of [body(hb), moon]) {
      const out = draw.sky(g2, { sun: body(ha), moon: m, now, phase: { lit: 0.5, waxing: true } });
      const sun = out.match(/class="rg-sun" cx="([\d.]+)" cy="([\d.]+)"/);
      const face = out.match(/translate\(([\d.-]+) ([\d.-]+)\)/);
      // Above the ring a body may rise; past a side of the box it never stands.
      for (const x of [sun?.[1], face?.[1]]) if (x !== undefined) ok(x - g2.disc >= 0 && +x + g2.disc <= w, `${w}: sun and moon inside the sides at ${now}, offset ${offset} (${x})`);
      if (!sun || !face) continue;
      const apart = Math.hypot(sun[1] - face[1], sun[2] - face[2]);
      ok(apart >= 2 * g2.disc + 2, `${w}: moon clear of the sun at ${now}, offset ${offset}, heights ${ha}/${hb} (${apart.toFixed(1)})`);
    }
  }
}
// OWNER-FIX-1230: the circle is back to its size from before TEMP-1, and the arc has its full height: at every hour the
// sun at 70 degrees stands the whole lift above the ring, never pressed in by the side of the box.
for (const w of [256, 288, 343, 375, 640]) {
  const g3 = draw.geometry(w, true, true);
  const k = Math.min(1.7, w / 375);
  ok(Math.abs(g3.R - (w / 2 - 5 - 27 * k)) < 1e-9 && Math.abs(g3.lift - 18 * k) < 1e-9, `${w}: the ring's radius and the arc's height (${g3.R}, ${g3.lift})`);
  for (let now = 0; now < 1440; now += 15) {
    const out = draw.sky(g3, { sun: { rises: [], sets: [], allUp: true, alt: () => 70 }, moon: { rises: [], sets: [], allUp: false, alt: () => 0 }, now, phase: { lit: 0.5, waxing: true } });
    const sun = out.match(/class="rg-sun" cx="([\d.]+)" cy="([\d.]+)"/);
    ok(Math.abs(Math.hypot(sun[1] - g3.C, sun[2] - g3.C) - g3.R - g3.lift) < 0.02, `${w}: the arc keeps its shape at minute ${now}`);
  }
}
ok(Math.abs(draw.geometry(375, false, false).R - (375 / 2 - 16)) < 1e-9, "without a sky: the size from before");

// The chance lines: the length is the figure, none at 0 or unknown, snow told apart.
const list = Array(24).fill(null);
list[10] = { p: 100, snow: false }; list[14] = { p: 70, snow: false }; list[15] = { p: 0, snow: false }; list[16] = { p: 30, snow: true };
const lines = draw.chances(g, list, 660);
const long = [...lines.matchAll(/d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => Math.hypot(m[3] - m[1], m[4] - m[2]));
ok(long.length === 3 && Math.abs(long[1] / long[0] - 0.7) < 0.01 && Math.abs(long[2] / long[0] - 0.3) < 0.01, `lengths follow the chance (${long})`);
ok(long[0] <= g.r - g.inner && long[0] >= g.r - g.inner - 5 * g.k, "100 % fills the room inside the band");
ok((lines.match(/data-snow/g) || []).length === 1 && (lines.match(/data-past/g) || []).length === 1, "snow and past hours are marked");

const inked = draw.blocks(g, plansOnRing([{ start: 600, end: 660, title: "Secret", colour: "teal" }]), null, false, 0);
ok(inked.includes('data-c="teal"') && !inked.includes("Secret"), "a piece carries its calendar colour and no name");
// RING-2, the look "Porcelain": the ring keeps its size, the pictures of the sun and the moon stand beside the flat
// drawing with ids of their own, and each plan has the shadow and the light line the skin shows.
ok(draw.geometry(375, true, true).R === 155.5, "the ring's radius is unchanged");
{
  const g3 = draw.geometry(375, true, true);
  const up = { rises: [], sets: [], allUp: true, alt: () => 30 };
  const phase = { lit: 0.3, waxing: true };
  const flat = draw.sky(g3, { sun: up, moon: up, now: 600, phase });
  const both = draw.sky(g3, { sun: up, moon: up, now: 600, phase, face: { sun: "s.webp", moon: "m.webp", id: "rg-a" } });
  ok(!/<image|<mask/.test(flat), "no pictures asked for: the flat drawing alone");
  ok((both.match(/class="rg-sun"/g) || []).length === 1 && both.includes('href="s.webp"') && both.includes('href="m.webp"'), "the flat sun and both pictures");
  ok(both.includes('class="rg-flat"') && both.includes('class="rg-face"') && both.includes('id="rg-a-sky"') && both.includes("url(#rg-a-sky)"), "the flat moon and the pictured moon, masked by its phase");
  ok(draw.moonFace(8.5, phase, { moon: "m.webp", id: "rg-b" }).includes('id="rg-b"') && !/NaN|undefined/.test(both), "the corner moon has an id of its own");
  const pieces = draw.blocks(g3, plansOnRing(day(3, (i) => 200 + i * 400, (i) => 260 + i * 400)), null, false, 620);
  ok((pieces.match(/rg-shadow/g) || []).length === 3 && (pieces.match(/rg-shine/g) || []).length === 3 && !/filter|NaN/.test(pieces), "a shadow and a light line for each plan, no filter");
}
if (bad) { print(`${bad} FAILED`); throw new Error("test_ring_draw failed"); }
print("ring draw ok");
