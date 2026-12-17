#!/usr/bin/env python3
"""Headless Chrome: pages do not jump while they load (ZP-STEADY). Six screens at 375 and 1440 px.

Run: python3 -I scripts/browser/test_steady.py   (needs Chrome; CHROME=path to override)
Env: WIDTHS=375,1440; RUNS=6; LIST=1 prints what moved.
Two kinds of load, example data only:
  quick: files come from this machine at once; the median of RUNS loads counts (one reading is noise).
  slow:  every file takes 60 ms and js/early.js takes 500 ms, with no worker and no cache, so the browser paints before
         the scripts arrive. This is the load that showed the jump on the live site (0.185 in 1 of 4 loads).
Layout shift must stay at 0.1 or less in both.
"""
import base64
import os
import shutil
import statistics
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import test_today as today
import today_data as data
import today_fixture as fx

SCREENS = ["/", "/news", "/calendar", "/lists", "/more", "/settings"]
LIMIT = 0.1
MAIN = "Math.round(document.querySelector('#screen').getBoundingClientRect().width)"
ROOM = "Math.round(document.documentElement.clientWidth - parseFloat(getComputedStyle(document.body).paddingInlineStart) - parseFloat(getComputedStyle(document.body).marginInlineStart))"   # without the side menu and the scroll bar
WIDTH = {"/news": 1280, "/settings": 560}   # the other four are 1400 on a wide screen


class SlowServer(h.Server):
    """The same static server; `slow` switches the delays on."""
    slow = False

    def __init__(self, root):
        super().__init__(root)
        outer, base = self, self.httpd.RequestHandlerClass

        class Handler(base):
            def do_GET(self):
                if outer.slow:
                    time.sleep(0.5 if self.path.endswith("/early.js") else 0.06)
                super().do_GET()

        self.httpd.RequestHandlerClass = Handler


def load(cdp, srv, route, tag):
    cdp.call("Page.navigate", url=srv.url + f"?s={tag}#{route}")
    h.wait_for(cdp, f"location.search === '?s={tag}' && document.readyState === 'complete' && document.querySelector('#screen').children.length > 0", timeout=20)
    if route == "/":
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12", timeout=20)
    h.settle(cdp, 1200, 12000)
    if os.environ.get("LIST"):
        print("   ", route, tag, cdp.value("JSON.stringify(window.__src)"))
    return cdp.value("window.__cls")


def run(width, runs):
    tmp = tempfile.mkdtemp(prefix="zp-steady-")
    c = h.Checks(f"steady-{width}")
    h.build_release(Path(tmp) / "site")
    srv = SlowServer(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        for source in (news.STUB, fx.STUB, today.CLS_OBSERVER):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        narrow = min(width, 560)
        c.ok(cdp.value(MAIN) == narrow, "a new install: the quiz starts narrow", str(cdp.value(MAIN)))
        c.ok(cdp.value(fx.SETUP, wait=True) is True, "fixture set")
        h.settle(cdp, 600, 8000)
        cdp.value(data.CARDS12, wait=True)
        cdp.value(data.SEED, wait=True)
        for route in SCREENS:
            got = [round(load(cdp, srv, route, f"q{i}"), 3) for i in range(runs)]
            c.ok(statistics.median(got) <= LIMIT, f"{route} quick: layout shift {LIMIT} or less (median of {runs})", str(got))
            print(f"measured {width} px {route} quick: median {statistics.median(got):.3f}, highest {max(got):.3f}")
            want = min(cdp.value(ROOM), WIDTH.get(route, 1400))
            c.ok(cdp.value(MAIN) == want, f"{route}: the page is {want} px wide", str(cdp.value(MAIN)))
            c.ok(cdp.value("document.querySelectorAll('[data-wait]').length") == 0, f"{route}: no card is left invisible")
            if os.environ.get("SHOTS"):
                name = route.strip("/") or "today"
                Path(os.environ["SHOTS"], f"steady-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        for route, want in (("/lists", 1400), ("/settings", 560), ("/news", 1280), ("/", 1400)):   # inside the app, without a load
            cdp.value(f"location.hash = '#{route}'; true")
            h.wait_for(cdp, f"document.body.dataset.route === '{route}'", timeout=10)
            want = min(cdp.value(ROOM), want)
            c.ok(cdp.value(MAIN) == want, f"{route}: right width after a tap on a link", str(cdp.value(MAIN)))
        cdp.call("Network.enable")
        cdp.call("Network.setBypassServiceWorker", bypass=True)
        cdp.call("Network.setCacheDisabled", cacheDisabled=True)
        srv.slow = True
        for route in SCREENS:
            got = [round(load(cdp, srv, route, f"s{i}"), 3) for i in range(2)]
            c.ok(max(got) <= LIMIT, f"{route} slow: layout shift {LIMIT} or less in every load", str(got))
            print(f"measured {width} px {route} slow: highest {max(got):.3f}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
    return c.bad


if __name__ == "__main__":
    n = int(os.environ.get("RUNS", "6"))
    raise SystemExit(1 if sum(run(int(w), n) for w in os.environ.get("WIDTHS", "375,1440").split(",")) else 0)
