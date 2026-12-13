#!/usr/bin/env python3
"""Headless Chrome: the right-to-left proof at 375 px (ZP-I18N1).

Run: python3 -I scripts/browser/test_rtl.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
No Hebrew translation ships and the page has no language switch. This test switches the document to
lang="he" dir="rtl" itself, and adds a test-only fixture card whose date and calendar words are made by
Intl.DateTimeFormat (Hebrew names, and the Hebrew calendar), so the layout is proved without any translation.
The words of the three screens stay English under rtl: that is the mixed-direction case a first Hebrew
release would also meet.
Per screen (Home with the twelve cards open, measured at two instants, News, Phone Checkup) it counts, in LTR first and then in RTL:
  overflow  visible elements that stick out of the 375 px window (outside a scrolling box)
  overlap   pairs of text boxes (the words themselves) that cross; and, apart, tap areas of controls that cross
  clipped   text boxes that cut their own text (overflow hidden and scrollWidth wider than the box)
and the page's sideways scroll. The test fails if RTL adds any of them over LTR (a count the English layout already has is reported, not hidden), if there is sideways
scroll, if the page is not mirrored, or if the Hebrew fixture does not show Hebrew letters.
"""
import base64
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news   # the fetch stub: feeds and a place photo, no network
import test_targets as tg         # the twelve-card layout set-up

# The home cards show day and time dependent content (Shabbat times, week days), so the overlap count moved with the
# clock on CI (LTR 81 at 03:30 UTC, 75 at 10:00 UTC on the same site files). The page clock and time zone are pinned
# to the instant where Linux CI measured 81, 93, limit 98 (2026-12-12 03:30 UTC). RTL_PIN overrides it for experiments.
PIN = os.environ.get("RTL_PIN", "2026-12-12T03:30:00Z")
# Home is measured at a second instant too: Saturday 10:00 UTC, when the Shabbat, Israel schedule and Parshat Hashavua rows
# show (ZP-RTL1). Only home depends on the day; News and Checkup are measured once, at PIN.
PIN2 = os.environ.get("RTL_PIN2", "2026-12-12T10:00:00Z")
CLOCK = """(() => {
  const Real = Date, off = Real.parse(%r) - Real.now();
  class D extends Real {
    constructor(...a) { if (a.length === 0) super(Real.now() + off); else super(...a); }
    static now() { return Real.now() + off; }
  }
  D.parse = Real.parse; D.UTC = Real.UTC;
  window.Date = D;
})()"""

# The fixture: a card with a Hebrew date line, the Hebrew-calendar date and a month grid, all from Intl.
FIXTURE = r"""(() => {
  const old = document.getElementById('rtl-fixture');
  if (old) old.remove();
  const day = new Date(Date.UTC(2026, 11, 11, 12));
  const f = (loc, o) => new Intl.DateTimeFormat(loc, Object.assign({ timeZone: 'UTC' }, o));
  const sec = document.createElement('section');
  sec.className = 'card';
  sec.id = 'rtl-fixture';
  const h2 = document.createElement('h2');
  h2.className = 'pl-h';
  h2.textContent = f('he', { month: 'long', year: 'numeric' }).format(day);
  const p1 = document.createElement('p');
  p1.className = 'hint';
  p1.id = 'rtl-fixture-line';
  p1.textContent = f('he', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(day);
  const p2 = document.createElement('p');
  p2.className = 'hint';
  p2.id = 'rtl-fixture-heb';
  p2.textContent = f('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).format(day);
  const table = document.createElement('table');
  table.id = 'rtl-fixture-grid';
  const head = table.createTHead().insertRow();
  for (let i = 0; i < 7; i += 1) {
    const th = document.createElement('th');
    th.textContent = f('he', { weekday: 'short' }).format(new Date(Date.UTC(2026, 11, 6 + i, 12)));
    head.appendChild(th);
  }
  const body = table.createTBody();
  const first = new Date(Date.UTC(2026, 11, 1, 12)).getUTCDay();
  let n = 1 - first;
  for (let r = 0; r < 5; r += 1) {
    const row = body.insertRow();
    for (let i = 0; i < 7; i += 1, n += 1) row.insertCell().textContent = n >= 1 && n <= 31 ? new Intl.NumberFormat('he').format(n) : '';
  }
  sec.append(h2, p1, p2, table);
  (document.getElementById('screen')).appendChild(sec);
  return { line: p1.textContent, heb: p2.textContent, head: h2.textContent, days: [...head.children].map((c) => c.textContent) };
})()"""

