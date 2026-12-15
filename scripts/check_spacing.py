#!/usr/bin/env python3
"""Spacing guard (ZP-C12b): padding, margin and gap in site/css use the one scale (--sp-1 .. --sp-7) or a nudge.

Allowed in a padding, margin or gap value: var(--sp-N), 0, auto, percentages, em, calc(), negative margins that
undo a tap-area padding (the `.hint a` pair at 14px), and a nudge of 1 to 3 px (hairline gaps in dense grids such as
the calendar dots and the week grid), a value equal to a scale step (4, 8, 12, 16, 24, 32, 48), 44 (the tap-target size)
and the half-width centring of the 22 px week-grid grip (-11px). Any other pixel value fails: use a token. Run alone or through scripts/check.py.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / "site" / "css"
ORDER = ["app", "cards", "weather", "calendar", "lists", "budget", "mycal", "news", "glance",
         "calm", "stocks", "tools", "quiz", "grid", "settings"]
DECL = re.compile(r"(?<![\w-])((?:padding|margin)(?:-[a-z]+)?|gap|row-gap|column-gap)\s*:\s*([^;}]+)")
PX = re.compile(r"(-?\d+(?:\.\d+)?)px")
STEPS = {4, 8, 12, 16, 24, 32, 44, 48}
TAP_TRICK = re.compile(r"^\s*\.hint a\b|\.hint a\[")


def violations():
    bad = []
    for name in ORDER:
        for n, line in enumerate((CSS / f"{name}.css").read_text().splitlines(), 1):
            for prop, value in DECL.findall(line):
                value = re.sub(r"var\([^)]*\)", "", value)
                for m in PX.finditer(value):
                    px = abs(float(m.group(1)))
                    if px <= 3 or px in STEPS or (px == 14 and TAP_TRICK.search(line)) or (px == 11 and "cw-grip" in line):
                        continue
                    bad.append(f"{name}.css:{n}: {prop}: {m.group(0)} is not on the scale (use var(--sp-N))")
    return bad


def check_spacing():
    return violations()


if __name__ == "__main__":
    bad = check_spacing()
    print("\n".join(bad) if bad else "ok   all spacing on the scale")
    sys.exit(1 if bad else 0)
