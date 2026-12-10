#!/usr/bin/env python3
"""ZP-DESIGN1: render the mock pages in headless Chrome (stdlib CDP harness), measure them with the
same measure.js as today's screens, and write small PNGs plus before/after pairs. Docs tool, not shipped.
Usage: python3 docs/design/mock/capture.py [BEFORE_DIR]   (needs Pillow, so not -I on the system Python)
BEFORE_DIR holds the before-*.png files from capture_before.py (default: skip the pairs).
"""
import base64
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent.parent / "scripts" / "browser"))
import harness as h  # noqa: E402

MEASURE = (HERE / "measure.js").read_text(encoding="utf-8")
IMG = HERE / "img"
SCREENS = ["today", "news", "calendar", "lists", "money", "setup"]
# (look, screen list, widths, schemes). Look A, the recommended one, also gets dark and right to left.
JOBS = [(d, SCREENS, (375, 1440), ("light",)) for d in "abc"] + [("a", SCREENS, (375, 1440), ("dark",))]
EXTRA = [("a", "today-rtl", 375, "light"), ("a", "tools", 375, "light"), ("a", "settings", 375, "light")]
# Which before image each mock screen is paired with (from capture_before.py).
BEFORE = {"today": "before-home-{w}-light.png", "news": "before-news-{w}-light.png",
          "calendar": "before-card-c-calendar-{w}-light.png", "lists": "before-card-c-todo-{w}-light.png",
          "money": "before-card-c-stocks-{w}-light.png", "setup": "before-quiz-{w}-light.png"}


def small_png(raw, path, colours=96):
    """Quantise a screenshot to keep the repo light; text stays sharp at these colour counts."""
    from io import BytesIO
    from PIL import Image
    im = Image.open(BytesIO(raw)).convert("RGB")
    im.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)


def shot(cdp, path, width, max_h):
    hgt = min(int(cdp.value("document.documentElement.scrollHeight") or 900), max_h)
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=hgt, deviceScaleFactor=1, mobile=width < 500)
    cdp.sleep(300)
    raw = base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"])
    small_png(raw, path)
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=(812 if width < 500 else 900), deviceScaleFactor=1, mobile=width < 500)


def run(srv, width, scheme, pages, results):
    chrome, profile, cdp = h.start_chrome(width, 812 if width < 500 else 900)
    try:
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
        for d, screen in pages:
            cdp.call("Page.navigate", url=f"{srv.url}{d}/{screen}.html")
            cdp.sleep(700)
            results[f"{d}-{screen}-{width}-{scheme}"] = cdp.value(MEASURE)
            name = f"{d}-{screen}-{width}" + ("-dark" if scheme == "dark" else "") + ".png"
            shot(cdp, IMG / name, width, 3200 if width < 500 else 2000)
            print("shot", name, flush=True)
    finally:
        h.stop_chrome(chrome, profile)


def flow_shot(srv):
    chrome, profile, cdp = h.start_chrome(1360, 760)
    try:
        cdp.call("Page.navigate", url=f"{srv.url}a/flow.html")
        cdp.sleep(700)
        shot(cdp, IMG / "a-flow.png", 1360, 1200)
    finally:
        h.stop_chrome(chrome, profile)


def pairs(before_dir):
    """Today | proposed, side by side, one height, a plain label on each half. Every look at 375 px;
    look A also at 1440 px. The before images used are kept, quantised, in img/before/."""
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.load_default(size=28)
    (IMG / "before").mkdir(exist_ok=True)
    made = []
    jobs = [(d, w) for d in "abc" for w in (375,)] + [("a", 1440)]
    for screen, pat in BEFORE.items():
        for d, w in jobs:
            b, a = before_dir / pat.format(w=w), IMG / f"{d}-{screen}-{w}.png"
            if not (b.exists() and a.exists()):
                print("pair skipped (missing)", b.name, a.name)
                continue
            keep = IMG / "before" / b.name
            if not keep.exists():
                Image.open(b).convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(keep, optimize=True)
            ib, ia = Image.open(b).convert("RGB"), Image.open(a).convert("RGB")
            target = min(1400 if w < 500 else 1100, max(ib.height, ia.height))
            def fit(im):
                k = min(1.0, target / im.height)
                return im.resize((int(im.width * k), int(im.height * k)))
            ib, ia = fit(ib), fit(ia)
            gap, top = 40, 60
            out = Image.new("RGB", (ib.width + ia.width + gap * 3, max(ib.height, ia.height) + top + gap), "#FFFFFF")
            dr = ImageDraw.Draw(out)
            dr.text((gap, 16), "Today", fill="#0F1420", font=font)
            dr.text((gap * 2 + ib.width, 16), "Proposed: look " + d.upper(), fill="#0F1420", font=font)
            out.paste(ib, (gap, top)); out.paste(ia, (gap * 2 + ib.width, top))
            p = IMG / f"pair-{d}-{screen}-{w}.png"
            out.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(p, optimize=True)
            made.append(p.name)
    src = before_dir / "measure-before.json"
    if src.exists():
        (HERE / "measure-before.json").write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
    return made


def main():
    IMG.mkdir(exist_ok=True)
    if len(sys.argv) > 2 and sys.argv[2] == "--pairs-only":
        print("pairs", pairs(Path(sys.argv[1])))
        return
    srv = h.Server(HERE)
    results = {}
    try:
        for width in (375, 1440):
            for scheme in ("light", "dark"):
                pages = [(d, s) for d, scr, ws, schemes in JOBS if width in ws and scheme in schemes for s in scr]
                pages += [(d, s) for d, s, w, sc in EXTRA if w == width and sc == scheme]
                if pages:
                    run(srv, width, scheme, pages, results)
        flow_shot(srv)
    finally:
        srv.close()
    (HERE / "measure-mocks.json").write_text(json.dumps(results, indent=1), encoding="utf-8")
    if len(sys.argv) > 1:
        print("pairs", pairs(Path(sys.argv[1])))
    print("done", len(results))


if __name__ == "__main__":
    main()
