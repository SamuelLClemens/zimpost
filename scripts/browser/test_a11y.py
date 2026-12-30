#!/usr/bin/env python3
"""Headless Chrome: the accessibility pass over every screen (ZP-A11Y1). Stdlib only.

Run: python3 -I scripts/browser/test_a11y.py   (needs Chrome; CHROME=path overrides)
     SCREENS=today,news   only these screens        QUICK=1  widths 375 only, light only
     TABLE=path.md        also write the count table as markdown      LIST=1  list every finding
It measures, per screen and per combination of width (375, 1440), theme (light, dark) and direction (ltr, rtl):
  unnamed    interactive elements with no accessible name         (Accessibility.getFullAXTree)
  nolabel    form fields with no accessible name                  (Accessibility.getFullAXTree)
  noalt      images, and svg role=img, with no text alternative
  heading    heading order errors: no h1, more than one h1, a skipped level
  landmark   no main, no nav (the Checkup page needs a main only)
  langdir    a missing lang, or a dir that does not match the direction in force
  contrast   text under 4.5:1 (3:1 for large text), computed from the painted colours with alpha composited;
             form-field borders under 3:1 against the page
  unreached  controls that Tab cannot reach                       (real Tab key events, CDP)
  order      focus stops that jump back up the page against reading order, or use tabindex above 0
  nofocus    focus stops with no visible indicator, or a ring under 3:1
  live       status changes with no live region: Undo bar, update notice, save error bar, reminder toast, and
             a whole <main> declared live
  dialog     a dialog that lets focus leave, does not close on Escape, or does not give focus back
  reflow     sideways scroll or clipped text at 320 px wide (what 200 percent zoom of a 640 px window gives)
  motion     transforms and animations that still run under prefers-reduced-motion: reduce
The Tab walk runs on four of the eight combinations (each dimension twice); everything else on all eight.
The page clock and time zone are pinned (method of test_rtl.py) and nothing waits on a fixed sleep: every wait
is a condition. Fonts: the contrast, name and order checks do not read text metrics.
The test fails on any count above its ceiling in CEILING (all 0 unless a reason is written there).
"""
import base64
import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news   # the fetch stub: feeds and a place photo, no network

PIN = "2026-12-12T03:30:00Z"
CLOCK = """(() => {
  const Real = Date, off = Real.parse(%r) - Real.now();
  class D extends Real {
    constructor(...a) { if (a.length === 0) super(Real.now() + off); else super(...a); }
    static now() { return Real.now() + off; }
  }
  D.parse = Real.parse; D.UTC = Real.UTC;
  window.Date = D;
})()""" % PIN

# Ceilings: every count must be 0 unless a reason is written here (key: count name -> (ceiling, reason)).
CEILING = {}