# Counts, in the page. Elements inside a scrolling box (overflow auto or scroll) are not counted as sticking out.
MEASURE = r"""(() => {
  const W = window.innerWidth;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || n.hidden) return false;
    }
    return true;
  };
  const scrolls = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  const all = [...document.querySelectorAll('body *')].filter(vis);
  const overflow = all.filter((el) => { if (['path', 'svg', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'text', 'title'].includes(el.tagName.toLowerCase())) return false; const r = el.getBoundingClientRect(); return (r.right > W + 0.5 || r.left < -0.5) && !scrolls(el); });
  const ctl = all.filter((el) => el.matches('a[href], button, input:not([type=hidden]), select, textarea, [role=button]') && !el.closest('dialog:not([open])'));
  let overlap = 0;
  const pairs = [];
  // A link that wraps onto two lines has one box per line; its bounding box would cover the lines between.
  const boxes = ctl.map((el) => [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0));
  for (let i = 0; i < ctl.length; i += 1) {
    for (let j = i + 1; j < ctl.length; j += 1) {
      if (ctl[i].contains(ctl[j]) || ctl[j].contains(ctl[i])) continue;
      const hit = boxes[i].some((a) => boxes[j].some((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1));
      if (hit) { overlap += 1; if (pairs.length < 6) pairs.push((ctl[i].className || ctl[i].tagName) + ' x ' + (ctl[j].className || ctl[j].tagName) + ' ' + JSON.stringify([...boxes[i], ...boxes[j]].map((r) => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]))); }
    }
  }
  // A text box is painted only where no ancestor hides it: a closed <details> body (content-visibility hidden: the boxes
  // keep their size but nothing is drawn) and a scrolling or clipping ancestor (the hour labels of the week grid that are
  // scrolled out of its window keep layout positions over the month grid above, but are cut away). Such boxes are not seen
  // by anyone, so they are not counted (ZP-RTL1: they were the "overlaps" that moved with the clock and the direction).
  const painted = (el, r) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.contentVisibility === 'hidden') return false;
      if (n !== el && n.tagName === 'DETAILS' && !n.open && !(el.closest('summary') && el.closest('summary').parentElement === n)) return false;
      if (n !== el && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')) {
        const b = n.getBoundingClientRect();
        if (r.right <= b.left + 1 || r.left >= b.right - 1 || r.bottom <= b.top + 1 || r.top >= b.bottom - 1) return false;
      }
    }
    return true;
  };
  // Visible overlap: the boxes of the text itself (not the 44 px tap areas around controls) crossing each other.
  const trect = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim() || !n.parentElement || !vis(n.parentElement) || n.parentElement.closest('script, style, noscript, svg, .tabbar, .sr-only')) continue;  // the fixed tab bar sits over scrolled content on purpose; sr-only text is not painted
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width <= 1 || r.height <= 1) continue;
      if (!painted(n.parentElement, r)) continue;
      // Only words a person can see: what is painted at the middle of the box is this element or kin of it, or is
      // other text (the lower of two overlapping words is still seen, so it must not be dropped). A box covered by
      // anything without text, or clipped away, is not seen.
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const own = (e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      const seen = !!hit && (n.parentElement.contains(hit) || hit.contains(n.parentElement) || own(hit));
      if (seen) trect.push([r, n.parentElement]);
    }
  }
  let textOverlap = 0;
  const textPairs = [];
  for (let i = 0; i < trect.length; i += 1) {
    for (let j = i + 1; j < trect.length; j += 1) {
      const a = trect[i][0], b = trect[j][0];
      if (trect[i][1] === trect[j][1]) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const hh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 2 && hh > 2) { textOverlap += 1; if (textPairs.length < 6) textPairs.push(trect[i][1].textContent.trim().slice(0, 20) + ' x ' + trect[j][1].textContent.trim().slice(0, 20)); }
    }
  }
  const clipped = all.filter((el) => { const cs = getComputedStyle(el); return (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && el.textContent.trim().length > 0; });
  const brand = document.querySelector('.brand');
  const nav = document.querySelector('header.top .top-link');
  return {
    dir: document.documentElement.dir, lang: document.documentElement.lang,
    scrollW: document.documentElement.scrollWidth, W,
    overflow: overflow.length, overflowList: overflow.slice(0, 6).map((e) => (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ':' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right)),
    overlap: textOverlap, overlapList: textPairs, tap: overlap, tapList: pairs,
    clipped: clipped.length, clippedList: clipped.slice(0, 6).map((e) => e.className || e.tagName),
    controls: ctl.length,
    brandLeft: brand ? Math.round(brand.getBoundingClientRect().left) : null, navLeft: nav ? Math.round(nav.getBoundingClientRect().left) : null,
  };
})()"""

