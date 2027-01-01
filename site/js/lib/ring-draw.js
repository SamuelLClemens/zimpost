// The ring, the drawing: numbers in, SVG text out. No word a person typed comes in here, so nothing typed can become
// markup. Colours that follow the theme are classes in css/ring.css. The day sums are in lib/ring-calc.js.
import { DAY, pointAt, between, isOver } from "./ring-calc.js";

const f = (v) => v.toFixed(2);

// All sizes from the width of the ring (375 is the drawing's own width). Without a sky there is no room for sun and moon.
export function geometry(w, sky, inside) {
  const k = Math.min(1.7, w / 375);
  const disc = 9 * k, lift = 18 * k, thick = 26 * k;
  // As large as it can be with the whole arc inside the box: the sun and the moon stand their full height at every hour.
  const R = sky ? w / 2 - 5 - disc - lift : w / 2 - 16 * k;
  const r = R - thick;
  return { C: w / 2, k, disc, lift, thick, R, r, inner: r - (inside ? 25 : 14) * k };
}

const at = (g, min, d) => { const [x, y] = pointAt(min, d); return `${f(g.C + x)} ${f(g.C + y)}`; };
function sector(g, a, b, d0, d1) {
  const end = Math.min(b, a + DAY - 1); // an arc that ends where it starts draws nothing
  const big = end - a > DAY / 2 ? 1 : 0;
  return `M${at(g, a, d1)}A${f(d1)} ${f(d1)} 0 ${big} 1 ${at(g, end, d1)}L${at(g, end, d0)}A${f(d0)} ${f(d0)} 0 ${big} 0 ${at(g, a, d0)}Z`;
}
const spoke = (g, min, d0, d1, cls, width) => `<path class="${cls}" d="M${at(g, min, d0)}L${at(g, min, d1)}" stroke-width="${f(width)}"/>`;

// The band as a background: stops are { min, rgb } of skyBand, rgb null where there is no colour.
export function bandColours(stops) {
  const list = stops.map(({ min, rgb }) => `${rgb ? `rgb(${rgb.join(" ")})` : "var(--rg-void)"} ${f(min / 4)}deg`);
  return `conic-gradient(from 180deg, ${list.join(", ")}, ${list[0].replace(/ [\d.]+deg$/, " 360deg")})`;
}
export const bandMask = ({ r, R }) => `radial-gradient(circle closest-side, transparent ${f(r - 0.5)}px, #000 ${f(r + 0.5)}px, #000 ${f(R - 0.5)}px, transparent ${f(R + 0.5)}px)`;

// ---- Sun and moon ----------------------------------------------------------------
// marks as skyMarks gives them, to the stretches of the day the body is up: [[from, to]].
function upTimes({ rises, sets, allUp }) {
  if (allUp) return [[0, DAY]];
  const all = [...rises.map((m) => [m, 1]), ...sets.map((m) => [m, 0])].sort((p, q) => p[0] - q[0]);
  const out = [];
  let from = all.length && !all[0][1] ? 0 : null;
  for (const [m, up] of all) { if (up) from = m; else if (from !== null) { out.push([from, m]); from = null; } }
  if (from !== null) out.push([from, DAY]);
  return out;
}
// The furthest a body may stand from the middle at a minute, never past the sides: only a very high one on a wide ring.
const limit = (g, m) => { const x = Math.abs(pointAt(m, 1)[0]); return x > 0.001 ? (g.C - g.disc - 1) / x : Infinity; };
const high = (g, alt, m) => Math.min(limit(g, m), g.R + g.lift * (Math.max(0, alt) / 70) ** 0.6);

function path(g, body, cls, width) {
  const edge = new Set([...body.rises, ...body.sets]);
  const point = (m) => at(g, m, edge.has(m) ? g.R : high(g, body.alt(m), m));
  const lines = upTimes(body).map(([a, b]) => {
    const p = [point(a)];
    for (let m = Math.ceil((a + 1) / 15) * 15; m < b; m += 15) p.push(point(m));
    p.push(point(b));
    return `<path class="${cls}" d="M${p.join("L")}" stroke-width="${f(width)}"/>`;
  });
  return lines.join("") + [...edge].map((m) => spoke(g, m, g.R - 1, g.R + 8 * g.k, cls, 2 * g.k)).join("");
}
// Where the body stands: on its path while it is up, else at its next rise, else where it set. null: not up today.
function place(g, body, now) {
  if (upTimes(body).some(([a, b]) => now >= a && now < b)) return [now, high(g, body.alt(now), now)];
  const next = body.rises.find((m) => m > now) ?? body.sets.filter((m) => m <= now).pop();
  return next === undefined ? null : [next, g.R];
}

