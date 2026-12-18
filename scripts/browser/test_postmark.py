#!/usr/bin/env python3
"""Headless Chrome: the Postmark on Today (ZP-DONE-FEEL) at 375 x 812 (WIDTH=1440 for wide).

Run: python3 -I scripts/browser/test_postmark.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Checks: Done on Now shows a bar with a round stamp holding today's day number, "Done: <title>" in a status region,
and an Undo button of at least 44 px that Tab reaches from the Now buttons; the bar is fixed, in the viewport, and the
page does not scroll sideways; text and Undo are at least 4.5:1 and the stamp 3:1 against the bar; the stamp animates
only when motion is allowed; Undo opens the task again and the piece still says open after a reload; a write that does
not reach the device keeps the task open (also in the piece) and the bar says so in an alert, and a later tick works.
Made-up words only; the diary stand-in is removed so the first task is Now.
"""
import base64
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_data as data
import today_fixture as fx

STATE = """(async (title) => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
  const t = log.fold(await p.handle('p-c-todo', 'todo', 'log').read()).filter((x) => x.text === title); return t.length === 1 ? (t[0].done ? 'done' : 'open') : 'missing:' + t.length; })"""
BAR = """(() => { const b = document.querySelector('.pm'); if (!b) return null; const r = b.getBoundingClientRect(); const u = b.querySelector('.pm-btn'); const ur = u ? u.getBoundingClientRect() : null;
  const s = b.querySelector('.pm-stamp'); const sv = b.querySelector('.pm-svg');
  return {kind: b.dataset.kind, role: b.getAttribute('role'), text: b.querySelector('.pm-t') ? b.querySelector('.pm-t').textContent : '', pos: getComputedStyle(b).position,
    inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, btn: u ? u.textContent : '', btnSize: ur ? [Math.round(ur.width), Math.round(ur.height)] : null,
    stamp: !!s, stampDay: sv ? sv.querySelector('.pm-day').textContent : '', stampHidden: sv ? sv.getAttribute('aria-hidden') : '', anim: s ? getComputedStyle(s).animationName : '',
    inline: b.querySelectorAll('[style]').length + (b.hasAttribute('style') ? 1 : 0), sw: document.documentElement.scrollWidth, W: innerWidth}; })()"""
# Contrast against the bar, computed from the real colours (the bar's ground, the Undo ink, the stamp ink, the text ink).
CONTRAST = """(() => { const b = document.querySelector('.pm'); const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, g) => { const x = lum(a), y = lum(g); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const g = getComputedStyle(b).backgroundColor;
  return {text: ratio(getComputedStyle(b.querySelector('.pm-t')).color, g), btn: ratio(getComputedStyle(b.querySelector('.pm-btn')).color, g), stamp: ratio(getComputedStyle(b.querySelector('.pm-stamp')).color, g)}; })()"""
TAB = ["Input.dispatchKeyEvent"]
BREAK = """(() => { window.__zpIdbBroken = true; if (window.__zpPatched) return true; window.__zpPatched = true; const real = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) { if (window.__zpIdbBroken && a[1] === 'readwrite') throw new DOMException('test', 'QuotaExceededError'); return real.apply(this, a); }; return true; })()"""


