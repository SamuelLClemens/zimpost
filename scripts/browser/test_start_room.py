#!/usr/bin/env python3
"""Headless Chrome: the code that left the start code is truly not asked for to draw Today, and still works on the
first use, online and offline (ENG-1).

Run: python3 -I scripts/browser/test_start_room.py   (needs Chrome; CHROME=path; SHOTS=dir for pictures)
375 x 812. Stand-ins only: /api/stocks is a fetch stub with invented names and prices (test_stocks_page.py).
The moved files: lib/quickadd-live.js (the working part of quick add), lib/quickadd-parse.js (its reader of words),
lib/drag.js (long-press reorder), lib/shopping-add.js (add to the shopping list), lib/update.js (the update check).
Checks:
  1. Files only: no moved file is reached from app.js through static imports (the counted start set of
     scripts/check_budget.py), today.js lists the four it warms, and each is in the release list.
  2. A cold load (no worker, no HTTP cache), once per look: no moved file is asked for before the first paint or
     before Today is in the page; the four warmed files are not asked for within one second of the first paint,
     and are asked for once the page has gone quiet. A line typed before the working part of quick add is wired
     shows as typed and counts as unsaved at once.
  3. Online, with a Stocks card: every moved file is in the worker's release cache; on a card page loaded anew, the
     first long press brings drag.js and lifts the card; the Stocks tile shows its figures, quick add reads a line
     and saves it, a tap on a shown time switches its form, and a tap on the tile opens the Stocks card.
  4. Offline after that one visit (server closed, a new page load): the same, from the release cache alone.
"""
import base64
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import check_budget as budget
import harness as h
import test_stocks_page as sp

WARMED = ["quickadd-live.js", "quickadd-parse.js", "add-kinds.js", "drag.js", "shopping-add.js", "repeat.js"]   # asked for when the page is quiet
MOVED = WARMED + ["update.js"]                                                        # update.js starts after the paint
LOOK = "(async (look) => { const st = await import('/js/lib/store.js'); st.set('look', look); return true; })"
# Runs before the page's own code: the moment the first card of Today is in the page.
MARK = """(() => { const o = new MutationObserver(() => { if (document.querySelector('.wcard')) { window.__drawn = performance.now(); o.disconnect(); } });
  o.observe(document, {childList: true, subtree: true}); })()"""
# When each moved file was asked for (ms from the page load, null when not yet), the first paint and the mark above.
ASKED = """(() => { const all = performance.getEntriesByType('resource'); const out = {};
  for (const f of %r) { const e = all.find((x) => x.name.split('?')[0].endsWith('/js/lib/' + f)); out[f] = e ? Math.round(e.startTime) : null; }
  const p = performance.getEntriesByType('paint').find((x) => x.name === 'first-paint');
  return {files: out, paint: p ? Math.round(p.startTime) : null, drawn: window.__drawn ? Math.round(window.__drawn) : null}; })()""" % MOVED
CACHED = """(async () => { const out = {}; const names = (await caches.keys()).filter((n) => n.startsWith('myday-'));
  for (const f of %r) { out[f] = false; for (const n of names) if (await (await caches.open(n)).match(new URL('js/lib/' + f, location.href).href)) out[f] = true; }
  return out; })()""" % MOVED
# A point on a card's title bar that is not a button (the long press starts there), on the page that is open.
HEAD = """(() => { for (const e of document.querySelectorAll('.page:not([hidden]) .wcard .wcard-head')) {
    e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect();
    for (const x of [r.left + r.width / 2, r.left + 24, r.right - 24]) for (const y of [r.top + 4, r.top + r.height / 2]) {
      const at = document.elementFromPoint(x, y);
      if (at && e.contains(at) && !at.closest('button, a, input, select, textarea')) return {x, y, cid: e.closest('.wcard').dataset.cid};
    } }
  return null; })()"""