// `face` (lib/ring-skin.js) adds the picture of each beside the flat drawing: css/ring.css shows one of the two.
export function moonFace(q, { lit, waxing }, face) {
  const side = waxing ? 1 : 0;
  const x = f(q * Math.abs(1 - 2 * lit));
  const d = `M0 ${f(-q)}A${f(q)} ${f(q)} 0 0 ${side} 0 ${f(q)}A${x} ${f(q)} 0 0 ${lit > 0.5 ? side : 1 - side} 0 ${f(-q)}Z`;
  const flat = `<circle class="rg-dark" r="${f(q)}"/><path class="rg-lit" d="${d}"/><circle class="rg-rim" r="${f(q)}"/>`;
  if (!face) return flat;
  const box = `x="${f(-q)}" y="${f(-q)}" width="${f(2 * q)}" height="${f(2 * q)}"`;
  return `<g class="rg-flat">${flat}</g><g class="rg-face"><mask id="${face.id}" maskUnits="userSpaceOnUse" ${box}><path class="rg-mask" d="${d}"/></mask><circle class="rg-shadowside" r="${f(q)}"/><image href="${face.moon}" ${box} mask="url(#${face.id})"/><circle class="rg-rim" r="${f(q)}"/></g>`;
}
// The sun: its picture, with the glow, is 3.2 across for a radius of 1.
export function sunDisc(x, y, q, face, at = `cx="${f(x)}" cy="${f(y)}" `) {
  const flat = `<circle class="rg-sun" ${at}r="${f(q)}"/>`;
  return face ? `${flat}<image class="rg-face" href="${face.sun}" x="${f(x - 1.6 * q)}" y="${f(y - 1.6 * q)}" width="${f(3.2 * q)}" height="${f(3.2 * q)}"/>` : flat;
}

// The moon never covers the sun: where the two would touch, the moon moves along the circle, away from the sun, until
// the discs and their rims are clear. It keeps its height: there is no room further out. s and m are [minute, radius].
function clearOfSun(g, [sm, sr], [mm, mr]) {
  const need = 2 * g.disc + 2.5;
  const gap = ((((mm - sm) % DAY) + DAY * 1.5) % DAY) - DAY / 2;
  const least = (Math.acos(Math.max(-1, Math.min(1, (sr * sr + mr * mr - need * need) / (2 * sr * mr)))) / (2 * Math.PI)) * DAY;
  return Math.abs(gap) >= least ? mm : sm + (gap < 0 ? -least : least);
}

// Under the band, so a body at the horizon is half hidden: { sun, moon } with rises, sets, allUp and alt(min).
export function sky(g, { sun, moon, now, phase, face }) {
  let out = path(g, moon, "rg-moonline", 2 * g.k) + path(g, sun, "rg-sunline", 1.4 * g.k);
  const s = place(g, sun, now);
  const m = place(g, moon, now);
  // Twice: a body moved toward a side may have to come in, and then needs a little more room along the circle.
  if (s && m) for (let i = 0; i < 2; i++) { m[0] = clearOfSun(g, s, m); m[1] = Math.min(m[1], limit(g, m[0])); }
  if (m) out += `<g transform="translate(${at(g, ...m)})">${moonFace(g.disc, phase, face && { ...face, id: `${face.id}-sky` })}</g>`;
  if (s) { const [x, y] = at(g, ...s).split(" "); out += sunDisc(Number(x), Number(y), g.disc, face); }
  return out;
}

// ---- On the band -----------------------------------------------------------------
// The hours that are over, a little nearer to the page.
export const past = (g, now) => (now > 0 ? `<path class="rg-past" d="${sector(g, 0, now, g.r, g.R)}"/>` : "");
export const horizons = (g, sun) => [...sun.rises, ...sun.sets].map((m) => spoke(g, m, g.r, g.R, "rg-gold", 1.5 * g.k)).join("");

// Where the pieces of a plan stand across the band: [inner radius, outer radius].
export function laneOf(g, plan, big) {
  const { k, thick, R } = g;
  const pad = (plan.of > 1 ? 3 : big ? 1 : 6) * k;
  const full = thick - pad * 2;
  const gap = plan.of > 1 ? Math.min(2 * k, full / (plan.of * 3)) : 0;
  const each = (full - gap * (plan.of - 1)) / plan.of;
  const hi = R - pad - plan.lane * (each + gap);
  return [hi - each, hi, gap];
}

