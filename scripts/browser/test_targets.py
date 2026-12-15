#!/usr/bin/env python3
"""Headless Chrome: touch targets, names, keyboard path, focus styles and safe-area insets at 375 px (ZP-A11Y1).

Run: python3 -I scripts/browser/test_targets.py   (needs Chrome; CHROME=path to override)
     LIST=1 prints every failing control; SHOTS=dir saves a screenshot per screen (also DARK=1 for dark mode).
Screens: first-visit quiz (fresh profile, every step), Home with all twelve cards open (counted per card, so
Calendar and Tools have their own line), News, Settings, and the Phone Checkup page.
Per screen it lists every visible control (links, buttons, fields, role and tabindex elements) and counts:
  small     hit area under 44 by 44 CSS px (a field's label counts with it; a link inside running text is
            exempt and counted on its own line, as WCAG 2.5.8 allows)
  unnamed   no accessible name (aria-label, aria-labelledby, label, text, alt, title)
  unreached Tab never lands on it
  nofocus   no visible change (outline, shadow, border, background, text colour) when it has focus
  inset     a control inside the 47 px top or 34 px bottom safe area (Emulation.setSafeAreaInsetsOverride)
The test fails on any small, unnamed or unreached control and on any inset overlap.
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
import test_news_screen as news   # the same fetch stub: feeds and a place photo, no network

CARDS = ["glance", "weather", "calendar", "todo", "notes", "shopping", "budget", "mycal", "news", "calm", "stocks", "tools"]
SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js');
  await s.ready();
  await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const cards = %s.map((t) => ({cid: 'c-' + t, pieceId: null, type: t, collapsed: false, size: 'full', span: 1, config: {}}));
  st.set('layout', {schema: 1, mode: 'stack', cards});
  return true;
})()""" % str(CARDS)

# Everything below runs in the page. Returns one record per visible control.
MEASURE = r"""(() => {
  const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=checkbox], [role=switch], [role=menuitem], [role=option], [tabindex]';
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || n.hidden || n.inert) return false;
    }
    return true;
  };
  const text = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const name = (el) => {
    const a = el.getAttribute('aria-label'); if (a && a.trim()) return a.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { const t = lb.split(/\s+/).map((i) => { const x = document.getElementById(i); return x ? text(x) : ''; }).join(' ').trim(); if (t) return t; }
    if (el.labels && el.labels.length) { const t = [...el.labels].map(text).join(' ').trim(); if (t) return t; }
    const tag = el.tagName;
    if (tag === 'INPUT' && ['button', 'submit', 'reset'].includes(el.type) && el.value) return el.value;
    if (tag === 'INPUT' && el.type === 'image' && el.alt) return el.alt;
    const t = text(el); if (t) return t;
    const img = el.querySelector('img[alt]'); if (img && img.alt.trim()) return img.alt.trim();
    const svg = el.querySelector('svg title'); if (svg && text(svg)) return text(svg);
    const ti = el.getAttribute('title'); if (ti && ti.trim()) return ti.trim();
    return '';
  };
  const inline = (el) => {
    if (el.tagName !== 'A') return false;
    const p = el.parentElement;
    if (!p || getComputedStyle(el).display !== 'inline') return false;
    const own = [...p.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('').length;
    return own > 0;
  };
  // A control may grow its tap area with an absolutely placed ::after (the .f-tap and .u-tap switches).
  const grown = (el, r) => {
    const cs = getComputedStyle(el, '::after');
    if (cs.content === 'none' || cs.position !== 'absolute') return r;
    const px = (v) => (/px$/.test(v) ? parseFloat(v) : NaN);
    const w = px(cs.width), h = px(cs.height);   // used size of the pseudo-element
    if (Number.isNaN(w) || Number.isNaN(h)) return r;
    return {width: Math.max(r.width, w), height: Math.max(r.height, h)};
  };
  const rectOf = (el) => {
    let r = grown(el, el.getBoundingClientRect());
    const labels = el.labels && el.labels.length ? [...el.labels] : [];
    const own = el.closest('label');
    if (own && !labels.includes(own)) labels.push(own);
    for (const l of labels) { const q = l.getBoundingClientRect(); if (q.width * q.height > r.width * r.height) r = q; }
    return r;
  };
  const focusable = (el) => !el.disabled && el.tabIndex >= 0 && !(el.tagName === 'INPUT' && el.type === 'hidden');
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(SEL)) {
    if (seen.has(el) || !vis(el)) continue;
    if (el.getAttribute('tabindex') === '-1' && !el.matches('a[href], button, input, select, textarea, summary, [role]')) continue;
    seen.add(el);
    if (el.tagName === 'INPUT' && el.type === 'radio' && el.closest('[role=radiogroup]') == null && false) continue;
    const r = rectOf(el);
    const card = el.closest('.wcard');
    let fixed = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') { fixed = true; break; } }
    const own = el.getBoundingClientRect();
    out.push({
      i: out.length, tag: el.tagName.toLowerCase(), cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).slice(0, 40),
      name: name(el).slice(0, 40), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
      inline: inline(el), card: card ? card.dataset.cid : '', focusable: focusable(el), fixed,
      top: Math.round(own.top), bottom: Math.round(own.bottom),
    });
  }
  window.__els = [...seen];
  return out;
})()"""