HAS_DRAG = "performance.getEntriesByType('resource').some((e) => e.name.split('?')[0].endsWith('/js/lib/drag.js'))"
TYPED = """(() => { const f = document.querySelector('.page:not([hidden]) .qa'); const i = f.querySelector('.qa-text');
  i.value = 'Water  the plants'; i.dispatchEvent(new Event('input', {bubbles: true}));
  const out = [f.querySelector('.qa-title') ? f.querySelector('.qa-title').textContent : null, f.querySelectorAll('.qa-chip').length, f.dataset.dirty === '1'];
  setTimeout(() => { i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})); }, 300);
  return out; })()"""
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

    def press(where):
        """A fresh load of the More page (Today is not drawn, so nothing was warmed): the first long press lifts a card."""
        cdp.call("Page.navigate", url=srv.url + f"?press={where}#/more")
        head = h.wait_for(cdp, HEAD, timeout=20)
        before = cdp.value(HAS_DRAG)
        c.ok(bool(head) and not before, f"{where}: a card page is drawn without drag.js", str([head, before]))
        if not head:
            return
        cdp.call("Input.dispatchMouseEvent", type="mouseMoved", x=head["x"], y=head["y"])
        cdp.call("Input.dispatchMouseEvent", type="mousePressed", x=head["x"], y=head["y"], button="left", buttons=1, clickCount=1)
        lifted = h.wait_for(cdp, "(() => { const e = document.querySelector('.wcard.is-lifted'); return e ? e.dataset.cid : null; })()", timeout=5, step=0.1)
        cdp.call("Input.dispatchMouseEvent", type="mouseReleased", x=head["x"], y=head["y"], button="left", buttons=0, clickCount=1)
        c.ok(lifted == head["cid"] and cdp.value(HAS_DRAG), f"{where}: the first long press on a card brings drag.js and lifts that card", str([head, lifted]))
        c.ok(bool(h.wait_for(cdp, "!document.querySelector('.is-lifted') && !document.querySelector('.is-sorting')", timeout=5)), f"{where}: letting go puts the card down")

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

        # 1. Files only. The counted start set is the one scripts/check_budget.py adds up.
        graph = {f.name for f in budget.boot_graph() if f.parent.name == "lib"}
        c.ok(not graph & set(MOVED), "no moved file is in the counted start set (static imports from app.js)", str(sorted(graph & set(MOVED))))
        listed = re.search(r"const LATER_FILES = (\[[^\]]*\]);", (h.ROOT / "site" / "js" / "screens" / "today.js").read_text())
        c.ok(bool(listed) and sorted(json.loads(listed.group(1))) == sorted(WARMED), "today.js warms the six files that come with a first use", str(listed and listed.group(1)))
        files = json.loads((Path(tmp) / "site" / "asset-manifest.json").read_text())["files"]
        c.ok(all(f"js/lib/{f}" in files for f in MOVED), "every moved file is in the release list", str([f for f in MOVED if f"js/lib/{f}" not in files]))

        # 2. A cold load per look: nothing of the moved code is asked for to draw Today.
        cdp.value(sp.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=MARK)
        cdp.call("Network.setBypassServiceWorker", bypass=True)
        cdp.call("Network.setCacheDisabled", cacheDisabled=True)
        for look in ("ring", "line"):
            cdp.value(sp.SETUP, wait=True)
            cdp.value(LOOK + f"('{look}')", wait=True)
            cdp.call("Page.navigate", url=srv.url + f"?cold={look}#/")
            h.wait_for(cdp, "window.__drawn > 0 && performance.getEntriesByType('paint').length > 0 && performance.now() > performance.getEntriesByType('paint')[0].startTime + 1100", timeout=30, step=0.05)
            m = cdp.value(ASKED)
            c.ok(m["paint"] is not None and m["drawn"] is not None, f"{look}: the page painted and Today is in the page", str(m))
            early = {} if m["paint"] is None or m["drawn"] is None else None
            if early is None:
                early = {f: at for f, at in m["files"].items() if at is not None and (at <= m["paint"] or at <= m["drawn"])}
            c.ok(not early, f"{look}: no moved file is asked for before the first paint or before Today is in the page", str(m))
            soon = {f: m["files"][f] for f in WARMED if m["files"][f] is not None}
            c.ok(not soon, f"{look}: the warmed files are not asked for within one second of the first paint", str(m))
            c.ok(bool(h.wait_for(cdp, "(() => { const m = %s; return Object.values(m.files).every((v) => v !== null); })()" % ASKED, timeout=20)), f"{look}: every moved file is asked for once the page has gone quiet", str(cdp.value(ASKED)))
            # The bar is not wired yet (nothing touched it): typed words show as typed and count as unsaved in the same turn.
            typed = cdp.value(TYPED)
            c.ok(typed == ["Water the plants", 2, True], f"{look}: before the working part is wired, a typed line shows as typed and counts as unsaved", str(typed))
            c.ok(bool(h.wait_for(cdp, "document.querySelector('.qa-text').value === '' && !document.querySelector('[data-dirty]')", timeout=5)), f"{look}: emptying the line clears the unsaved mark")
        cdp.call("Network.setCacheDisabled", cacheDisabled=False)
        cdp.call("Network.setBypassServiceWorker", bypass=False)

        # 3. Online, with a Stocks card, the ring on top.
        cdp.value(sp.SETUP, wait=True)
        cdp.value(LOOK + "('ring')", wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(sp.SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?online=1#/")
        h.wait_for(cdp, "navigator.serviceWorker.controller !== null", timeout=20)
        cached = cdp.value(CACHED, wait=True)
        c.ok(all(cached.values()), "every moved file is in the worker's release cache", str(cached))
        press("online")
        cdp.call("Page.navigate", url=srv.url + "?online=2#/")
        four("online", "Dentist")

        # 4. Offline after that visit: the server is gone and the page is loaded anew.
        h.wait_for(cdp, "navigator.serviceWorker.controller !== null", timeout=20)
        srv.close()
        cdp.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        press("offline")
        cdp.call("Page.navigate", url=srv.url + "?offline=1#/")
        four("offline", "Plumber")
    finally:
        h.stop_chrome(chrome, profile)
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