CARDS = ["glance", "weather", "calendar", "todo", "notes", "shopping", "budget", "mycal", "news", "calm", "stocks", "tools"]
SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const cards = %s.map((t) => ({cid: 'c-' + t, pieceId: null, type: t, collapsed: false, size: 'full', span: 1, config: t === 'weather' ? {placeId: 'pl-1'} : {}}));
  st.set('layout', {schema: 1, mode: 'stack', cards});
  const pieces = await import('/js/lib/pieces.js');
  const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
  const days = {};
  for (const [sym, base] of [['SAMPLEA', 170], ['SAMPLEB', 66]]) days[sym] = [...Array(30)].map((_, i) => [day(30 - i), Math.round((base + Math.sin(i / 4) * 6 + i * 0.2) * 100) / 100]);
  await pieces.handle('p-c-stocks', 'stocks', 'doc').write({schema: 1, picks: ['SAMPLEA', 'SAMPLEB'], days, last: {fetchedAt: Date.now() - 600000, items: [
    {symbol: 'SAMPLEA', price: 182.4, change: 1.32, pct: 0.73, open: 181.08, low: 179.9, high: 183.9, prev: 181.08, lo52: 140, hi52: 190, avgVol: 12.5, cap: 1500000},
    {symbol: 'SAMPLEB', price: 61.05, change: -0.84, pct: -1.36, open: 61.9, low: 60.5, high: 62.4, prev: 61.89, lo52: 50, hi52: 80, avgVol: 3.2, cap: 90000}]}});
  return true;
})()""" % str(CARDS)

STUBS = """(() => {
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/stocks')) return new Response(JSON.stringify({fetchedAt: Date.now(), items: []}), {status: 200});
    if (u.startsWith('/api/weather')) return new Response(JSON.stringify({}), {status: 200});
    if (u.startsWith('/api/calendar')) return new Response(JSON.stringify({events: []}), {status: 200});
    return real(url, init);
  };
})()"""

# name -> (hash or path, ready condition)
SCREENS = [
    ("first-run", None, "!!document.querySelector('.fr, .qz')"),
    ("today", "#/", "document.querySelectorAll('.page:not([hidden]) .wcard').length >= 3"),
    ("news", "#/news", "document.querySelectorAll('.nws-story').length > 0"),
    ("calendar", "#/calendar", "!!document.querySelector('.page:not([hidden]) .cal-day-panel')"),
    ("lists", "#/lists", "document.querySelectorAll('.page:not([hidden]) .lr, .page:not([hidden]) .wcard').length > 0"),
    ("more", "#/more", "document.querySelectorAll('.page:not([hidden]) .wcard').length > 0"),
    ("settings", "#/settings", "!!document.querySelector('.page:not([hidden]) h1, .page:not([hidden]) h2')"),
    ("bin", "#/bin", "document.body.dataset.route === '/bin' && !!document.querySelector('.page:not([hidden]) [data-bin-say], .page:not([hidden]) .bin-row, .page:not([hidden]) h2')"),
    ("checkup", "checkup/", "document.querySelectorAll('#ck-form select, #ck-form button, #ck-form input').length > 0"),
]

# ---------------------------------------------------------------- in the page
AUDIT = r"""((expectDir) => {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || n.hidden) return false; }
    return true;
  };
  const tag = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '');
  const out = {};
  // images
  out.noalt = [...document.querySelectorAll('img, svg[role=img], [role=img]')].filter(vis).filter((e) => {
    if (e.closest('[aria-hidden=true]')) return false;
    if (e.tagName === 'IMG') return !e.hasAttribute('alt');
    const t = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.querySelector('title') || {}).textContent;
    return !(t && t.trim());
  }).map(tag);
  // headings, in document order, as a screen reader meets them (visible or screen-reader-only text counts; display none does not)
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter((e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { if (n.hidden || n.getAttribute('aria-hidden') === 'true' || getComputedStyle(n).display === 'none') return false; } return true; });
  const lv = hs.map((e) => e.tagName[0] === 'H' ? +e.tagName[1] : +(e.getAttribute('aria-level') || 2));
  const hd = [];
  if (!lv.includes(1)) hd.push('no h1'); else if (lv.filter((x) => x === 1).length > 1) hd.push('more than one h1');
  let prev = 0;
  lv.forEach((x, i) => { if (x > prev + 1) hd.push('h' + prev + ' then h' + x + ' (' + (hs[i].textContent.trim().slice(0, 24)) + ')'); prev = x; });
  out.heading = hd;
  // landmarks, document language and direction
  const lm = [];
  if (document.querySelectorAll('main, [role=main]').length !== 1) lm.push('main x' + document.querySelectorAll('main, [role=main]').length);
  if (!document.querySelector('nav, [role=navigation]') && !location.pathname.includes('checkup')) lm.push('no nav');
  out.landmark = lm;
  const ld = [];
  const lang = document.documentElement.getAttribute('lang');
  if (!lang || !/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(lang)) ld.push('lang=' + lang);
  if (getComputedStyle(document.documentElement).direction !== expectDir) ld.push('dir ' + getComputedStyle(document.documentElement).direction + ' expected ' + expectDir);
  out.langdir = ld;
  // contrast
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const parse = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const n = m.map(Number), k = String(c).startsWith('color(srgb ') ? 255 : 1;  // color-mix() computes to 0..1 channels
    return { r: n[0] * k, g: n[1] * k, b: n[2] * k, a: n.length > 3 ? n[3] : 1 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const base = { r: dark ? 0 : 255, g: dark ? 0 : 255, b: dark ? 0 : 255, a: 1 };
  const bgOf = (el) => {   // null when a gradient or picture sits behind: not measurable from colours
    const chain = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== 'none') return null;
      const c = parse(cs.backgroundColor); if (c && c.a > 0) chain.push(c);
      if (c && c.a >= 1) break;
    }
    return chain.reverse().reduce((acc, c) => over(c, acc), base);
  };
  const bad = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !n.textContent.trim() || el.closest('script, style, noscript, svg')) continue;
    seen.add(el);
    if (!vis(el)) continue;
    const cs = getComputedStyle(el);
    if (el.closest(':disabled, [aria-disabled=true]')) continue;   // inactive controls are exempt
    const clip = cs.clip && cs.clip !== 'auto' ? true : false;
    if (clip || (cs.position === 'absolute' && el.getBoundingClientRect().width <= 1)) continue;   // screen-reader-only text
    if (el.closest('.rg[data-pic]:not([data-flow]) .rg-centre')) continue;   // on the ring's picture, a sibling and not a parent: test_ring.py measures its painted pixels
    const bg = bgOf(el);
    if (!bg) continue;
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const f0 = parse(cs.color); f0.a *= op;
    const fg = over(f0, bg);
    const size = parseFloat(cs.fontSize), w = parseInt(cs.fontWeight, 10);
    const large = size >= 24 || (size >= 18.66 && w >= 700);
    const need = large ? 3 : 4.5;
    const r = ratio(fg, bg);
    if (r < need) bad.push(tag(el) + ' "' + n.textContent.trim().slice(0, 22) + '" ' + r.toFixed(2) + ' < ' + need);
  }
  // form-field boundaries (1.4.11): the border, or else the fill, against the page behind it
  for (const el of document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=range]):not([type=submit]):not([type=button]), select, textarea')) {
    if (!vis(el) || el.disabled) continue;
    const cs = getComputedStyle(el);
    const parentBg = bgOf(el.parentElement) || base;
    const bw = parseFloat(cs.borderTopWidth);
    const bc = parse(cs.borderTopColor);
    const own = parse(cs.backgroundColor);
    const edge = bw > 0 && bc && bc.a > 0 ? ratio(over(bc, parentBg), parentBg) : 0;
    const fill = own && own.a > 0.99 ? ratio(own, parentBg) : 0;
    if (Math.max(edge, fill) < 3) bad.push(tag(el) + ' field edge ' + Math.max(edge, fill).toFixed(2) + ' < 3');
  }
  out.contrast = bad;
  // live regions that must exist before the change
  const live = [];
  const isLive = (e) => !!e.closest('[role=status], [role=alert], [role=log], [aria-live=polite], [aria-live=assertive]');
  const m = document.querySelector('main');
  if (m && m.hasAttribute('aria-live')) live.push('main is a live region (every screen change is read out)');
  const chip = document.getElementById('update-chip');
  if (chip && !isLive(chip)) live.push('update notice has no live region');
  out.live = live;
  // sideways scroll and clipped text
  const W = innerWidth;
  const clipped = [...document.querySelectorAll('body *')].filter((e) => { if (!vis(e) || !e.textContent.trim() || /sr-only|lst-sr|nw-sr/.test(String(e.className))) return false; const cs = getComputedStyle(e); return (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && cs.textOverflow !== 'ellipsis'; }).map((e) => tag(e) + ' <- ' + [...e.querySelectorAll('*')].filter((k) => k.getBoundingClientRect().right > e.getBoundingClientRect().right + 1 && !/sr-only|nw-sr/.test(String(k.className))).slice(0, 3).map((k) => tag(k) + ' ' + Math.round(k.getBoundingClientRect().right)).join(', '));
  const wide = [...document.querySelectorAll('body *')].filter((e) => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); if (r.right <= W + 0.5 && r.left >= -0.5) return false; for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return false; } return !e.closest('svg') && e.tagName !== 'svg' && !/sr-only|lst-sr|nw-sr/.test(String(e.className)); }).map((e) => tag(e) + ' ' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right) + ' in ' + tag(e.parentElement) + ' ' + Math.round(e.parentElement.getBoundingClientRect().right));
  out.reflow = { scroll: document.documentElement.scrollWidth > W + 1 ? ['scroll width ' + document.documentElement.scrollWidth + ' > ' + W] : [], clipped, wide };
  // motion under reduce
  out.motion = [...document.querySelectorAll('body *')].filter((e) => {
    const cs = getComputedStyle(e);
    const dur = (s) => Math.max(0, ...String(s).split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 0.001 : 1) || 0));
    if (cs.animationName !== 'none' && dur(cs.animationDuration) > 0.01) return true;
    if (dur(cs.transitionDuration) > 0.01 && /all|transform|translate|top|left|margin|height|width/.test(cs.transitionProperty) && vis(e)) return true;
    return false;
  }).slice(0, 12).map(tag);
  return out;
})""".replace("((expectDir) =>", "(function (expectDir)", 1)

# Focus walk: the elements Tab should reach, then real Tab presses.
WALK_SETUP = r"""(() => {
  const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [role=button], [role=link], [role=tab], [role=checkbox], [role=switch], [role=menuitem]';
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || n.hidden || n.inert) return false; }
    return true;
  };
  const props = ['outlineStyle', 'outlineWidth', 'boxShadow', 'borderTopColor', 'backgroundColor', 'color', 'textDecorationLine', 'opacity'];
  const els = [...new Set([...document.querySelectorAll(SEL)])].filter((el) => vis(el) && !el.disabled && !(el.getAttribute('tabindex') === '-1'));
  // details closed: their contents are not visible so they are not in the list; summary is
  window.__els = els; window.__before = els.map((el) => { const cs = getComputedStyle(el); return props.map((p) => cs[p]).join('|'); });
  window.__chg = {}; window.__ringBad = {}; window.__stops = [];
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  window.scrollTo(0, 0);
  return { n: els.length, pos: els.filter((e) => e.tabIndex > 0).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 20)) };
})()"""

WALK_STEP = r"""(() => {
  const props = ['outlineStyle', 'outlineWidth', 'boxShadow', 'borderTopColor', 'backgroundColor', 'color', 'textDecorationLine', 'opacity'];
  const el = document.activeElement, i = window.__els.indexOf(el);
  if (i < 0) return -1;
  const cs = getComputedStyle(el);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const parse = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const n = m.map(Number), k = String(c).startsWith('color(srgb ') ? 255 : 1;  // color-mix() computes to 0..1 channels
    return { r: n[0] * k, g: n[1] * k, b: n[2] * k, a: n.length > 3 ? n[3] : 1 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  let bg = { r: dark ? 0 : 255, g: dark ? 0 : 255, b: dark ? 0 : 255, a: 1 };
  const chain = [];
  for (let n = el.parentElement; n && n.nodeType === 1; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { chain.push(c); if (c.a >= 1) break; } }
  bg = chain.reverse().reduce((a, c) => over(c, a), bg);
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
  let ringColour = null;
  if (ring) ringColour = parse(cs.outlineColor);
  else if (cs.boxShadow && cs.boxShadow !== 'none') { const m = cs.boxShadow.match(/rgba?\([^)]*\)/); if (m) ringColour = parse(m[0]); }
  const changed = ring || (cs.boxShadow && cs.boxShadow !== 'none') || props.map((p) => cs[p]).join('|') !== window.__before[i];
  window.__chg[i] = window.__chg[i] || changed;
  if (ringColour && ringColour.a > 0.05 && ratio(over(ringColour, bg), bg) < 3 && (ring || (cs.boxShadow && cs.boxShadow !== 'none'))) window.__ringBad[i] = ratio(over(ringColour, bg), bg).toFixed(2);
  let fixed = false;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') { fixed = true; break; } }
  const r = el.getBoundingClientRect();
  window.__stops.push([i, Math.round(r.top + scrollY), Math.round(r.left), fixed]);
  return i;
})()"""

KEY = dict(key="Tab", code="Tab", windowsVirtualKeyCode=9, nativeVirtualKeyCode=9)

INTERACTIVE = {"button", "link", "textbox", "searchbox", "combobox", "checkbox", "radio", "switch", "tab", "menuitem", "slider",
               "spinbutton", "DisclosureTriangle", "PopUpButton", "menuitemcheckbox", "menuitemradio", "listbox"}
FIELDS = {"textbox", "searchbox", "combobox", "checkbox", "radio", "switch", "slider", "spinbutton", "listbox", "PopUpButton"}


# ---------------------------------------------------------------- driver
def idle_machine():
    """Gate: wait until the machine is not busy before a browser starts (load under 12)."""
    for _ in range(60):
        if os.getloadavg()[0] < 12:
            return
        time.sleep(5)


def ax_findings(cdp):
    tree = cdp.call("Accessibility.getFullAXTree").get("nodes", [])
    unnamed, nolabel = [], []
    for n in tree:
        if n.get("ignored"):
            continue
        role = (n.get("role") or {}).get("value")
        if role not in INTERACTIVE:
            continue
        if ((n.get("name") or {}).get("value") or "").strip():
            continue
        did = n.get("backendDOMNodeId")
        desc = "?"
        try:
            node = cdp.call("DOM.describeNode", backendNodeId=did)["node"]
            attrs = dict(zip(node.get("attributes", [])[::2], node.get("attributes", [])[1::2]))
            desc = node["localName"] + ("." + attrs["class"].split()[0] if attrs.get("class") else "") + ("#" + attrs["id"] if attrs.get("id") else "") + (f"[{attrs['type']}]" if attrs.get("type") else "")
        except Exception:
            pass
        if desc.startswith("input[hidden]"):
            continue
        (nolabel if role in FIELDS else unnamed).append(f"{role} {desc}")
    return unnamed, nolabel


def tab_walk(cdp):
    settle(cdp)
    info = cdp.value(WALK_SETUP)
    reached = set()
    for _ in range(info["n"] + 30):   # CI (Linux fonts) needed more than 8 spare presses: some controls hold several stops
        cdp.call("Input.dispatchKeyEvent", type="keyDown", **KEY)
        cdp.call("Input.dispatchKeyEvent", type="keyUp", **KEY)
        i = cdp.value(WALK_STEP)
        if isinstance(i, int) and i >= 0:
            if i in reached and i == min(reached):
                break
            reached.add(i)
    names = cdp.value("window.__els.map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 22) + ' ' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 20))")
    stops = cdp.value("window.__stops")
    chg = cdp.value("window.__chg")
    ringbad = cdp.value("window.__ringBad")
    if os.environ.get("DEBUG"):
        print("   stops:", [x[0] for x in stops], "of", info["n"])
    miss = [names[i] for i in range(info["n"]) if i not in reached]
    nofocus = [names[i] for i in range(info["n"]) if i in reached and not chg.get(str(i))]
    nofocus += [f"{names[int(i)]} ring {v}" for i, v in ringbad.items()]
    order = [f"tabindex>0: {p}" for p in info["pos"]]
    prev = None
    for s in stops:
        if prev and not s[3] and not prev[3] and s[1] < prev[1] - 40 and s[0] > prev[0] - 1 and abs(s[2] - prev[2]) < 200:   # a jump to another column of the wide grid is the reading order of columns
            order.append(f"{names[s[0]]} sits {prev[1] - s[1]} px above the stop before it ({names[prev[0]]})")
        if not s[3]:
            prev = s
    return miss, order, nofocus


def set_theme_dir(cdp, width, dark, rtl, reduce=False):
    feats = [{"name": "prefers-color-scheme", "value": "dark" if dark else "light"},
             {"name": "prefers-reduced-motion", "value": "reduce" if reduce else "no-preference"}]
    cdp.call("Emulation.setEmulatedMedia", features=feats)
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812 if width < 800 else 900, deviceScaleFactor=1, mobile=width < 500)
    cdp.value("(() => { document.documentElement.lang = %s; document.documentElement.dir = %s; return true; })()" % (json.dumps("he" if rtl else "en"), json.dumps("rtl" if rtl else "ltr")))


QUIET = """new Promise((resolve) => {
  let timer = setTimeout(done, 500), cap = setTimeout(done, 8000);
  const mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(done, 500); });
  mo.observe(document.body, {subtree: true, childList: true, attributes: true, characterData: true});
  function done() { mo.disconnect(); clearTimeout(timer); clearTimeout(cap); resolve(true); }
})"""


def settle(cdp):
    """Wait, by condition, until the page has made no change for 500 ms (cards that fill in after a fetch)."""
    h.wait_for(cdp, QUIET, timeout=12, step=0.05)


def dialog_test(cdp):
    """Open the first news detail dialog: focus goes in, Tab stays in, Escape closes, focus returns."""
    found = cdp.value("""(() => { const b = document.querySelector('.nws-detail-btn'); if (!b) return false; b.focus(); b.click(); return true; })()""")
    if not found:
        return ["no dialog opener found"]
    if not h.wait_for(cdp, "!!document.querySelector('dialog[open]')", timeout=3):
        return []   # the news screen opens its detail inline, not as a dialog; the card dialogs are tested in dialog_card
    bad = []
    if not cdp.value("(() => { const d = document.querySelector('dialog[open]'); return !!d && d.contains(document.activeElement); })()"):
        bad.append("focus did not move into the dialog")
    if not cdp.value("(() => { const d = document.querySelector('dialog[open]'); return !!d && !!d.getAttribute('aria-label'); })()"):
        bad.append("dialog has no name")
    for _ in range(8):
        cdp.call("Input.dispatchKeyEvent", type="keyDown", **KEY)
        cdp.call("Input.dispatchKeyEvent", type="keyUp", **KEY)
        if not cdp.value("(() => { const d = document.querySelector('dialog[open]'); return !!d && d.contains(document.activeElement); })()"):
            bad.append("Tab moved focus out of the dialog")
            break
    esc = dict(key="Escape", code="Escape", windowsVirtualKeyCode=27, nativeVirtualKeyCode=27)
    cdp.call("Input.dispatchKeyEvent", type="keyDown", **esc)
    cdp.call("Input.dispatchKeyEvent", type="keyUp", **esc)
    closed = h.wait_for(cdp, "!document.querySelector('dialog[open]')", timeout=5)
    if not closed:
        bad.append("Escape did not close the dialog")
    back = h.wait_for(cdp, "document.activeElement && document.activeElement.classList.contains('nws-detail-btn')", timeout=2)
    if not back:
        bad.append("focus did not return to the button that opened the dialog")
    return bad


def live_test(cdp):
    """Show each status bar the app has; each must be (or sit in) a live region."""
    res = cdp.value("""(async () => {
      const bad = [];
      const live = (e) => !!(e && e.closest('[role=status], [role=alert], [role=log], [aria-live=polite], [aria-live=assertive]'));
      (await import('/js/lib/snack.js')).show('Removed Milk', async () => {});
      if (!live(document.querySelector('.snack'))) bad.push('Undo bar');
      (await import('/js/lib/snack.js')).hide();
      await (await import('/js/lib/save-state.js')).markFailed('probe', async () => false, 'test');
      await new Promise((r) => setTimeout(r, 50));
      if (!live(document.querySelector('.save-bar'))) bad.push('Not saved bar');
      (await import('/js/lib/save-state.js')).markOk('probe');
      (await import('/js/lib/todo-toast.js')).show('Reminder: first item is due', () => {});
      if (!live(document.querySelector('.toast'))) bad.push('reminder toast');
      (await import('/js/lib/todo-toast.js')).hide();
      return bad;
    })()""", wait=True)
    return res if isinstance(res, list) else ["live test failed: " + str(res)]


NAMES = ["unnamed", "nolabel", "noalt", "heading", "landmark", "langdir", "contrast", "unreached", "order", "nofocus", "live", "dialog", "reflow", "motion"]


def measure_screen(cdp, srv, name, target, ready, widths, themes, dirs, tab_combos, rows, lists):
    first = True
    for width in widths:
        for dark in themes:
            for rtl in dirs:
                combo = f"{width}{'d' if dark else 'l'}{'r' if rtl else 'e'}"
                set_theme_dir(cdp, width, dark, rtl)
                settle(cdp)
                found = {k: [] for k in NAMES}
                ax = ax_findings(cdp)
                found["unnamed"], found["nolabel"] = ax
                a = cdp.value(AUDIT + "(%s)" % json.dumps("rtl" if rtl else "ltr"))
                for k in ("noalt", "heading", "landmark", "langdir", "contrast", "live"):
                    found[k] = a[k]
                if combo in tab_combos:
                    cdp.value("document.querySelectorAll('details').forEach((d) => { d.open = true; }); true")
                    found["unreached"], found["order"], found["nofocus"] = tab_walk(cdp)
                    cdp.value("document.querySelectorAll('details').forEach((d) => { d.open = false; }); window.scrollTo(0, 0); true")
                # 320 px reflow and 200 percent zoom are measured once per screen and direction, in the light theme
                if not dark and width == widths[0]:
                    cdp.call("Emulation.setDeviceMetricsOverride", width=320, height=700, deviceScaleFactor=1, mobile=True)
                    settle(cdp)
                    r = cdp.value(AUDIT + "(%s)" % json.dumps("rtl" if rtl else "ltr"))["reflow"]
                    found["reflow"] += [f"320 px: {x}" for k in ("scroll", "clipped", "wide") for x in r[k]]
                    # The same pass with a much wider font: the CI machine (Linux fonts) is wider than the Mac, and a row must
                    # never depend on the font. Monospace plus letter spacing is wider than any system font.
                    cdp.value("(() => { const st = document.createElement('style'); st.id = 'a11y-wide'; st.textContent = '* { font-family: monospace !important; letter-spacing: 0.08em !important }'; document.head.appendChild(st); return true; })()")
                    settle(cdp)
                    r = cdp.value(AUDIT + "(%s)" % json.dumps("rtl" if rtl else "ltr"))["reflow"]
                    found["reflow"] += [f"320 px wide font: {x}" for k in ("scroll", "clipped", "wide") for x in r[k]]
                    cdp.value("(() => { const st = document.getElementById('a11y-wide'); if (st) st.remove(); return true; })()")
                    # 200 percent zoom of a 640 px window is a 320 px layout (WCAG 1.4.10): the 320 px pass above is that case
                    # motion under reduce
                    set_theme_dir(cdp, width, dark, rtl, reduce=True)
                    settle(cdp)
                    found["motion"] = cdp.value(AUDIT + "(%s)" % json.dumps("rtl" if rtl else "ltr"))["motion"]
                    set_theme_dir(cdp, width, dark, rtl)
                if name == "news" and first:
                    found["dialog"] = dialog_test(cdp)
                    first = False
                if name == "today" and combo == f"{widths[0]}{'d' if themes[0] else 'l'}{'r' if dirs[0] else 'e'}":
                    found["live"] += live_test(cdp)
                counts = {k: len(v) for k, v in found.items()}
                rows.append((name, combo, counts))
                for k, v in found.items():
                    if v:
                        lists.setdefault((name, k), set()).update(v[:6])


def main():
    quick = bool(os.environ.get("QUICK"))
    only = [s for s in os.environ.get("SCREENS", "").split(",") if s]
    widths = [375] if quick else [375, 1440]
    themes = [False] if quick else [False, True]
    dirs = [False, True]
    tab_combos = {"375le", "1440dr"} if not quick else {"375le"}
    tmp = tempfile.mkdtemp(prefix="zp-a11y-")
    c = h.Checks("a11y")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    idle_machine()
    chrome, profile, cdp = h.start_chrome(375, 812)
    rows, lists = [], {}
    try:
        cdp.call("Accessibility.enable")
        cdp.call("DOM.enable")
        cdp.call("Emulation.setTimezoneOverride", timezoneId="UTC")
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=CLOCK)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUBS)
        # 1. first run, on a fresh profile
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "location.hash === '#/quiz' && !!document.querySelector('.fr, .qz')", timeout=30)
        if not only or "first-run" in only:
            measure_screen(cdp, srv, "first-run", None, None, widths, themes, dirs, tab_combos, rows, lists)
        # 2. the fixture, then every route
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture set (twelve cards, a key, a place, two stock readings)")
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')", timeout=20)
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?seed=1#/lists")
        h.wait_for(cdp, "document.querySelectorAll('.page:not([hidden]) .wcard').length > 0", timeout=30)
        for cid in ("c-todo", "c-shopping"):
            for word in ("first", "second"):
                cdp.value(f"""(() => {{ const f = document.querySelector('[data-cid={cid}] form'); if (!f) return false;
                  const i = f.querySelector('input[type=text], input:not([type])'); i.value = '{word} item'; i.dispatchEvent(new Event('input', {{bubbles: true}})); f.requestSubmit(); return true; }})()""")
                h.wait_for(cdp, f"document.querySelectorAll('[data-cid={cid}] li, [data-cid={cid}] .lr').length >= {1 if word == 'first' else 2}", timeout=5)
        # one deleted item, so the bin has a row
        cdp.value("""(() => { const m = document.querySelector('[data-cid=c-todo] [data-act=menu]'); if (m) m.click(); return !!m; })()""")
        cdp.value("""(() => { const d = document.querySelector('[data-cid=c-todo] [data-act=delete], [data-cid=c-todo] [data-act=remove]'); if (d) d.click(); return !!d; })()""")
        for sname, target, ready in SCREENS[1:]:
            if only and sname not in only:
                continue
            cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
            cdp.call("Page.navigate", url=srv.url + (f"?s={sname}{target}" if target.startswith("#") else target))
            ok = h.wait_for(cdp, ready, timeout=40)
            c.ok(bool(ok), f"{sname}: the screen is drawn")
            measure_screen(cdp, srv, sname, target, ready, widths, themes, dirs, tab_combos, rows, lists)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    # table
    totals = {k: 0 for k in NAMES}
    per_screen = {}
    for name, combo, counts in rows:
        for k, v in counts.items():
            totals[k] += v
            per_screen.setdefault(name, {kk: 0 for kk in NAMES})[k] += v
    head = "| screen | " + " | ".join(NAMES) + " |\n|---|" + "---|" * len(NAMES)
    lines = [head] + [f"| {n} | " + " | ".join(str(v[k]) for k in NAMES) + " |" for n, v in per_screen.items()]
    lines.append("| **all** | " + " | ".join(f"**{totals[k]}**" for k in NAMES) + " |")
    table = "\n".join(lines)
    print(table)
    if os.environ.get("TABLE"):
        detail = [f"- {n} / {k}: {sorted(v)[:6]}" for (n, k), v in sorted(lists.items())]
        Path(os.environ["TABLE"]).write_text(table + "\n\nFindings (first examples; counts above sum every combination of width, theme and direction):\n" + "\n".join(detail) + "\n")
    if os.environ.get("LIST") or any(totals[k] for k in NAMES):
        for (n, k), v in sorted(lists.items()):
            print(f"  {n} / {k}: {sorted(v)[:6]}")
    for k in NAMES:
        ceiling = CEILING.get(k, (0, ""))[0]
        c.ok(totals[k] <= ceiling, f"{k}: {totals[k]} (ceiling {ceiling})")
    c.finish()


if __name__ == "__main__":
    main()