KEY_TAB = dict(type="keyDown", key="Tab", code="Tab", windowsVirtualKeyCode=9, nativeVirtualKeyCode=9)
KEY_UP = dict(type="keyUp", key="Tab", code="Tab", windowsVirtualKeyCode=9, nativeVirtualKeyCode=9)

SNAP_JS = r"""(() => {
  const props = ['outlineStyle', 'outlineWidth', 'boxShadow', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor', 'backgroundColor', 'color', 'textDecorationLine', 'opacity'];
  const el = document.activeElement;
  const i = window.__els.indexOf(el);
  if (i >= 0) {
    const cs = getComputedStyle(el);
    const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
    // One focus stop with a visible change is enough (a date field has several stops; the last is its picker button).
    window.__chg[i] = window.__chg[i] || ring || props.map((p) => cs[p]).join('|') !== window.__before[i];
  }
  return i;
})()"""

BEFORE_JS = r"""(() => {
  const props = ['outlineStyle', 'outlineWidth', 'boxShadow', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor', 'backgroundColor', 'color', 'textDecorationLine', 'opacity'];
  window.__before = {};
  window.__chg = {};
  window.__els.forEach((el, i) => { const cs = getComputedStyle(el); window.__before[i] = props.map((p) => cs[p]).join('|'); });
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  window.scrollTo(0, 0);
  document.body.focus();
  return true;
})()"""


def tab_walk(cdp, count):
    """Press Tab until focus wraps to the first control (at most 2 x count + 50 presses); return the set of element indexes reached."""
    cdp.value(BEFORE_JS)
    reached = set()
    for _ in range(2 * count + 50):   # ends on the wrap, not on a guessed margin (CI run of PR 133 missed the last control with a margin of 5)
        cdp.call("Input.dispatchKeyEvent", **KEY_TAB)
        cdp.call("Input.dispatchKeyEvent", **KEY_UP)
        i = cdp.value(SNAP_JS)
        if os.environ.get("DEBUG"):
            print("    tab ->", i, cdp.value("document.activeElement.tagName + '.' + document.activeElement.className"))
        if isinstance(i, int) and i >= 0:
            if i in reached and len(reached) > 1 and i == min(reached):
                break   # wrapped around to the first control
            reached.add(i)
    return reached


