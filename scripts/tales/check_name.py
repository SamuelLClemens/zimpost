#!/usr/bin/env python3
"""Name guard for the tales section (see the section's design document, section 4).

The provisional product name lives in exactly one place: site/tales/js/brand.js. The guard reads NAME
from there (so it follows a rename) and searches every tracked text file under site/, functions/ and
scripts/ for the name and its lowercase slug, case-insensitive. Allowed: brand.js, and the stamped fields
(manifest name and short_name, the <title> and apple-mobile-web-app-title of site/tales/index.html), which
must equal NAME. docs/, CLAUDE.md and the guard's own test fixture are exempt (they are not scanned).
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SCAN = ("site", "functions", "scripts")
SKIP_SUFFIX = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".woff", ".woff2", ".pdf"}
BRAND = "site/tales/js/brand.js"
INDEX = "site/tales/index.html"
MANIFEST = "site/tales/manifest.webmanifest"

def tracked(root):
    r = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", *SCAN],
                       cwd=root, capture_output=True, text=True)
    if r.returncode == 0:
        return [root / p for p in r.stdout.split("\0") if p]
    return [p for d in SCAN if (root / d).exists() for p in (root / d).rglob("*") if p.is_file() and ".git" not in p.parts]

def read_name(root):
    p = root / BRAND
    if not p.exists():
        return None, [f"{BRAND}: missing"]
    m = re.search(r'export const NAME = "([^"]+)";', p.read_text(encoding="utf-8"))
    if not m:
        return None, [f'{BRAND}: no line `export const NAME = "...";`']
    return m.group(1), []

def check(root=ROOT):
    name, errs = read_name(root)
    if errs:
        return errs
    words = {name.lower(), re.sub(r"[^a-z0-9]", "", name.lower())} - {""}
    allowed = {"title": None, "apple": None}
    for f in tracked(root):
        rel = str(f.relative_to(root))
        if not f.is_file() or f.suffix.lower() in SKIP_SUFFIX or rel == BRAND:
            continue
        try:
            text = f.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        if rel == MANIFEST:
            try:
                data = json.loads(text)
            except ValueError:
                errs.append(f"{rel}: not valid JSON")
                continue
            for key in ("name", "short_name"):
                if data.get(key) != name:
                    errs.append(f"{rel}: {key} is {data.get(key)!r}, must equal NAME {name!r} (run scripts/tales/build_manifest.py)")
            data.pop("name", None); data.pop("short_name", None)
            text = json.dumps(data)
        elif rel == INDEX:
            t = re.search(r"<title>(.*?)</title>", text)
            a = re.search(r'<meta name="apple-mobile-web-app-title" content="([^"]*)"', text)
            for label, m in (("<title>", t), ("apple-mobile-web-app-title", a)):
                if not m or m.group(1) != name:
                    errs.append(f"{rel}: {label} is {m.group(1) if m else None!r}, must equal NAME {name!r} (run scripts/tales/build_manifest.py)")
            text = re.sub(r"<title>.*?</title>", "", text)
            text = re.sub(r'<meta name="apple-mobile-web-app-title" content="[^"]*">', "", text)
        low = text.lower()
        for lineno, line in enumerate(low.splitlines(), 1):
            if any(w in line for w in words):
                errs.append(f"{rel}:{lineno}: contains the product name; only {BRAND} may (use {{name}} in strings)")
                break
    return errs

if __name__ == "__main__":
    e = check()
    for line in e:
        print(line)
    sys.exit(1 if e else 0)
