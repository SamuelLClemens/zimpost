"""Renders the mock-ups with headless Chrome over CDP (repo harness), measures height and small controls.
Run from the repo root: python3 docs/mockups/zp-today-2026-12-16/render.py   (needs Google Chrome; one instance at a time)"""
import base64, json, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent.parent / "scripts" / "browser"))
import harness

MEASURE = """(() => {
  const els = [...document.querySelectorAll('a,button,input,select,summary,[tabindex]')];
  const small = [];
  for (const e of els) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (r.width < 44 - 0.01 || r.height < 44 - 0.01) small.push(e.tagName + '.' + e.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  return {height: document.documentElement.scrollHeight, controls: els.filter(e => e.getBoundingClientRect().width).length, small};
})()"""

def shot(cdp, path, h):
    cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=h, deviceScaleFactor=2, mobile=True)
    cdp.sleep(150)
    data = cdp.call("Page.captureScreenshot", format="jpeg", quality=60, captureBeyondViewport=False)["data"]
    path.write_bytes(base64.b64decode(data))

def main():
    chrome, profile, cdp = harness.start_chrome(375, 800)
    res = {}
    try:
        cdp.call("Emulation.setEmulatedMedia", media="", features=[{"name": "prefers-color-scheme", "value": "light"}, {"name": "prefers-reduced-motion", "value": "reduce"}])
        for v in "abc":
            cdp.call("Page.navigate", url=(HERE / f"{v}.html").as_uri())
            cdp.sleep(500)
            cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=800, deviceScaleFactor=2, mobile=True)
            closed = cdp.value(MEASURE)
            shot(cdp, HERE / f"{v}-375.jpg", closed["height"])
            cdp.value("document.querySelectorAll('details').forEach(d => d.open = true)")
            cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=800, deviceScaleFactor=2, mobile=True)
            opened = cdp.value(MEASURE)
            shot(cdp, HERE / f"{v}-375-expanded.jpg", opened["height"])
            res[v] = {"height_default": closed["height"], "height_expanded": opened["height"], "controls": opened["controls"], "small_controls": opened["small"],
                      "overflow_x": cdp.value("document.documentElement.scrollWidth - 375")}
            if v == "b":
                cdp.call("Emulation.setEmulatedMedia", media="", features=[{"name": "prefers-color-scheme", "value": "dark"}, {"name": "prefers-reduced-motion", "value": "reduce"}])
                cdp.value("document.querySelectorAll('details').forEach(d => d.open = false)")
                cdp.sleep(150)
                shot(cdp, HERE / "b-375-dark.jpg", closed["height"])
                cdp.call("Emulation.setEmulatedMedia", media="", features=[{"name": "prefers-color-scheme", "value": "light"}, {"name": "prefers-reduced-motion", "value": "reduce"}])
    finally:
        harness.stop_chrome(chrome, profile)
    (HERE / "measurements.json").write_text(json.dumps(res, indent=1))
    print(json.dumps(res, indent=1))

main()
