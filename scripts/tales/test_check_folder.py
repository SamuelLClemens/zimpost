#!/usr/bin/env python3
"""Negative test for check_folder.py: each planted violation fails; the clean tree passes."""
import importlib.util, shutil, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
spec = importlib.util.spec_from_file_location("check_folder", HERE / "check_folder.py")
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)
fails = 0

def expect(label, errs, want_fail):
    global fails
    good = bool(errs) == want_fail
    fails += not good
    print(f"{'ok  ' if good else 'FAIL'} {label}" + ("" if good else f": {errs[:2]}"))

def tree():
    tmp = Path(tempfile.mkdtemp(prefix="tales-folder-"))
    shutil.copytree(ROOT / "site" / "tales", tmp / "site" / "tales")
    (tmp / "site" / "js").mkdir(parents=True)
    (tmp / "functions" / "api" / "tales").mkdir(parents=True)
    (tmp / "functions" / "_lib" / "tales").mkdir(parents=True)
    return tmp

CASES = [
    ("site/tales/js/bad1.js", 'import { esc } from "../../../js/lib/dom.js";\n', "import that leaves the folder"),
    ("site/tales/js/bad2.js", 'import x from "/js/lib/store.js";\n', "absolute module path"),
    ("site/tales/js/bad3.js", 'const r = await import("https://example.com/x.js");\n', "remote module path"),
    ("site/tales/js/bad4.js", 'fetch("/api/weather");\n', "absolute api path other than /api/tales/"),
    ("site/tales/js/bad5.js", 'localStorage.setItem("a", "b");\n', "raw localStorage outside store.js"),
    ("site/tales/js/bad6.js", 'indexedDB.open("x");\n', "indexedDB outside db.js"),
    ("site/tales/css/bad7.css", 'body { background: url(/icons/icon-192.png); }\n', "absolute css url"),
    ("functions/api/tales/bad8.js", 'import { x } from "../../../site/js/lib/store.js";\n', "function imports outside its folders"),
    ("site/js/bad9.js", 'import { x } from "../tales/js/lib/store.js";\n', "Zimpost code imports from tales"),
]
t = tree()
expect("clean copy passes", guard.check(t), False)
shutil.rmtree(t)
for rel, body, label in CASES:
    t = tree()
    (t / rel).write_text(body)
    expect(f"fails on: {label}", guard.check(t), True)
    shutil.rmtree(t)
t = tree()
(t / "site/tales/js/ok.js").write_text('import { get } from "./lib/store.js";\nfetch("/api/tales/x");\n')
expect("a relative import and /api/tales/ pass", guard.check(t), False)
shutil.rmtree(t)
sys.exit(1 if fails else 0)
