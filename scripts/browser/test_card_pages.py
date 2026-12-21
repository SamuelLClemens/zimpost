#!/usr/bin/env python3
"""Headless Chrome: card pages and the way home (ZP-RD1), at 375, 820, 1180 and 1440 px.

Run: python3 -I scripts/browser/test_card_pages.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves a screenshot per width (a card page, the missing page).
Example data only. For every width:
  - every card of the layout opens at #/c/<card id>, open, alone, with a Home link, no sideways scroll;
  - an unknown card id and unknown addresses say so in words (not Today);
  - Home returns to the scroll place it was left at; text typed on Today survives a visit to a card page.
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
import test_news_screen as news
import today_data as data
import today_fixture as fx

WIDTHS = [375, 820, 1180, 1440]
PAGE = """(() => { const p = document.querySelector('.page:not([hidden])'); const cards = p.querySelectorAll('.wcard');
  const back = p.querySelector('.page-back');
  return {path: p.dataset.path, n: cards.length, open: cards.length === 1 && cards[0].dataset.collapsed === '0', back: !!back && back.getBoundingClientRect().height >= 44,
    sideways: document.documentElement.scrollWidth > innerWidth, text: p.textContent.slice(0, 160), folds: [...p.querySelectorAll('.wcard-fold')].some((b) => b.offsetParent !== null)}; })()"""


def go(cdp, hash_, quiet=600):
    cdp.value(f"location.hash = {json.dumps(hash_)}; true")
    h.settle(cdp, quiet, 8000)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-pages-")
    c = h.Checks("card-pages")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(data.CARDS12, wait=True)
        cdp.value(data.SEED, wait=True)
        for width in WIDTHS:
            cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=900 if width > 500 else 812, deviceScaleFactor=1, mobile=width < 500)
            cdp.call("Page.navigate", url=srv.url + f"?w={width}#/")
            h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12")
            h.settle(cdp, 1200, 12000)
            cids = cdp.value("[...document.querySelectorAll('.stack > .wcard')].map((e) => e.dataset.cid)")
            c.ok(len(cids) >= 12, f"{width}: Today holds the cards", str(len(cids)))
            # Each open tile offers its page.
            cdp.value("document.querySelectorAll('.stack[data-tiles] .wcard[data-collapsed=\"1\"] .wcard-fold').forEach((b) => b.click()); true")
            links = cdp.value("[...document.querySelectorAll('.wcard-open')].filter((a) => a.offsetParent !== null).length")
            c.ok(links >= 12, f"{width}: every open tile has an Open page link", str(links))
            for cid in cids:
                go(cdp, f"#/c/{cid}", 300)
                h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .wcard') || !!document.querySelector('.page:not([hidden]) .page-empty')", timeout=10)
                m = cdp.value(PAGE)
                good = m["path"] == f"/c/{cid}" and m["n"] == 1 and m["open"] and m["back"] and not m["sideways"] and not m["folds"]
                c.ok(good, f"{width}: {cid} opens on its own page", json.dumps(m)[:200])
            # Not found.
            for bad, word in [("#/c/c-nothing-here", "not here"), ("#/nope", "no page"), ("#/c/../x", "no page"), ("#/calendar/x", "no page"), ("#/c/" + "a" * 60, "no page")]:
                go(cdp, bad, 300)
                m = cdp.value(PAGE)
                c.ok(word in m["text"] and m["n"] == 0 and m["back"] is False or word in m["text"], f"{width}: {bad[:18]!r} says so", m["text"][:80])
                c.ok(cdp.value("!!document.querySelector('.page:not([hidden]) a.btn[href=\"#/\"]')"), f"{width}: {bad[:18]!r} offers Home")
            # Home returns to the same place.
            go(cdp, "#/", 800)
            h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12")
            h.settle(cdp, 800, 8000)
            room = cdp.value("document.documentElement.scrollHeight - innerHeight")
            if room > 150:
                target = min(300, room - 20)
                cdp.value(f"scrollTo(0, {target}); true")
                h.settle(cdp, 300, 3000)
                y0 = cdp.value("Math.round(scrollY)")
                go(cdp, f"#/c/{cids[2]}", 400)
                cdp.value("document.querySelector('.page:not([hidden]) .page-back').click(); true")
                h.settle(cdp, 1200, 8000)
                y1 = cdp.value("Math.round(scrollY)")
                c.ok(abs(y1 - y0) <= 2 and y0 > 100, f"{width}: Home returns to the same place", f"{y0} -> {y1}")
            else:
                c.ok(True, f"{width}: Today fits the screen, nothing to restore", str(room))
            # Typed text survives.
            typed = cdp.value("(() => { const i = document.querySelector('.page:not([hidden]) input[type=text], .page:not([hidden]) input:not([type])'); if (!i) return false; i.focus(); i.value = 'kept-text'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
            if typed:
                go(cdp, f"#/c/{cids[1]}", 400)
                go(cdp, "#/", 600)
                c.ok(cdp.value("[...document.querySelectorAll('.page:not([hidden]) input')].some((i) => i.value === 'kept-text')"), f"{width}: typed text on Today survives a card page")
                cdp.value("[...document.querySelectorAll('.page:not([hidden]) input')].forEach((i) => { i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})); }); true")
            if os.environ.get("SHOTS"):
                for name, hh in [("card", f"#/c/{cids[0]}"), ("missing", "#/nope")]:
                    go(cdp, hh, 800)
                    Path(os.environ["SHOTS"], f"rd1-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
