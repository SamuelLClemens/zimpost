"""Opens every mock-up page in headless Chrome at real sizes, measures it, and saves pictures.
Run from the repo root (one Chrome at a time): python3 docs/mockups/zp-redesign-2026-12-17/render.py"""
import base64, json, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent.parent / "scripts" / "browser"))
import harness

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "shots"
SIZES = {"375": (375, 812), "768": (768, 1024), "820": (820, 1180), "1024": (1024, 768), "1180": (1180, 820), "1440": (1440, 900)}
PAGES = ["a/home", "b/home", "c/home", "a/news", "a/story/ship", "a/story/vote", "a/story/rate", "a/calendar", "a/lists", "a/family", "a/weather", "a/stocks", "a/budget", "a/notes", "a/settings", "a/nothing", "wall"]
FULL = {"a/home", "b/home", "c/home", "a/news", "wall"}
MEASURE = """(() => { const small = [], cut = []; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
 for (const e of document.querySelectorAll('a,button,input,summary')) { const r = vis(e); if (r && (r.width < 43.9 || r.height < 43.9)) small.push((e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 18) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
 for (const e of document.querySelectorAll('.card,.cbody,.ev,.who,.wp,.btn,.sbody')) { if (vis(e) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && getComputedStyle(e).display !== 'inline') cut.push(e.className + ' ' + e.textContent.trim().slice(0, 24)); }
 const W = innerWidth, wide = [...document.querySelectorAll('#app *')].filter((e) => { const r = vis(e); return r && r.right > W + 1 && !e.closest('.quick,.hours,svg'); }).slice(0, 3).map((e) => e.className || e.tagName);
 return { height: document.documentElement.scrollHeight, over_x: document.documentElement.scrollWidth - W, small, cut, wide, home: !!document.querySelector('a[href$="/home"]'), h1: (document.querySelector('h1') || {}).textContent || '' }; })()"""

def media(cdp, scheme): cdp.call("Emulation.setEmulatedMedia", media="", features=[{"name": "prefers-color-scheme", "value": scheme}, {"name": "prefers-reduced-motion", "value": "reduce"}])
def size(cdp, w, h): cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=w < 1200)
def shot(cdp, name):
    data = cdp.call("Page.captureScreenshot", format="jpeg", quality=68, captureBeyondViewport=False)["data"]
    (OUT / f"{name}.jpg").write_bytes(base64.b64decode(data))
def open_page(cdp, page): cdp.value(f"location.hash = '#{page}'"); cdp.sleep(120)

def flow(cdp):
    """Clicks through the main paths, so clickable is measured and not claimed."""
    q = lambda js: cdp.value(js)
    out = {}
    size(cdp, 375, 812); open_page(cdp, "a/home")
    ids = q("[...document.querySelectorAll('.card')].map((e) => e.getAttribute('href'))")
    bad = []
    for h in ids:
        open_page(cdp, "a/home"); q(f"document.querySelector('.card[href=\"{h}\"]').click()"); cdp.sleep(60)
        there = q("location.hash"); q("document.querySelector('.backhome').click()"); cdp.sleep(60)
        if there != h or q("location.hash") != "#a/home": bad.append([h, there, q("location.hash")])
    out["cards_opened"] = len(ids); out["cards_failed"] = bad
    q("scrollTo(0, 700)"); y = q("scrollY"); q("document.querySelector('.card').click()"); cdp.sleep(80); q("document.querySelector('.backhome').click()"); cdp.sleep(80)
    out["scroll_back"] = [y, q("scrollY")]
    q("document.querySelector('[data-act=edit]').click()"); first = q("document.querySelector('.erow b').textContent")
    q("document.querySelector('[data-act=mv][data-d=\"1\"]').click()"); out["moved"] = [first, q("document.querySelector('.erow b').textContent")]
    out["edit_375"] = q(MEASURE); shot(cdp, "a-edit-375")
    n = q("document.querySelectorAll('.erow').length"); q("document.querySelector('[data-act=rm]').click()"); out["removed"] = [n, q("document.querySelectorAll('.erow').length")]
    q("document.querySelector('[data-act=put]:last-child').click()"); out["added_back"] = q("document.querySelectorAll('.erow').length")
    open_page(cdp, "a/lists"); q("document.querySelector('.tick').click()"); cdp.sleep(60); out["postmark"] = q("!!document.querySelector('.postmark')"); shot(cdp, "a-done-375")
    q("document.querySelector('.toast button').click()"); out["undo"] = q("!document.querySelector('.postmark')")
    size(cdp, 1180, 820); open_page(cdp, "wall"); q("document.querySelector('.tick').click()"); cdp.sleep(60); out["who_asked"] = q("!!document.querySelector('.ask')"); shot(cdp, "wall-who-1180")
    q("document.querySelector('.ask button').click()"); q("document.querySelector('[data-act=guest]').click()"); cdp.sleep(60); out["guest_private_rows"] = q("document.querySelectorAll('.wp,.row,.msgs').length"); shot(cdp, "wall-guest-1180")
    q("document.querySelector('[data-act=guest]').click()")
    return out

def main():
    OUT.mkdir(exist_ok=True)
    chrome, profile, cdp = harness.start_chrome(375, 800)
    res = {}
    try:
        media(cdp, "light"); size(cdp, 375, 812)
        cdp.call("Page.navigate", url=(HERE / "index.html").as_uri()); cdp.sleep(500)
        for sname, (w, h) in SIZES.items():
            for page in PAGES:
                size(cdp, w, h); open_page(cdp, page)
                m = cdp.value(MEASURE); res[f"{page}@{sname}"] = m
                if page in FULL or (sname in ("375", "1440") and page in ("a/story/ship", "a/calendar", "a/family", "a/weather", "a/lists")):
                    if page != "wall": size(cdp, w, min(m["height"], 3200)); cdp.sleep(60)
                    shot(cdp, f"{page.replace('/', '-')}-{sname}")
        media(cdp, "dark")
        for sname, page in (("375", "a/home"), ("1440", "a/home"), ("1440", "b/home"), ("1180", "wall"), ("375", "a/news"), ("1440", "c/home")):
            w, h = SIZES[sname]; size(cdp, w, h); open_page(cdp, page); m = cdp.value(MEASURE)
            if page != "wall": size(cdp, w, min(m["height"], 3200)); cdp.sleep(60)
            shot(cdp, f"{page.replace('/', '-')}-{sname}-dark")
        media(cdp, "light"); res["flow"] = flow(cdp)
    finally:
        harness.stop_chrome(chrome, profile)
    (OUT / "measurements.json").write_text(json.dumps(res, indent=1))
    for k, v in res.items():
        if k == "flow": print("flow", json.dumps({a: b for a, b in v.items() if a != "edit_375"}), "edit small:", v["edit_375"]["small"], "over_x", v["edit_375"]["over_x"])
        elif v["over_x"] > 0 or v["small"] or v["cut"] or v["wide"] or not v["home"]: print(k, "over_x", v["over_x"], "small", v["small"][:4], "cut", v["cut"][:4], "wide", v["wide"], "home", v["home"])
    print("pages measured:", len(res) - 1)

main()
