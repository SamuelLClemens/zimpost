"""ZP-M3: dead code count. Lists names exported from site/js (not vendor) that no other file mentions, and files no other file
imports. A name is "unused" when its word appears nowhere else under site/, scripts/ or functions/ outside its own file.
Upper bound: a name used only inside its own file counts as unused for the export, and a dynamic import by string is seen
only when the file name appears as text. Run: python3 -I scripts/measure/dead_exports.py [--list]"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXPORT = re.compile(r"^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)", re.M)
EXPORT_LIST = re.compile(r"^export\s*\{([^}]*)\}", re.M)


def sources():
    out = []
    for base in ("site", "scripts", "functions"):
        for p in (ROOT / base).rglob("*"):
            if p.suffix in {".js", ".mjs", ".py", ".html"} and "vendor" not in p.parts and "node_modules" not in p.parts:
                out.append(p)
    return out


def scan():
    """Returns (unused, orphans, total, js_count). Used by main() and by scripts/check.py (guard dead-code, ZP-C13)."""
    files = sources()
    text = {p: p.read_text(encoding="utf-8", errors="replace") for p in files}
    js = [p for p in files if p.suffix == ".js" and "js" in p.relative_to(ROOT).parts and p.relative_to(ROOT).parts[0] == "site"]
    unused, orphans, total = [], [], 0
    for p in js:
        src = text[p]
        names = set(EXPORT.findall(src))
        for group in EXPORT_LIST.findall(src):
            names |= {n.split(" as ")[-1].strip() for n in group.split(",") if n.strip()}
        for n in sorted(names):
            total += 1
            pat = re.compile(r"(?<![\w$])" + re.escape(n) + r"(?![\w$])")
            if not any(pat.search(t) for q, t in text.items() if q != p):
                unused.append((str(p.relative_to(ROOT)), n))
        stem = p.name
        if not any(stem in t for q, t in text.items() if q != p):
            orphans.append(str(p.relative_to(ROOT)))
    return unused, orphans, total, len(js)


def main():
    unused, orphans, total, njs = scan()
    js = range(njs)
    print(f"exported names in site/js (without vendor): {total}")
    print(f"never mentioned outside their own file: {len(unused)} ({100 * len(unused) // max(total, 1)} percent)")
    print(f"files whose name no other file mentions: {len(orphans)} of {len(js)}")
    if "--list" in sys.argv:
        for f, n in unused:
            print(f"  unused {f}: {n}")
        for f in orphans:
            print(f"  orphan {f}")


if __name__ == "__main__":
    main()
