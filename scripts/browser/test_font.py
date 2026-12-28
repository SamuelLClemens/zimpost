#!/usr/bin/env python3
"""Headless Chrome: the self-hosted Fraunces typeface (ZP-RD2-1b) at 1440, 375 and 320 px, light and dark.

Run: python3 -I scripts/browser/test_font.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The page clock is fixed on a Wednesday in September (the longest English date). Checks: Chrome really draws the date
and the name with Fraunces (CSS.getPlatformFontsForNode, not the style sheet's word for it); no request leaves this
address; the file is in the offline cache and still draws with the server gone; the date fits on one line, also
with the date at twice its size (375 px and up); with the font file missing a system serif draws it and it still fits.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

FONT = "fonts/fraunces-latin.woff2"
EXT = "fonts/fraunces-latin-ext.woff2"
# Wednesday 30 September 2026, 10:00 UTC, fixed before any page script runs.
CLOCK = """(() => { const D = Date; const delta = D.parse('2026-09-30T10:00:00Z') - D.now();
  class F extends D { constructor(...a) { if (a.length === 0) super(D.now() + delta); else super(...a); } static now() { return D.now() + delta; } }
  window.Date = F; })()"""
READY = "!!document.querySelector('.today-date') && document.querySelector('.today-date').textContent !== ''"
# A first visit opens the quiz: mark it skipped, as a person who tapped Skip, then load Today with the Line (its big date).
SKIP_QUIZ = "import('/js/lib/store.js').then((st) => { st.set('quiz', {state: 'skipped', at: Date.now()}); st.set('look', 'line'); return true; })"
SEEN = """(() => { const d = document.querySelector('.today-date'); const de = document.documentElement;
  return {text: d.textContent, fits: d.scrollWidth <= d.clientWidth + 1, sw: de.scrollWidth, W: de.clientWidth, status: [...document.fonts].filter((f) => f.family.includes('Fraunces')).map((f) => f.status).join()}; })()"""
# A font file is asked for by the first layout that needs it: before that layout `fonts.ready` is true at once and says nothing.
FONTS_IN = "document.body.getBoundingClientRect(), document.fonts.ready.then(() => true)"


def families(cdp, selector):
    """The font files Chrome actually used to draw the element, by family name.
    Chrome answers from the last layout: asked between a change of the page and the next layout it says "no font"
    (ENG-4: 173 of 200 times right after a text change, 0 of 200 once the layout is up to date). So lay out first."""
    root = cdp.call("DOM.getDocument", depth=-1)["root"]["nodeId"]
    node = cdp.call("DOM.querySelector", nodeId=root, selector=selector)["nodeId"]
    if not node:
        raise RuntimeError(f"no element {selector}: {cdp.value('location.href + document.body.innerHTML.slice(0, 600)')}")
    cdp.value(f"(() => {{ const e = document.querySelector({selector!r}); return e ? e.getBoundingClientRect().width : 0; }})()")
    return [f["familyName"] for f in cdp.call("CSS.getPlatformFontsForNode", nodeId=node)["fonts"]]


def shot(cdp, name):
    if os.environ.get("SHOTS"):
        Path(os.environ["SHOTS"], f"font-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def open_app(cdp, url):
    cdp.call("Page.navigate", url=url)
    h.wait_for(cdp, "!!document.querySelector('.qz') || !!document.querySelector('.today-date')", timeout=25)
    cdp.value(SKIP_QUIZ, wait=True)
    cdp.call("Page.navigate", url=url + "?again=1#/")
    h.wait_for(cdp, READY, timeout=25)
    cdp.value(FONTS_IN, wait=True)
    h.settle(cdp, 700, 8000)


def run(c, width, scheme, missing):
    label = f"{width} {scheme}{' no font' if missing else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-font-")
    site = Path(tmp) / "site"
    h.build_release(site)
    if missing:
        (site / FONT).unlink()
        manifest = site / "asset-manifest.json"
        manifest.write_text("".join(line for line in manifest.read_text().splitlines(True) if FONT not in line))
    srv = h.Server(site)
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        for domain in ("Network.enable", "DOM.enable", "CSS.enable"):
            cdp.call(domain)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=CLOCK)
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
        open_app(cdp, srv.url)
        v = cdp.value(SEEN)
        date, brand = families(cdp, ".today-date"), families(cdp, ".now-title")
        if missing:
            c.ok(date and "Fraunces" not in "".join(date + brand), f"{label}: a system font draws the date and the Now title", f"{date} {brand}")
        else:
            c.ok(all("Fraunces" in f for f in date + brand) and date and brand, f"{label}: Chrome draws the date and the Now title with Fraunces", f"{date} {brand} {v['status']}")
        c.ok(v["fits"] and v["sw"] <= v["W"], f"{label}: the longest date fits on one line, no sideways scroll", str(v))
        shot(cdp, f"{width}-{scheme}{'-missing' if missing else ''}")
        if missing:
            return
        # Letters outside the file (a typed title) must come whole from the fallback, never as letter plus loose accent.
        cdp.value("document.querySelector('.now-title').textContent = '\\u1ec7\\u1ee3'; true")
        other = families(cdp, ".now-title")
        c.ok(other and "Fraunces" not in "".join(other), f"{label}: accented letters outside the files come from one system font", str(other))
        cdp.value("document.querySelector('.now-title').textContent = 'Z\\u00fcrich, \\u0141\\u00f3d\\u017a'; true")
        cdp.value("document.fonts.load('600 26px Fraunces', document.querySelector('.now-title').textContent).then(() => true)", wait=True)
        h.settle(cdp, 300, 4000)
        ext = families(cdp, ".now-title")
        c.ok(ext and all("Fraunces" in f for f in ext), f"{label}: Polish letters are drawn by the Latin-ext file", str(ext))
        shot(cdp, f"{width}-{scheme}-accents")
        asked = [e["params"]["request"]["url"] for e in cdp.events if e.get("method") == "Network.requestWillBeSent"]
        outside = [u for u in asked if urlsplit(u).scheme in ("http", "https") and urlsplit(u).port != srv.port]
        c.ok(any(u.endswith(FONT) for u in asked) and not outside, f"{label}: the font comes from the app's own address and nothing is asked elsewhere", str(outside[:3]))
        cdp.value("document.documentElement.style.fontSize = '200%'; document.querySelector('.today-date').style.setProperty('font-size', '56px'); window.dispatchEvent(new Event('resize')); true")
        h.settle(cdp, 400, 4000)
        big = cdp.value(SEEN)
        if width >= 375:   # at 320 px a doubled date is cut off, as it was with the system serif (which is wider)
            c.ok(big["fits"], f"{label}: the date still fits at twice the size", str(big))
        # Offline: the worker holds the file, and the page reloads with the server gone.
        h.wait_for(cdp, "navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller)", timeout=30)
        held = h.wait_for(cdp, f"Promise.all(['{FONT}', '{EXT}'].map((u) => caches.match(new URL(u, location.href).href))).then((r) => r.every(Boolean))", timeout=30)
        c.ok(held, f"{label}: the fonts are in the offline cache")
        srv.close()
        srv.httpd.server_close()
        cdp.call("Network.setCacheDisabled", cacheDisabled=True)
        cdp.call("Page.reload")
        cdp.sleep(500)
        h.wait_for(cdp, READY, timeout=25)
        cdp.value(FONTS_IN, wait=True)
        h.settle(cdp, 700, 8000)
        c.ok("Fraunces" in "".join(families(cdp, ".today-date")), f"{label}: offline, the date is still drawn with Fraunces")
    finally:
        h.stop_chrome(chrome, profile)
        if not missing:
            try:
                srv.close()
            except OSError:
                pass
        else:
            srv.close()
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    c = h.Checks("font")
    for width in (1440, 375, 320):
        for scheme in ("light", "dark"):
            run(c, width, scheme, False)
    for width in (1440, 375):
        run(c, width, "light", True)
    c.finish()


if __name__ == "__main__":
    main()
