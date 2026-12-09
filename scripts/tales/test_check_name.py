#!/usr/bin/env python3
"""Negative test for check_name.py: the clean tree passes; a planted file with the name fails; a stamped
title or manifest name that differs fails; a rename in brand.js alone makes the guard fail until the builder runs."""
import importlib.util, shutil, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent

def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

guard, builder = load("check_name"), load("build_manifest")
NAME = builder.read_name()
fails = 0

def expect(label, errs, want_fail):
    global fails
    good = bool(errs) == want_fail
    fails += not good
    print(f"{'ok  ' if good else 'FAIL'} {label}" + ("" if good else f": {errs[:2]}"))

def fresh():
    tmp = Path(tempfile.mkdtemp(prefix="tales-name-"))
    shutil.copytree(ROOT / "site" / "tales", tmp / "site" / "tales")
    (tmp / "scripts").mkdir()
    (tmp / "functions").mkdir()
    return tmp

t = fresh()
expect("clean copy passes", guard.check(t), False)
(t / "site/tales/js").joinpath("planted.js").write_text(f'const x = "{NAME}";\n')
expect("name in a source file fails", guard.check(t), True)
shutil.rmtree(t)

t = fresh()
(t / "scripts" / "planted.py").write_text(f"# {NAME.upper()} slug {NAME.lower()}\n")
expect("name in scripts/ fails (case-insensitive)", guard.check(t), True)
shutil.rmtree(t)

t = fresh()
p = t / "site/tales/index.html"
p.write_text(p.read_text().replace(f"<title>{NAME}</title>", "<title>Other</title>"))
expect("a different stamped title fails", guard.check(t), True)
shutil.rmtree(t)

t = fresh()
p = t / "site/tales/manifest.webmanifest"
p.write_text(p.read_text().replace(f'"short_name": "{NAME}"', '"short_name": "Other"'))
expect("a different manifest short_name fails", guard.check(t), True)
shutil.rmtree(t)

t = fresh()
(t / "site/tales/js/brand.js").write_text(f'export const NAME = "{NAME}2";\nexport const TAGLINE = "x";\n')
expect("rename in brand.js alone fails until stamped", guard.check(t), True)
builder.stamp(t / "site" / "tales")
expect("after the builder stamps, the rename passes", guard.check(t), False)
shutil.rmtree(t)
sys.exit(1 if fails else 0)