def screen(cdp, c, label, listing):
    """Measure the current page; print the counts; return the failing totals."""
    h.settle(cdp, 500)
    cdp.value("document.querySelectorAll('details').forEach((d) => { d.open = true; }); window.scrollTo(0, 0); true")   # open every fold: all controls count
    els = cdp.value(MEASURE)
    if not isinstance(els, list):
        c.ok(False, f"{label}: measuring", str(els))
        return
    reached = tab_walk(cdp, len(els))
    focusable = [e for e in els if e["focusable"]]
    unreached = [e for e in focusable if e["i"] not in reached]
    looks = cdp.value("Object.keys(window.__chg).filter((k) => !window.__chg[k]).map(Number)") or []
    small = [e for e in els if (e["w"] < 43.5 or e["h"] < 43.5) and not e["inline"]]
    inl = [e for e in els if e["inline"] and (e["w"] < 43.5 or e["h"] < 43.5)]
    unnamed = [e for e in els if not e["name"]]
    inset = [e for e in els if e["top"] < 46.5 or (e["fixed"] and e["bottom"] > cdp.value("innerHeight") - 33.5)]
    nofocus = [e for e in els if e["i"] in looks]
    cards = {}
    for e in small:
        cards[e["card"] or "-"] = cards.get(e["card"] or "-", 0) + 1
    print(f"  {label}: {len(els)} controls | small {len(small)} | inline links exempt {len(inl)} | unnamed {len(unnamed)} | "
          f"Tab reached {len(focusable) - len(unreached)} of {len(focusable)} | no focus change {len(nofocus)} | in insets {len(inset)}")
    per = {}
    for e in els:
        per[e["card"] or "-"] = per.get(e["card"] or "-", 0) + 1
    if len(per) > 2:
        print("    controls by card:", ", ".join(f"{k}={v}" for k, v in sorted(per.items())))
    if cards:
        print("    small by card:", ", ".join(f"{k}={v}" for k, v in sorted(cards.items())))
    if listing or small or unnamed or unreached or inset:   # a failing screen always names its controls (the CI log has no other detail)
        for e in els:
            if not e["focusable"]:
                print(f"    not tabbable (tabindex -1 or disabled): {e['card'] or '-'} <{e['tag']} .{e['cls']}> '{e['name']}'")
        for tag, rows in (("small", small), ("unnamed", unnamed), ("unreached", unreached), ("nofocus", nofocus), ("inset", inset)):
            for e in rows[:60]:
                print(f"    {tag}: {e['card'] or '-'} <{e['tag']} .{e['cls']}> '{e['name']}' {e['w']}x{e['h']} top={e['top']}")
    if os.environ.get("NEAR"):
        for e in sorted(els, key=lambda e: min(e["w"], e["h"]))[:12]:
            print(f"    near: {e['card'] or '-'} <{e['tag']} .{e['cls']}> '{e['name']}' {e['w']}x{e['h']}")
    c.ok(not small, f"{label}: no control under 44 by 44 px", str(len(small)))
    c.ok(not unnamed, f"{label}: every control has a name", str(len(unnamed)))
    c.ok(not unreached, f"{label}: Tab reaches every control", f"{len(unreached)} missed")
    c.ok(not inset, f"{label}: nothing inside the 47 px top or 34 px bottom inset", str(len(inset)))
    c.ok(not nofocus, f"{label}: every control shows focus", str(len(nofocus)))
    return {"small": len(small), "unnamed": len(unnamed), "unreached": len(unreached), "nofocus": len(nofocus), "inset": len(inset)}


def shoot(cdp, shots, name):
    if shots:
        data = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]
        Path(shots, f"{name}.png").write_bytes(base64.b64decode(data))