SCREENS = [
    ("home", "?r=h#/", "document.querySelectorAll('.wcard').length >= 12"),
    ("news", "?r=n#/news", "document.querySelectorAll('.nws-story').length > 0"),
    ("checkup", "checkup/?r=c", "!!document.querySelector('#ck-form select')"),
]


def measure(cdp):
    """Measure with the window as tall as the page, so elementFromPoint can see every word; then put it back."""
    tall = min(int(cdp.value("document.documentElement.scrollHeight") or 812), 16000)
    cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=tall, deviceScaleFactor=1, mobile=True)
    cdp.sleep(250)
    try:
        return cdp.value(MEASURE)
    finally:
        cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)


def set_dir(cdp, rtl):
    cdp.value("(() => { document.documentElement.lang = %s; document.documentElement.dir = %s; return true; })()" % (json.dumps("he" if rtl else "en"), json.dumps("rtl" if rtl else "ltr")))
    cdp.sleep(250)


def shoot(cdp, shots, name):
    if shots:
        data = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]
        Path(shots, f"{name}.png").write_bytes(base64.b64decode(data))


def check_screen(cdp, c, srv, totals, name, path, ready, shots, tag=""):
    cdp.call("Page.navigate", url=srv.url + path)
    c.ok(bool(h.wait_for(cdp, ready, timeout=20)), f"{name}{tag}: the screen shows")
    cdp.sleep(1200)
    clock = cdp.value("new Date().toISOString()") or ""
    c.ok(clock[:13] == (PIN2 if tag else PIN)[:13], f"{name}{tag}: the page clock is pinned", clock)
    set_dir(cdp, False)
    ltr = measure(cdp)
    set_dir(cdp, True)
    fx = cdp.value(FIXTURE)
    cdp.sleep(300)
    rtl = measure(cdp)
    shoot(cdp, shots, f"rtl-{name}{tag}-375")
    print(f"  {name}: LTR overflow {ltr['overflow']} text overlap {ltr['overlap']} tap-area overlap {ltr['tap']} clipped {ltr['clipped']} | "
          f"RTL overflow {rtl['overflow']} text overlap {rtl['overlap']} tap-area overlap {rtl['tap']} clipped {rtl['clipped']} | controls {rtl['controls']} | "
          f"scroll width {rtl['scrollW']} of {rtl['W']}")
    for k in ("overflowList", "overlapList", "clippedList"):   # tap areas are listed only when they grew
        if rtl[k]:
            print(f"    RTL {k}: {rtl[k]}")
    totals[name + tag] = rtl
    c.ok(rtl["dir"] == "rtl" and rtl["lang"] == "he", f"{name}{tag}: the document is lang he, dir rtl")
    c.ok(rtl["scrollW"] <= rtl["W"], f"{name}{tag}: no sideways scroll under rtl", f"{rtl['scrollW']} > {rtl['W']}")
    c.ok(rtl["overflow"] <= ltr["overflow"], f"{name}{tag}: rtl adds no element outside the window", f"{rtl['overflow']} vs {ltr['overflow']} {rtl['overflowList']}")
    # RTL must add 0 text overlaps on every screen, home at both instants included. Before ZP-RTL1 home had a limit of
    # int(ltr * 1.15) + 5 because 100 and more "overlaps" moved with the clock and the direction. Looked at on the screen,
    # none was visible: they were boxes of text in closed details and of hour labels scrolled out of the week grid
    # (see painted() in MEASURE). With those not counted, LTR and RTL are both 0 at both instants, also with a monospace font.
    limit = 0
    c.ok(rtl["overlap"] <= limit, f"{name}{tag}: rtl adds no text overlapping other text", f"{rtl['overlap']} vs ltr {ltr['overlap']}, limit {limit} {rtl['overlapList']}")
    c.ok(rtl["tap"] <= ltr["tap"], f"{name}{tag}: rtl adds no overlapping tap areas", f"{rtl['tap']} vs {ltr['tap']} {rtl['tapList']}")
    c.ok(rtl["clipped"] <= ltr["clipped"], f"{name}{tag}: rtl adds no clipped text", f"{rtl['clipped']} vs {ltr['clipped']} {rtl['clippedList']}")
    c.ok(rtl["controls"] > 3, f"{name}{tag}: controls were measured", str(rtl["controls"]))
    if rtl["brandLeft"] is not None and rtl["navLeft"] is not None:
        c.ok(rtl["brandLeft"] > rtl["navLeft"], f"{name}{tag}: the header is mirrored (brand right of the links)", f"brand {rtl['brandLeft']} nav {rtl['navLeft']}")
    heb = cdp.value("/[\\u0590-\\u05FF]/.test(document.getElementById('rtl-fixture-line').textContent) && /[\\u0590-\\u05FF]/.test(document.getElementById('rtl-fixture-heb').textContent)")
    c.ok(heb is True, f"{name}{tag}: the Hebrew date and Hebrew-calendar date come from Intl", json.dumps(fx, ensure_ascii=False) if not heb else "")
    c.ok(isinstance(fx, dict) and len(fx.get("days", [])) == 7, f"{name}{tag}: seven Hebrew weekday names")
    grid = cdp.value("(() => { const t = document.getElementById('rtl-fixture-grid').getBoundingClientRect(); return [Math.round(t.left), Math.round(t.right), innerWidth, getComputedStyle(document.getElementById('rtl-fixture-grid')).direction]; })()")
    c.ok(grid[0] >= 0 and grid[1] <= grid[2] and grid[3] == "rtl", f"{name}{tag}: the Hebrew month grid fits and runs right to left", str(grid))
    first_col = cdp.value("(() => { const ths = [...document.querySelectorAll('#rtl-fixture-grid th')].map((e) => Math.round(e.getBoundingClientRect().left)); return ths[0] > ths[6]; })()")
    c.ok(first_col is True, f"{name}{tag}: the first weekday column is on the right")


