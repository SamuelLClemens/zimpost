#!/usr/bin/env python3
"""Headless Chrome: the parts that left the start code still open on the first tap, online and offline (ENG-1).

Run: python3 -I scripts/browser/test_start_room.py   (needs Chrome; CHROME=path; SHOTS=dir for pictures)
375 x 812. Stand-ins only: /api/stocks is a fetch stub with invented names and prices (test_stocks_page.py).
Checks:
  1. With no Stocks card on the page, the two files that left the start code (lib/stocks-data.js, lib/skyline-calc.js)
     are still asked for once the page is idle, so a first tap does not wait for them.
  2. Online, with a Stocks card: the Stocks tile on Today shows its figures, quick add reads a line and saves it, a tap
     on a shown time switches its form, and a tap on the tile opens the Stocks card.
  3. Offline after that one visit (server closed, a new page load): the same four, from the release cache alone.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_stocks_page as sp

MOVED = ["js/lib/stocks-data.js", "js/lib/skyline-calc.js"]
FETCHED = "(() => { const all = performance.getEntriesByType('resource').map((e) => e.name); return %r.every((f) => all.some((n) => n.split('?')[0].endsWith(f))); })()" % MOVED
NO_STOCKS = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('todo'), mk('notes')]});
  st.set('look', 'ring');
  return true;
})()"""
TILE = """(() => { const e = document.querySelector('.page:not([hidden]) .tile-money'); if (!e || e.hidden) return null;
  return {num: e.querySelector('.tile-num').textContent, label: e.querySelector('.tile-label').textContent, fine: e.querySelector('.tile-fine').textContent}; })()"""
TYPE = """((v) => { const i = document.querySelector('.page:not([hidden]) .qa-text'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })"""
# A shown time is its own switch (lib/fmt-tap.js): one tap changes its form, a second brings it back.
FLIP = """(() => { const sel = '.page:not([hidden]) .f-tap[data-f=clock]'; const a = document.querySelector(sel); if (!a) return null;
  const before = a.textContent; a.click(); const mid = document.querySelector(sel).textContent; document.querySelector(sel).click();
  return [before, mid, document.querySelector(sel).textContent]; })()"""


def main():
    tmp = tempfile.mkdtemp(prefix="zp-room-")
    c = h.Checks("start-room")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)

    def shot(name):
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"start-room-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def four(where, word):
        """The tile, quick add, a time tap and the Stocks tap, on a page that was just loaded."""
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa') && !!document.querySelector('.page:not([hidden]) .tile-money:not([hidden])')", timeout=20)
        t = cdp.value(TILE)
        c.ok(t is not None and t["num"] == "182.40" and "SAMPLEA" in t["label"] and "Information only" in t["fine"], f"{where}: the Stocks tile on Today shows its figures", str(t))
        cdp.value(TYPE + f"('{word} tomorrow 9am')")
        chips = h.wait_for(cdp, "document.querySelectorAll('.qa-chip.is-set').length === 2", timeout=10)
        c.ok(bool(chips), f"{where}: quick add reads the day and the time", str(cdp.value("document.querySelector('.qa-preview').textContent")))
        shot(f"{where}-quickadd")
        cdp.value("document.querySelector('.page:not([hidden]) .qa .plus').click(); true")
        h.open_tiles(cdp)
        got = h.wait_for(cdp, f"document.querySelector('[data-cid=c-todo]').textContent.includes('{word}')", timeout=10)
        c.ok(bool(got), f"{where}: the task is saved and shows in the To-do card", str(cdp.value("document.querySelector('.qa-preview').textContent")))
        flip = h.wait_for(cdp, FLIP, timeout=10)
        c.ok(bool(flip) and flip[0] != flip[1] and flip[0] == flip[2], f"{where}: a tap on a shown time switches its form, a second tap brings it back", str(flip))
        cdp.value("document.querySelector('.page:not([hidden]) .tile-money').click(); true")
        price = h.wait_for(cdp, "location.hash === '#/more' && (() => { const k = document.querySelector('.page:not([hidden]) [data-cid=c-stocks]'); return k && /182\\.40/.test(k.textContent) ? k.textContent.slice(0, 200) : null; })()", timeout=20)
        c.ok(bool(price), f"{where}: a tap on the tile opens the Stocks card with its price", str(cdp.value("[location.hash, (document.querySelector('.page:not([hidden])') || document.body).innerText.slice(0, 200)]")))
        c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth"), f"{where}: no sideways scroll")
        shot(f"{where}-stocks")

    try:
        cdp.call("Network.enable")
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=sp.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")

        # 1. No Stocks card, the ring on top: nothing on the page needs the two files, the idle warm fetches them.
        cdp.value(NO_STOCKS, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?warm=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 2")
        c.ok(cdp.value("!document.querySelector('.tile-money')"), "no Stocks card: no Stocks tile on Today")
        c.ok(bool(h.wait_for(cdp, FETCHED, timeout=15)), "the moved files are fetched when the page is idle", str(cdp.value("performance.getEntriesByType('resource').map((e) => e.name.split('/').pop()).filter((n) => /stocks|sky/.test(n))")))

        # 2. Online, with a Stocks card.
        cdp.value(sp.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(sp.SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?online=1#/")
        four("online", "Dentist")

        # 3. Offline after that visit: the server is gone and the page is loaded anew.
        h.wait_for(cdp, "navigator.serviceWorker.controller !== null", timeout=20)
        srv.close()
        cdp.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        cdp.call("Page.navigate", url=srv.url + "?offline=1#/")
        four("offline", "Plumber")
    finally:
        h.stop_chrome(chrome, profile)
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
