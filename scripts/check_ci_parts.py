#!/usr/bin/env python3
"""CI parts guard (ENG-3): the browser tests run in parallel parts, and no test command may be lost or switched off.

The exact list of test commands, with their environment and arguments, is scripts/ci_parts.json: one entry per part,
one step per test file. This guard writes the browser part of .github/workflows/guards.yml again from that list and
from the fixed text below, and compares it with the real file character by character (comment lines aside). So a
command that is missing, added or changed, a step with any other key or value (`continue-on-error`, another `if`,
`shell`, `|| true`, a pipe, `echo` in front), a changed part job, or a last job `browser` that differs in any way
(needs, if, permissions, the result check) fails. A wanted change is a visible edit of the list or of this file.

It also fails when:
  - a command in the list is not exactly `[WIDTH=n |RTL=1 |FONT=wide ]python3 -I scripts/browser/test_<name>.py`;
  - a command is in the list twice, a test file is in two steps or two parts, or a step runs two test files;
  - a scripts/browser/test_*.py file is in no part (unless named in NOT_IN_CI), or the list names a file that is gone;
  - the counts of test files and commands differ from FILES and COMMANDS below (a second, visible place to edit);
  - the start of the workflow (triggers, permissions, concurrency) changes, the `guards` job runs a browser test,
    or there is any job other than `guards`, the parts and `browser`.
Run alone or through scripts/check.py. It tests itself first: each planted fault must be reported.
"""
import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "guards.yml"
LIST = ROOT / "scripts" / "ci_parts.json"
TESTS = ROOT / "scripts" / "browser"
FILES, COMMANDS = 56, 81   # test files and test commands in the list; change them together with scripts/ci_parts.json
# Browser test files that no CI job runs. ENG-3 found five (2026-12-27); ENG-2 ran each and gave four their own step.
# test_mp3.py stays here: it failed 2 of 10 local runs on the ENG-2 branch (one check, cause not found), and a test
# that fails is not added. Nothing new may be added here without the owner's decision.
NOT_IN_CI = {"test_mp3.py"}
COMMAND = re.compile(r"^(?:(?:WIDTH=[0-9]+|RTL=1|FONT=wide) )?python3 -I scripts/browser/(test_[a-z0-9_]+\.py)$")
NAME = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9 ,.;()=/-]|:(?=[0-9]))*$")   # a plain one-line YAML scalar: a colon only inside a number such as 4.5:1

HEAD = """name: guards
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: guards-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true
jobs:
"""
PART_HEAD = """  browser-%d:
    name: browser part %d (%s)
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - name: Chrome version
        run: google-chrome --version
"""
# The one step that is not a test: it keeps the pictures of a failed picture guard, to be looked at and stored. It
# stands right after the step that runs test_look.py, exactly in this text; the action is GitHub's own, pinned by commit.
KEEP = {"python3 -I scripts/browser/test_look.py": """      - name: Keep the pictures of a failed picture guard
        if: failure()
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: look-candidates
          path: ${{ runner.temp }}/zp-look-candidates
          if-no-files-found: ignore
          retention-days: 3
"""}
GATE = """  browser:
    needs: [%s]
    if: ${{ always() }}
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions: {}
    steps:
      - name: Every part passed
        env:
          RESULTS: ${{ join(needs.*.result, ' ') }}
          EXPECTED: "%d"
        run: |
          echo "results of the parts: $RESULTS"
          count=0
          for r in $RESULTS; do
            count=$((count + 1))
            if [ "$r" != "success" ]; then echo "FAIL a part ended as $r"; exit 1; fi
          done
          if [ "$count" != "$EXPECTED" ]; then echo "FAIL $count results, expected $EXPECTED"; exit 1; fi
          echo "ok all $count parts passed"
"""


def render(parts):
    """The browser jobs exactly as the workflow must hold them."""
    out = ""
    for i, part in enumerate(parts, 1):
        out += PART_HEAD % (i, i, part["title"])
        for step in part["steps"]:
            out += f"      - name: {step['name']}\n        if: always()\n"
            if len(step["run"]) == 1:
                out += f"        run: {step['run'][0]}\n"
            else:
                out += "        run: |\n" + "".join(f"          {c}\n" for c in step["run"])
            out += "".join(KEEP.get(c, "") for c in step["run"])
    return out + GATE % (", ".join(f"browser-{i}" for i in range(1, len(parts) + 1)), len(parts))


