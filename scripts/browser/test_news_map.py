#!/usr/bin/env python3
"""Headless Chrome: the country map on the News screen (ZP-N2) at 375 px and 1280 px.

Run: python3 -I scripts/browser/test_news_map.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The server side is stood in by a fetch stub for /api/news only; the map files are the real ones in site/data/maps.
Since ZP-NEWS-IMG a story also shows a small map in its picture slot, so the checks look inside .nws-map (the large map).
Checks: a story naming Kharkiv gets a Map button, the map opens with the Natural Earth credit, the Kharkiv region
is shaded, the Crimea disputed area is drawn dashed and labelled in the Ukraine file, a story with no place has no
button, text-only mode hides the map, nothing is parsed as markup (a hostile place file draws nothing), no sideways
scroll, 44 px targets, and every request the page made went to its own origin.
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
from test_news_screen import SETUP

STUB = """(() => {
  window.__calls = [];
  const items = [
    ['Drone strike reported in Kharkiv overnight', 'Officials said the city was hit.', 'news/world/a1'],
    ['Central bank holds rates', 'No change this month.', 'news/business/a2'],
    ['Russia and Ukraine trade accusations over Crimea', 'Both sides spoke.', 'news/world/a3'],
  ];
  const rss = () => `<?xml version="1.0"?><rss><channel>${items.map((it, n) => `<item><title>${it[0]}</title><link>https://www.bbc.co.uk/${it[2]}</link><description>${it[1]}</description><pubDate>${new Date(Date.now() - (n + 1) * 3600000).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/news')) {
      const ids = JSON.parse(init.body).feeds.filter((id) => id === 'bbc-world');
      window.__calls.push('news');
      return new Response(JSON.stringify({feeds: ids.map((id) => ({id, status: 'ok', fetchedAt: Date.now(), xml: rss()}))}), {status: 200});
    }
    if (u.startsWith('/api/placepic')) return new Response(JSON.stringify({picture: null}), {status: 200});
    if (window.__hostile && u.includes('/data/maps/ua.json')) return new Response(JSON.stringify({v: 1, iso: 'ua', name: 'Ukraine', w: 100, h: 100, outline: 'M0 0L1 1"><script>window.__pwned=1</script>', regions: [], disputed: []}), {status: 200});
    return real(url, init);
  };
})()"""


def run(width, shots):
    tmp = tempfile.mkdtemp(prefix="zp-newsmap-")
    c = h.Checks(f"news-map-{width}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        c.ok(cdp.value(SETUP, wait=True) is True, "test app key is set")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value(SETUP, wait=True) is True, "setup repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?again=1#/news")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")), "stories show")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-map-btn').length > 0", timeout=8)), "a Map button shows once the place index has loaded")
        n_btn = cdp.value("document.querySelectorAll('.nws-map-btn').length")
        n_story = cdp.value("document.querySelectorAll('.nws-story').length")
        c.ok(n_btn == 2 and n_story == 3, "two of three stories have a Map button (the rates story has none)", f"{n_btn} of {n_story}")
        c.ok(cdp.value("document.querySelector('.nws-map').hidden") is True, "the map starts closed")
        small = cdp.value("[...document.querySelectorAll('.nws-map-btn')].filter(e => e.getBoundingClientRect().height < 43.5).length")
        c.ok(small == 0, "the Map buttons are at least 44 px high", str(small))
        cdp.value("document.querySelector('.nws-map-btn').click(); true")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.nws-map .nwm-svg')", timeout=8)), "the map opens")
        c.ok(cdp.value("document.querySelector('.nws-map-btn').getAttribute('aria-expanded')") == "true", "the button says it is open")
        cap = cdp.value("document.querySelector('.nws-map .nwm figcaption').textContent") or ""
        c.ok("Natural Earth, public domain" in cap, "the caption credits Natural Earth, public domain", cap[:200])
        c.ok("Places named: Kharkiv" in cap, "the caption names the place", cap[:200])
        c.ok(cdp.value("document.querySelectorAll('.nws-map .nwm-on').length") == 1, "exactly one region is shaded")
        c.ok(cdp.value("document.querySelectorAll('.nws-map .nwm-reg').length") == 25, "all 25 regions are drawn")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-map .nwm-on')).fillOpacity") not in ("0", None), "the shaded region has a fill")
        c.ok(cdp.value("document.querySelectorAll('.nws-map .nwm-dis').length") >= 3, "disputed areas are drawn (Crimea and the two Donbas areas)")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-map .nwm-dis')).strokeDasharray") not in ("none", None), "disputed lines are dashed")
        c.ok(cdp.value("[...document.querySelectorAll('.nws-map .nwm-dlabel')].every(t => t.textContent === 'disputed') && document.querySelectorAll('.nws-map .nwm-dlabel').length >= 1") is True, "a disputed area carries the word disputed")
        c.ok("Zimpost takes no side" in cap, "the caption says Zimpost takes no side on disputed lines", cap[:300])
        box = cdp.value("(() => { const r = document.querySelector('.nws-map .nwm-svg').getBoundingClientRect(); return [r.left, r.right, r.height]; })()")
        c.ok(box[0] >= 0 and box[1] <= width and box[2] > 80, "the map fits the screen", str(box))
        c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll", str(cdp.value("[document.documentElement.scrollWidth, window.innerWidth]")))
        # closes again
        cdp.value("document.querySelector('.nws-map-btn').click(); true")
        c.ok(cdp.value("document.querySelector('.nws-map').hidden") is True, "a second tap closes the map")
        cdp.value("document.querySelector('.nws-map-btn').click(); true")
        if shots:
            h.settle(cdp, 300, 8000)
            Path(shots, f"news-map-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # nothing left the origin
        foreign = cdp.value("performance.getEntriesByType('resource').map(e => new URL(e.name).origin).filter(o => o !== location.origin).length")
        c.ok(foreign == 0, "every request went to Zimpost's own origin", str(foreign))
        # text-only hides the map and its button
        cdp.value("document.querySelector('.nws-text').click(); true")
        c.ok(cdp.value("document.querySelectorAll('.nws-map-btn').length") == 0, "text-only: no Map button")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-map')).display") == "none", "text-only: the map block is hidden")
        cdp.value("document.querySelector('.nws-text').click(); true")
        # a hostile place file draws nothing and runs nothing
        cdp.value("window.__hostile = true; document.querySelector('[data-tab=world]').click(); document.querySelector('[data-tab=top]').click(); true")
        cdp.value("(() => { const b = [...document.querySelectorAll('.nws-map-btn')].find(x => x.closest('.nws-story').textContent.includes('Kharkiv')); b.click(); })()")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("window.__pwned") in (None, False), "a hostile map file runs no script")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    shots = os.environ.get("SHOTS")
    bad = 0
    for width in (375, 1280):
        c = run(width, shots)
        print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
