#!/usr/bin/env python3
"""String-layer guard (ZP-I18N1, audit row 71).

Words a person reads on Home, News and Checkup come from `site/strings/en.json` through `js/lib/i18n.js`.
This guard fails when:
  1. a screen file holds a hard-coded user-visible literal: text between tags in an HTML template, a
     title, aria-label, alt or placeholder attribute, or text given to textContent or setAttribute of
     those attributes (the count must be 0, apart from the short reviewed list EXCEPTIONS);
  2. a key written as a string in the shipped code is not in en.json (a typo would show readable fallback
     words instead of the real text), or a key in en.json is used nowhere.
It is a text scan, not a parser: it finds the ways this code base writes visible words. Run alone or
through scripts/check.py (check name "strings"). `python3 scripts/check_strings.py -v` lists what it saw.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"

# The three screens and what they render directly (the router, the card shell, the News libraries that
# build its markup, the Checkup page and its rules). Widgets are ZP-I18N2.
SCREEN_FILES = [
    "site/js/app.js",
    "site/js/screens/today.js", "site/js/screens/news.js", "site/js/screens/first-run.js", "site/js/screens/settings-index.js", "site/js/screens/privacy.js",
    "site/js/lib/cards.js", "site/js/lib/fold-groups.js", "site/js/lib/save-bar.js", "site/js/lib/save-state.js", "site/js/lib/news-map.js",
    "site/js/lib/news-screen-ui.js", "site/js/lib/news-label.js", "site/js/lib/news-sections.js", "site/js/lib/news-feed.js",
    "site/js/lib/checkup-rules.js", "site/checkup/checkup.js", "site/checkup/index.html", "site/index.html",
]

# Not covered on purpose (listed so nobody assumes they are): the widgets and the libraries only they use
# (ZP-I18N2), Settings and the quiz (ZP-I18N2), the tap wrappers fmt-tap.js and wx-units-tap.js (they only
# ever touch widget text), the News card libraries (news-ui, news-saved*, news-rank, news-persist), and
# catalogue data that is not interface wording (news-sources.js outlet names, owners and topics; place
# names in data/*.json). Widgets: `site/js/widgets/*`.

# Reviewed exceptions: file -> text that may stay as a literal, with the reason.
EXCEPTIONS = {
    "site/js/lib/save-state.js": {
        "storage full": "internal reason code (compared in other modules); shown only through t()",
        "storage blocked": "internal reason code; shown only through t()",
    },
    "site/js/lib/news-map.js": {
        "United States": "place-name alias used to match story text, never shown",
        "Northern Ireland": "place-name alias, never shown",
        "Ivory Coast": "place-name alias, never shown",
        "West Bank": "place-name alias, never shown",
        "South Korea": "place-name alias, never shown",
        "North Korea": "place-name alias, never shown",
    },
    "site/index.html": {
        "Zimpost": "the product name (page title and header brand)",
        "ZimplyTax": "the name of a separate app",
        "Zimpost needs JavaScript.": "noscript text cannot come from a script",
    },
    "site/checkup/index.html": {
        "Zimpost": "the product name in the page header",
        "The checkup needs JavaScript. It still sends nothing anywhere.": "noscript text cannot come from a script",
        "Phone Checkup - Zimpost": "the <title> before the script runs (the script sets it from the layer)",
    },
}

LETTERS = re.compile(r"[A-Za-z]{2,}")
ATTR = re.compile(r"""\b(aria-label|title|alt|placeholder|aria-description)=(["'])(.*?)\2""")
TAG_TEXT = re.compile(r"<[A-Za-z][^<>]*>([^<>]*)")
SET_TEXT = re.compile(r"""\.(?:textContent|title|placeholder|alt)\s*=\s*(["'`])((?:\\.|(?!\1).)*)\1""")
SET_ATTR = re.compile(r"""setAttribute\(\s*["'](?:aria-label|title|alt|placeholder)["']\s*,\s*(["'`])((?:\\.|(?!\1).)*)\1""")
PROP = re.compile(r"""\b(?:title|label|basis|text|heading|message|hint)\s*:\s*(["'`])((?:\\.|(?!\1).)*)\1""")
RET = re.compile(r"""\breturn\s+(["'])((?:\\.|(?!\1).)*)\1""")
PAIR = re.compile(r"""\[\s*["'][a-z]+["']\s*,\s*["']([A-Z][^"']*)["']\s*\]""")
SENTENCE = re.compile(r"""(["'`])([A-Z][A-Za-z]*(?: [A-Za-z0-9>,.'():;-]+)+)\1""")
KEY_LIKE = re.compile(r"""["'`]([a-z]+\.[A-Za-z0-9]+(?:\.[A-Za-z0-9${}]+)*)["'`]""")


def strip_expr(s):
    """Remove ${...} template expressions, matching nested braces."""
    out, i = [], 0
    while i < len(s):
        if s.startswith("${", i):
            depth, i = 1, i + 2
            while i < len(s) and depth:
                depth += (s[i] == "{") - (s[i] == "}")
                i += 1
        else:
            out.append(s[i])
            i += 1
    return "".join(out)


def strip_comments(text):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    out = []
    for line in text.splitlines():
        if line.lstrip().startswith("//"):
            out.append("")
            continue
        m = re.search(r"\s//\s", line)
        if m and line[:m.start()].count('"') % 2 == 0 and line[:m.start()].count("'") % 2 == 0 and line[:m.start()].count("`") % 2 == 0:
            line = line[:m.start()]
        out.append(line)
    return "\n".join(out)


def visible(text):
    t = strip_expr(text)
    return bool(LETTERS.search(t)) and not re.fullmatch(r"[a-z]+(?:\.[A-Za-z0-9]+)+", t)   # a string key is not words


def scan_js(name, text):
    found = []
    code = strip_comments(text)
    for lineno, line in enumerate(code.splitlines(), 1):
        clean = strip_expr(line)
        for m in TAG_TEXT.finditer(clean):
            if LETTERS.search(m.group(1)):
                found.append((lineno, m.group(1).strip()))
        for m in ATTR.finditer(clean):
            if LETTERS.search(m.group(3)):
                found.append((lineno, m.group(3)))
        for rx in (SET_TEXT, SET_ATTR, PROP, RET):
            for m in rx.finditer(line):
                if visible(m.group(2)):
                    found.append((lineno, m.group(2)))
        for m in PAIR.finditer(line):
            found.append((lineno, m.group(1)))
        for m in SENTENCE.finditer(clean):
            found.append((lineno, m.group(2)))
    return found


def en_table():
    return json.loads((SITE / "strings" / "en.json").read_text(encoding="utf-8"))


def scan_html(name, text):
    """Words in a plain HTML page. An element marked data-i18n may hold the English as a first paint, so
    nothing flashes and the page reads offline; that copy must equal the strings file (no drift)."""
    found = []
    en = en_table()
    covered = set()
    for m in re.finditer(r'<[A-Za-z][^<>]*?data-i18n="([^"]+)"[^<>]*>([^<]*)<', text):
        if " ".join(m.group(2).split()) == en.get(m.group(1)):
            covered.add(" ".join(m.group(2).split()))
    for m in re.finditer(r'<[A-Za-z][^<>]*?data-i18n-attr="([^"]+)"[^<>]*>', text):
        for pair in m.group(1).split(";"):
            attr, _, key = pair.partition(":")
            v = re.search(r'\b' + re.escape(attr.strip()) + r'="([^"]*)"', m.group(0))
            if v and v.group(1) == en.get(key.strip()):
                covered.add(v.group(1))
    body = re.sub(r"<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>", "", text, flags=re.S)
    for m in re.finditer(r">([^<>]+)<", body):
        if LETTERS.search(m.group(1)) and " ".join(m.group(1).split()) not in covered:
            found.append((body[:m.start()].count("\n") + 1, " ".join(m.group(1).split())))
    for m in ATTR.finditer(body):
        if LETTERS.search(m.group(3)) and m.group(3) not in covered:
            found.append((body[:m.start()].count("\n") + 1, m.group(3)))
    return found


def literals(root=ROOT, files=None, exceptions=None):
    """[(file, line, text)] of user-visible literals that are not on the reviewed list."""
    exceptions = EXCEPTIONS if exceptions is None else exceptions
    out = []
    for name in (files or SCREEN_FILES):
        path = root / name
        if not path.exists():
            out.append((name, 0, "file is missing"))
            continue
        text = path.read_text(encoding="utf-8")
        hits = scan_html(name, text) if name.endswith(".html") else scan_js(name, text)
        for lineno, s in hits:
            if s in exceptions.get(name, {}):
                continue
            out.append((name, lineno, s))
    return out


def shipped_text(root=ROOT):
    parts = {}
    for p in sorted((root / "site").rglob("*")):
        if p.suffix in (".js", ".html") and "vendor" not in p.parts and "tales" not in p.parts and p.name != "i18n.js":
            parts[str(p.relative_to(root))] = p.read_text(encoding="utf-8")
    return parts


def keys_problems(root=ROOT):
    errs = []
    en_path = root / "site" / "strings" / "en.json"
    if not en_path.exists():
        return ["site/strings/en.json: missing"]
    en = json.loads(en_path.read_text(encoding="utf-8"))
    spaces = {k.split(".")[0] for k in en}
    files = shipped_text(root)
    used, dyn = set(), set()
    for name, text in files.items():
        for m in (KEY_LIKE.finditer(text) if name.endswith('.js') else []):
            k = m.group(1)
            if k.split(".")[0] not in spaces:
                continue
            if "${" in k:
                dyn.add(k.split("${")[0])
            else:
                used.add(k)
                if k not in en and not any(en_key.startswith(k + ".") for en_key in en):
                    errs.append(f"{name}: key {k!r} is not in strings/en.json")
        for m in re.finditer(r'data-i18n="([^"]+)"', text):
            used.add(m.group(1))
            if m.group(1) not in en:
                errs.append(f"{name}: key {m.group(1)!r} is not in strings/en.json")
        for m in re.finditer(r'data-i18n-attr="([^"]+)"', text):
            for pair in m.group(1).split(";"):
                k = pair.split(":", 1)[-1].strip()
                used.add(k)
                if k not in en:
                    errs.append(f"{name}: key {k!r} is not in strings/en.json")
    for k in sorted(en):
        if k not in used and not any(k.startswith(p) for p in dyn):
            errs.append(f"site/strings/en.json: key {k!r} is used nowhere")
    for k, v in en.items():
        for s in ([v] if isinstance(v, str) else list(v.values())):
            if chr(0x2014) in s:
                errs.append(f"site/strings/en.json: key {k!r} holds an em dash")
    return errs


def check_strings(root=ROOT):
    errs = [f"{n}:{ln}: hard-coded visible text {s!r} (move it to strings/en.json)" for n, ln, s in literals(root)]
    return errs + keys_problems(root)


if __name__ == "__main__":
    verbose = "-v" in sys.argv
    errs = check_strings()
    lits = literals()
    print(f"scanned {len(SCREEN_FILES)} files: {len(lits)} hard-coded visible literals, {len(keys_problems())} key problems")
    if verbose:
        for name, reasons in EXCEPTIONS.items():
            for text, why in reasons.items():
                print(f"  exception {name}: {text!r} ({why})")
    for e in errs:
        print("FAIL", e)
    sys.exit(1 if errs else 0)
