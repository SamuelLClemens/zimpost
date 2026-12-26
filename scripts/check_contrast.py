#!/usr/bin/env python3
"""Contrast guard for site/css/tokens.css (PLAN section 7). Run alone or through scripts/check.py.

Reads the light block (:root) and the dark block (inside prefers-color-scheme: dark), then
measures WCAG 2 contrast ratios. Text pairs need 4.5:1; stripes, borders and the action fill
need 3:1 against the card and the page (the orange fill also has a --accent edge). Each stripe must
also sit well away from the orange action fill (CIE76 distance), so the only primary-action colour
is never mistaken for a stripe.
Colour is never the only cue: the stripes also carry a position and a label in the UI.
Usage: check_contrast.py            prints the measured table and exits non-zero on a failure.
"""
import re, sys
from pathlib import Path

TOKENS = Path(__file__).resolve().parent.parent / "site" / "css" / "tokens.css"
TEXT_MIN, UI_MIN, DISTANCE_MIN = 4.5, 3.0, 25.0
STRIPES = ["stripe-today", "stripe-money", "stripe-world", "stripe-home"]
# Calendar palette (slice 13b): the owner picks one per calendar; the mark sits on a card row too.
CAL = ["cal-sun", "cal-navy", "cal-sky", "cal-purple", "cal-green", "cal-teal", "cal-pink", "cal-slate"]
TEXT_PAIRS = [("text", "bg"), ("text", "surface"), ("text", "surface-2"), ("muted", "bg"),
              ("muted", "surface"), ("muted", "surface-2"), ("accent", "bg"), ("accent", "surface"),
              ("danger", "bg"), ("danger", "surface"), ("on-accent", "accent-fill")]
UI_PAIRS = [(s, bg) for s in STRIPES for bg in ("surface", "bg")] + [
    (c, bg) for c in CAL for bg in ("surface", "bg", "surface-2")] + [
    ("border-strong", "bg"), ("border-strong", "surface"), ("accent-fill", "surface"), ("accent-fill", "bg")]
# Budget category marks (slice 15): donut and trend segments on the card.
CATS = ["cat-food", "cat-home", "cat-transport", "cat-shopping", "cat-other"] + [f"cat-x{i}" for i in range(1, 7)]
UI_PAIRS += [(c, "surface") for c in CATS]
# My days (slice 14): the source dot and pressed chips on the card and the page, and their label.
UI_PAIRS += [("src-days", "surface"), ("src-days", "bg"), ("src-days", "surface-2")]
TEXT_PAIRS += [("on-days", "src-days")]
# Look D (ZP-UI1): the glyph on every group colour chip, the Undo bar text and its orange action word,
# and money up/down text. --skel (loading shapes) is decoration and exempt.
# ZP-UI3: the card chip of the "me" group (and any card with no group) is the text colour; its glyph is --on-stripe.
TEXT_PAIRS += [("on-stripe", c) for c in STRIPES] + [("on-stripe", "text"), ("inv-text", "inv-bg"), ("inv-accent", "inv-bg"),
               ("up", "bg"), ("up", "surface"), ("up", "surface-2"),
               ("down", "bg"), ("down", "surface"), ("down", "surface-2")]
# Slice 2b (2026-12-03, logo palette): logo orange #F58220 is 2.35:1 on cream, so light mode uses the
# darker #D45F00 (3.50:1 on the page, 3.74:1 on the card). Buttons keep their 1px --accent edge.
# DS-1: words on the group tints, the sky blends and the night card; names on calendar blocks and bars.
GROUPS = [("today", "cal-sun"), ("money", "cal-navy"), ("world", "cal-sky"), ("home", "cal-purple")]
GROUNDS = [f"tint-{g}" for g, _ in GROUPS] + ["sky-dawn-a", "sky-day-a", "sky-dusk-a", "sky-dusk-b", "sky-end"]
TEXT_PAIRS += [(fg, bg) for bg in GROUNDS for fg in ("text", "muted")]
TEXT_PAIRS += [("night-on", "night-a"), ("night-on", "night-b")] + [("on-stripe", c) for c in CAL]
UI_PAIRS += [(hue, f"tint-{g}") for g, hue in GROUPS] + [("surface", "up")]

def parse(css):
    m = re.search(r"@media \(prefers-color-scheme: dark\)\s*\{(.*)\}\s*$", css, re.S)
    dark_css = m.group(1) if m else ""
    light_css = css[:m.start()] if m else css
    grab = lambda s: dict(re.findall(r"--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b", s))
    light = grab(light_css)
    return {"light": light, "dark": {**light, **grab(dark_css)}}

def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)

def lab(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    x = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047
    y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 216 / 24389 else (24389 / 27 * t + 16) / 116
    fx, fy, fz = f(x), f(y), f(z)
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)

def distance(a, b):
    return sum((p - q) ** 2 for p, q in zip(lab(a), lab(b))) ** 0.5

def measure(report=False):
    """Return the list of failures; print every measured value when report is True."""
    errs, themes = [], parse(TOKENS.read_text(encoding="utf-8"))
    for mode, t in themes.items():
        def need(name):
            if name not in t:
                errs.append(f"{mode}: token --{name} missing or not a #hex value")
            return name in t
        for pairs, floor, label in ((TEXT_PAIRS, TEXT_MIN, "text"), (UI_PAIRS, UI_MIN, "ui")):
            for fg, bg in pairs:
                if not (need(fg) and need(bg)):
                    continue
                r = ratio(t[fg], t[bg])
                ok = r >= floor
                if report:
                    print(f"  {'ok  ' if ok else 'FAIL'} {mode:5} {label:4} {fg:14}{t[fg]} on {bg:10}{t[bg]}  {r:5.2f}:1 (min {floor})")
                if not ok:
                    errs.append(f"{mode}: --{fg} on --{bg} is {r:.2f}:1, needs {floor}:1")
        if need("accent-fill"):
            for s in STRIPES + CAL:
                if need(s):
                    d = distance(t[s], t["accent-fill"])
                    ok = d >= DISTANCE_MIN
                    if report:
                        print(f"  {'ok  ' if ok else 'FAIL'} {mode:5} dist {s:14}{t[s]} from accent-fill  {d:5.1f} (min {DISTANCE_MIN:.0f})")
                    if not ok:
                        errs.append(f"{mode}: --{s} is too close to the sun orange ({d:.1f}, needs {DISTANCE_MIN:.0f})")
    return errs

def main():
    errs = measure(report=True)
    print("FAIL" if errs else "ok  ", "contrast")
    for e in errs:
        print("     ", e)
    sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main()
