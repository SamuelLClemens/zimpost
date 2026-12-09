#!/usr/bin/env python3
"""Folder guard for the tales section (design section 2.3).

- Code under site/tales/ imports only from site/tales/: no import that resolves outside it, no absolute
  or remote module path.
- Under site/tales/ the only absolute paths are /api/tales/ and /tales/ (no /api/ other, no http(s) calls).
- localStorage and sessionStorage appear only in js/lib/store.js; indexedDB only in js/lib/db.js.
- functions/api/tales/ imports only from functions/_lib/tales/ (or its own folder).
- Zimpost code (site/js, site/oauth, functions outside tales) never imports from the tales folders.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
IMPORT = re.compile(r"""(?:\bimport\s*(?:[^'"()]*?\bfrom\s*)?|\bexport\s[^'"();]*?\bfrom\s*|\bimport\s*\(\s*)(['"])([^'"]+)\1""")
ABS = re.compile(r"""(?:\b(?:src|href|action)=|url\(|fetch\(\s*|\bimport\s*\(\s*|\bfrom\s*)\s*["']?(/[^"')\s>]*)""")
REMOTE = re.compile(r"""["'`](https?:)?//[a-z0-9.-]+\.[a-z]{2,}""", re.I)

def inside(path, base):
    try:
        path.resolve().relative_to(base.resolve())
        return True
    except ValueError:
        return False

def scan_imports(f, base, errs, root):
    for lineno, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
        for m in IMPORT.finditer(line):
            spec = m.group(2)
            if spec.startswith("."):
                if not inside(f.parent / spec, base):
                    errs.append(f"{f.relative_to(root)}:{lineno}: import {spec!r} leaves {base.relative_to(root)}/")
            else:
                errs.append(f"{f.relative_to(root)}:{lineno}: import {spec!r} is not inside {base.relative_to(root)}/")

def check(root=ROOT):
    errs = []
    tales, fn_api, fn_lib = root / "site" / "tales", root / "functions" / "api" / "tales", root / "functions" / "_lib" / "tales"
    if tales.exists():
        for f in sorted(tales.rglob("*")):
            if not f.is_file() or f.suffix not in {".js", ".html", ".css", ".webmanifest"}:
                continue
            rel = str(f.relative_to(root))
            text = f.read_text(encoding="utf-8")
            if f.suffix == ".js":
                scan_imports(f, tales, errs, root)
                if "indexedDB" in text and not rel.endswith("js/lib/db.js"):
                    errs.append(f"{rel}: indexedDB outside js/lib/db.js")
                if re.search(r"\b(localStorage|sessionStorage)\b", text) and not rel.endswith("js/lib/store.js"):
                    errs.append(f"{rel}: localStorage or sessionStorage outside js/lib/store.js")
            for lineno, line in enumerate(text.splitlines(), 1):
                for m in ABS.finditer(line):
                    p = m.group(1)
                    if p.startswith("//") or not (p.startswith("/api/tales/") or p.startswith("/tales/") or p == "/tales"):
                        errs.append(f"{rel}:{lineno}: absolute path {p!r} (only /api/tales/ and /tales/ are allowed)")
                if f.suffix in {".js", ".html"} and REMOTE.search(line):
                    errs.append(f"{rel}:{lineno}: outside host in the section's code")
    for base, allowed in ((fn_api, [fn_api, fn_lib]), (fn_lib, [fn_lib])):
        if base.exists():
            for f in sorted(base.rglob("*.js")):
                for lineno, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                    for m in IMPORT.finditer(line):
                        spec = m.group(2)
                        if not spec.startswith(".") or not any(inside(f.parent / spec, a) for a in allowed):
                            errs.append(f"{f.relative_to(root)}:{lineno}: import {spec!r} leaves the tales functions folders")
    for d in ("site/js", "site/oauth", "functions"):
        for f in sorted((root / d).rglob("*.js")) if (root / d).exists() else []:
            if fn_api in f.parents or fn_lib in f.parents:
                continue
            for lineno, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                for m in IMPORT.finditer(line):
                    if re.search(r"\btales\b", m.group(2)):
                        errs.append(f"{f.relative_to(root)}:{lineno}: Zimpost code imports from the tales section")
    return errs

if __name__ == "__main__":
    e = check()
    for line in e:
        print(line)
    sys.exit(1 if e else 0)
