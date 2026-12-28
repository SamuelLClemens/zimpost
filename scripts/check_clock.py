#!/usr/bin/env python3
"""Clock guard (ENG-2): no browser test may depend on the hour or the day at which it runs.

scripts/browser/harness.py gives every tab one fixed clock and zone (CLOCK_DAY, CLOCK_TIME, CLOCK_ZONE) before any
page script runs, so `new Date()` and `Date.now()` in a page are the test clock. This guard keeps the ways around it
shut. In every file of scripts/browser/ other than the harness it fails on:
  - Python code that reads the clock of the machine as a date or an hour (`datetime.now()`, `date.today()`,
    `time.localtime()`, `time.strftime()` and their kin): use `h.now()` or `h.today()`, the test clock.
    `time.time()` stays allowed: it measures how long a wait took, never which hour it is;
  - a tab or a Chrome that the harness did not open (`CDP(`, `json/new`, `Popen`, `remote-debugging-port`): such a tab
    has no test clock. Use `h.start_chrome()` and `h.open_tab()`;
  - `REAL_CLOCK`, the one switch that leaves a Chrome on the machine's clock, in a file that REAL below does not name
    with its reason.
In the harness it fails when `start_chrome` or `open_tab` no longer calls `pin_clock`, or `pin_clock` no longer
installs the clock and the zone.
Run alone or through scripts/check.py. It tests itself first: each planted fault must be reported.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TESTS = ROOT / "scripts" / "browser"
HARNESS = "harness.py"
# Files that may switch the test clock off, each with the reason. Empty: every test runs on the test clock.
# A new entry is a decision, not a convenience: write why the hour of the machine is the thing under test.
REAL = {}
PY_CLOCK = re.compile(r"\b(?:datetime\.(?:now|today|utcnow|fromtimestamp)|date\.today|time\.(?:localtime|gmtime|strftime|ctime|asctime))\s*\(")
OWN_TAB = re.compile(r"\bCDP\s*\(|json/new|\bPopen\b|remote-debugging-port|Target\.createTarget")
# The same clock under another name would slip past PY_CLOCK.
PY_ALIAS = re.compile(r"\bfrom\s+time\s+import\b[^#]*\b(?:localtime|gmtime|strftime|ctime|asctime)\b|\b(?:datetime|date)\s+as\s+\w+")
REAL_VALUE = re.compile(r"""\bclock\s*=\s*['"]real['"]""")
SWITCH = re.compile(r"\bREAL_CLOCK\b")


def file_problems(name, text):
    errs = []
    for n, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith("#"):
            continue
        where = f"scripts/browser/{name}:{n}"
        m = PY_CLOCK.search(line)
        if m:
            errs.append(f"{where}: `{m.group(0)}` reads the clock of the machine: use h.now() or h.today() (the test clock)")
        m = PY_ALIAS.search(line)
        if m:
            errs.append(f"{where}: `{m.group(0)}` hides the clock of the machine under another name: import datetime plainly and use h.now()")
        m = OWN_TAB.search(line)
        if m:
            errs.append(f"{where}: `{m.group(0)}` opens a tab or a Chrome without the test clock: use h.start_chrome() or h.open_tab()")
        if (SWITCH.search(line) or REAL_VALUE.search(line)) and name not in REAL:
            errs.append(f"{where}: REAL_CLOCK switches the test clock off; the file is not listed with a reason in REAL (scripts/check_clock.py)")
    return errs


def body(text, name):
    """The source of one top-level function."""
    m = re.search(rf"(?ms)^def {name}\(.*?(?=^\S)", text + "\nEND")
    return "\n".join(l for l in m.group(0).splitlines() if not l.lstrip().startswith("#")) if m else ""


def harness_problems(text):
    errs = []
    for fn in ("start_chrome", "open_tab"):
        if "pin_clock(cdp, clock" not in body(text, fn):
            errs.append(f"scripts/browser/harness.py: {fn}() does not call pin_clock(): its tab would run on the clock of the machine")
    pin = body(text, "pin_clock")
    for needed, what in (("Emulation.setTimezoneOverride", "the zone"), ("Page.addScriptToEvaluateOnNewDocument", "the clock for every new document"),
                         ("CLOCK_JS % clock_offset_ms(clock, fresh)", "the clock script")):
        if needed not in pin:
            errs.append(f"scripts/browser/harness.py: pin_clock() no longer sets {what}")
    if "window.Date = Pinned" not in text:
        errs.append("scripts/browser/harness.py: CLOCK_JS no longer replaces window.Date")
    return errs