// A thin light line inside a piece, along its outer side where that side faces the top left, else along its inner side.
function shine(g, a, b, lo, hi) {
  const [x, y] = pointAt((a + b) / 2, 1);
  const d = x + y < 0 ? hi - Math.min(1.1 * g.k, (hi - lo) / 3) : lo + Math.min(1.1 * g.k, (hi - lo) / 3);
  const end = Math.min(b, a + DAY / 2);
  return `<path class="rg-lift rg-shine" d="M${at(g, a, d)}A${f(d)} ${f(d)} 0 0 1 ${at(g, end, d)}" stroke-width="${f(g.k)}"/>`;
}

// Every plan of the day, one piece each, whatever their number. The one the words speak of comes last, so it is on top,
// and is never thinner than a line that can be seen.
export function blocks(g, plans, star, picked, now) {
  const piece = (p, i) => { // p.colour is a key of the calendar palette, never a name
    const big = p === star;
    let [lo, hi, gap] = laneOf(g, p, big);
    const least = 6 * g.k;
    if (big && hi - lo < least) { const mid = (lo + hi) / 2; lo = mid - least / 2; hi = mid + least / 2; }
    const q = Math.min(1.5 * g.k, (hi - lo) * 0.45);
    const turn = (q / ((lo + hi) / 2)) * (DAY / (2 * Math.PI));
    const edge = p.of > 1 && !big ? Math.min(0.7, gap / 2) : 0.7;
    const state = big ? "star" : picked ? "dim" : isOver(p, now) ? "gone" : "";
    const to = Math.max(p.a + turn + 0.1, p.b - turn);
    const outline = sector(g, p.a, p.b, lo - edge, hi + edge);
    return `<g class="rg-ev" data-n="${i}" data-s="${state}"${p.colour ? ` data-c="${p.colour}"` : ""}><path class="rg-lift rg-shadow" d="${outline}" transform="translate(${f(0.8 * g.k)} ${f(1.4 * g.k)})"/><path class="rg-edge" d="${outline}"/><path class="rg-bone" d="${sector(g, p.a + turn, to, lo + q, hi - q)}" stroke-width="${f(q * 2)}"/>${shine(g, p.a + turn, to, lo, hi)}</g>`;
  };
  const all = plans.map((p, i) => [p, piece(p, i)]);
  return [...all.filter(([p]) => p !== star), ...all.filter(([p]) => p === star)].map(([, html]) => html).join("");
}

// ---- Inside the band: hours, temperature, chance of rain ------------------------
const HOURS = [0, 6, 12, 18];
const label = (g, min, d, text, cls) => { const [x, y] = at(g, min, d).split(" "); return `<text class="${cls}" x="${x}" y="${y}">${text}</text>`; };

// One line for each hour with a chance of rain or snow, from the band inward: its length is the chance, 100 % reaches
// the picture. chances: 24 times { p, snow } or null. It stands in the middle of its hour, clear of the numbers.
export function chances(g, list, now) {
  const from = g.r - 2 * g.k;
  const full = from - g.inner - 2 * g.k;
  return list.map((x, h) => {
    if (!x || !(x.p > 0)) return "";
    const to = from - (full * Math.min(100, x.p)) / 100;
    return `<g class="rg-ch" data-h="${h}"${h * 60 + 60 <= now ? ' data-past=""' : ""}${x.snow ? ' data-snow=""' : ""}>${spoke(g, h * 60 + 30, from, to, "rg-chance", 4 * g.k)}</g>`;
  }).join("");
}

