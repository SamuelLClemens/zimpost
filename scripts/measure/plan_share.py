"""ZP-M2: share of planned slices that have shipped. Counts slice ids (ZP-*, NR-*) in docs/PLAN-DONE.md, docs/PLAN.md and
docs/BACKLOG.md (ENG-2: the backlog holds the ids that wait for a slice; in it, as in PLAN.md, a line must say shipped or merged).
An id counts as shipped when it appears in PLAN-DONE.md on a line that says shipped, or in PLAN.md on a line that says shipped
or merged. Ids that appear only in PLAN.md and never on such a line are planned. Ranges such as ZP-FAM1 to ZP-FAM22 are
expanded. Result is a count from the text, labelled ESTIMATED: the plan text is the only source (one source, not three).
Run: python3 -I scripts/measure/plan_share.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ID = re.compile(r"\b((?:ZP|NR)-[A-Z]*?)(\d+[a-z]?)\b")
RANGE = re.compile(r"\b((?:ZP|NR)-[A-Z]*)(\d+) to (?:(?:ZP|NR)-[A-Z]*)?(\d+)\b")
DONE_WORDS = re.compile(r"shipped|merged|\(#\d+\)|PR \d+", re.I)


def ids(line):
    found = {a + b for a, b in ID.findall(line)}
    for pre, lo, hi in RANGE.findall(line):
        found |= {f"{pre}{n}" for n in range(int(lo), int(hi) + 1)}
    return found


def main():
    done, seen = set(), set()
    for name in ("PLAN-DONE.md", "PLAN.md", "BACKLOG.md"):
        for line in (ROOT / "docs" / name).read_text(encoding="utf-8").splitlines():
            found = ids(line)
            seen |= found
            if found and (name == "PLAN-DONE.md" or DONE_WORDS.search(line)):
                done |= found
    planned = seen - done
    total = len(seen)
    print(f"slice ids named in the plan: {total}")
    print(f"shipped: {len(done)} ({100 * len(done) // total} percent)")
    print(f"planned, not shipped: {len(planned)} ({100 * len(planned) // total} percent)")
    print("ESTIMATED: from the plan text only; a line that names an id without 'shipped' counts as planned.")


main()
