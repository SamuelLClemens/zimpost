// Tap a unit to switch it, ported from Mekonging: every unit printed in a weather card is its own
// switch (°C and °F, km/h and mph, hPa and inHg, mm or m and inches or feet). The card's text is
// built as template strings, so the finished text is scanned instead: a number followed by a known
// unit gets that unit wrapped in a small button. A MutationObserver re-runs the scan on every repaint.
//
// Temperature takes no space ("31°C"); every other unit needs exactly one ("12 km/h"), which is
// what the formatters print. That rule keeps "21m" and "PM2.5" out of it. Text inside the ring
// (SVG) and inside other controls (buttons, links, summaries) is left alone, so no switch sits
// inside another control.
const UNIT_RE = /(\d)(°[CF])|(\d)[ \xa0](km\/h|mph|inHg|hPa|mm|cm|km|mi|ft|in|m)(?![A-Za-z0-9/²³])/g;
const FAMILY = {
  "°C": "temp", "°F": "temp", "km/h": "wind", mph: "wind", hPa: "pres", inHg: "pres",
  mm: "len", cm: "len", in: "len", m: "len", ft: "len", km: "len", mi: "len",
};
const SKIP = "svg, button, a, summary, label, .u-tap, .f-tap, input, select, textarea, option, script, style, [data-no-units]";

function target(fam, now) {
  if (fam === "temp") return now.temp === "f" ? "°C" : "°F";
  if (fam === "wind") return now.wind === "mph" ? "km/h" : "mph";
  if (fam === "pres") return now.pres === "inHg" ? "hPa" : "inHg";
  return now.len === "imp" ? "metric" : "imperial";
}

function split(n, now) {
  const p = n.parentElement;
  if (!p || !/\d/.test(n.nodeValue || "") || p.closest(SKIP)) return;
  const s = n.nodeValue;
  const tile = p.closest("[data-tiles] .wcard-sum"); // on a Today tile only temperatures are switches
  const frag = document.createDocumentFragment();
  let last = 0;
  UNIT_RE.lastIndex = 0;
  for (let m = UNIT_RE.exec(s); m; m = UNIT_RE.exec(s)) {
    const unit = m[2] || m[4];
    const fam = FAMILY[unit];
    if (tile && fam !== "temp") continue;
    const at = m.index + m[0].length - unit.length;
    const to = target(fam, now);
    const span = document.createElement("span");
    span.className = "u-tap";
    span.setAttribute("role", "button");
    span.tabIndex = 0;
    span.dataset.u = fam;
    span.title = `Switch to ${to}`;
    span.setAttribute("aria-label", `${unit}, switch to ${to}`);
    span.textContent = unit;
    frag.append(s.slice(last, at), span);
    last = at + unit.length;
  }
  if (!last) return;
  frag.append(s.slice(last));
  n.replaceWith(frag);
}

function wrap(node, now) {
  if (node.nodeType === 3) {
    split(node, now);
    return;
  }
  if (node.nodeType !== 1) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const texts = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
  texts.forEach((n) => split(n, now));
}

// Wires root until signal aborts. getUnits() returns the current { temp, wind, pres, len };
// onToggle(family, span) switches one. Returns wrapNow(), which scans at once (for focus restore).
export function tapUnits(root, getUnits, onToggle, signal) {
  const wrapNow = () => wrap(root, getUnits());
  wrapNow();
  const obs = new MutationObserver((muts) => {
    const now = getUnits();
    muts.forEach((m) => {
      if (m.type === "characterData") split(m.target, now);
      else m.addedNodes.forEach((n) => wrap(n, now));
    });
  });
  obs.observe(root, { childList: true, characterData: true, subtree: true });
  signal.addEventListener("abort", () => obs.disconnect());
  const act = (e) => {
    const t = e.target && e.target.closest ? e.target.closest(".u-tap") : null;
    if (!t || !root.contains(t)) return;
    e.preventDefault();
    e.stopPropagation();
    onToggle(t.dataset.u, t);
  };
  root.addEventListener("click", act, { capture: true, signal });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") act(e);
  }, { capture: true, signal });
  return wrapNow;
}
