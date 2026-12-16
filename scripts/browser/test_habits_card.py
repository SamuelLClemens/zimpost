#!/usr/bin/env python3
"""Headless Chrome: the Habits card (E5) at 375 and 1280 px (WIDTH=1280), right to left with RTL=1.

Run: python3 -I scripts/browser/test_habits_card.py   (needs Chrome; about 20 s). Synthetic data only;
SHOTS=dir saves screens. Real taps and typed text: add a habit, tick today and yesterday (streak 2),
a reload keeps both, a half-typed habit counts as unsaved, Remove needs two taps, no sideways scroll,
every control at least 44 x 44, a tick is a check mark and not colour alone.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SETUP = """(async () => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('habits')]});
  return true;
})()"""


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def main():
    width = int(os.environ.get("WIDTH", "375"))
    rtl = os.environ.get("RTL") == "1"
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-rtl' if rtl else ''}"
    c = h.Checks(f"habits-{tag}")
    tmp = tempfile.mkdtemp(prefix="zp-habits-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        h.wait_for(cdp, "!!document.querySelector('.hb-add input')", timeout=40)
        h.open_tiles(cdp)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        c.ok(cdp.value("!!document.querySelector('.hb .wcard-note')"), "an empty card explains how to add a habit")
        tap(cdp, "document.querySelector('.hb-add input')")
        cdp.call("Input.insertText", text="Walk 20 minutes")
        c.ok(cdp.value("document.querySelector('.hb').dataset.dirty === '1'"), "a half-typed habit counts as unsaved input")
        c.ok(tap(cdp, "document.querySelector('.hb-add button')"), "Add is tapped")
        h.wait_for(cdp, "document.querySelectorAll('.hb-row').length === 1", timeout=15)
        c.ok(cdp.value("!document.querySelector('.hb').dataset.dirty"), "after Add the card is clean again")
        c.ok(cdp.value("document.querySelectorAll('.hb-day').length === 7"), "the strip shows seven days")
        c.ok(cdp.value("/No streak yet/.test(document.querySelector('.hb-streak').textContent)"), "no streak before any tick")
        c.ok(tap(cdp, "document.querySelectorAll('.hb-day')[6]"), "today is tapped")
        h.wait_for(cdp, "/1 day in a row/.test(document.querySelector('.hb-streak').textContent)", timeout=10)
        c.ok(cdp.value("document.querySelectorAll('.hb-day')[6].getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.hb-day')[6].textContent.includes('\\u2713')"), "a tick is a check mark, not colour alone")
        c.ok(tap(cdp, "document.querySelectorAll('.hb-day')[5]"), "yesterday is tapped")
        c.ok(bool(h.wait_for(cdp, "/2 days in a row/.test(document.querySelector('.hb-streak').textContent)", timeout=10)), "two days in a row make a streak of 2")
        cdp.call("Page.reload")
        h.wait_for(cdp, "!!document.querySelector('.hb-row')", timeout=40)
        h.open_tiles(cdp)
        c.ok(cdp.value("/2 days in a row/.test(document.querySelector('.hb-streak').textContent)"), "a reload keeps the habit and both ticks")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        small = cdp.value("[...document.querySelectorAll('.hb button, .hb input')].filter((e) => e.getClientRects().length).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)")
        c.ok(small == [], "every control on the card is at least 44 x 44", str(small))
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"habits-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        tap(cdp, "document.querySelector('.hb-x')")
        c.ok(cdp.value("/Tap again/.test(document.querySelector('.hb-x').textContent) && document.querySelectorAll('.hb-row').length === 1"), "the first Remove tap asks again and removes nothing")
        tap(cdp, "document.querySelector('.hb-x')")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.hb-row').length === 0", timeout=10)), "the second tap removes the habit")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