def key(cdp, name, code, vk):
    for kind in ("rawKeyDown", "keyUp"):
        cdp.call("Input.dispatchKeyEvent", type=kind, key=name, code=code, windowsVirtualKeyCode=vk)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"postmark-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-pm-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)
        cdp.value("""(async () => { const cl = await import('/js/lib/cal-list.js'); cl.list().forEach((x) => cl.remove(x.id)); return true; })()""", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?run=1#/")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.now-title') && document.querySelector('.now-title').textContent === 'Call the dentist'", timeout=25)), "Now holds the first task")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("document.querySelector('.pm') === null"), "no bar before a tick")
        # 0. The "Due:" reminder sits clear of the tab bar (or the side menu) and inside the screen (ZP-DUE-TOAST).
        cdp.value("(async () => { (await import('/js/lib/todo-toast.js')).show('Due: Water the made-up plant', () => {}); return true; })()", wait=True)
        t = cdp.value("""(() => { const a = document.querySelector('.toast').getBoundingClientRect(), b = document.querySelector('.tabbar').getBoundingClientRect();
          const apart = a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right;
          return {apart, inView: a.left >= 0 && a.right <= innerWidth && a.top >= 0 && a.bottom <= innerHeight, toast: [Math.round(a.left), Math.round(a.top), Math.round(a.right), Math.round(a.bottom)], tabs: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]}; })()""")
        c.ok(t["apart"] and t["inView"], "the Due reminder does not cover the tab bar and sits inside the screen", str(t))

        # 1. Done with motion allowed: the stamp, the words, Undo.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "no-preference"}])
        cdp.value("document.querySelector('.now [data-act=done]').click(); true")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.pm .pm-btn')", timeout=10)), "Done shows the postmark bar with Undo")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.toast')).visibility") == "hidden", "one bar at a time: the Due reminder waits while the postmark shows")
        cdp.value("(async () => { (await import('/js/lib/todo-toast.js')).hide(); return true; })()", wait=True)
        m = cdp.value(BAR)
        today_day = cdp.value("String(new Date().getDate())")
        c.ok(m["kind"] == "done" and m["role"] == "status" and m["text"] == "Done: Call the dentist", "the bar is a status that says Done and names the task", str(m))
        c.ok(m["stamp"] and m["stampDay"] == today_day and m["stampHidden"] == "true", "a round stamp with today's day, hidden from screen readers (the words say done)", str(m["stampDay"]))
        c.ok(m["btn"] == "Undo" and m["btnSize"][0] >= 44 and m["btnSize"][1] >= 44, "Undo is a button of at least 44 px", str(m["btnSize"]))
        c.ok(m["pos"] == "fixed" and m["inView"], "the bar is fixed and inside the screen", str(m["inView"]))
        c.ok(m["sw"] <= m["W"] and m["inline"] == 0, "no sideways scroll and no inline styles", f"{m['sw']} of {m['W']}")
        c.ok(m["anim"] != "none", "motion allowed: the stamp animates in", m["anim"])
        k = cdp.value(CONTRAST)
        c.ok(k["text"] >= 4.5 and k["btn"] >= 4.5 and k["stamp"] >= 3, "contrast: text and Undo 4.5:1, stamp 3:1", str(k))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"postmark-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        c.ok(cdp.value(STATE + "('Call the dentist')", wait=True) == "done", "the piece says the task is done")
        # Keyboard: Tab from the last Now button reaches Undo.
        cdp.value("(() => { const b = document.querySelectorAll('.now .now-acts a, .now .now-acts button'); b[b.length - 1].focus(); return true; })()")
        key(cdp, "Tab", "Tab", 9)
        order = cdp.value("""(() => { const all = [...document.querySelectorAll('a[href], button:not([disabled])')]; const b = document.querySelectorAll('.now .now-acts a, .now .now-acts button'); const i = all.indexOf(b[b.length - 1]);
          return {next: all[i + 1] ? all[i + 1].className + ':' + all[i + 1].textContent : '', tabindex: document.querySelector('.pm .pm-btn').tabIndex}; })()""")
        c.ok(order["next"] == "pm-btn:Undo" and order["tabindex"] == 0, "Undo is the next stop in the Tab order after the Now buttons", str(order))
        cdp.value("document.querySelector('.pm .pm-btn').focus(); true")

        # 2. Undo with the keyboard: the task is open again, and stays open after a reload.
        key(cdp, "Enter", "Enter", 13)
        cdp.value("document.activeElement.click && 0; true")
        got = h.wait_for(cdp, "document.querySelector('.pm') && document.querySelector('.pm .pm-btn') === null", timeout=8)
        if not got:   # a raw Enter does not always click in headless Chrome: click as a tap does
            cdp.value("document.querySelector('.pm .pm-btn').click(); true")
            got = h.wait_for(cdp, "document.querySelector('.pm') && document.querySelector('.pm .pm-btn') === null", timeout=8)
        c.ok(bool(got), "Undo replaces the bar with a quiet note")
        c.ok("Back on your list" in cdp.value("document.querySelector('.pm .pm-t').textContent"), "the note says the task is back")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.now-title').textContent === 'Call the dentist'", timeout=8)), "Now shows the task again")
        c.ok(cdp.value(STATE + "('Call the dentist')", wait=True) == "open", "the piece says open again")
        cdp.call("Page.navigate", url=srv.url + "?run=2#/")
        h.wait_for(cdp, "document.querySelector('.now-title') && document.querySelector('.now-title').textContent.length > 0", timeout=25)
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value(STATE + "('Call the dentist')", wait=True) == "open" and cdp.value("document.querySelector('.now-title').textContent") == "Call the dentist", "after a reload the task is still open (data restored)")
        c.ok(cdp.value("document.querySelector('.pm') === null"), "a reload leaves no bar behind")

        # 3. Reduced motion: the stamp is still.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        cdp.value("document.querySelector('.now [data-act=done]').click(); true")
        h.wait_for(cdp, "!!document.querySelector('.pm .pm-stamp')", timeout=10)
        c.ok(cdp.value("getComputedStyle(document.querySelector('.pm-stamp')).animationName") == "none", "reduced motion: the stamp does not animate")
        cdp.value("document.querySelector('.pm .pm-btn').click(); true")
        h.wait_for(cdp, "document.querySelector('.pm .pm-btn') === null", timeout=8)
        h.wait_for(cdp, "document.querySelector('.now-title').textContent === 'Call the dentist'", timeout=8)
        h.settle(cdp, 600, 8000)

        # 4. A write that does not reach the device: the task stays open and the bar says so.
        cdp.value(BREAK)
        title = cdp.value("document.querySelector('.now-title').textContent")
        cdp.value("document.querySelector('.now [data-act=done]').click(); true")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=fail]')", timeout=10)), "a failed save shows a message bar")
        h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=fail] .pm-btn')", timeout=5)
        f = cdp.value(BAR)
        c.ok(f["role"] == "alert" and f["text"] == f"Could not save. {title} is still open. Try again.", "the alert says in plain words that it was not saved and the task is still open", f["text"])
        c.ok(f["btnSize"] is not None and f["btnSize"][1] >= 44 and f["pos"] == "fixed" and f["inView"], "the message bar has a 44 px Dismiss and sits inside the screen", str(f["btnSize"]))
        h.settle(cdp, 500, 8000)
        c.ok(cdp.value(STATE + f"({title!r})", wait=True) == "open", "the piece still says the task is open")
        c.ok(cdp.value("document.querySelector('.now-title').textContent") == title and cdp.value("!!document.querySelector('.now [data-act=done]') && !document.querySelector('.now [data-act=done]').disabled"), "the task is still on Now and Done can be pressed again")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"postmark-fail-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # Storage works again: Done now succeeds.
        cdp.value("window.__zpIdbBroken = false; true")
        cdp.value("""(async () => { const s = await import('/js/lib/save-state.js'); await s.retryAll(); return true; })()""", wait=True)
        cdp.value("document.querySelector('.pm .pm-btn:last-child').click(); true")
        c.ok(cdp.value("document.querySelector('.pm') === null"), "Dismiss closes the message")
        cdp.value("document.querySelector('.now [data-act=done]').click(); true")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=done]')", timeout=10)), "once storage works, Done shows the postmark again")
        h.settle(cdp, 500, 8000)
        c.ok(cdp.value(STATE + f"({title!r})", wait=True) == "done", "and the piece says done")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