// temps: 24 numbers or null. `wet` says which hours carry a chance line: the temperature line stops there. `tempText`
// and `hourText` give the short labels, `em` is the page's text size.
export function inside(g, { temps, wet, now, em, large, tempText, hourText }) {
  const { k, r } = g;
  const nr = r - 13 * k - (large ? em * 0.3 : 0);
  const gaps = HOURS.map((h) => h * 60);
  const known = temps.filter((v) => v !== null);
  let out = "";
  if (known.length) {
    const lo = Math.min(...known), hi = Math.max(...known);
    const off = (h) => Math.min(...[0, 6, 12, 18, 24].map((x) => Math.abs(x - h)));
    // The highest and the lowest get their number, at the hour furthest from an hour number.
    const best = (v) => temps.map((x, h) => [x, h]).filter(([x]) => x === v).sort((p, q) => off(q[1]) - off(p[1]))[0][1];
    const marks = (hi === lo ? [best(hi)] : [best(hi), best(lo)]).filter((h) => Math.abs(h * 60 - now) > 45 && (off(h) * nr * Math.PI) / 12 > em * 1.4);
    gaps.push(...marks.map((h) => h * 60));
    const even = (m) => {
      let v = 0, n = 0;
      for (let q = -90; q <= 90; q += 15) {
        const x = between(temps, Math.max(0, Math.min(DAY - 1, m + q)));
        if (x !== null) { const weight = 100 - Math.abs(q); v += x * weight; n += weight; }
      }
      return v / n;
    };
    const clear = (((em * 0.85 + 4) / nr) * DAY) / (2 * Math.PI) * 0.62;
    const near = (m) => gaps.some((x) => Math.min(Math.abs(x - m), DAY - Math.abs(x - m)) < clear);
    let line = "", pen = false;
    for (let m = 0; m <= DAY; m += 5) {
      const h = Math.floor(m / 60);
      const hide = between(temps, Math.min(DAY - 1, m)) === null || near(m) || (near(m - 25) && near(m + 25)) || (wet[h] && Math.abs(m - h * 60 - 30) <= 10);
      if (!hide) line += (pen ? "L" : "M") + at(g, m, r - 21 * k + (14 * k * (even(m) - lo)) / Math.max(4, hi - lo));
      pen = !hide;
    }
    if (line) out += `<path class="rg-temp" d="${line}" stroke-width="${f(1.3 * k)}"/>`;
    out += marks.map((h) => label(g, h * 60, nr, tempText(temps[h]), "rg-num rg-num-t")).join("");
  }
  return out + HOURS.map((h) => label(g, h * 60, nr, hourText(h), "rg-num")).join("");
}

// The hand crosses the band and never the words.
export const hand = (g, now) => spoke(g, now, g.r - 5 * g.k, g.R + 3 * g.k, "rg-halo", 7 * g.k) + spoke(g, now, g.r - 5 * g.k, g.R + 3 * g.k, "rg-hand", 3 * g.k);

// The small dial of a row.
export function dial(a, b) {
  const p = (m) => pointAt(m, 9).map(f).join(" ");
  const end = Math.min(a + DAY - 1, Math.max(b, a + 50));
  return `<svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><circle class="rg-dial" r="9"/><path class="rg-arc" d="M${p(a)}A9 9 0 ${end - a > DAY / 2 ? 1 : 0} 1 ${p(end)}"/></svg>`;
}

// TEMP-1: the sky as a filled shape with room inside for the temperature (css/ring.css draws the colours). The drops are
// in every shape and show for rain that falls now or is still to come.
const PUFF = "M24 62C11 62 3 54 3 44c0-10 8-17 17-17C22 15 33 6 47 6c13 0 23 7 27 18 13-1 23 8 23 19 0 11-9 19-21 19z";
const drops = [28, 50, 72].map((x) => `<path class="wxs-drop" d="M${x} 66c3 4 5 7 5 9a5 5 0 0 1-10 0c0-2 2-5 5-9z"/>`).join("");
const cloud = (under = "") => `<path class="wxs-cloud" d="${PUFF}"/>${under}`;
const SHAPES = {
  sun: '<path class="wxs-ray" d="M50 1v5M50 78v5M9 42h5M86 42h5M21 13l4 4M75 67l4 4M21 71l4-4M75 17l4-4"/><circle class="wxs-sun" cx="50" cy="42" r="33"/>',
  moon: '<circle class="wxs-moon" cx="50" cy="42" r="34"/><path class="wxs-lit" d="M64 11a34 34 0 0 1 0 62 39 39 0 0 0 0-62z"/><path class="wxs-lit" d="M10 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM91 62l1.5 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z"/>',
  cloud: cloud(),
  partly: `<circle class="wxs-sun" cx="80" cy="18" r="14"/>${cloud()}`,
  fog: cloud('<path class="wxs-line" d="M14 68h62M26 75h62M18 82h52"/>'),
  rain: cloud(),
  snow: cloud('<path class="wxs-line" d="M26 66v12M21 69l10 6M31 69l-10 6M50 72v12M45 75l10 6M55 75l-10 6M74 66v12M69 69l10 6M79 69l-10 6"/>'),
  storm: cloud('<path class="wxs-bolt" d="M52 58l-14 16h9l-5 12 20-18h-10l7-10z"/>'),
};
export const skyShape = (name) => `<svg class="wxs" data-sky="${SHAPES[name] ? name : "cloud"}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${SHAPES[name] || SHAPES.cloud}${name === "snow" || name === "storm" || name === "fog" ? "" : drops}</svg>`;
