#!/usr/bin/env python3
"""Headless Chrome: Money in look D (ZP-UI5): the stock page, its range switch, the Today Stocks tile, and the News card bar.

Run: python3 -I scripts/browser/test_stocks_page.py   (needs Chrome; CHROME=path; WIDTH=1440 for a wide run; DARK=1; LANG_HE=1; LIST=1; SHOTS=dir)
Default is 375 x 812 with safe-area insets 47 and 34. Stand-ins only: /api/stocks and /api/news are fetch stubs, the prices
and names are invented (SAMPLEA, SAMPLEB, SAMPLEC), no market or news call is made.
Checks: a 48 px price; an arrow and a sign for the direction (never colour alone); the range switch (Day, Week, Month,
All) with no request at all while it is used; "Information only, may be delayed" visible; no red-dominant colour on any
element of the stock view or the tile (computed colours, light and dark); targets of 44 px; text contrast of 4.5:1;
no sideways scroll; the stored watch list and readings open and stay unchanged; the Today tile; the News card bar fits.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news

STUB = """(() => {
  const real = window.fetch.bind(window);
  window.__reqs = window.__reqs || [];
  window.__fail = false;
  const now = () => Math.floor(Date.now() / 1000);
  const item = (symbol, price, change, pct) => ({symbol, price, change, pct, open: price - 1, low: price - 2.5, high: price + 1.5, prev: price - change, lo52: price - 40, hi52: price + 20, avgVol: 12.5, cap: 1500000, t: now(), ratings: null});
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/stocks')) {
      window.__reqs.push([u, init && init.body ? String(init.body) : '']);
      if (window.__fail) return new Response(JSON.stringify({error: 'rate_limited'}), {status: 429});
      const body = JSON.parse(init.body);
      if (body.search) return new Response(JSON.stringify({matches: []}), {status: 200});
      return new Response(JSON.stringify({fetchedAt: Date.now(), items: [item('SAMPLEA', 182.4, 1.32, 0.73), item('SAMPLEB', 61.05, -0.84, -1.36), item('SAMPLEC', 412.9, 0, 0)]}), {status: 200});
    }
    return real(url, init);
  };
})()"""

# An older-shaped stored doc (no names, no indicator): it must open unchanged and stay as it is.
SETUP = """(async () => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('todo'), mk('stocks', {size: 'full'}), mk('news', {size: 'full'})]});
  const pieces = await import('/js/lib/pieces.js');
  const days = {};
  const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
  for (const [sym, base] of [['SAMPLEA', 170], ['SAMPLEB', 66], ['SAMPLEC', 400]]) {
    days[sym] = [...Array(40)].map((_, i) => [day(40 - i), Math.round((base + Math.sin(i / 4) * 6 + i * 0.2) * 100) / 100]);
  }
  const doc = {schema: 1, picks: ['SAMPLEA', 'SAMPLEB', 'SAMPLEC'], days, last: {fetchedAt: Date.now() - 600000, items: [
    {symbol: 'SAMPLEA', price: 182.4, change: 1.32, pct: 0.73, open: 181.08, low: 179.9, high: 183.9, prev: 181.08, lo52: 140, hi52: 190, avgVol: 12.5, cap: 1500000},
    {symbol: 'SAMPLEB', price: 61.05, change: -0.84, pct: -1.36, open: 61.9, low: 60.5, high: 62.4, prev: 61.89, lo52: 50, hi52: 80, avgVol: 3.2, cap: 90000},
    {symbol: 'SAMPLEC', price: 412.9, change: 0, pct: 0, open: 412.9, low: 410, high: 415, prev: 412.9, lo52: 300, hi52: 430, avgVol: 8.1, cap: 800000}]}};
  await pieces.handle('p-c-stocks', 'stocks', 'doc').write(doc);
  localStorage.setItem('zp-test-seed', JSON.stringify({picks: doc.picks, days: doc.days}));
  return true;
})()"""

# The refresh may add today's reading and the normaliser may add empty fields (additive); nothing seeded may change or go.
STORED = """(async () => {
  const d = await (await import('/js/lib/pieces.js')).handle('p-c-stocks', 'stocks', 'doc').read();
  const seed = JSON.parse(localStorage.getItem('zp-test-seed'));
  if (JSON.stringify(d.picks) !== JSON.stringify(seed.picks)) return 'picks changed: ' + JSON.stringify(d.picks);
  for (const s of seed.picks) for (const p of seed.days[s]) if (!d.days[s].some((q) => q[0] === p[0] && q[1] === p[1])) return 'reading lost ' + s + ' ' + p;
  return 'same';
})()"""

# Every colour a stock-view element can paint with, tested for a red hue (the brand rule: red is for danger only).
RED = """(sel) => {
  const bad = [];
  const hue = (c) => { const m = c.match(/[\\d.]+/g).map(Number); if (m.length > 3 && m[3] === 0) return null;
    const [r, g, b] = m; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 60 || (mx - mn) / mx < 0.35) return null;
    let hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hh *= 60; if (hh < 0) hh += 360; return hh; };
  let n = 0;
  for (const root of document.querySelectorAll(sel)) for (const el of [root, ...root.querySelectorAll('*')]) {
    const cs = getComputedStyle(el);
    for (const p of ['color', 'backgroundColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor', 'outlineColor', 'fill', 'stroke', 'textDecorationColor']) {
      const v = cs[p]; if (!v || !v.startsWith('rgb')) continue; n++;
      const hh = hue(v); if (hh !== null && (hh < 12 || hh > 348)) bad.push(el.className + ' ' + p + ' ' + v);
    }
  }
  return {n, bad: bad.slice(0, 5)};
}"""

MEASURE = """(() => {
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const page = document.querySelector('.page:not([hidden])');
  const small = [...page.querySelectorAll('.stk button, .stk select, .stk input, .stk summary')].filter(vis).filter((e) => { const b = e.getBoundingClientRect(); return b.height < 43.5 || b.width < 43.5; }).map((e) => e.className + ' ' + r(e));
  return {sw: document.documentElement.scrollWidth, W: window.innerWidth, small};
})()"""


def contrast(cdp, sel):
    return cdp.value("(%s)(%r)" % (news.CONTRAST, sel))


def main():
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    he = bool(os.environ.get("LANG_HE"))
    tag = f"{width}{'-dark' if dark else ''}{'-he' if he else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-stocks-")
    c = h.Checks("stocks-page-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture set (an older-shaped stored list, 40 days of readings, invented names)")
        h.settle(cdp, 600, 8000)
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?again=1#/more")
        h.wait_for(cdp, "!!document.querySelector('.stk-page')", timeout=20)
        if he:
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")
        h.settle(cdp, 600, 8000)
        c.ok(bool(cdp.value("!!document.querySelector('.stk-page')")), "the stock page shows on More")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.stk-big')).fontSize") == "48px", "the price is 48 px")
        c.ok(cdp.value("document.querySelector('.stk-big').textContent") == "182.40", "the price is the first pick's", str(cdp.value("document.querySelector('.stk-big').textContent")))
        c.ok(cdp.value("document.querySelector('.stk-arrow').textContent.trim().length === 1 && document.querySelector('.stk-arrow').getAttribute('aria-hidden') === 'true'") is True, "an arrow shows the direction (hidden from a screen reader, which gets a word)")
        c.ok(cdp.value("/^\\+/.test(document.querySelector('.stk-chg').textContent) && document.querySelector('.stk-dir .nw-sr').textContent.trim() === 'Up'") is True, "up: a plus sign and the word Up")
        # Pick SAMPLEB: down, a minus sign, a different arrow, and the slate colour (not red).
        cdp.value("document.querySelectorAll('[data-act=sel]')[1].click(); true")
        c.ok(cdp.value("document.querySelector('.stk-big').textContent") == "61.05", "tapping a symbol shows that stock")
        c.ok(cdp.value("/^-/.test(document.querySelector('.stk-chg').textContent) && document.querySelector('.stk-dir .nw-sr').textContent.trim() === 'Down'") is True, "down: a minus sign and the word Down")
        up_arrow = cdp.value("document.querySelector('.stk-arrow').textContent")
        cdp.value("document.querySelectorAll('[data-act=sel]')[0].click(); true")
        c.ok(cdp.value("document.querySelector('.stk-arrow').textContent") != up_arrow, "the arrow differs between up and down (not colour alone)")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.stk-dir')).color") != cdp.value("getComputedStyle(document.querySelector('.stk-big')).color"), "up is drawn in the up colour")
        up_ratio = contrast(cdp, ".stk-dir")
        if os.environ.get("LIST"):
            print(f"  {tag}: the up line {round(up_ratio, 2)}")
        c.ok(up_ratio >= 4.5, "the up line (green) is at least 4.5:1", str(round(up_ratio, 2)))
        # The standing line.
        c.ok(cdp.value("(() => { const e = document.querySelector('.stk-page .stk-info'); const b = e.getBoundingClientRect(); return e.textContent.includes('Information only, may be delayed') && b.height > 0; })()") is True, "'Information only, may be delayed' is visible on the page")
        # The range switch: four buttons, no request while it is used.
        c.ok(cdp.value("[...document.querySelectorAll('.stk-segb')].map(b => b.textContent).join()") == "Day,Week,Month,All", "range switch: Day, Week, Month, All")
        c.ok(cdp.value("document.querySelector('.stk-segb[aria-pressed=true]').textContent") == "Day", "Day is the open range")
        c.ok(cdp.value("!!document.querySelector('.stk-page .stk-range')") is True, "Day draws today's low to high bar")
        reqs, res = cdp.value("window.__reqs.length"), cdp.value("performance.getEntriesByType('resource').length")
        for name, want in (("Week", 7), ("Month", 30), ("All", 40)):
            cdp.value("[...document.querySelectorAll('.stk-segb')].find(b => b.textContent === %r).click(); true" % name)
            pts = cdp.value("(() => { const s = document.querySelector('.stk-page .stk-line'); return s ? s.querySelector('path').getAttribute('d').split('L').length : 0; })()")
            c.ok(abs(pts - want) <= 1, f"{name}: the line holds about {want} readings", str(pts))
            c.ok(cdp.value("document.querySelector('.stk-segb[aria-pressed=true]').textContent") == name, f"{name} shows as open")
        cdp.value("[...document.querySelectorAll('.stk-segb')].find(b => b.textContent === 'Day').click(); true")
        c.ok(cdp.value("window.__reqs.length") == reqs and cdp.value("performance.getEntriesByType('resource').length") == res, "the range switch and the symbol taps made no request at all", str(cdp.value("window.__reqs.slice(%d)" % reqs)))
        c.ok(cdp.value("window.__reqs.every(x => new URL(x[0], location.href).origin === location.origin)") is True, "every request the page made is to its own server (same origin)", str(cdp.value("window.__reqs.map(x => x[0])")))
        c.ok(cdp.value(STORED, wait=True) == "same", "the stored watch list and every stored reading are kept after the use", str(cdp.value(STORED, wait=True)))
        # No red anywhere in the stock view: all three directions, and the problem note.
        for pick in (0, 1, 2):
            cdp.value("document.querySelectorAll('[data-act=sel]')[%d].click(); true" % pick)
            red = cdp.value("(%s)('.stk')" % RED)
            c.ok(not red["bad"], f"no red-dominant colour in the stock view (pick {pick + 1}, {red['n']} colours read)", str(red["bad"]))
        cdp.value("window.__fail = true; document.querySelector('[data-act=refresh]').click(); true")
        h.wait_for(cdp, "!!document.querySelector('.stk-note')", timeout=8)
        c.ok(bool(cdp.value("!!document.querySelector('.stk-note')")), "a failed refresh shows a plain note")
        red = cdp.value("(%s)('.stk')" % RED)
        c.ok(not red["bad"], f"no red in the problem note either ({red['n']} colours read)", str(red["bad"]))
        cdp.value("window.__fail = false; true")
        # Measures.
        m = cdp.value(MEASURE)
        c.ok(m["sw"] <= m["W"], "no sideways scroll on More", f"{m['sw']} of {m['W']}")
        c.ok(not m["small"], "every control in the Stocks card is at least 44 x 44", str(m["small"]))
        for sel, label in ((".stk-dir", "the change line"), (".stk-big", "the price"), (".stk-info", "the standing line"), (".stk-bigname", "the company name")):
            if cdp.value("!!document.querySelector(%r)" % sel):
                ratio = contrast(cdp, sel)
                if os.environ.get("LIST"):
                    print(f"  {tag}: {label} {round(ratio, 2)}")
                c.ok(ratio >= 4.5, f"{label} is at least 4.5:1", str(round(ratio, 2)))
        cdp.value("document.querySelectorAll('[data-act=sel]')[1].click(); true")
        ratio = contrast(cdp, ".stk-dir")
        if os.environ.get("LIST"):
            print(f"  {tag}: the down line {round(ratio, 2)}")
        c.ok(ratio >= 4.5, "the down line (slate) is at least 4.5:1", str(round(ratio, 2)))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"stocks-page-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # Today: the tile.
        cdp.value("location.hash = '#/'; true")
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .tile-money:not([hidden])')", timeout=15)
        t = cdp.value("""(() => { const e = document.querySelector('.page:not([hidden]) .tile-money'); if (!e || e.hidden) return null; const b = e.getBoundingClientRect();
          return {num: e.querySelector('.tile-num').textContent, label: e.querySelector('.tile-label').textContent, fine: e.querySelector('.tile-fine').textContent, title: e.getAttribute('title'), h: Math.round(b.height), w: Math.round(b.width), href: e.getAttribute('href'),
          order: [...document.querySelectorAll('.page:not([hidden]) .stack > *')].map((x) => x.dataset.type || (x.classList.contains('tile-money') ? 'money' : 'tile')).slice(0, 5).join()}; })()""")
        c.ok(t is not None, "the Stocks tile shows on Today")
        if t:
            c.ok(t["num"] == "182.40" and "SAMPLEA" in t["label"] and ("+" in t["label"]) and ("▲" in t["label"]), "the tile holds the price, the symbol, the sign and the arrow", str(t))
            c.ok("Information only, may be delayed" in t["fine"] and "Information only" in t["title"], "the tile carries the standing line", str(t))
            c.ok(t["h"] >= 44 and t["href"] == "#/more", "the tile is a link of at least 44 px", str(t))
            c.ok(t["order"].split(",")[:3] == ["todo", "tile", "money"] or t["order"].split(",")[:2] == ["todo", "money"], "the tile sits right after To-do (and the Next up tile)", t["order"])
        red = cdp.value("(%s)('.tile-money')" % RED)
        c.ok(not red["bad"], f"no red on the tile ({red['n']} colours read)", str(red["bad"]))
        for sel in (".tile-money .tile-label", ".tile-money .tile-fine", ".tile-money .tile-num", ".tile-money .tile-arrow"):
            ratio = contrast(cdp, sel)
            if os.environ.get("LIST"):
                print(f"  {tag}: {sel} {round(ratio, 2)}")
            c.ok(ratio >= 4.5, f"{sel} is at least 4.5:1", str(round(ratio, 2)))
        c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll on Today")
        # The News card bar (the known Refresh overflow): every control inside the card, no scroll inside the bar.
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .nw-bar .nw-refresh')", timeout=15)
        h.settle(cdp, 600, 8000)
        bar = cdp.value("""(() => { const b = document.querySelector('.page:not([hidden]) .nw-bar'); const br = b.getBoundingClientRect(); const rows = [];
          const kids = [...b.children].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const x = e.getBoundingClientRect(); return [Math.round(x.left - br.left), Math.round(x.right - br.left), Math.round(x.height)]; });
          return {w: Math.round(br.width), sw: b.scrollWidth, cw: b.clientWidth, kids}; })()""")
        if os.environ.get("LIST"):
            print(f"  {tag}: news card bar {bar}")
        rtl = he
        inside = all((k[1] <= bar["w"] + 0.5 and k[0] >= -0.5) for k in bar["kids"])
        c.ok(bar["sw"] <= bar["cw"] and inside, "the News card bar holds Refresh inside the card", str(bar))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"stocks-tile-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
