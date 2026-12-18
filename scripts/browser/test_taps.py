#!/usr/bin/env python3
"""Headless Chrome: taps and the add flow (ZP-D2) at 375 x 812 (WIDTH=1440 for wide).

Run: python3 -I scripts/browser/test_taps.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Checks, on Calendar, Lists, More and Settings: every control is a 44 by 44 px target (a checkbox, radio or file picker counts through
its label, a switch through its ::after area, as test_targets.py does); the round add button on Calendar sits in the top row, clear of the
month grid at the top and at the end of the page; text inside a chart is at least 11 px as drawn; a task added from Today
says which list and day it went to, and Today does not say "A clear day" while a later task exists; the first run is sent
only from the start page and a skip is remembered; Escape closes the add-event form, returns focus to the add button, and
asks before it drops typed text.
"""
import base64
import os
import tempfile
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_fixture as fx

MIN = 44
TARGETS = r"""(() => {
  const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]';
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || n.hidden) return false; } return true; };
  const out = [];
  for (const el of document.querySelectorAll(SEL)) {
    if (!vis(el)) continue;
    let r = el.getBoundingClientRect();
    if (el.matches('input[type=checkbox], input[type=radio], input[type=file]')) {   // the label is the target
      const ls = [...(el.labels || [])]; const own = el.closest('label'); if (own && !ls.includes(own)) ls.push(own);
      for (const l of ls) { const q = l.getBoundingClientRect(); if (q.width * q.height > r.width * r.height) r = q; }
    }
    const a = getComputedStyle(el, '::after');
    if (a.content !== 'none' && a.position === 'absolute') { const w = parseFloat(a.width), hh = parseFloat(a.height); if (!isNaN(w) && !isNaN(hh)) r = { width: Math.max(r.width, w), height: Math.max(r.height, hh) }; }
    if (r.width < 43.9 || r.height < 43.9) out.push([el.tagName.toLowerCase(), String(el.className).slice(0, 24), (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20), Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]);
  }
  return out;
})()"""
SVGTEXT = r"""(() => [...document.querySelectorAll('svg text')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => {
  const m = t.getScreenCTM(); return Math.round(parseFloat(getComputedStyle(t).fontSize) * (m ? m.a : 1) * 10) / 10; }))()"""
RECTS = r"""(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
  return { fab: q('.cal-add'), grid: q('.cal-grid'), tabs: q('.tabs, nav, .tabbar'), H: innerHeight }; })()"""
LAYOUT = """(async () => {
  const secrets = await import('/js/lib/secrets.js'); await secrets.ready(); await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('todo'), mk('calendar'), mk('budget'), mk('shopping')]});
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
  const day = log.todayYmd();
  for (const [cat, minor] of [['food', 4500], ['home', 12000], ['transport', 2300]]) {
    await pieces.handle('p-c-budget', 'budget', 'log').update((cur) => log.append(cur || log.emptyLog(), {op: 'add', id: log.newId(), item: {kind: 'exp', date: day, minor, cur: 'CHF', cat, note: '', monthly: false}}));
  }
  return true;
})()"""
TYPE = """((v) => { const i = document.querySelector('.page:not([hidden]) .qa-text'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })"""
SETDATE = """((n) => { const log = null; const d = new Date(); d.setDate(d.getDate() + n); const p = (x) => String(x).padStart(2, '0');
  const i = document.querySelector('.page:not([hidden]) .qa-date'); i.value = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; i.dispatchEvent(new Event('input', {bubbles: true})); return i.value; })"""
NOW = "({title: document.querySelector('.page:not([hidden]) .now-title').textContent, sub: document.querySelector('.page:not([hidden]) .now-sub').textContent, status: document.querySelector('.page:not([hidden]) .qa-preview').textContent})"