def main():
    shots = os.environ.get("SHOTS")
    if shots:
        Path(shots).mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="zp-rtl-")
    c = h.Checks("rtl-375")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Emulation.setTimezoneOverride", timezoneId="UTC")
        pin_id = cdp.call("Page.addScriptToEvaluateOnNewDocument", source=CLOCK % PIN)["identifier"]
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        c.ok(cdp.value(tg.SETUP, wait=True) is True, "test layout (twelve cards), key and place are set")
        cdp.sleep(1500)
        c.ok(cdp.value(tg.SETUP, wait=True) is True, "setup repeated after start-up")
        totals = {}
        for name, path, ready in SCREENS:
            check_screen(cdp, c, srv, totals, name, path, ready, shots)
        # Second instant, home only: swap the pinned clock for the Saturday one (a new document gets the new script).
        cdp.call("Page.removeScriptToEvaluateOnNewDocument", identifier=pin_id)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=CLOCK % PIN2)
        check_screen(cdp, c, srv, totals, *SCREENS[0], shots, tag=" (Saturday)")
        print("  summary (rtl):", json.dumps({k: {"overflow": v["overflow"], "text_overlap": v["overlap"], "tap_overlap": v["tap"], "clipped": v["clipped"], "scroll": f"{v['scrollW']}/{v['W']}"} for k, v in totals.items()}))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
