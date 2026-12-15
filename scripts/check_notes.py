#!/usr/bin/env python3
"""Notes guard (ZP-T16): docs/what-leaves-your-phone.md names every server route the phone can call.

Fails when a file in functions/api/ (not starting with an underscore) or an `/api/<name>` call in site/js, site/oauth or
site/tales is not written as `/api/<name>` in the notes, and when the notes name an `/api/<name>` that has no function file.
Run alone or through scripts/check.py.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NOTES = ROOT / "docs" / "what-leaves-your-phone.md"
CALL = re.compile(r"/api/([a-z][a-z0-9-]*)")
API_CALL = re.compile(r"""\bapi\(\s*["']([a-z][a-z0-9-]*)["']""")


def routes_in_functions():
    return {p.stem for p in (ROOT / "functions" / "api").glob("*.js") if not p.name.startswith("_")}


def routes_called():
    found = set()
    for base in ("site/js", "site/oauth", "site/tales"):
        for p in (ROOT / base).rglob("*.js"):
            if "vendor" in p.parts:
                continue
            text = p.read_text(encoding="utf-8", errors="replace")
            found |= set(CALL.findall(text)) | set(API_CALL.findall(text))
    return found


def check_notes():
    notes = set(CALL.findall(NOTES.read_text(encoding="utf-8")))
    have = routes_in_functions()
    errs = []
    for r in sorted((have | routes_called()) - notes):
        errs.append(f"/api/{r} is not named in docs/what-leaves-your-phone.md")
    for r in sorted(notes - have):
        errs.append(f"docs/what-leaves-your-phone.md names /api/{r}, which has no file in functions/api/")
    return errs


if __name__ == "__main__":
    bad = check_notes()
    print("\n".join(bad) if bad else "ok   every route is in the notes")
    sys.exit(1 if bad else 0)
