#!/usr/bin/env python3
"""Pictures of one mock-up on the shared test days. Run: python3 -I docs/mockups/home-2026-12-25/render.py a OUTDIR
Prints per picture: sideways scroll, targets under 44 px, page height, script errors."""
import base64
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "scripts" / "browser"))
import harness as h

SHOTS = [("busy", "07:00", "light", 375, 0), ("busy", "13:00", "light", 375, 0), ("busy", "17:08", "dark", 375, 0), ("busy", "02:00", "dark", 375, 0),
         ("busy", "09:40", "light", 320, 0), ("busy", "13:00", "light", 1280, 0), ("empty", "07:00", "light", 375, 0), ("empty", "17:20", "dark", 375, 0),
         ("hard", "13:00", "light", 375, 0), ("hard", "13:00", "light", 375, 1)]
PROBE = """(() => { const all = [...document.querySelectorAll('a,button,input,summary,[role=button],[role=slider]')];
  const small = all.filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((e) => (e.textContent || e.ariaLabel || e.tagName).trim().slice(0, 24));
  const d = document.documentElement; return {side: d.scrollWidth - d.clientWidth, small: small.slice(0, 6), height: d.scrollHeight, errs: window.ERRS}; })()"""


def main():
    name, out = sys.argv[1], Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    srv = h.Server(HERE)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source="window.ERRS=[];addEventListener('error',(e)=>ERRS.push(String(e.message||e.target.src)),true)")
        for day, at, theme, w, big in SHOTS:
            hgt = 812 if w < 700 else 900
            cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=2 if w < 700 else 1, mobile=w < 700)
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": theme}])
            query = f"day={day}&at={at}&theme={theme}&big={big}"
            cdp.call("Page.navigate", url=f"{srv.url.rstrip('/')}/{name}.html?{query}")
            h.wait_for(cdp, f"location.href.endsWith('{query}') && document.readyState === 'complete'")
            h.settle(cdp, 300, 4000)
            tag = f"{name}-{day}-{at.replace(':', '')}-{theme}-{w}{'-big' if big else ''}"
            info = cdp.value(PROBE)
            (out / (tag + ".png")).write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
            clip = {"x": 0, "y": 0, "width": w, "height": min(info["height"], 3000), "scale": 0.5}
            (out / (tag + "-full.png")).write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True, clip=clip)["data"]))
            print(tag, info, flush=True)
    finally:
        h.stop_chrome(chrome, profile)


main()
