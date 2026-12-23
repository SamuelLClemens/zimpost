// The day's weather as a picture and a sentence (ZP-MP-1b). Pure string functions over one model (daywx-calc.js):
// temperature is the curve, rain the bars under it (snow is drawn as outlines), night is shaded and sunrise and
// sunset are written above. No style attribute and no chart library. An unknown hour is a dashed gap, never zero.
// `f` = { temp(c), clock(min) }: the person's units and clock.
import { t } from "./i18n.js";
import { LAST } from "./dayline-calc.js";
import { esc } from "./dom.js";
import { wet, aheadTemps, outlook, atMinute, HEAVY_MM } from "./daywx-calc.js";

export const H = 60;            // the picture's height in CSS pixels
export const CURVE = [29, 40];  // y of the highest and lowest temperature: the high label sits above, the low one below
export const BASE = 58;         // where the rain bars stand
export const BAR = 16;          // height of the tallest bar
const SPAN_C = 8;        // the scale never spans less: a flat day stays flat
const GRID = 1000;              // the curve's own width; it is stretched to the picture

export const share = (m, min) => Math.max(0, Math.min(1, (min - m.lo) / (LAST - m.lo)));
export const xPct = (m, min) => `${(share(m, min) * 100).toFixed(3)}%`;

export function scale(m) {
  const all = m.temps.filter((p) => p.c !== null).map((p) => p.c);
  if (!all.length) return null;
  const mid = (Math.max(...all) + Math.min(...all)) / 2;
  const span = Math.max(SPAN_C, Math.max(...all) - Math.min(...all));
  return { min: mid - span / 2, span };
}

function curve(m, sc, cls, points) {
  let d = "";
  let pen = false;
  for (const p of points) {
    if (p.c === null || p.min > LAST) { pen = false; continue; }
    const x = (share(m, p.min) * GRID).toFixed(2);
    const y = (CURVE[1] - ((p.c - sc.min) / sc.span) * (CURVE[1] - CURVE[0])).toFixed(2);
    d += `${pen ? "L" : "M"}${x} ${y}`;
    pen = true;
  }
  return d ? `<path class="${cls}" d="${d}"/>` : "";
}

// The times above the picture. A time outside the line sits at its edge with its real time; two times that would
// run into each other are set side by side.
function sunTexts(m, f) {
  const list = [["wx-rise", "↑", m.sun.rise], ["wx-set", "↓", m.sun.set]].filter(([, , e]) => e)
    .sort((a, b) => a[2].min - b[2].min)
    .map(([cls, arrow, e]) => {
      const at = share(m, e.min);
      return { cls, at, x: xPct(m, e.min), words: `${arrow} ${f.clock(e.min % 1440)}`, anchor: at < 0.1 ? "start" : at > 0.9 ? "end" : "middle", dx: 0 };
    });
  const [a, b] = list;
  if (b && b.at - a.at < 0.17) {
    if (a.at < 0.2) { a.anchor = b.anchor = "start"; b.x = a.x; b.dx = (a.words.length + 2) * 6; }
    else if (b.at > 0.8) { a.anchor = b.anchor = "end"; a.x = b.x; a.dx = -(b.words.length + 2) * 6; }
    else { a.anchor = "end"; b.anchor = "start"; }
  }
  return list.map((p) => `<text class="wx-sun ${p.cls}" x="${p.x}"${p.dx ? ` dx="${p.dx}"` : ""} y="11" text-anchor="${p.anchor}">${esc(p.words)}</text>`);
}