def list_problems(parts, files):
    """Faults in the list itself."""
    errs, seen_cmd, where = [], set(), {}
    if not isinstance(parts, list) or len(parts) < 2:
        return ["scripts/ci_parts.json: at least 2 parts expected"]
    for i, part in enumerate(parts, 1):
        if not isinstance(part, dict) or set(part) != {"title", "steps"} or not isinstance(part["steps"], list) or not part["steps"] \
                or not isinstance(part["title"], str) or not NAME.match(part["title"]):
            return [f"scripts/ci_parts.json: part {i} needs a plain `title` and a list `steps`, nothing else"]
        for step in part["steps"]:
            if not isinstance(step, dict) or set(step) != {"name", "run"} or not isinstance(step["name"], str) or not NAME.match(step["name"]) \
                    or not isinstance(step["run"], list) or not step["run"] or not all(isinstance(c, str) for c in step["run"]):
                return [f"scripts/ci_parts.json: part {i}: a step needs a plain `name` and a list `run`, nothing else: {str(step)[:80]}"]
            names = set()
            for c in step["run"]:
                m = COMMAND.match(c)
                if not m:
                    errs.append(f"scripts/ci_parts.json: part {i}: not a plain test command: {c!r}")
                    continue
                names.add(m.group(1))
                if c in seen_cmd:
                    errs.append(f"scripts/ci_parts.json: the command {c!r} is listed twice")
                seen_cmd.add(c)
            if len(names) > 1:
                errs.append(f"scripts/ci_parts.json: part {i}: one step runs {', '.join(sorted(names))} (every test is its own step)")
            for n in names:
                where.setdefault(n, []).append(f"browser-{i}")
    for f in sorted(files):
        got = where.get(f, [])
        if f in NOT_IN_CI:
            if got:
                errs.append(f"{f}: runs in {', '.join(got)} and is still listed in NOT_IN_CI (scripts/check_ci_parts.py)")
        elif len(got) != 1:
            errs.append(f"scripts/browser/{f}: is in {len(got)} steps ({', '.join(got) or 'no part'}), exactly 1 expected")
    for f in sorted(set(where) - set(files)):
        errs.append(f"scripts/ci_parts.json: {', '.join(where[f])} runs scripts/browser/{f}, which does not exist")
    for f in sorted(NOT_IN_CI - set(files)):
        errs.append(f"scripts/check_ci_parts.py: NOT_IN_CI names {f}, which does not exist")
    if (len(where), len(seen_cmd)) != (FILES, COMMANDS):
        errs.append(f"scripts/ci_parts.json: {len(where)} test files and {len(seen_cmd)} commands, expected {FILES} and {COMMANDS} (FILES, COMMANDS in scripts/check_ci_parts.py)")
    return errs


def differences(want, got, what):
    if want == got:
        return []
    lines = [l for l in difflib.unified_diff(want.splitlines(), got.splitlines(), "expected", "guards.yml", n=0, lineterm="")
             if l[:1] in "+-" and l[:3] not in ("+++", "---")]
    return [f"guards.yml: {what} differs from what scripts/ci_parts.json and scripts/check_ci_parts.py expect ({len(lines)} lines):"] + \
           [f"  {l[:150]}" for l in lines[:6]]


def problems(text, parts, files):
    errs = list_problems(parts, files)
    if errs:
        return errs
    if "\t" in text or "\r" in text:
        return ["guards.yml: a tab or carriage return character (the file is compared as plain text)"]
    if not text.endswith("\n") or text.endswith("\n\n"):
        return ["guards.yml: must end with exactly one line break"]
    plain = "".join(l + "\n" for l in text.split("\n")[:-1] if not l.lstrip(" ").startswith("#"))   # comment lines aside
    first = "  browser-1:\n"
    if not plain.startswith(HEAD):
        return differences(HEAD, plain[:len(HEAD)], "the start of the workflow")
    if plain.count(first) != 1:
        return ["guards.yml: the job browser-1 must be there exactly once"]
    guards, browser = plain[len(HEAD):].split(first, 1)
    job_keys = re.findall(r"(?m)^ {0,2}(\S.*)$", guards)   # every line at job level or above, before the parts
    if job_keys != ["guards:"]:
        errs.append(f"guards.yml: before the parts only the job `guards:` may stand, found {job_keys[:4]}")
    if "scripts/browser" in guards:
        errs.append("guards.yml: the job guards runs a browser test outside the parts")
    return errs + differences(render(parts), first + browser, "the browser part")


