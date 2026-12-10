// ZP-DESIGN1: one expression that measures the rendered look (fonts, spacing, radii, colours,
// contrast, tap targets, density). Read by capture_before.py and capture.py.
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
  };
})()
