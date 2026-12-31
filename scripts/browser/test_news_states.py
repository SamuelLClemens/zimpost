#!/usr/bin/env python3
"""Headless Chrome: News states and the News card (DS-2B screen check), at 375 px and 1280 px.

Run: python3 -I scripts/browser/test_news_states.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The server side is the fetch stub of test_news_screen.py. Checks: the Home link is centred; the card buttons do not
touch and do not move when a card message appears; Escape after the learned-order switch returns the focus; offline
News shows the stories kept on this device and says why; zero stories are said in words, with no endless placeholder.
"""
import base64
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news

BOX = "(sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)]; }"
CARD = ".page:not([hidden]) .wcard"
# Every pair of visible buttons and button-like links in the card that sit closer than 4 px.
TOUCH = """(() => { const els = [...document.querySelectorAll('%s button, %s .btn-quiet, %s .btn')].filter((e) => e.offsetParent !== null);
  const bad = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
    const dx = Math.max(a.left - b.right, b.left - a.right), dy = Math.max(a.top - b.bottom, b.top - a.bottom);
    if (dx < 4 && dy < 4) bad.push(els[i].textContent.trim() + ' / ' + els[j].textContent.trim());
  }
  return bad.slice(0, 5); })()""" % (CARD, CARD, CARD)


def shot(cdp, name):
    if os.environ.get("SHOTS"):
        data = cdp.call("Page.captureScreenshot", format="png")["data"]
        Path(os.environ["SHOTS"], name).write_bytes(base64.b64decode(data))


def key(cdp, name, code):
    for kind in ("keyDown", "keyUp"):
        cdp.call("Input.dispatchKeyEvent", type=kind, key=name, code=name, windowsVirtualKeyCode=code)


def run(width):
    tmp = tempfile.mkdtemp(prefix="zp-news-states-")
    c = h.Checks(f"news-states-{width}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)

    def go(hash_, ready):
        cdp.call("Page.navigate", url="about:blank")
        cdp.call("Page.navigate", url=srv.url + hash_)
        got = h.wait_for(cdp, ready, timeout=15)
        h.settle(cdp, 800, 10000)
        return got

    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        cdp.value(news.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(news.SETUP, wait=True)
        cdp.value("(async () => (await import('/js/lib/store.js')).set('places', []))()", wait=True)
        cid = cdp.value("(async () => (await import('/js/lib/layout.js')).cards().find((k) => k.type === 'news').cid)()", wait=True)

        go(f"?a=1#/c/{cid}", f"!!document.querySelector('{CARD} .nw-story')")
        touch = cdp.value(TOUCH)
        c.ok(touch == [], "no two card buttons touch", str(touch))
        spots = [f"{CARD} [data-act=manage]", f"{CARD} [data-act=refresh]", f"{CARD} .nw-story [data-act=less]"]
        before = [cdp.value("(%s)(%r)" % (BOX, s)) for s in spots]
        cdp.value(f"document.querySelector('{CARD} [data-act=more]').click(); true")
        h.settle(cdp, 500, 5000)
        said = cdp.value(f"document.querySelector('{CARD} .nw-status').textContent")
        after = [cdp.value("(%s)(%r)" % (BOX, s)) for s in spots]
        c.ok("Noted" in said, "the card says the choice was noted", said)
        c.ok(before == after, "the card message moves no button", f"{before} -> {after}")
        shot(cdp, f"states-card-{width}.png")

        cdp.value(f"(() => {{ const b = document.querySelector('{CARD} [data-act=manage]'); b.focus(); b.click(); return true; }})()")
        cdp.value("document.querySelector('dialog [data-act=learned]').click(); true")
        h.settle(cdp, 400, 4000)
        key(cdp, "Escape", 27)
        h.settle(cdp, 400, 4000)
        c.ok(cdp.value("document.querySelector('dialog.nw-sheet') === null") is True, "Escape closes the sheet")
        got = cdp.value("document.activeElement.dataset.act || document.activeElement.tagName")
        c.ok(got == "manage", "after the switch and Escape the focus is back on Manage", str(got))

        go("?b=1#/news", "!!document.querySelector('.nws-story')")
        mid = cdp.value("(() => { const b = document.querySelector('.nws-head a'); const t = document.createRange(); t.selectNodeContents(b); const x = b.getBoundingClientRect(), y = t.getBoundingClientRect(); return [(y.left + y.width / 2) - (x.left + x.width / 2), (y.top + y.height / 2) - (x.top + x.height / 2)]; })()")
        c.ok(all(abs(v) <= 1.5 for v in mid), "Home sits in the middle of its button", str(mid))
        shot(cdp, f"states-news-{width}.png")

        cdp.value("sessionStorage.setItem('zpOffline', '1'); true")
        go("?saved=1#/news", "!!document.querySelector('.nws-story') && !!document.querySelector('.nws-end-t')")
        text = cdp.value("document.querySelector('.nws-main').textContent")
        c.ok(cdp.value("document.querySelectorAll('.nws-story').length") > 0 and re.search(r"Updated \d", text) is not None, "offline, inside 15 min: the saved news shows with its age", text[-200:])
        # Past the floor the screen asks again, so drop what it kept: the failure and the card's copy are what is tested.
        cdp.value("(async () => { (await import('/js/lib/store.js')).remove('device.newsScreen'); return true; })()", wait=True)
        go("?off=1#/news", "!!document.querySelector('.nws-story, .nws-note[role=alert]')")
        text = cdp.value("document.querySelector('.nws-main').textContent")
        c.ok(cdp.value("document.querySelectorAll('.nws-story').length") > 0, "offline: the stories kept on this device show", text[:120])
        c.ok("You are offline" in text and "Showing stories from" in text, "offline: it says why and from when", text[:160])
        shot(cdp, f"states-offline-{width}.png")
        cdp.value("sessionStorage.removeItem('zpOffline'); true")

        cdp.value("(async () => { const st = await import('/js/lib/store.js'); sessionStorage.setItem('zpEmpty', '1'); st.remove('device.%s'); st.remove('device.newsScreen'); return true; })()" % cid, wait=True)
        go(f"?z=1#/c/{cid}", f"!!document.querySelector('{CARD} .nw-status')")
        text = cdp.value(f"document.querySelector('{CARD}').textContent")
        c.ok("no stories" in text.lower(), "zero stories: the card says so", text[:200])
        c.ok(cdp.value(f"document.querySelector('{CARD} .skel, {CARD}[data-face=wait]') === null") is True, "zero stories: no placeholder stays")
        go("?z=2#/", "!!document.querySelector('.wcard')")
        tile = cdp.value("(() => { const e = document.querySelector('.wcard[data-cid=\"%s\"]'); return e ? [e.dataset.face || '', e.querySelector('.wcard-sum').textContent] : null; })()" % cid)
        c.ok(tile is not None and tile[0] != "wait" and "No stories" in tile[1], "zero stories: the Today card says so", str(tile))
        go("?z=3#/news", "!!document.querySelector('.nws-end')")
        text = cdp.value("document.querySelector('.nws-main').textContent")
        c.ok("No stories yet" in text and "did not load" not in text, "zero stories: News says there are none", text[:160])
        cdp.value("document.querySelector('[data-tab=world]').click(); true")
        c.ok("No stories yet" in cdp.value("document.querySelector('.nws-main').textContent"), "zero stories: World says the same")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    bad = 0
    for width in [int(x) for x in os.environ.get("WIDTHS", "375,1280").split(",")]:
        c = run(width)
        print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