def self_test(text, parts, files):
    """Plant one fault at a time in a copy of the real workflow or list; each must be reported."""
    if problems(text, parts, files):
        return []   # the real files are already reported as they are
    cmd = parts[0]["steps"][0]["run"][-1]          # a command with an environment, in a step of several
    one = parts[0]["steps"][2]["run"][0]           # the only command of its step
    always = "        if: always()\n"

    def changed(fn):
        copy = json.loads(json.dumps(parts))
        fn(copy)
        return copy

    planted = {
        "a command removed": text.replace(f"          {cmd}\n", "", 1),
        "an environment dropped": text.replace(cmd, cmd.split(" ", 1)[1], 1),
        "a command added": text.replace(f"          {cmd}\n", f"          {cmd}\n          {cmd}\n", 1),
        "|| true": text.replace(one, one + " || true", 1),
        "|| echo ok": text.replace(one, one + " || echo ok", 1),
        "a pipe into tee": text.replace(one, one + " | tee log.txt", 1),
        "; true": text.replace(one, one + "; true", 1),
        "echo in front": text.replace(f"run: {one}", f"run: echo {one}", 1),
        "a shell comment": text.replace(f"          {cmd}\n", f"          # {cmd}\n", 1),
        "a shell key": text.replace(f"        run: {one}\n", f"        shell: bash {{0}}\n        run: {one}\n", 1),
        "continue-on-error on a step": text.replace(always, always + "        continue-on-error: true\n", 1),
        "a step without always()": text.replace(always, "", 1),
        "a changed if": text.replace(always, "        if: ${{ always() && false }}\n", 1),
        "continue-on-error on a part": text.replace("    timeout-minutes: 20\n", "    timeout-minutes: 20\n    continue-on-error: true\n", 1),
        "an if on a part": text.replace("    timeout-minutes: 20\n", "    timeout-minutes: 20\n    if: false\n", 1),
        "a part the last job does not wait for": text.replace("needs: [browser-1, ", "needs: [", 1),
        "the last job without always()": text.replace("    if: ${{ always() }}\n", "", 1),
        "the result check changed": text.replace('!= "success"', '!= "failure"', 1),
        "skipped allowed": text.replace('[ "$r" != "success" ]', '[ "$r" != "success" ] && [ "$r" != "skipped" ]', 1),
        "exit 0 in the result branch": text.replace('echo "FAIL a part ended as $r"; exit 1', 'echo "FAIL a part ended as $r"; exit 0', 1),
        "continue-on-error on the last job": text.replace("    timeout-minutes: 5\n", "    timeout-minutes: 5\n    continue-on-error: true\n", 1),
        "a second job after the parts": text + "  extra:\n    runs-on: ubuntu-latest\n",
        "a test in two parts": text.replace("  browser-2:\n", f"      - name: x\n{always}        run: {one}\n  browser-2:\n", 1),
        "a trigger removed": text.replace("  pull_request:\n", "", 1),
        "a default shell": text.replace("jobs:\n", "defaults:\n  run:\n    shell: bash {0}\njobs:\n", 1),
    }
    errs = []
    for what, bad in planted.items():
        if bad == text or not problems(bad, parts, files):
            errs.append(f"scripts/check_ci_parts.py self-test: the guard did not notice {what}")
    listed = {
        "a new test file in no part": (parts, files | {"test_zz_planted.py"}),
        "a command removed from list and workflow": (changed(lambda c: c[0]["steps"][0]["run"].pop()), files),
        "a command neutralised in list and workflow": (changed(lambda c: c[0]["steps"][2]["run"].__setitem__(0, one + " || true")), files),
        "a step removed from list and workflow": (changed(lambda c: c[0]["steps"].pop()), files),
    }
    head = text[:text.index("  browser-1:\n")]
    for what, (bad_parts, bad_files) in listed.items():
        if not problems(head + render(bad_parts), bad_parts, bad_files):   # the workflow follows the list, as an edit of both would
            errs.append(f"scripts/check_ci_parts.py self-test: the guard did not notice {what}")
    return errs


def check_ci_parts(workflow=WORKFLOW, listed=LIST):
    text = Path(workflow).read_text(encoding="utf-8")
    try:
        parts = json.loads(Path(listed).read_text(encoding="utf-8"))
    except ValueError as e:
        return [f"scripts/ci_parts.json: not valid JSON ({e})"]
    files = {p.name for p in TESTS.glob("test_*.py")}
    return self_test(text, parts, files) + problems(text, parts, files)


if __name__ == "__main__":
    found = check_ci_parts(*sys.argv[1:3])
    for e in found:
        print("FAIL", e)
    print(f"ci-parts: {len(found)} problem(s)")
    sys.exit(1 if found else 0)
