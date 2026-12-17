"""Builds index.html: one self-contained file from src/. Run: python3 docs/mockups/zp-redesign-2026-12-17/build.py"""
from pathlib import Path
HERE = Path(__file__).resolve().parent
def src(name): return (HERE / "src" / name).read_text(encoding="utf-8")
css = src("tokens.css") + src("mock.css")
js = src("scenes.js") + src("data.js") + src("app.js")
html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Zimpost redesign mock-ups</title>
<style>
{css}</style></head><body><div id="app"></div><script>
{js}</script></body></html>
"""
assert chr(0x2014) not in html, "em dash"
(HERE / "index.html").write_text(html, encoding="utf-8")
print("index.html", len(html.encode()), "bytes", html.count("\n"), "lines")
