// ZP-DESIGN1: one expression that measures the rendered look (fonts, spacing, radii, colours,
// contrast, tap targets, density). Read by capture_before.py and capture.py.
// ZP-DESIGN2 additions: label lines, cut text, filled orange buttons, UI contrast, text overlap, the fold.
function design2(vis, textEls, parse, ratio, bgOf) {
  const LABELS = '.row-title, .card-title, .tile-label, .headline, .kicker, .seg, .chip, .btn, .btn-text, .tab span, .rail-link span, .group-h';
  const textNodes = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const out = []; let n; while ((n = w.nextNode())) if (n.textContent.trim()) out.push(n); return out; };
  const lines = (e) => { const tops = new Set(); textNodes(e).forEach((n) => { const r = document.createRange(); r.selectNodeContents(n);
    [...r.getClientRects()].forEach((q) => { if (q.width > 1 && q.height > 1) tops.add(Math.round(q.top / 4)); }); }); return tops.size; };
  const labels = [...document.querySelectorAll(LABELS)].filter(vis);
  const name = (e) => (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ':' + e.textContent.trim().slice(0, 32);
  const short = labels.filter((e) => !e.matches('.headline, .btn, .btn-text, .kicker'));
  const wrapped = short.map((e) => [e, lines(e)]).filter(([, n]) => n >= 2).map(([e, n]) => name(e) + ':' + n);
  const over2 = labels.map((e) => [e, lines(e)]).filter(([, n]) => n > 2).map(([e, n]) => name(e) + ':' + n + ' lines');
  const clipped = labels.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)
    .filter((e) => getComputedStyle(e).overflow !== 'visible');
  const unreachable = clipped.filter((e) => !e.closest('[title], a[href]')).map(name);
  const accent = parse(getComputedStyle(document.body).getPropertyValue('--accent-fill').trim().replace(/^#(..)(..)(..)$/, (m, r, g, b) => `rgb(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)})`));
  const same = (c) => c && accent && c.a > 0.5 && c.r === accent.r && c.g === accent.g && c.b === accent.b;
  const orange = [...document.querySelectorAll('a, button, label, summary')].filter(vis)
    .filter((e) => e.textContent.trim() && same(parse(getComputedStyle(e).backgroundColor))).map(name);
  // UI parts that carry meaning (3:1 against what is behind them). Card borders and row lines are decoration.
  const UI = [['.tick', '::before', 'borderTopColor'], ['.ev-bar', '', 'backgroundColor'], ['.day-dots i', '', 'backgroundColor'],
    ['.chip-ic', '', 'backgroundColor'], ['.chip-ic .ic', '', 'stroke'], ['.add input', '', 'borderTopColor'], ['.search', '', 'borderTopColor'],
    ['.tab[aria-current] .ic', '', 'stroke'], ['.rail-link[aria-current] .ic', '', 'stroke'], ['.spark', '', 'stroke'], ['.chart-line', '', 'stroke'],
    ['.steps .is-on', '', 'backgroundColor'], ['.pick.is-on', '', 'borderTopColor'], ['.now-line', '::after', 'backgroundColor'],
    ['.btn-quiet', '', 'borderTopColor'], ['.dot', '', 'backgroundColor'], ['.sw-del', '', 'backgroundColor']];
  const ui = [];
  UI.forEach(([sel, pseudo, prop]) => document.querySelectorAll(sel).forEach((e) => { if (!vis(e)) return;
    const own = parse(getComputedStyle(e, pseudo || null)[prop]); if (!own || own.a < 0.5) return;
    const host = prop === 'stroke' ? bgOf(e) : bgOf(pseudo ? e : (e.parentElement || e));
    ui.push([sel + pseudo, +ratio(own, host).toFixed(2)]); }));
  const uiMin = ui.length ? Math.min(...ui.map((x) => x[1])) : null;
  const uiFails = ui.filter((x) => x[1] < 3).map((x) => x.join(':'));
  // Text boxes that overlap (right to left proof): line boxes of different, unrelated elements.
  const boxes = [];
  const fixed = (e) => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return true; return false; };
  textEls.filter((e) => !fixed(e) && !e.closest('.sr')).forEach((e) => textNodes(e).filter((n) => n.parentElement === e).forEach((n) => { const r = document.createRange(); r.selectNodeContents(n);
    [...r.getClientRects()].forEach((q) => { if (q.width > 1 && q.height > 1) boxes.push([e, q]); }); }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, p] = boxes[i], [b, q] = boxes[j]; if (a === b || a.contains(b) || b.contains(a)) continue;
    const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (w > 2 && h > 2) overlaps.push(name(a) + ' / ' + name(b));
  }
  const bar = document.querySelector('.tabbar'); const barTop = bar && vis(bar) ? bar.getBoundingClientRect().top : innerHeight;
  const fold = [...document.querySelectorAll('.hello, .card')].filter(vis).map((c) => { const r = c.getBoundingClientRect();
    const t = c.querySelector('.card-title, .display'); return {part: t ? t.textContent.trim() : c.className, top: Math.round(r.top), bottom: Math.round(r.bottom),
      seen: r.top >= barTop ? 'no' : r.bottom <= barTop ? 'whole' : Math.round(100 * (barTop - r.top) / r.height) + '%'}; }).filter((x) => x.seen !== 'no');
  return { labelsChecked: labels.length, labelsOver2Lines: over2.length, shortLabelsWrapped: wrapped.length, wrappedList: wrapped.slice(0, 12), labelsOver2List: over2.slice(0, 12),
    labelsClipped: clipped.length, labelsClippedUnreachable: unreachable.length, unreachableList: unreachable.slice(0, 8),
    orangeButtons: orange.length, orangeList: orange, uiChecked: ui.length, uiContrastMin: uiMin, uiFails: uiFails.slice(0, 10),
    textOverlaps: overlaps.length, overlapList: overlaps.slice(0, 8), foldBottom: Math.round(barTop), fold };
}
(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  const all = [...document.querySelectorAll('body *')].filter(vis);
  const textEls = all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const tally = (arr) => { const m = {}; arr.forEach((v) => { m[v] = (m[v] || 0) + 1; }); return m; };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return {r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1}; };
  const lum = ({r, g, b}) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) return c; } return parse(getComputedStyle(document.body).backgroundColor) || {r: 255, g: 255, b: 255}; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const fs = tally(textEls.map((e) => getComputedStyle(e).fontSize));
  const fw = tally(textEls.map((e) => getComputedStyle(e).fontWeight));
  const lh = tally(textEls.map((e) => { const cs = getComputedStyle(e); return cs.lineHeight === 'normal' ? 'normal' : (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2); }));
  const sp = [];
  all.forEach((e) => { const cs = getComputedStyle(e); ['paddingTop', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap'].forEach((k) => { const v = parseFloat(cs[k]); if (v > 0) sp.push(Math.round(v)); }); });
  const radii = tally(all.map((e) => getComputedStyle(e).borderTopLeftRadius).filter((v) => v !== '0px'));
  const shadows = all.filter((e) => getComputedStyle(e).boxShadow !== 'none').length;
  const colours = new Set();
  all.forEach((e) => { const cs = getComputedStyle(e); [cs.color, cs.backgroundColor, cs.borderTopColor].forEach((c) => { const p = parse(c); if (p && p.a > 0) colours.add(`${p.r},${p.g},${p.b}`); }); });
  const contrasts = textEls.map((e) => { const c = parse(getComputedStyle(e).color); return c ? +ratio(c, bgOf(e)).toFixed(2) : 99; });
  const fails = textEls.filter((e, i) => { const big = parseFloat(getComputedStyle(e).fontSize) >= 24 || (parseFloat(getComputedStyle(e).fontSize) >= 18.66 && +getComputedStyle(e).fontWeight >= 700); return contrasts[i] < (big ? 3 : 4.5); })
    .map((e) => (e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 30) + ':' + contrasts[textEls.indexOf(e)]);
  const targets = [...document.querySelectorAll('a[href], button, input, select, textarea, summary, [role=button], [role=tab]')].filter(vis);
  const small = targets.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; })
    .map((e) => { const r = e.getBoundingClientRect(); return (e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24); });
  const vh = innerHeight;
  const inFold = textEls.filter((e) => e.getBoundingClientRect().top < vh);
  const words = inFold.reduce((n, e) => n + [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent.trim().split(/\s+/).filter(Boolean).length).reduce((a, b) => a + b, 0), 0);
  const cards = [...document.querySelectorAll('.card, [class*=card]')].filter(vis);
  return {
    url: location.hash || location.pathname, docHeight: document.documentElement.scrollHeight, viewport: [innerWidth, innerHeight],
    fontSizes: fs, distinctFontSizes: Object.keys(fs).length, fontWeights: fw, lineHeights: lh,
    spacingValues: [...new Set(sp)].sort((a, b) => a - b), distinctSpacing: new Set(sp).size,
    radii, shadowElements: shadows, distinctColours: colours.size,
    contrastMin: Math.min(...contrasts), contrastFails: fails.slice(0, 12), contrastFailCount: fails.length, textElements: textEls.length,
    targets: targets.length, smallTargets: small.length, smallTargetList: small.slice(0, 15),
    wordsAboveFold: words, textElementsAboveFold: inFold.length, cardsVisible: cards.filter((c) => c.getBoundingClientRect().top < vh).length,
    scrollWidthOk: document.documentElement.scrollWidth <= innerWidth,
    ...design2(vis, textEls, parse, ratio, bgOf),
  };
})()
