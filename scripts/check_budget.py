"""ZP2-6: size budget for what the first load must fetch.

Two numbers, plus the fonts, all in bytes of the files as shipped (before any transfer compression):
  - boot JS: every file reached from site/js/app.js through static `import` and `export ... from` lines.
    A dynamic `import()` is not followed: those files load when their route or card is first opened.
  - CSS bundle: site/css/zimpost.css, the one render-blocking stylesheet.
  - fonts: every file in site/fonts/ that the page can ask for (.woff2), added up.
The budgets sit about 5 percent above the measured size on 2026-12-18. To raise one, say why in the PR.
Run: python3 -I scripts/check_budget.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "site" / "js"
BOOT_JS_BUDGET = 198_000     # measured 188,739 (app.js plus Today and the card pages; other screens are lazy)
CSS_BUNDLE_BUDGET = 163_000  # measured 159,834 on 2026-12-24 (ZP-START-1 raised it from 158,000: the sky map and the weather layer on the start photo add about 2,300)
FONT_BUDGET = 130_000        # measured 126,492: Fraunces Latin and Latin-ext, weights 600 to 700 (ZP-RD2-1b)
STATIC = re.compile(r"""(?:^|\n)\s*(?:import|export)\b[^'"`;]*?\bfrom\s*["']([^"']+)["']|(?:^|\n)\s*import\s*["']([^"']+)["']""")


def boot_graph():
    seen, todo = {}, [(JS / "app.js").resolve()]
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen[f] = f.stat().st_size
        for m in STATIC.finditer(f.read_text(encoding="utf-8")):
            spec = m.group(1) or m.group(2)
            if spec.startswith("."):
                todo.append((f.parent / spec).resolve())
    return seen


def check_budget():
    errs = []
    graph = boot_graph()
    total = sum(graph.values())
    if total > BOOT_JS_BUDGET:
        top = sorted(graph.items(), key=lambda x: -x[1])[:3]
        errs.append(f"boot JS is {total} bytes in {len(graph)} files, budget {BOOT_JS_BUDGET}; largest: "
                    + ", ".join(f"{p.relative_to(JS)} {s}" for p, s in top)
                    + " (load a screen or card with import() instead of a static import)")
    css = (ROOT / "site" / "css" / "zimpost.css").stat().st_size
    if css > CSS_BUNDLE_BUDGET:
        errs.append(f"site/css/zimpost.css is {css} bytes, budget {CSS_BUNDLE_BUDGET}")
    fonts = sum(f.stat().st_size for f in (ROOT / "site" / "fonts").glob("*.woff2"))
    if fonts > FONT_BUDGET:
        errs.append(f"site/fonts/*.woff2 is {fonts} bytes, budget {FONT_BUDGET}")
    return errs


if __name__ == "__main__":
    e = check_budget()
    print("\n".join(e) or f"ok: boot JS {sum(boot_graph().values())} of {BOOT_JS_BUDGET}")
    sys.exit(1 if e else 0)
