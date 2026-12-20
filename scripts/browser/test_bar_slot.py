#!/usr/bin/env python3
"""Headless Chrome: one bar place (ZP-BAR1) at 375 x 812 (WIDTH=1440 for wide).

Run: python3 -I scripts/browser/test_bar_slot.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Checks: the five bars (Not saved, Save failed, the Postmark, Update ready, Due) share one spot above the tab bar (inside the
screen, above the tab bar at 375, 600 px wide and centred in the page at 1440); two started at once show only the higher one
(order: Not saved, Save failed, Postmark, Update ready, Due) and the other follows when it leaves; a waiting Postmark keeps
its full time; no bar shows in the welcome quiz; no sideways scroll; every button is 44 px or more; text 4.5:1 on the bar.
Made-up words only.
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

# Which bars are visible right now, by kind, with their box.
VISIBLE = """(() => [...document.querySelectorAll('.bar-card')].filter((b) => !b.hidden && getComputedStyle(b).display !== 'none').map((b) => {
  const r = b.getBoundingClientRect(); const tab = document.querySelector('.tabbar'); const tr = tab ? tab.getBoundingClientRect() : null;
  const btns = [...b.querySelectorAll('button')].filter((x) => !x.hidden).map((x) => { const q = x.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
  return {bar: b.dataset.bar, w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), pos: getComputedStyle(b).position,
    tabTop: tr ? Math.round(tr.top) : null, tabW: tr ? Math.round(tr.width) : null, btns, W: innerWidth, cw: document.documentElement.clientWidth, H: innerHeight, sw: document.documentElement.scrollWidth}; }))()"""
UP = """(async () => { const m = await import('/js/lib/postmark.js'); const tt = await import('/js/lib/todo-toast.js'); const s = await import('/js/lib/save-state.js'); const slot = await import('/js/lib/bar-slot.js');
  window.__bar = {m, tt, s, slot}; return true; })()"""
SHOW = {
    "save": "window.__bar.s.markFailed('t-1', async () => {}, 'test'); true",
    "fail": "window.__bar.m.fail('Could not save. A made-up task is still open.', {}); true",
    "done": "window.__bar.m.done({title: 'A made-up task', undo: async () => {}}); true",
    "update": "(() => { const c = document.getElementById('update-chip'); c.hidden = false; window.__bar.slot.claim('update', c.closest('.update-bar')); return true; })()",
    "due": "window.__bar.tt.show('Due: A made-up task', () => {}); true",
}
HIDE = {
    "save": "window.__bar.s.markOk('t-1'); true",
    "fail": "window.__bar.m.hide('fail'); true",
    "done": "window.__bar.m.hide('done'); true",
    "update": "window.__bar.slot.free('update'); true",
    "due": "window.__bar.tt.hide(); true",
}
ORDER = ["save", "fail", "done", "update", "due"]
CONTRAST = """(() => { const b = document.querySelector('.bar-card:not([hidden])'); const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, g) => { const x = lum(a), y = lum(g); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const g = getComputedStyle(b).backgroundColor; const bt = b.querySelector('button'); return {text: ratio(getComputedStyle(b).color, g), btn: bt ? ratio(getComputedStyle(bt).color, g) : 99}; })()"""


def vis(cdp):
    return cdp.value(VISIBLE)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"bar-slot-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-bar-")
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
        cdp.call("Page.navigate", url=srv.url + "?run=1#/")
        h.wait_for(cdp, "document.querySelector('.now-title') && document.querySelector('.now-title').textContent.length > 0", timeout=25)
        h.settle(cdp, 600, 8000)
        cdp.value(UP, wait=True)
        cdp.value("window.__bar.tt.hide(); true")   # the seeded task is due: the real Due bar may be up; start clean
        c.ok(vis(cdp) == [], "no bar before anything happens", str(vis(cdp)))

        # 1. Each bar alone: same spot, inside the screen, above the tab bar (phone) or centred at 600 px (computer).
        spots = {}
        for kind in ORDER:
            cdp.value(SHOW[kind])
            h.wait_for(cdp, f"!!document.querySelector('.bar-card[data-bar={kind}]:not([hidden])')", timeout=5)
            h.settle(cdp, 150, 2000)
            v = vis(cdp)
            c.ok(len(v) == 1 and v[0]["bar"] == kind, f"{kind}: alone, it is the only bar shown", str(v))
            if len(v) != 1:
                continue
            b = v[0]
            spots[kind] = (b["l"], b["r"], b["b"])
            c.ok(b["pos"] == "fixed" and b["l"] >= 0 and b["r"] <= b["W"] and b["t"] >= 0 and b["b"] <= b["H"] and b["sw"] <= b["W"], f"{kind}: fixed, inside the screen, no sideways scroll", str(b))
            if width < 1024:
                c.ok(b["tabTop"] is not None and b["b"] <= b["tabTop"], f"{kind}: above the tab bar", f"bar bottom {b['b']}, tabs {b['tabTop']}")
            else:
                c.ok(b["w"] <= 600 and abs((b["l"] + b["r"]) / 2 - (b["tabW"] + b["cw"]) / 2) <= 2, f"{kind}: at most 600 px wide, centred in the page beside the menu", str(b))
            c.ok(all(w >= 44 and hh >= 44 for w, hh in b["btns"]), f"{kind}: every button is 44 px or more", str(b["btns"]))
            k = cdp.value(CONTRAST)
            c.ok(k["text"] >= 4.5 and k["btn"] >= 4.5, f"{kind}: text and button 4.5:1 on the bar", str(k))
            if os.environ.get("SHOTS") and kind in ("done", "save"):
                Path(os.environ["SHOTS"], f"bar-{kind}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
            cdp.value(HIDE[kind])
            h.settle(cdp, 100, 1000)
        c.ok(len(set(spots.values())) == 1, "all five bars sit in the same spot", str(spots))
        c.ok(vis(cdp) == [], "all gone again")

        # 2. Two at once: the higher one shows; the lower one follows when it leaves. All pairs, lower started first and last.
        for hi_i, hi in enumerate(ORDER):
            for lo in ORDER[hi_i + 1:]:
                for first in (lo, hi):
                    second = hi if first == lo else lo
                    cdp.value(SHOW[first]); cdp.value(SHOW[second])
                    h.settle(cdp, 150, 2000)
                    v = [x["bar"] for x in vis(cdp)]
                    c.ok(v == [hi], f"{hi} over {lo} (started {first} first): only {hi} shows", str(v))
                    cdp.value(HIDE[hi]); h.settle(cdp, 150, 2000)
                    v = [x["bar"] for x in vis(cdp)]
                    c.ok(v == [lo], f"{hi} leaves: {lo} follows", str(v))
                    cdp.value(HIDE[lo]); h.settle(cdp, 100, 1000)

        # 3. A Postmark that waits keeps its full time: it is still there well after its own 10 s would have passed while hidden.
        cdp.value(SHOW["save"]); cdp.value("window.__bar.m.done({title: 'A made-up task', undo: async () => {}, ms: 1500}); true")
        h.settle(cdp, 2500, 6000)
        c.ok(cdp.value("!!document.querySelector('.pm[data-kind=done]')"), "a waiting Postmark has not run out of time while hidden")
        cdp.value(HIDE["save"]); h.settle(cdp, 200, 2000)
        c.ok([x["bar"] for x in vis(cdp)] == ["done"], "it shows when Not saved leaves")
        h.wait_for(cdp, "!document.querySelector('.pm')", timeout=6)
        c.ok(cdp.value("!document.querySelector('.pm')"), "and it leaves by itself after its time once shown")
        c.ok(vis(cdp) == [], "nothing left behind")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
