#!/usr/bin/env python3
"""Headless Chrome: card pages, More and Settings (DS-2D).

Run: python3 -I scripts/browser/test_ds2d.py   (needs Chrome; WIDTH=1440)
Checks: on the Stocks and Sports card pages the ring stays inside the card header and touches no control; "Dark by the
sun" is off at first, darkens the page after sunset at the first weather place, stays after a reload, and hands the
look back to the phone when switched off; no light frame on a dark reload; Phone Checkup follows; a search for "dark"
finds the switch; each temperature on the Today tile is its own switch; at 200% text a place name stays readable, a calendar entry has room and
the view and month buttons stay inside the card, a time-grid title stays in its block; at 100% the Budget
month buttons share one row. Places are invented; every /api call fails in the page.
"""
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import today_fixture as fx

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


# Every body colour painted while the page loads.
FRAMES = """window.__bg = []; (function f() {
  if (document.body && document.styleSheets.length) { const b = getComputedStyle(document.body).backgroundColor; if (window.__bg.at(-1) !== b) window.__bg.push(b); }
  if (performance.now() < 3000) requestAnimationFrame(f);
})()"""

TILE = fx.SETUP.split("  const mk")[0] + """
  const mk = (t) => ({cid: 'c-' + t, pieceId: null, type: t, collapsed: false, size: 'full', span: 1, config: {placeId: 'pl-1'}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('weather')]});
  return true; })()"""
# At large text: the width of the narrowest day entry, and the calendar buttons that leave the card.
ROWS = """(() => {
  const card = document.querySelector('.stack[data-single] .wcard').getBoundingClientRect();
  const body = [...document.querySelectorAll('.cal-day-panel .cal-body')].map((e) => e.getBoundingClientRect().width);
  const out = [...document.querySelectorAll('.cal-seg button, .cal-nav button')].filter((e) => e.getBoundingClientRect().right > card.right + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
  return [body.length ? Math.round(Math.min(...body)) : 0, out];
})()"""
TEMPS = "[...document.querySelectorAll('.wcard[data-type=weather] .wcard-sum .u-tap')]"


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
        cdp.value("(() => { const q = document.querySelector('#set-q'); q.value = 'dark'; q.dispatchEvent(new Event('input')); return 1; })()")
        c.ok(cdp.value("!!document.querySelector('#sun-dark').getClientRects().length && document.querySelectorAll('.set-li:not([hidden])').length === 1"), 'a search for "dark" finds the switch')
        watch = cdp.call("Page.addScriptToEvaluateOnNewDocument", source=FRAMES)["identifier"]
        go("more", "!!document.querySelector('.more-links')")
        frames = cdp.value("window.__bg")
        c.ok(frames == [DARK], "no light frame while a dark page reloads", str(frames))
        cdp.call("Page.removeScriptToEvaluateOnNewDocument", identifier=watch)
        cdp.call("Page.navigate", url=srv.url + "checkup/")
        h.wait_for(cdp, "!!document.querySelector('#ck') && document.readyState === 'complete'", timeout=30)
        c.ok(cdp.value(BG) == DARK, "Phone Checkup is dark too", cdp.value(BG))
        go("more", "!!document.querySelector('.more-links')")
        h.wait_for(cdp, f"{BG} === '{DARK}'")
        c.ok(cdp.value(BG) == DARK, "still dark after a reload", cdp.value(BG))
        go("settings", "!!document.querySelector('#sun-dark')")
        cdp.value("document.querySelector('#sun-dark').click(); true")
        c.ok(cdp.value(BG) == LIGHT, "switched off: the phone decides again", cdp.value(BG))
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        cdp.call("Page.setFontSizes", fontSizes={"standard": 32, "fixed": 26})
        go("settings", "!!document.querySelector('.pl-name')")
        got = cdp.value("[document.querySelector('.pl-name').getBoundingClientRect().width, document.documentElement.scrollWidth <= innerWidth]")
        c.ok(got[0] >= 200 and got[1], "200% text: a place name has room and nothing scrolls sideways", str(got))
        cdp.call("Page.setFontSizes", fontSizes={"standard": 16, "fixed": 13})
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        go("more", "!!document.querySelector('.more-links')")
        cdp.value(TILE, wait=True)
        go("", f"{TEMPS}.length >= 3")
        was = cdp.value(f"{TEMPS}.map((e) => e.textContent)")
        hit = cdp.value(f"{TEMPS}.every((e) => {{ e.scrollIntoView({{block: 'center'}}); const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.u-tap') !== null; }})")
        c.ok(hit and set(was) == {"°C"}, "every temperature on the Today tile is a switch that a tap reaches", str(was))
        cdp.value(f"{TEMPS}[0].click(); true")
        h.wait_for(cdp, f"{TEMPS}.length >= 3 && {TEMPS}.every((e) => e.textContent === '°F')")
        c.ok(cdp.value("document.querySelector('.wcard[data-type=weather]').dataset.collapsed") == "1", "a tap switches the unit and leaves the tile closed")
        cdp.value(TILE.replace("mk('weather')", "mk('budget')"), wait=True)
        go("c/c-budget", "!!document.querySelector('.bud-month')")
        got = cdp.value("[...document.querySelectorAll('.bud-month button')].map((e) => Math.round(e.getBoundingClientRect().top))")
        c.ok(len(got) == 2 and got[0] == got[1], "Budget: Prev and Next share one row", str(got))
        cdp.value(TILE.replace("mk('weather')", "mk('calendar')"), wait=True)
        cdp.call("Page.setFontSizes", fontSizes={"standard": 32, "fixed": 26})
        go("c/c-calendar", "!!document.querySelector('.cal-day-panel .cal-body')")
        got = cdp.value(ROWS)
        c.ok(got[0] >= 150 and got[1] == [], "200% text: a calendar entry has room and every calendar button stays in the card", str(got))
        h.wait_for(cdp, "[...document.querySelectorAll('.cw-ev .cw-et')].some((e) => e.textContent)")
        got = cdp.value("""[...document.querySelectorAll('.cw-ev .cw-et')].map((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(), b = e.closest('.cw-ev').getBoundingClientRect();
          return parseFloat(s.lineHeight) >= parseFloat(s.fontSize) && r.bottom <= b.bottom + 1 && r.right <= b.right + 1 && (e.scrollWidth <= e.clientWidth || s.textOverflow === 'ellipsis'); })""")
        c.ok(got and all(got), "200% text: a time-grid title stays in its block, cut with an ellipsis", str(got))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