export function picture(m, f) {
  const out = [];
  const rect = (cls, from, to, y, h, extra = "") => `<rect class="${cls}" x="${xPct(m, from)}" width="${((share(m, to) - share(m, from)) * 100).toFixed(3)}%" y="${y}" height="${h}"${extra}/>`;
  const { rise, set, night } = m.sun;
  for (const [from, to] of night) out.push(rect("wx-night", from, to, 16, BASE - 16));
  // rain and snow
  for (const s of m.slots) {
    const past = s.to <= m.now ? " wx-past" : "";
    if (s.mm === null) out.push(`<line class="wx-unknown${past}" x1="${xPct(m, s.from)}" x2="${xPct(m, s.to)}" y1="${BASE - 4}" y2="${BASE - 4}"/>`);
    else if (wet(s)) {
      const h = Math.max(3, Math.min(1, s.mm / HEAVY_MM) * BAR); // one scale for every day
      out.push(rect(`${s.snow ? "wx-snow" : "wx-rain"}${past}`, s.from, s.to, (BASE - h).toFixed(2), h.toFixed(2), ' rx="1"'));
    }
  }
  out.push(`<line class="wx-base" x1="0" x2="100%" y1="${BASE}" y2="${BASE}"/>`);
  // the dot's marker, under the numbers so they stay readable
  out.push(`<line class="wx-mark" x1="0" x2="0" y1="16" y2="${BASE}"/>`);
  for (const e of [rise, set]) if (e) out.push(`<line class="wx-sunline" x1="${xPct(m, e.min)}" x2="${xPct(m, e.min)}" y1="14" y2="${BASE}"/>`);
  // temperature
  const sc = scale(m);
  if (sc) {
    const from = Math.floor(m.now / 60) * 60;
    out.push(`<svg class="wx-curve" width="100%" height="${H}" viewBox="0 0 ${GRID} ${H}" preserveAspectRatio="none">${curve(m, sc, "wx-temp wx-past", m.temps.filter((p) => p.min <= from))}${curve(m, sc, "wx-temp", m.temps.filter((p) => p.min >= from))}</svg>`);
    // the two numbers the sentence names: the highest and lowest point from now on
    const ahead = aheadTemps(m).filter((p) => p.c !== null);
    if (ahead.length) {
      const hi = ahead.reduce((a, b) => (b.c > a.c ? b : a));
      const lo = ahead.reduce((a, b) => (b.c < a.c ? b : a));
      for (const [cls, p] of f.temp(hi.c) === f.temp(lo.c) ? [["wx-hi", hi]] : [["wx-hi", hi], ["wx-lo", lo]]) {
        const at = share(m, p.min);
        const anchor = at < 0.1 ? "start" : at > 0.9 ? "end" : "middle";
        const y = CURVE[1] - ((p.c - sc.min) / sc.span) * (CURVE[1] - CURVE[0]) + (cls === "wx-hi" ? -5 : 12);
        out.push(`<text class="wx-num ${cls}" x="${xPct(m, p.min)}" y="${y.toFixed(2)}" text-anchor="${anchor}">${esc(f.temp(p.c))}</text>`);
      }
    }
  }
  out.push(...sunTexts(m, f));
  return `<svg class="wx-svg" width="100%" height="${H}" focusable="false" aria-hidden="true">${out.join("")}</svg>`;
}

const end = (min, f) => (min >= 1440 ? t("daywx.midnight") : f.clock(min));
const KIND = { rain: "daywx.rain", snow: "daywx.snow", mix: "daywx.mix" };

function rainWords(m, o, f) {
  if (o.allUnknown) return t("daywx.rainUnknown");
  const more = o.unknown ? ` ${t("daywx.rainSomeUnknown")}` : "";
  if (!o.runs.length) {
    if (o.unknown) return t("daywx.rainSomeUnknown");
    return t(m.dryBefore ? "daywx.dry" : "daywx.dryRest");
  }
  const what = t(o.heavy ? "daywx.heavy" : KIND[o.kind]);
  const from = o.runs[0].from;
  const to = o.runs[o.runs.length - 1].to;
  if (o.runs.length > 1) return t("daywx.onAndOff", { what, from: f.clock(from), to: end(to, f) }) + more;
  if (from <= m.now) return t("daywx.wetUntil", { what, to: end(to, f) }) + more;
  return t("daywx.wetFrom", { what, from: f.clock(from), to: end(to, f) }) + more;
}

function sunWords(m, f) {
  const { rise, set, polar } = m.sun;
  if (polar) return t(polar === "day" ? "daywx.polarDay" : "daywx.polarNight");
  const at = (e) => (e.min >= 1440 ? t("daywx.tomorrow", { time: f.clock(e.min % 1440) }) : f.clock(e.min));
  const riseAhead = rise && rise.min > m.now;
  if (!set) return riseAhead ? t("daywx.sunrise", { rise: at(rise) }) : "";
  if (set.min <= m.now) return [t("daywx.sunWasSet", { time: at(set) }), riseAhead ? t("daywx.sunrise", { rise: at(rise) }) : ""].filter(Boolean).join(" ");
  if (!riseAhead) return t("daywx.sunset", { time: at(set) });
  return t(rise.min < set.min ? "daywx.sunBoth" : "daywx.sunSetRise", { rise: at(rise), set: at(set) });
}

// The same things as the picture, from the same model: heat, rain, sun.
export function sentence(m, f) {
  const o = outlook(m);
  let heat = t("daywx.tempUnknown");
  if (o.low !== null) {
    heat = f.temp(o.low) === f.temp(o.high) ? t("daywx.tempSame", { temp: f.temp(o.low) }) : t("daywx.tempRange", { low: f.temp(o.low), high: f.temp(o.high) });
    if (o.someTempUnknown) heat += ` ${t("daywx.tempSomeUnknown")}`;
  }
  return [heat, rainWords(m, o, f), sunWords(m, f)].filter(Boolean).join(" ");
}

// The weather at the dragged minute, for the words beside the dot and for a screen reader.
export function readout(m, min, f) {
  const { c, slot } = atMinute(m, min);
  const temp = c === null ? t("daywx.atTempUnknown") : f.temp(c);
  const rain = !slot || slot.mm === null ? t("daywx.atRainUnknown") : wet(slot) ? t(slot.snow ? "daywx.atSnow" : "daywx.atRain") : t("daywx.atDry");
  return `${temp}, ${rain}`;
}
