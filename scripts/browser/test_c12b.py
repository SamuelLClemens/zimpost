#!/usr/bin/env python3
"""Headless Chrome: ZP-C12b loading placeholders and pressed state at 375 and 1280 px (WIDTH=1280).

Run: python3 -I scripts/browser/test_c12b.py   (needs Chrome; about 20 s). Synthetic data only; SHOTS=dir saves screens.
Weather with no data yet draws grey shapes (not bare text) with one status name; a button held down dims (filter);
no sideways scroll; shapes are decoration (their colour is the --skel token).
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
  st.set('places', [{id: 'pl-1', name: 'Testville', lat: 46.2, lon: 6.14}]);
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('weather', {config: {placeId: 'pl-1'}}), mk('todo')]});
  return true;
})()"""


def main():
    width = int(os.environ.get("WIDTH", "375"))
    shots = os.environ.get("SHOTS")
    c = h.Checks(f"c12b-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-c12b-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        # Hold the weather request so the card stays in its loading state.
        cdp.value("window.__fetch = window.fetch; window.fetch = (u, o) => /\\/api\\//.test(String(u)) ? new Promise(() => {}) : window.__fetch(u, o); true")
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source="const f = window.fetch; window.fetch = (u, o) => /\\/api\\//.test(String(u)) ? new Promise(() => {}) : f.call(window, u, o);")
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length > 0")
        h.open_tiles(cdp)   # Today draws cards as closed tiles (ZP-TODAY-B)
        shape = h.wait_for(cdp, "(() => { const e = document.querySelector('.skel .skel-line'); return e ? {bg: getComputedStyle(e).backgroundColor, h: e.getBoundingClientRect().height, role: e.parentElement.getAttribute('role'), label: e.parentElement.getAttribute('aria-label'), tok: getComputedStyle(document.documentElement).getPropertyValue('--skel').trim()} : null; })()", timeout=40)
        c.ok(bool(shape), "weather loading draws grey shapes", str(shape))
        if shape:
            c.ok(shape["h"] >= 10 and shape["role"] == "status" and shape["label"] == "Loading weather", "shapes have height and one status name", str(shape))
        c.ok(cdp.value("!document.querySelector('.skeleton')"), "the bare 'Loading weather...' text is gone")
        # Pressed state: hold the mouse on the first visible button; the filter dims.
        r = cdp.value("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.disabled && getComputedStyle(x).visibility === 'visible'); if (!b) return null; b.scrollIntoView({block: 'center'}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; })()")
        c.ok(bool(r), "a button is on screen")
        if r:
            cdp.call("Input.dispatchMouseEvent", type="mouseMoved", x=r[0], y=r[1])
            cdp.call("Input.dispatchMouseEvent", type="mousePressed", x=r[0], y=r[1], button="left", clickCount=1)
            f = cdp.value("getComputedStyle(document.querySelector('button:active')).filter")
            c.ok(isinstance(f, str) and "brightness" in f, "a held button is dimmed (filter brightness)", str(f))
            cdp.call("Input.dispatchMouseEvent", type="mouseReleased", x=r[0], y=r[1], button="left", clickCount=1)
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        if shots:
            cdp.value("(() => { const b = document.querySelector('.wcard[data-type=weather] .wcard-head button'); if (b) b.click(); })()")
            h.settle(cdp, 600, 8000)
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"c12b-loading-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
