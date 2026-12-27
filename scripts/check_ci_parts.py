#!/usr/bin/env python3
"""CI parts guard (ENG-3): the browser tests run in parallel parts, and no test may fall between them.

Reads .github/workflows/guards.yml as text (no YAML package on the build machines) and fails when:
  - a scripts/browser/test_*.py file is in no part, or in more than one part;
  - a step of a part runs two different test files, or a test step lacks `if: always()` (one failure would hide another);
  - a part or the last job carries `continue-on-error`, or a test command ends in `|| true` (a red test would pass);
  - the last job `browser` (the name that `main` requires) does not wait for every part, does not run with
    `always()`, or does not compare each result with `success` and the count of results with the count of parts;
  - a name in NOT_IN_CI is run after all, or no longer exists (the list must stay true).
Run alone or through scripts/check.py. It tests itself first: each planted fault must be reported.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "guards.yml"
TESTS = ROOT / "scripts" / "browser"
# Browser test files that no CI job ran before ENG-3 (found 2026-12-27). ENG-3 changed the structure only, so they
# are listed, not silently added. A file leaves this list when it joins a part; nothing new may be added here
# without the owner's decision.
NOT_IN_CI = {"test_backup_empty.py", "test_card_pages.py", "test_daywx.py", "test_mp3.py", "test_shell.py"}
PART = re.compile(r"^browser-\d+$")
RUNS = re.compile(r"scripts/browser/(test_\w+\.py)")


def jobs(text):
    """Job id -> its text block (two-space keys under `jobs:`; comment lines do not count)."""
    body = text.split("\njobs:\n", 1)[1] if "\njobs:\n" in text else ""
    out, name = {}, None
    for line in body.splitlines():
        m = re.match(r"^  ([A-Za-z0-9_-]+):\s*$", line)
        if m:
            name = m.group(1)
            out[name] = []
        elif name and not line.lstrip().startswith("#"):
            out[name].append(line)
    return {k: "\n".join(v) for k, v in out.items()}


def steps(block):
    """The step blocks of one job (each starts with `      - `)."""
    parts = re.split(r"(?m)^      - ", block.split("    steps:\n", 1)[1] if "    steps:\n" in block else "")
    return [p for p in parts[1:]]


def problems(text, files):
    errs = []
    all_jobs = jobs(text)
    parts = {k: v for k, v in all_jobs.items() if PART.match(k)}
    if len(parts) < 2:
        errs.append(f"guards.yml: {len(parts)} browser part jobs found (browser-1, browser-2, ...), at least 2 expected")
    where = {}
    for job, block in sorted(parts.items()):
        if "continue-on-error" in block:
            errs.append(f"guards.yml: job {job} uses continue-on-error (a red test would pass)")
        for step in steps(block):
            names = sorted(set(RUNS.findall(step)))
            if not names:
                continue
            if len(names) > 1:
                errs.append(f"guards.yml: job {job}: one step runs {', '.join(names)} (every test is its own step)")
            if not re.search(r"(?m)^        if: always\(\)\s*$", step):
                errs.append(f"guards.yml: job {job}: the step of {names[0]} lacks `if: always()`")
            if re.search(r"\|\|\s*(true|:)|;\s*true\s*$|set \+e", step, re.M):
                errs.append(f"guards.yml: job {job}: the step of {names[0]} ignores a failing command")
            for n in names:
                where.setdefault(n, []).append(job)
    for job, block in sorted(all_jobs.items()):
        if not PART.match(job) and RUNS.search(block):
            errs.append(f"guards.yml: job {job} runs a browser test outside the parts")
    for f in sorted(files):
        got = where.get(f, [])
        if f in NOT_IN_CI:
            if got:
                errs.append(f"{f}: runs in {', '.join(got)} and is still listed in NOT_IN_CI (scripts/check_ci_parts.py)")
        elif len(got) != 1:
            errs.append(f"scripts/browser/{f}: is in {len(got)} parts ({', '.join(got) or 'none'}), exactly 1 expected")
    for f in sorted(set(where) - set(files)):
        errs.append(f"guards.yml: {', '.join(where[f])} runs scripts/browser/{f}, which does not exist")
    for f in sorted(NOT_IN_CI - set(files)):
        errs.append(f"scripts/check_ci_parts.py: NOT_IN_CI names {f}, which does not exist")
    gate = all_jobs.get("browser")
    if gate is None:
        errs.append("guards.yml: no job `browser` (main requires a check of that name)")
        return errs
    m = re.search(r"(?m)^    needs: \[([^\]]*)\]\s*$", gate)
    needs = {n.strip() for n in m.group(1).split(",")} if m else set()
    if needs != set(parts):
        errs.append(f"guards.yml: job browser needs {sorted(needs)}, the parts are {sorted(parts)}")
    if not re.search(r"(?m)^    if: \$\{\{ always\(\) \}\}\s*$", gate):
        errs.append("guards.yml: job browser must have `if: ${{ always() }}` (a skipped check does not block a merge)")
    if "continue-on-error" in gate:
        errs.append("guards.yml: job browser uses continue-on-error")
    if "join(needs.*.result, ' ')" not in gate or '!= "success"' not in gate or "exit 1" not in gate:
        errs.append("guards.yml: job browser must fail unless every part result is `success`")
    m = re.search(r'(?m)^          EXPECTED: "(\d+)"\s*$', gate)
    if not m or int(m.group(1)) != len(parts) or '"$count" != "$EXPECTED"' not in gate:
        errs.append(f"guards.yml: job browser must count {len(parts)} results (EXPECTED)")
    return errs


def self_test(text, files):
    """Plant one fault at a time in a copy of the real workflow; each must be reported."""
    some = sorted(f for f in files if f not in NOT_IN_CI)
    if problems(text, files) or not some:
        return []   # the real file is already reported as it is
    first = some[0]
    line = next(l for l in text.splitlines() if f"scripts/browser/{first}" in l)
    always = "        if: always()\n"
    planted = {
        "a test removed from every part": text.replace(f"scripts/browser/{first}", "scripts/browser/harness.py"),
        "a test in two parts": text.replace("  browser:\n", "  browser-99:\n    steps:\n      - name: x\n" + always + line + "\n  browser:\n", 1),
        "a new test file in no part": None,
        "a part the last job does not wait for": text.replace("needs: [browser-1, ", "needs: [", 1),
        "the last job without always()": text.replace("    if: ${{ always() }}\n", "", 1),
        "a test step without always()": text.replace(always, "", 1),
        "continue-on-error on a part": text.replace("    timeout-minutes: 20\n", "    timeout-minutes: 20\n    continue-on-error: true\n", 1),
        "a failing test ignored": text.replace(line, line + " || true", 1),
        "the result check removed": text.replace('!= "success"', '!= "failure"', 1),
    }
    errs = []
    for what, bad in planted.items():
        found = problems(text, files | {"test_zz_planted.py"}) if bad is None else (problems(bad, files) if bad != text else [])
        if not found:
            errs.append(f"scripts/check_ci_parts.py self-test: the guard did not notice {what}")
    return errs


def check_ci_parts():
    text = WORKFLOW.read_text(encoding="utf-8")
    files = {p.name for p in TESTS.glob("test_*.py")}
    return self_test(text, files) + problems(text, files)


if __name__ == "__main__":
    found = check_ci_parts()
    for e in found:
        print("FAIL", e)
    print(f"ci-parts: {len(found)} problem(s)")
    sys.exit(1 if found else 0)
