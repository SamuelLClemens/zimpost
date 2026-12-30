#!/usr/bin/env python3
"""Phone pictures of the CAL-G mock-up. Run: python3 -I docs/mockups/cal-g-2026-12-28/render.py OUTDIR
Prints per picture: sideways scroll, targets under 44 px in the page chrome, names cut by their box, script errors."""
import base64
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "scripts" / "browser"))
import harness as h

PROBE = """(() => { const d = document.documentElement, name = (e) => (e.textContent || e.ariaLabel || '').trim().slice(0, 30);
  const small = [...document.querySelectorAll('button:not(.ev):not(.bl),a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(name);
  const cut = [...document.querySelectorAll('.ev,.bl,h1,h2,.nx,.plan span,.chip span,.seg button,.cols div,.tabs a')].filter((e) => {
    const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), b = e.getBoundingClientRect();
    return t.right > b.right + 0.5 || t.left < b.left - 0.5 || t.bottom > b.bottom + 1.5; }).map(name);
  const plans = [...document.querySelectorAll('.ev,.bl')], timeOnly = plans.filter((e) => /^[0-9]/.test(e.textContent)).map(name);
  return {side: d.scrollWidth - d.clientWidth, small, cut, plans: plans.length, timeOnly, errs: window.ERRS}; })()"""


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    srv = h.Server(HERE)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source="window.ERRS=[];addEventListener('error',(e)=>ERRS.push(String(e.message)))")
        for w, hgt in ((375, 812), (375, 667)):
            cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=2, mobile=True)
            for view in ("month", "week", "day"):
                for theme in ("light", "dark"):
                    query = f"view={view}&theme={theme}&h={hgt}"
                    cdp.call("Page.navigate", url=f"{srv.url}index.html?{query}")
                    h.wait_for(cdp, f"location.href.endsWith('{query}') && document.body && document.body.dataset.ready === '1'")
                    h.settle(cdp, 200, 3000)
                    tag = f"{view}-{theme}-{w}" + ("" if hgt == 812 else f"x{hgt}")
                    (out / f"{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
                    print(tag, cdp.value(PROBE), flush=True)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()


main()
