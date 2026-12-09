#!/usr/bin/env python3
"""Stamp the product name, then regenerate site/tales/asset-manifest.json (the section's own release list).

The name lives in site/tales/js/brand.js only. Two files cannot import JavaScript, so this builder copies
NAME into the manifest `name`/`short_name` and the `<title>` and `apple-mobile-web-app-title` of
index.html before it hashes the release. A rename is: edit brand.js, run this script.
scripts/check.py imports compute() and stamp_text(), so the guard and the builder cannot drift.
"""
import hashlib, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
TALES = ROOT / "site" / "tales"
SKIP_NAME = {".DS_Store", "asset-manifest.json"}
SKIP_SUFFIX = {".map"}

def read_name(tales=TALES):
    m = re.search(r'export const NAME = "([^"]+)";', (tales / "js" / "brand.js").read_text(encoding="utf-8"))
    if not m:
        raise SystemExit("site/tales/js/brand.js: no line `export const NAME = \"...\";`")
    return m.group(1)

def stamp_text(rel, text, name):
    """Return text with the stamped fields set to name (rel is 'index.html' or 'manifest.webmanifest')."""
    if rel == "index.html":
        text = re.sub(r"<title>.*?</title>", lambda m: f"<title>{name}</title>", text, count=1)
        text = re.sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*(")', lambda m: m.group(1) + name + m.group(2), text, count=1)
    elif rel == "manifest.webmanifest":
        data = json.loads(text)
        data["name"] = name
        data["short_name"] = name
        text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    return text

def stamp(tales=TALES):
    name = read_name(tales)
    for rel in ("index.html", "manifest.webmanifest"):
        p = tales / rel
        old = p.read_text(encoding="utf-8")
        new = stamp_text(rel, old, name)
        if new != old:
            p.write_text(new, encoding="utf-8")

def files(tales=TALES):
    return [f for f in sorted(tales.rglob("*")) if f.is_file() and f.name not in SKIP_NAME and f.suffix not in SKIP_SUFFIX]

def compute(tales=TALES):
    hashes = {str(f.relative_to(tales)): hashlib.sha256(f.read_bytes()).hexdigest()[:12] for f in files(tales)}
    version = hashlib.sha256("".join(f"{k}{v}" for k, v in sorted(hashes.items())).encode()).hexdigest()[:10]
    return {"version": version, "files": hashes}

def main():
    stamp()
    m = compute()
    (TALES / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
    print(f"site/tales/asset-manifest.json: {len(m['files'])} files, version {m['version']}")

if __name__ == "__main__":
    main()