def run(fontcss):
    shots = os.environ.get("SHOTS")
    listing = bool(os.environ.get("LIST"))
    width = int(os.environ.get("WIDTH", "375"))
    tmp = tempfile.mkdtemp(prefix="zp-targets-")
    c = h.Checks("targets-monospace" if fontcss else "targets")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        if os.environ.get("DARK"):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        if fontcss:   # text-metric variation: the CI machine has other fonts, and a size must not depend on them
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source="document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = %s; document.head.appendChild(s); });" % json.dumps(fontcss))
        # 1. First visit: a fresh profile goes to the quiz. Walk every step.
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "location.hash === '#/quiz' && !!document.querySelector('.qz')")
        c.ok(cdp.value("location.hash") == "#/quiz", "a fresh profile starts at the quiz", str(cdp.value("location.hash")))
        # ZP-UI6: the first run (a fresh profile), then the older quiz that Settings still opens at #/quiz.
        for label, tag in (("first visit", "quiz"), ("older quiz", "oldquiz")):
            if tag == "oldquiz":
                cdp.value("(async () => (await import('/js/lib/store.js')).set('quiz', {state: 'skipped', at: Date.now()}))()", wait=True)
                cdp.call("Page.navigate", url=srv.url + "?old=1#/quiz")
                h.wait_for(cdp, "!!document.querySelector('.qz')")
            for step in range(1, 12):
                if not cdp.value("!!document.querySelector('.qz')"):
                    break
                screen(cdp, c, f"{label}, screen {step}", listing)
                shoot(cdp, shots, f"{tag}-{step}")
                # Answer: a choice button, else a field screen (type nothing), else the final "Show me" button.
                went = cdp.value("""(() => {
                  const q = (s) => document.querySelector(s);
                  if (q('.fr [data-main]')) { q('.fr [data-main]').click(); return 'main'; }   // ZP-UI6: the four-step first run
                  if (q('.qz-opt')) { q('.qz-opt').click(); return 'opt'; }
                  if (q('[data-next]')) { q('[data-next]').click(); return 'next'; }
                  if (q('.qz-form')) { q('.qz-form [type=submit]').click(); return 'form'; }
                  return 'end';
                })()""")
                if went == "end":
                    break
                h.settle(cdp, 300)
        cdp.value("(async () => (await import('/js/lib/store.js')).set('quiz', {state: 'skipped', at: Date.now()}))()", wait=True)
        # 2. Home with all twelve cards open.
        cdp.call("Page.navigate", url=srv.url + "?seed=1#/")
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        c.ok(cdp.value(SETUP, wait=True) is True, "test layout (twelve cards), key and place are set")
        h.settle(cdp, 800)
        c.ok(cdp.value(SETUP, wait=True) is True, "setup repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?again=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12")
        h.settle(cdp, 1000)
        c.ok(cdp.value("document.querySelectorAll('.wcard').length") >= 12, "Home shows the twelve cards", str(cdp.value("document.querySelectorAll('.wcard').length")))
        # Give the list cards two rows each (typed through the real forms), so row controls are measured too.
        for cid in ("c-todo", "c-shopping"):
            for word in ("first", "second"):
                cdp.value(f"""(() => {{ const f = document.querySelector('[data-cid={cid}] form'); if (!f) return false;
                  const i = f.querySelector('input[type=text], input:not([type])'); i.value = '{word} item'; i.dispatchEvent(new Event('input', {{bubbles: true}}));
                  f.requestSubmit(); return true; }})()""")
                h.settle(cdp, 300)
        cdp.value("(() => { const t = document.querySelector('[data-cid=c-todo] input[data-act=tick]'); if (t) t.click(); return true; })()")
        h.settle(cdp, 300)
        rows = cdp.value("[document.querySelectorAll('[data-cid=c-todo] .td-row').length, document.querySelectorAll('[data-cid=c-shopping] li').length]")
        c.ok(rows and rows[0] == 2 and rows[1] >= 2, "to-do and shopping cards hold two rows each", str(rows))
        screen(cdp, c, "Home (twelve cards)", listing)
        shoot(cdp, shots, "home")
        # Fixed bars: the reminder toast (bottom) and the "Not saved" bar (top) must sit inside the 34 and 47 px insets.
        cdp.value("""(async () => {
          (await import('/js/lib/todo-toast.js')).show('Reminder: first item is due', () => {});
          (await import('/js/lib/save-state.js')).markFailed('probe', async () => false, 'test');
          return true; })()""", wait=True)
        h.settle(cdp, 300)
        bars = cdp.value("""(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(innerHeight - b.bottom)]; };
          return {toast: r('.toast'), save: r('.save-bar')}; })()""")
        c.ok(bars and bars["toast"] and bars["toast"][1] >= 34, "toast sits above the 34 px bottom inset", str(bars))
        c.ok(bars and bars["save"] and bars["save"][0] >= 47, "Not saved bar sits below the 47 px top inset", str(bars))
        cdp.value("(async () => { (await import('/js/lib/todo-toast.js')).hide(); (await import('/js/lib/save-state.js')).markOk('probe'); return true; })()", wait=True)
        # 3. News, Settings.
        for label, hash_, ready in (("News", "#/news", "document.querySelectorAll('.nws-story').length > 0"),
                                    ("Settings", "#/settings", "!!document.querySelector('#screen h1, #screen h2')")):
            cdp.call("Page.navigate", url=srv.url + f"?r={label}{hash_}")
            h.wait_for(cdp, ready)
            screen(cdp, c, label, listing)
            shoot(cdp, shots, label.lower())
        # 4. Phone Checkup (its own page).
        cdp.call("Page.navigate", url=srv.url + "checkup/")
        h.wait_for(cdp, "document.querySelectorAll('#ck-form select, #ck-form button, #ck-form input').length > 0")
        screen(cdp, c, "Checkup", listing)
        shoot(cdp, shots, "checkup")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
    return c.bad


def main():
    # Pass 1 as shipped; pass 2 with every font forced to monospace (FONTCSS=... replaces it for a one-off try).
    bad = run("") + run(os.environ.get("FONTCSS") or "* { font-family: monospace !important }")
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
