// Tap a time or a date to switch its format everywhere (slice A2). Like the unit taps, the finished
// text is scanned, so no card needs to know: a time ("14:05" or "2:05 PM") is rewritten in the
// chosen clock and a date ("4 Dec" or "Dec 4") in the chosen order, each wrapped in a small button.
// A tap flips the choice for every card at once, in place, and the choice is remembered on this
// device (store key "fmt"). Text inside the ring (SVG), controls, links and inputs is left alone.
import * as store from "./store.js";

const MON = "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?";
const TIME_RE = /(?<![\d:.])(\d{1,2}):(\d{2})(?:\s?([AaPp])(?:\.[Mm]\.?|[Mm]))?(?![\d:])/g;
const DATE_RE = new RegExp("(?<!\\w)(?:(\\d{1,2})[\\xa0 ](" + MON + ")\\.?(?!\\w)|(" + MON + ")\\.?[\\xa0 ](\\d{1,2})(?![\\d\\w]))", "g");
const SKIP = "svg, button, a, summary, label, .u-tap, .f-tap, input, select, textarea, option, script, style, [data-no-units], [data-tiles] .wcard-sum";

function autoClock() {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 ? "12" : "24";
  } catch (err) {
    return "24";
  }
}

function autoOrder() {
  try {
    const p = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).formatToParts(new Date(2026, 11, 4));
    return p.findIndex((x) => x.type === "day") < p.findIndex((x) => x.type === "month") ? "dm" : "md";
  } catch (err) {
    return "dm";
  }
}

export function prefs() {
  const s = store.get("fmt");
  const o = s && typeof s === "object" ? s : {};
  return {
    clock: o.clock === "12" || o.clock === "24" ? o.clock : autoClock(),
    date: o.date === "dm" || o.date === "md" ? o.date : autoOrder(),
  };
}

export function flip(kind) {
  const p = prefs();
  const s = store.get("fmt");
  const next = { ...(s && typeof s === "object" ? s : {}) };
  if (kind === "clock") next.clock = p.clock === "12" ? "24" : "12";
  else next.date = p.date === "dm" ? "md" : "dm";
  store.set("fmt", next);
}

const pad = (n) => String(n).padStart(2, "0");
export function timeText(h, m, clock) {
  if (clock === "24") return pad(h) + ":" + pad(m);
  return (h % 12 || 12) + ":" + pad(m) + " " + (h % 24 < 12 ? "AM" : "PM");
}
const dateText = (day, mon, order) => (order === "dm" ? day + " " + mon : mon + " " + day);

function toHour24(h, ap) {
  if (!ap) return h;
  return (h % 12) + (ap.toLowerCase() === "p" ? 12 : 0);
}

function paintSpan(span, p) {
  const k = span.dataset.f;
  const text = k === "clock" ? timeText(+span.dataset.h, +span.dataset.m, p.clock) : dateText(span.dataset.day, span.dataset.mon, p.date);
  if (span.textContent !== text) span.textContent = text;
  const to = k === "clock" ? (p.clock === "12" ? "24 hour" : "12 hour") : (p.date === "dm" ? "month first" : "day first");
  span.title = "Switch to " + to;
  span.setAttribute("aria-label", text + ", switch to " + to);
}

function mk(kind, data, p) {
  const span = document.createElement("span");
  span.className = "f-tap";
  span.setAttribute("role", "button");
  span.tabIndex = 0;
  span.dataset.f = kind;
  Object.assign(span.dataset, data);
  paintSpan(span, p);
  return span;
}

function split(n, p) {
  const par = n.parentElement;
  const s = n.nodeValue || "";
  if (!par || !/\d/.test(s) || par.closest(SKIP)) return;
  const hits = [];
  TIME_RE.lastIndex = 0;
  for (let m = TIME_RE.exec(s); m; m = TIME_RE.exec(s)) {
    const h = +m[1];
    const ap = m[3];
    if (+m[2] > 59 || (ap ? h < 1 || h > 12 : h > 23)) continue;
    hits.push({ i: m.index, len: m[0].length, data: { h: toHour24(h, ap), m: +m[2] }, kind: "clock" });
  }
  DATE_RE.lastIndex = 0;
  for (let m = DATE_RE.exec(s); m; m = DATE_RE.exec(s)) {
    const day = m[1] || m[4];
    if (+day < 1 || +day > 31) continue;
    hits.push({ i: m.index, len: m[0].length, data: { day, mon: m[2] || m[3] }, kind: "date" });
  }
  if (!hits.length) return;
  hits.sort((a, b) => a.i - b.i);
  const frag = document.createDocumentFragment();
  let last = 0;
  for (const h of hits) {
    if (h.i < last) continue;
    frag.append(s.slice(last, h.i), mk(h.kind, h.data, p));
    last = h.i + h.len;
  }
  frag.append(s.slice(last));
  n.replaceWith(frag);
}

function wrap(node, p) {
  if (node.nodeType === 3) {
    split(node, p);
    return;
  }
  if (node.nodeType !== 1) return;
  const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const all = [];
  for (let t = w.nextNode(); t; t = w.nextNode()) all.push(t);
  all.forEach((t) => split(t, p));
}

// Wires root until signal aborts. Returns repaint(), which rewrites every wrapped time and date.
export function tapFormats(root, signal) {
  const repaint = () => {
    const p = prefs();
    root.querySelectorAll(".f-tap").forEach((sp) => paintSpan(sp, p));
  };
  wrap(root, prefs());
  const obs = new MutationObserver((muts) => {
    const p = prefs();
    muts.forEach((m) => {
      if (m.type === "characterData") split(m.target, p);
      else m.addedNodes.forEach((n) => wrap(n, p));
    });
  });
  obs.observe(root, { childList: true, characterData: true, subtree: true });
  signal.addEventListener("abort", () => obs.disconnect());
  const act = (e) => {
    const t = e.target && e.target.closest ? e.target.closest(".f-tap") : null;
    if (!t || !root.contains(t)) return;
    e.preventDefault();
    e.stopPropagation();
    const i = [...root.querySelectorAll(".f-tap")].indexOf(t);
    flip(t.dataset.f);
    repaint();
    window.dispatchEvent(new CustomEvent("zim:fmt")); // a card that writes times inside controls draws itself again
    queueMicrotask(() => { // after the observer above has wrapped what was drawn again
      const again = root.querySelectorAll(".f-tap")[i];
      if (again) again.focus({ preventScroll: true });
    });
  };
  root.addEventListener("click", act, { capture: true, signal });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") act(e);
  }, { capture: true, signal });
  return repaint;
}
