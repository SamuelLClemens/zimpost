#!/usr/bin/env python3
"""Advice-wording guard for the Stocks card (PLAN section 8, widget 3; slice 12).

The card gives no advice of its own. Provider rating labels reach the page as data from /api/stocks, so
the words below must never appear in the card's own client files, comments included. The standing line
"Information only, may be delayed" must be present. Run alone or through scripts/check.py.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["site/js/widgets/stocks.js", "site/js/lib/stocks-data.js", "site/js/lib/stocks-note.js", "site/css/stocks.css", "site/js/lib/today-stocks.js"]
FORBIDDEN = re.compile(r"\b(buy\w*|sell\w*|recommend\w*|should\s+(?:own|hold)|price\s+target|outperform|underperform|undervalued|overvalued)\b", re.I)
REQUIRED = ("site/js/widgets/stocks.js", "Information only, may be delayed")

# Money card (MP-13 C): facts only, no verdict and no praise. The words people read are in en.json ("bud." keys).
MONEY_FILES = ["site/js/widgets/budget.js", "site/js/lib/budget-data.js", "site/js/lib/money-three.js"]
MONEY_FORBIDDEN = re.compile(r"\b(afford\w*|should|overspen[dt]\w*|recommend\w*|well\s+done|good\s+job|great\s+job|congratulations|safe\s+to\s+spend)\b", re.I)
MONEY_LINE = "Information only, from what you entered. Bills not entered are not included."

def scan_money(root=ROOT):
    errs = []
    strings = json.loads((root / "site/strings/en.json").read_text(encoding="utf-8"))
    texts = [(name, (root / name).read_text(encoding="utf-8")) for name in MONEY_FILES]
    texts += [(f"en.json {k}", json.dumps(v)) for k, v in strings.items() if k.startswith("bud.")]
    for name, text in texts:
        m = MONEY_FORBIDDEN.search(text)
        if m:
            errs.append(f"{name}: forbidden word {m.group(0)!r} (money card: no advice)")
    if strings.get("bud.left.info") != MONEY_LINE:
        errs.append(f"en.json bud.left.info: standing line {MONEY_LINE!r} is missing")
    return errs

def scan(files=FILES, root=ROOT):
    errs = []
    for name in files:
        path = root / name
        if not path.exists():
            errs.append(f"{name}: missing")
            continue
        for lineno, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            m = FORBIDDEN.search(line)
            if m:
                errs.append(f"{name}:{lineno}: forbidden word {m.group(0)!r} (advice rules, PLAN section 8)")
    req = root / REQUIRED[0]
    if req.exists() and REQUIRED[1] not in req.read_text(encoding="utf-8"):
        errs.append(f"{REQUIRED[0]}: standing line {REQUIRED[1]!r} is missing")
    return errs

def check_advice():
    return scan() + scan_money()

if __name__ == "__main__":
    errs = check_advice()
    print("FAIL" if errs else "ok  ", "advice")
    for e in errs:
        print("     ", e)
    sys.exit(1 if errs else 0)