def shot(cdp, name):
    if os.environ.get("SHOTS"):
        Path(os.environ["SHOTS"], f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def go(cdp, srv, route, tag):
    cdp.call("Page.navigate", url=srv.url + f"?r={tag}#/{route}")
    h.wait_for(cdp, "!!document.querySelector('.cal-grid')" if route == "calendar" else "!!document.querySelector('.page:not([hidden]) h1, .page:not([hidden]) .wcard, .page:not([hidden]) .card')")
    h.settle(cdp, 700, 8000)
    cdp.value("document.querySelectorAll('details').forEach((d) => { d.open = true; }); window.scrollTo(0, 0); true")


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"taps-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-taps-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        # 1. A fresh profile: a link to another page is not sent to the first run; the start page is; a skip is remembered.
        cdp.call("Page.navigate", url=srv.url + "#/calendar")
        h.settle(cdp, 1200, 8000)
        c.ok(cdp.value("location.hash") == "#/calendar", "a link to the Calendar opens the Calendar on a fresh profile", str(cdp.value("location.hash")))
        cdp.call("Page.navigate", url=srv.url + "?s=1#/")
        h.wait_for(cdp, "location.hash === '#/quiz' && !!document.querySelector('[data-skip]')")
        c.ok(cdp.value("location.hash") == "#/quiz", "the start page of a fresh profile shows the first run")
        cdp.value("document.querySelector('[data-skip]').click(); true")
        h.settle(cdp, 800, 5000)
        c.ok(cdp.value("location.hash") == "#/", "Skip leaves for Today", str(cdp.value("location.hash")))
        for route in ("", "calendar", "lists", "more"):
            cdp.call("Page.navigate", url=srv.url + f"?k={route or 'x'}#/{route}")
            h.settle(cdp, 900, 8000)
            c.ok(cdp.value("location.hash") == f"#/{route}", f"after a skip, #/{route} stays where it is", str(cdp.value("location.hash")))
        # 2. Layout and data for the pages.
        cdp.value(LAYOUT, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(LAYOUT, wait=True)
        for route in ("calendar", "lists", "more", "settings"):
            go(cdp, srv, route, f"t-{route}")
            small = cdp.value(TARGETS)
            for e in small[:20]:
                print(f"     small: {e}")
            c.ok(small == [], f"/{route}: every control is a 44 by 44 px target", str(len(small)))
            shot(cdp, f"taps-{route}-{width}")
            if route == "more":
                sizes = cdp.value(SVGTEXT)
                c.ok(bool(sizes) and min(sizes) >= 11, "/more: text in the budget chart is at least 11 px as drawn", str(sizes))
        # 3. The add button clears the month grid and stays reachable.
        go(cdp, srv, "calendar", "fab")
        r = cdp.value(RECTS)
        c.ok(r["fab"] is not None and r["grid"] is not None, "the Calendar page has the add button and the month grid", str(r))
        if r["fab"] and r["grid"]:
            overlap = lambda a, b: a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]
            c.ok(not overlap(r["fab"], r["grid"]), "the add button does not cover the month grid (top of the page)", str(r))
            c.ok(0 <= r["fab"][1] and r["fab"][3] <= r["H"] and r["fab"][2] - r["fab"][0] >= 44 and r["fab"][3] - r["fab"][1] >= 44, "the add button is a 44 px target on the first screen", str(r["fab"]))
            cdp.value("window.scrollTo(0, document.documentElement.scrollHeight); true")
            h.settle(cdp, 300, 3000)
            r2 = cdp.value(RECTS)
            c.ok(not overlap(r2["fab"], r2["grid"]) if r2["grid"] and r2["fab"] else False, "nothing floats over the month grid at the end of the page", str(r2))
            cdp.value("window.scrollTo(0, 0); true")
            # 4. Escape on the add-event form.
            cdp.value("document.querySelector('.cal-add').click(); true")
            h.settle(cdp, 300, 3000)
            c.ok(cdp.value("!!document.querySelector('.cal-form') && document.activeElement.id === 'cf-title'"), "the add button opens the form with the title focused")
            cdp.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape", windowsVirtualKeyCode=27)
            cdp.call("Input.dispatchKeyEvent", type="keyUp", key="Escape", code="Escape", windowsVirtualKeyCode=27)
            h.settle(cdp, 300, 3000)
            c.ok(cdp.value("!document.querySelector('.cal-form')"), "Escape closes an empty form")
            c.ok(cdp.value("document.activeElement.classList.contains('cal-add')"), "focus returns to the add button", str(cdp.value("document.activeElement.className")))
            cdp.value("document.querySelector('.cal-add').click(); true")
            h.settle(cdp, 300, 3000)
            cdp.value("(() => { const i = document.getElementById('cf-title'); i.value = 'Dentist'; i.dispatchEvent(new Event('input', {bubbles: true})); window.__ask = 0; window.confirm = () => { window.__ask++; return window.__yes === true; }; return true; })()")
            for _ in range(1):
                cdp.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape", windowsVirtualKeyCode=27)
                cdp.call("Input.dispatchKeyEvent", type="keyUp", key="Escape", code="Escape", windowsVirtualKeyCode=27)
            h.settle(cdp, 300, 3000)
            c.ok(cdp.value("window.__ask") == 1 and cdp.value("document.getElementById('cf-title').value") == "Dentist", "Escape with typed text asks, and a no keeps the form and the text")
            cdp.value("window.__yes = true; true")
            cdp.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape", windowsVirtualKeyCode=27)
            cdp.call("Input.dispatchKeyEvent", type="keyUp", key="Escape", code="Escape", windowsVirtualKeyCode=27)
            h.settle(cdp, 300, 3000)
            c.ok(cdp.value("!document.querySelector('.cal-form')") and cdp.value("document.activeElement.classList.contains('cal-add')"), "a yes closes it and focus returns to the add button")
        # 5. The add flow on Today: no calendar link, so nothing else is lined up.
        cdp.value("(async () => { const st = await import('/js/lib/store.js'); st.set('layout', {schema: 1, mode: 'stack', cards: [{cid: 'c-todo', pieceId: null, type: 'todo', collapsed: false, size: 'compact', span: 1, config: {}}]}); return true; })()", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?add=1#/")
        h.wait_for(cdp, "!!document.querySelector('.qa') && document.querySelector('.now-title').textContent.length > 0")
        h.settle(cdp, 600, 6000)
        c.ok(cdp.value(NOW)["title"] == "A clear day", "an empty Today says a clear day", str(cdp.value(NOW)))
        cdp.value(TYPE + "('Dentist')")
        cdp.value(SETDATE + "(20)")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.settle(cdp, 700, 8000)
        s = cdp.value(NOW)
        c.ok("To-do" in s["status"] and "due" in s["status"] and "Dentist" in s["status"], "adding says which list and which day it went to", s["status"])
        c.ok(s["title"] != "A clear day" and "Dentist" in s["sub"] and s["sub"].startswith("Next:"), "Today names the next task instead of a clear day", str(s))
        shot(cdp, f"taps-add-{width}")
        cdp.value(TYPE + "('Pay rent')")
        cdp.value(SETDATE + "(3)")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.settle(cdp, 700, 8000)
        s = cdp.value(NOW)
        c.ok(s["title"] == "Pay rent", "a task due within the week is shown as the next thing", str(s))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
