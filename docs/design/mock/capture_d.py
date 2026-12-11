#!/usr/bin/env python3
"""ZP-DESIGN2: pictures and measurements for look D, plus a measure-only pass over look C with the new
metrics, the Today fold at 375 x 667 for C and D, and the C | D pair pictures. Docs tool, not shipped.
It never rewrites the A, B or C pictures, and it merges its rows into measure-mocks.json.
Usage: python3 docs/design/mock/capture_d.py   (needs Pillow, so not -I on the system Python)
"""
import base64
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent.parent.parent / "scripts" / "browser"))
import harness as h  # noqa: E402
from capture import MEASURE, IMG, small_png, shot  # noqa: E402

D_SCREENS = ["today", "news", "calendar", "lists", "money", "setup", "settings", "tools", "states"]
C_SCREENS = ["today", "news", "calendar", "lists", "money", "setup"]
PAIRS = ["today", "news", "calendar", "lists", "money", "setup"]


def run(srv, width, scheme, results, pages, png=True, height=None, tag=""):
    hgt = height or (812 if width < 500 else 900)
    chrome, profile, cdp = h.start_chrome(width, hgt)
    try:
        cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=hgt, deviceScaleFactor=1, mobile=width < 500)
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
        for d, screen in pages:
            cdp.call("Page.navigate", url=f"{srv.url}{d}/{screen}.html")
            cdp.sleep(700)
            results[f"{d}-{screen}-{width}-{scheme}{tag}"] = cdp.value(MEASURE)
            if png == "fold":
                raw = base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"])
                small_png(raw, IMG / f"{d}-{screen}-fold-{width}x{hgt}.png")
            elif png:
                name = f"{d}-{screen}-{width}" + ("-dark" if scheme == "dark" else "") + ".png"
                shot(cdp, IMG / name, width, 3200 if width < 500 else 2000)
            print("done", d, screen, width, scheme, tag, flush=True)
    finally:
        h.stop_chrome(chrome, profile)


def pair(left, right, out, labels=("Look C", "Look D (merged)")):
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.load_default(size=28)
    il, ir = Image.open(left).convert("RGB"), Image.open(right).convert("RGB")
    target = min(1600, max(il.height, ir.height))

    def fit(im):
        k = min(1.0, target / im.height)
        return im.resize((int(im.width * k), int(im.height * k)))
    il, ir = fit(il), fit(ir)
    gap, top = 40, 60
    img = Image.new("RGB", (il.width + ir.width + gap * 3, max(il.height, ir.height) + top + gap), "#FFFFFF")
    dr = ImageDraw.Draw(img)
    dr.text((gap, 16), labels[0], fill="#0F1420", font=font)
    dr.text((gap * 2 + il.width, 16), labels[1], fill="#0F1420", font=font)
    img.paste(il, (gap, top))
    img.paste(ir, (gap * 2 + il.width, top))
    img.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out, optimize=True)
    return out.name


def main():
    IMG.mkdir(exist_ok=True)
    srv = h.Server(HERE)
    results = {}
    try:
        for width in (375, 1440):
            for scheme in ("light", "dark"):
                pages = [("d", s) for s in D_SCREENS] + ([("d", "today-rtl")] if width == 375 and scheme == "light" else [])
                run(srv, width, scheme, results, pages)
                run(srv, width, scheme, results, [("c", s) for s in C_SCREENS], png=False, tag="-design2")
        run(srv, 375, "light", results, [("c", "today"), ("d", "today")], png="fold", height=667, tag="-fold667")
    finally:
        srv.close()
    path = HERE / "measure-mocks.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data.update(results)
    path.write_text(json.dumps(data, indent=1), encoding="utf-8")
    made = [pair(IMG / f"c-{s}-375.png", IMG / f"d-{s}-375.png", IMG / f"pair-cd-{s}-375.png") for s in PAIRS]
    made.append(pair(IMG / "c-today-fold-375x667.png", IMG / "d-today-fold-375x667.png", IMG / "pair-cd-today-fold-375.png"))
    print("pairs", made)
    print("rows", len(results))


if __name__ == "__main__":
    main()
