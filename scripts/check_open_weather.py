#!/usr/bin/env python3
"""Guard "open-weather" (WX-OPEN): weather without an app key opens weather only, and its limits hold.

1. Every functions/api/*.js calls guard(); only weather.js imports the keyless gate; the phone's list of
   routes asked without a key is exactly "weather".
2. The SQL text in functions/_lib/open-guard.js runs on SQLite (D1 is SQLite) with the tables of
   db/open-weather.sql, also from 40 writers at once: no cap is ever passed.
"""
import re
import sqlite3
import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GATE = ROOT / "functions" / "_lib" / "open-guard.js"


def statements():
    block = re.search(r"export const SQL = \{\n(.*?)\n\};", GATE.read_text(encoding="utf-8"), re.S).group(1)
    block = re.sub(r"(?m)^\s*//.*$", "", block)
    found = re.findall(r'(\w+):((?:\s*"[^"]*"\s*\+?)+),', block + "\n")
    return {name: "".join(re.findall(r'"([^"]*)"', text)) for name, text in found}


def routes():
    errs = []
    for f in sorted((ROOT / "functions" / "api").glob("*.js")):
        text = f.read_text(encoding="utf-8")
        if not re.search(r"\bguard\(request, env\)", text):
            errs.append(f"functions/api/{f.name} does not call guard()")
        if ("open-guard" in text) != (f.name == "weather.js"):
            errs.append(f"functions/api/{f.name}: only weather.js may use the keyless gate, and it must")
    for f in sorted((ROOT / "functions" / "_lib").glob("*.js")):
        if f != GATE and "open-guard" in f.read_text(encoding="utf-8"):
            errs.append(f"functions/_lib/{f.name} must not use the keyless gate")
    if 'const OPEN = ["weather"];' not in (ROOT / "site" / "js" / "lib" / "api.js").read_text(encoding="utf-8"):
        errs.append('site/js/lib/api.js: the routes asked without a key must be exactly ["weather"]')
    return errs


def together(path, sql, rows_of_args):
    """Runs one statement from many connections at the same moment; returns how many got a row back."""
    start = threading.Barrier(len(rows_of_args))
    got, faults = [], []

    def one(args):
        db = sqlite3.connect(path, timeout=30, isolation_level=None)
        try:
            start.wait()
            got.append(len(db.execute(sql, args).fetchall()))
        except Exception as err:  # noqa: BLE001 - any fault fails the guard
            faults.append(str(err))
        finally:
            db.close()

    threads = [threading.Thread(target=one, args=(a,)) for a in rows_of_args]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    if faults:
        raise RuntimeError(faults[0])
    return sum(got)


def limits():
    errs = []
    sql = statements()
    want = {"state", "sweepCallers", "sweepSalts", "readSalt", "addSalt", "takeRequest", "takeMiss", "takeTotal", "addKeyed", "pause", "readCaller", "readTotal"}
    if set(sql) != want:
        return [f"open-guard.js statements read: {sorted(sql)}, expected {sorted(want)}"]

    def same(label, got, expected):
        if got != expected:
            errs.append(f"open weather SQL, {label}: got {got}, expected {expected}")

    with tempfile.TemporaryDirectory() as tmp:
        path = str(Path(tmp) / "limits.db")
        schema = (ROOT / "db" / "open-weather.sql").read_text(encoding="utf-8")
        db = sqlite3.connect(path, isolation_level=None)
        db.executescript(schema)
        db.executescript(schema)  # running the file twice changes nothing
        q = lambda name, *a: db.execute(sql[name], a).fetchall()
        day, hour, minute, now = 100, 2400, 144000, 8640000000
        total = lambda units=5, d=day, h=hour, m=minute, caps=(23, 1000, 1000): (d, h, m, units, now, *caps)
        same("switch is off at first", q("state"), [(0, 0)])
        same("switch off: nothing taken", together(path, sql["takeTotal"], [total()] * 5), 0)
        db.execute("UPDATE open_total SET open_on = 1")
        same("day cap with 40 at once", together(path, sql["takeTotal"], [total()] * 40), 4)
        same("keyed calls are added past the cap", (q("addKeyed", day, hour, minute, 20), db.execute("SELECT day_units FROM open_total").fetchone()[0]), ([], 40))
        same("after keyed calls, keyless stops", len(q("takeTotal", *total(units=1))), 0)
        same("a new day starts at zero", len(q("takeTotal", *total(d=day + 1, h=hour + 24, m=minute + 1440))), 1)
        q("takeTotal", *total())  # a late request from the day before
        same("a late request never resets the day", db.execute("SELECT day, day_units FROM open_total").fetchone(), (day + 1, 10))
        db.execute("UPDATE open_total SET day_units = 0, hour_units = 0, minute_units = 0")
        same("hour cap", together(path, sql["takeTotal"], [total(d=101, h=2424, m=145440, caps=(1000, 12, 1000))] * 20), 2)
        db.execute("UPDATE open_total SET day_units = 0, hour_units = 0, minute_units = 0")
        same("minute cap", together(path, sql["takeTotal"], [total(d=101, h=2424, m=145440, caps=(1000, 1000, 17))] * 20), 3)
        q("pause", now + 1)
        same("paused: nothing taken", len(q("takeTotal", *total(d=101, h=2424, m=145440, caps=(1000, 1000, 1000)))), 0)
        same("requests a minute, 40 at once", together(path, sql["takeRequest"], [(day, "a", minute, 600, 20)] * 40), 20)
        same("requests a day", together(path, sql["takeRequest"], [(day, "a", minute + 1, 25, 20)] * 40), 5)
        same("misses an hour, 40 at once", together(path, sql["takeMiss"], [(day, "a", 1, hour, 300, 30)] * 40), 30)
        same("units a day per caller, 40 at once", together(path, sql["takeMiss"], [(day, "a", 9, hour + 1, 120, 30)] * 40), 10)
        q("addSalt", day, "x")
        q("addSalt", day, "y")
        same("one random value a day", q("readSalt", day), [("x",)])
        same("the refusal reads", (len(q("readCaller", day, "a")[0]), len(q("readTotal")[0])), (2, 4))
        q("sweepCallers", day + 1)
        q("sweepSalts", day + 1)
        same("old days are deleted", db.execute("SELECT (SELECT COUNT(*) FROM open_caller) + (SELECT COUNT(*) FROM open_salt)").fetchone(), (0,))
        db.close()
    return errs


def check_open_weather():
    return routes() + limits()


if __name__ == "__main__":
    bad = check_open_weather()
    print("\n".join(bad) if bad else "ok   keyless opens weather only and the caps hold")
    sys.exit(1 if bad else 0)
