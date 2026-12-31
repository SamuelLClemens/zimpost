#!/usr/bin/env python3
"""Headless Chrome: card pages, More and Settings (DS-2D).

Run: python3 -I scripts/browser/test_ds2d.py   (needs Chrome; WIDTH=1440)
Checks: on the Stocks and Sports card pages the ring stays inside the card header and touches no control; "Dark by the
sun" is off at first, darkens the page after sunset at the first weather place, stays after a reload, and hands the
look back to the phone when switched off. Places are invented; every /api call fails in the page.
"""
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

STUB = """(() => {
  const real = window.fetch.bind(window);
  window.fetch = (u, o) => String(u).startsWith('/api/') ? Promise.resolve(new Response('{}', {status: 429})) : real(u, o);
})()"""

SETUP = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  st.set('places', [{id: 'pl-1', name: 'Sample Town', region: '', country: '', lat: 46.2, lon: 6.14}]);
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('stocks'), mk('sports')]});
  return true;
})()"""

# The ring is a pseudo-element, so its box is worked out from its computed style (turned 12 degrees).
RING = """(() => {
  const card = document.querySelector('.stack[data-single] .wcard');
  const c = card.getBoundingClientRect(), s = getComputedStyle(card, '::after');
  const w = parseFloat(s.width), top = c.top + parseFloat(s.top), right = c.right - parseFloat(s.right);
  const ring = {left: right - w, right, top, bottom: top + w};
  const head = card.querySelector('.wcard-head').getBoundingClientRect();
  const hit = [...card.querySelectorAll('.wcard-body :is(button, select, input)')].filter((e) => e.getClientRects().length)
    .filter((e) => { const r = e.getBoundingClientRect(); return r.left < ring.right && r.right > ring.left && r.top < ring.bottom && r.bottom > ring.top; });
  return [ring.bottom <= head.bottom, hit.length];
})()"""

BG = "getComputedStyle(document.body).backgroundColor"
LIGHT, DARK = "rgb(247, 246, 242)", "rgb(11, 15, 24)"


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"ds2d-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-ds2d-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812, clock="22:00")
    n = [0]

    def go(route, ready):
        n[0] += 1
        cdp.call("Page.navigate", url=f"{srv.url}?s={n[0]}#/{route}")
        h.wait_for(cdp, ready, timeout=30)
        h.settle(cdp, 600, 8000)

    try:
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0", timeout=30)
        c.ok(cdp.value(SETUP, wait=True) is True, "stored data set")
        for kind, ready in (("stocks", "!!document.querySelector('.stk-add .btn')"), ("sports", "!!document.querySelector('.spt-add .btn')")):
            go(f"c/c-{kind}", ready)
            got = cdp.value(RING)
            c.ok(got == [True, 0], f"{kind}: the ring stays in the header, clear of the buttons", str(got))
        go("settings", "!!document.querySelector('#sun-dark')")
        c.ok(cdp.value("!document.querySelector('#sun-dark').checked") and cdp.value(BG) == LIGHT, "dark by the sun is off at first")
        cdp.value("document.querySelector('#sun-dark').click(); true")
        c.ok(cdp.value(BG) == DARK, "switched on at night: the page is dark", cdp.value(BG))
        go("more", "!!document.querySelector('.more-links')")
        h.wait_for(cdp, f"{BG} === '{DARK}'")
        c.ok(cdp.value(BG) == DARK, "still dark after a reload", cdp.value(BG))
        go("settings", "!!document.querySelector('#sun-dark')")
        cdp.value("document.querySelector('#sun-dark').click(); true")
        c.ok(cdp.value(BG) == LIGHT, "switched off: the phone decides again", cdp.value(BG))
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
