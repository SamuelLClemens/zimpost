"""ZP-M1 and ZP-M4 measuring run (not a pass or fail test; it prints numbers). Serves a copy of site/ on 127.0.0.1, opens it in
headless Chrome over CDP at 375 px, uses the Today fixture (a made-up place, diary link and key on a local page), visits every
tab and the Settings screen, and prints:
  M4: every request origin the page made, with method and path for any that is not the page's own origin.
  M1: Largest Contentful Paint and long-task time (a stand-in for Total Blocking Time) for the first
      load of Today with a cold profile. This is NOT Lighthouse (no Node package is installed here); label it so.
Run: python3 -I scripts/browser/measure_network.py [runs]"""
import json
import shutil
import statistics
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h  # noqa: E402
import today_fixture as fx  # noqa: E402

ROUTES = ["/", "/news", "/calendar", "/lists", "/more", "/settings"]
OBS = """(() => {
  window.__m = {lcp: 0, longMs: 0, long: 0};
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({type: 'largest-contentful-paint', buffered: true});
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.long++; window.__m.longMs += Math.max(0, e.duration - 50); } }).observe({type: 'longtask', buffered: true});
})()"""


def one_run(first):
    tmp = tempfile.mkdtemp(prefix="zp-measure-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    out = {"origin": urlparse(srv.url).netloc, "requests": [], "bytes": 0}
    try:
        cdp.call("Network.enable")
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=OBS)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        cdp.sleep(800)
        cdp.events.clear()
        cdp.call("Page.navigate", url=srv.url + "?m=1#/")   # first measured load, with data set
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6", timeout=40)
        cdp.sleep(3000)
        out["m"] = cdp.value("window.__m")
        for r in ROUTES[1:]:
            cdp.value(f"location.hash = '#{r}'; true")
            cdp.sleep(1500)
        for ev in cdp.events:
            p = ev.get("params", {})
            if ev.get("method") == "Network.requestWillBeSent":
                rq = p["request"]
                u = urlparse(rq["url"])
                out["requests"].append((u.scheme, u.netloc, rq["method"], u.path))
            elif ev.get("method") == "Network.loadingFinished":
                out["bytes"] += int(p.get("encodedDataLength", 0))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return out


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 4
    runs = [one_run(i == 0) for i in range(n)]
    reqs = runs[0]["requests"]
    own = runs[0]["origin"]
    hosts = {}
    for sc, host, method, path in reqs:
        hosts[host] = hosts.get(host, 0) + 1
    print(f"M4: {len(reqs)} requests in run 1 over Today and every tab; origins: {json.dumps(hosts)}")
    foreign = [r for r in reqs if r[1] != own and r[0] in ("http", "https", "ws", "wss")]
    print(f"M4: requests to any origin other than the page's own: {len(foreign)}")
    for r in foreign:
        print("   ", r)
    api = sorted({(m, p) for _, host, m, p in reqs if host == own and p.startswith("/api/")})
    print("M4: own-origin API calls seen:", api)
    lcp = [r["m"]["lcp"] for r in runs if r.get("m")]
    lt = [r["m"]["longMs"] for r in runs if r.get("m")]
    f = lambda v: f"median {statistics.median(v):.0f}, min {min(v):.0f}, max {max(v):.0f}"
    print(f"M1 (not Lighthouse, headless Chrome, 375 px, {n} runs, no throttling): LCP ms {f(lcp)}; long-task time over 50 ms ms {f(lt)}")


main()