def problems(files):
    """`files` maps a file name in scripts/browser/ to its text."""
    errs = []
    for name in sorted(files):
        errs += harness_problems(files[name]) if name == HARNESS else file_problems(name, files[name])
    if HARNESS not in files:
        errs.append("scripts/browser/harness.py: missing")
    for name in sorted(set(REAL) - set(files)):
        errs.append(f"scripts/check_clock.py: REAL names {name}, which does not exist")
    for name in sorted(set(REAL) & set(files)):
        if not SWITCH.search(files[name]):
            errs.append(f"scripts/check_clock.py: REAL names {name}, which does not use REAL_CLOCK: remove the entry")
    return errs


def self_test(files):
    """Plant one fault at a time in a copy of the real files; each must be reported."""
    if problems(files):
        return []   # the real files are already reported as they are
    harness = files[HARNESS]
    planted = {
        "datetime.now()": {"test_zz.py": "import datetime\nx = datetime.datetime.now()\n"},
        "date.today()": {"test_zz.py": "from datetime import date\nx = date.today()\n"},
        "time.strftime()": {"test_zz.py": "import time\nx = time.strftime('%H')\n"},
        "time.localtime()": {"today_zz.py": "import time\nx = time.localtime().tm_hour\n"},
        "a tab opened by hand": {"test_zz.py": "cdp = h.CDP(target['webSocketDebuggerUrl'])\n"},
        "a new tab by address": {"test_zz.py": "req = f'http://127.0.0.1:{port}/json/new?about:blank'\n"},
        "a Chrome started by hand": {"test_zz.py": "chrome = subprocess.Popen([path, '--headless=new'])\n"},
        "the clock switched off": {"test_zz.py": "chrome, profile, cdp = h.start_chrome(375, 812, clock=h.REAL_CLOCK)\n"},
        "time imported by name": {"test_zz.py": "from time import localtime\n"},
        "datetime under another name": {"test_zz.py": "from datetime import datetime as dt\n"},
        "the real clock by its value": {"test_zz.py": "h.start_chrome(375, 812, clock='real')\n"},
        "a target created by hand": {"test_zz.py": "cdp.call('Target.createTarget', url='about:blank')\n"},
        "the clock call commented out": {HARNESS: harness.replace("    pin_clock(cdp, clock)\n    return cdp", "    # pin_clock(cdp, clock)\n    return cdp", 1)},
        "start_chrome without the clock": {HARNESS: harness.replace("    pin_clock(cdp, clock, fresh)\n    return chrome, profile, cdp", "    return chrome, profile, cdp", 1)},
        "open_tab without the clock": {HARNESS: harness.replace("    pin_clock(cdp, clock)\n    return cdp", "    return cdp", 1)},
        "pin_clock without the zone": {HARNESS: harness.replace('    cdp.call("Emulation.setTimezoneOverride", timezoneId=CLOCK_ZONE)\n', "", 1)},
        "pin_clock without the script": {HARNESS: harness.replace('    cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)\n', "", 1)},
        "a clock script that leaves Date alone": {HARNESS: harness.replace("window.Date = Pinned; ", "", 1)},
    }
    errs = []
    for what, change in planted.items():
        if all(files.get(k) == v for k, v in change.items()) or not problems({**files, **change}):
            errs.append(f"scripts/check_clock.py self-test: the guard did not notice {what}")
    return errs


def check_clock(folder=TESTS):
    files = {p.name: p.read_text(encoding="utf-8") for p in sorted(Path(folder).glob("*.py"))}
    return self_test(files) + problems(files)


if __name__ == "__main__":
    found = check_clock(*sys.argv[1:2])
    for e in found:
        print("FAIL", e)
    print(f"clock: {len(found)} problem(s)")
    sys.exit(1 if found else 0)
