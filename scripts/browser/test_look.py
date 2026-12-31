#!/usr/bin/env python3
"""Headless Chrome: the picture guard (LOOK-0). Today at 375 px, light and dark, is compared with stored pictures.

Run: python3 -I scripts/browser/test_look.py   (needs Chrome; CHROME=path to override)
Env: MAKE=1 writes the pictures of this machine's kind new (a wanted change of the look: the new pictures go into the
     same pull request, and the owner approves them); RUNS=20 with MEASURE=1 takes that many clean runs and writes the
     largest difference seen into look.json as the allowed difference; PLANT=3 shifts the page by 3 px before the
     picture is taken (the run must turn red); SHOTS=dir saves the pictures taken; SPREAD=20 takes that many captures
     and prints the largest difference between them (see below; 0 switches it off).
Data: the made-up fixture of the Today tests only (today_fixture.py, today_data.py, the news stand-in). No network, no
personal data. The clock starts at 12:00 on the harness day and the picture is taken inside that first minute.
Pictures: scripts/fixtures/look/today-375-<light|dark>-<screen|page>.<kind>.png. `screen` is the first screen of a
phone (375 x 812 with its insets and the tab bar); `page` is the whole page from top to bottom, with the tab bar
taken out so that it covers nothing. <kind> is the operating system the picture was drawn on (darwin, linux): letters
are drawn differently on each, so a picture is only compared with one of its own kind. A kind with no stored picture
FAILS: nothing passes without a compare. The same holds for a kind with no allowed difference in look.json.
Candidates: whenever a picture has no stored one of its kind, or differs from it by more than the allowed number, the
picture just taken is written to the candidates folder under the name of the stored one ($RUNNER_TEMP/zp-look-candidates
in CI, the same name in the temporary folder elsewhere; the run prints the path). They are what a person looks at, and
what is copied into scripts/fixtures/look/ when the change is wanted.
Spread: in CI (the variable CI is set), while this kind has no stored picture or no allowed difference from 20 runs,
the same run takes 20 captures in all, each in a new Chrome, compares every one with the first and prints the largest
difference per picture; it also writes them as look.<kind>.json into the candidates folder. That is the entry for this
kind in look.json: the allowed difference comes from 20 clean runs on the machine that compares.
Checks, per picture: the page is the size of the stored picture and at most `allowed` pixels differ (look.json, from 20
clean runs); a second picture of the same page is inside the same limit; a planted shift of 3 px is far outside it, so
the compare is known to see a shift on this machine too. The compare runs in a blank Chrome tab (canvas pixels): no
package, nothing to install.
"""
import base64
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_data as data
import today_fixture as fx

FOLDER = h.ROOT / "scripts" / "fixtures" / "look"
FACTS = FOLDER / "look.json"
KIND = "darwin" if sys.platform == "darwin" else "linux" if sys.platform.startswith("linux") else sys.platform
THEMES = ("light", "dark")
PARTS = ("screen", "page")
NAMES = [f"{t}-{p}" for t in THEMES for p in PARTS]
SHIFT = 3   # px, the planted shift of the self-proof
SPREAD = 20  # captures behind an allowed difference
CANDIDATES = Path(os.environ.get("RUNNER_TEMP") or tempfile.gettempdir()) / "zp-look-candidates"

# Counts the pixels that differ at all between two PNG pictures, the largest step of one colour channel and the box
# that holds the differences. Different sizes are reported as such.
COMPARE = """(async (a, b) => {
  const img = async (s) => createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
  const [x, y] = [await img(a), await img(b)];
  if (x.width !== y.width || x.height !== y.height) return {sizes: [x.width, x.height, y.width, y.height]};
  const px = (i) => { const g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
  const p = px(x), q = px(y), w = x.width;
  let pixels = 0, step = 0, box = null;
  for (let i = 0; i < p.length; i += 4) {
    const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3]));
    if (!d) continue;
    pixels += 1; if (d > step) step = d;
    const X = (i / 4) % w, Y = Math.floor(i / 4 / w);
    box = box ? [Math.min(box[0], X), Math.min(box[1], Y), Math.max(box[2], X), Math.max(box[3], Y)] : [X, Y, X, Y];
  }
  return {sizes: null, pixels, step, box, total: p.length / 4, size: [x.width, x.height]};
})"""

# What the picture must not depend on: the version line changes with every release, a caret blinks.
CALM = """(() => { const v = document.getElementById('version'); if (v) v.style.visibility = 'hidden';
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); window.scrollTo(0, 0); return true; })()"""
READY = """(async () => { await document.fonts.ready;
  const imgs = [...document.images].every((i) => i.complete);
  const moving = document.getAnimations().filter((a) => a.playState === 'running').length;
  return imgs && !moving && document.querySelectorAll('.wcard').length >= 6 && !!document.querySelector('.foot'); })()"""
PLANT = "(() => { document.querySelector('.page:not([hidden])').style.transform = 'translateY(%dpx)'; return true; })()"
UNPLANT = "(() => { document.querySelector('.page:not([hidden])').style.transform = ''; return true; })()"


BAR = "(() => { document.querySelector('.tabbar').style.visibility = %r; return true; })()"


def pictures(cdp):
    """The first screen as the phone shows it, then the whole page without the tab bar (it would lie across the middle)."""
    screen = cdp.call("Page.captureScreenshot", format="png")["data"]
    cdp.value(BAR % "hidden")
    page = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]
    cdp.value(BAR % "")
    return {"screen": screen, "page": page}


def take(srv, theme, plant=0):
    """Open Today with the made-up data in a new Chrome whose clock starts at 12:00 now; return for each part its
    pictures (clean, clean again, shifted by SHIFT px) as base64 PNG, or None when the first minute had passed."""
    chrome, profile, cdp = h.start_chrome(375, 812, clock="12:00", fresh=True)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Emulation.setScrollbarsHidden", hidden=True)   # a scroll bar fades in after the whole-page picture and would count as a change
        cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": theme}, {"name": "prefers-reduced-motion", "value": "reduce"}])
        for source in (news.STUB, fx.STUB):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?look=1#/")
        h.wait_for(cdp, "document.querySelector('.later-cnt') && document.querySelector('.later-cnt').textContent.length > 0", timeout=20)
        # The diary answers after the tasks. In the ring look its event is drawn in the ring and the list, not in the
        # Now title (the wait for that title never came true and cost 20 s a capture).
        h.wait_for(cdp, "document.querySelector('.page:not([hidden])').innerText.includes('Team call with the Geneva office')", timeout=20)
        h.wait_for(cdp, READY, timeout=20)
        h.settle(cdp, 1500, 12000)
        cdp.value(CALM)
        h.wait_for(cdp, READY, timeout=20)
        h.settle(cdp, 800, 8000)
        if plant:
            cdp.value(PLANT % plant)
        pictures(cdp)   # warm-up: the whole-page capture repaints, and the edge of a letter near a box differs by a few pixels after it
        first = pictures(cdp)
        again = pictures(cdp)
        cdp.value(PLANT % (plant + SHIFT))
        shifted = pictures(cdp)
        cdp.value(UNPLANT)
        if cdp.value("new Date().getHours() * 60 + new Date().getMinutes()") != 12 * 60:
            return None   # a slow machine: the minute turned, the ring and the times would differ
        return {p: (first[p], again[p], shifted[p]) for p in PARTS}
    finally:
        h.stop_chrome(chrome, profile)


def take_sure(srv, theme, plant=0):
    for _ in range(3):
        got = take(srv, theme, plant)
        if got:
            return got
    raise SystemExit(f"FAIL look: Today ({theme}) was not ready inside the first minute of its clock, three times")


def main():
    facts = json.loads(FACTS.read_text(encoding="utf-8")) if FACTS.exists() else {}
    mine = facts.get(KIND, {})
    plant = int(os.environ.get("PLANT", "0"))
    runs = int(os.environ.get("RUNS", "1"))
    shots = os.environ.get("SHOTS")
    if shots:
        Path(shots).mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="zp-look-")
    c = h.Checks("look-375")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    judge_chrome, judge_profile, judge = h.start_chrome(400, 300)   # a blank tab that only counts pixels
    seen = {n: {"pixels": 0, "step": 0} for n in NAMES}
    base = {}   # the first picture of each name in this run: what the spread compares with
    making = bool(os.environ.get("MAKE"))
    missing = [n for n in NAMES if not (FOLDER / f"today-375-{n}.{KIND}.png").exists()]
    measured = mine.get("runs", 0) >= SPREAD and all(n in mine for n in NAMES)
    spread = int(os.environ["SPREAD"]) if os.environ.get("SPREAD") else SPREAD if os.environ.get("CI") and (missing or not measured) else 0

    def candidate(name, picture):
        CANDIDATES.mkdir(parents=True, exist_ok=True)
        out = CANDIDATES / f"today-375-{name}.{KIND}.png"
        out.write_bytes(base64.b64decode(picture))
        print(f"info look-375: {name}: the picture taken is {out}")

    try:
        def compare(a, b):
            return judge.value(COMPARE + f"({json.dumps(a)}, {json.dumps(b)})", wait=True)

        limit = max([0] + [v[n]["pixels"] for v in facts.values() for n in NAMES if n in v])   # the widest limit of any kind
        for run in range(runs):
            for theme in THEMES:
                taken = take_sure(srv, theme, plant)
                for part in PARTS:
                    name = f"{theme}-{part}"
                    ref = FOLDER / f"today-375-{name}.{KIND}.png"
                    first, again, shifted = taken[part]
                    base.setdefault(name, first)
                    if shots:
                        Path(shots, f"today-375-{name}.{KIND}.run{run}.png").write_bytes(base64.b64decode(first))
                    if os.environ.get("MAKE"):
                        FOLDER.mkdir(parents=True, exist_ok=True)
                        ref.write_bytes(base64.b64decode(first))
                        print(f"info look-375: wrote {ref.relative_to(h.ROOT)} ({ref.stat().st_size} bytes)")
                        continue
                    allowed = mine.get(name, {}).get("pixels", 0)
                    if ref.exists():
                        d = compare(base64.b64encode(ref.read_bytes()).decode(), first)
                        if d.get("sizes") or d["pixels"] > allowed:
                            candidate(name, first)
                        if d.get("sizes"):
                            c.ok(False, f"{name}: the picture is the size of the stored one", str(d["sizes"]))
                        else:
                            seen[name]["pixels"] = max(seen[name]["pixels"], d["pixels"])
                            seen[name]["step"] = max(seen[name]["step"], d["step"])
                            print(f"info look-375: {name}, run {run + 1}: {d['pixels']} of {d['total']} pixels differ from the stored picture (largest step {d['step']}, box {d['box']}), allowed {allowed}")
                            if not os.environ.get("MEASURE"):
                                c.ok(d["pixels"] <= allowed, f"{name}: Today at 375 px matches the stored picture", f"{d['pixels']} pixels differ, allowed {allowed}, box {d['box']}")
                    else:
                        candidate(name, first)
                        c.ok(False, f"{name}: a stored picture for {KIND} exists", f"none at {ref.relative_to(h.ROOT)}: Today was NOT compared with a reference on this kind of machine")
                    if os.environ.get("MEASURE"):
                        continue
                    same = compare(first, again)
                    c.ok(not same.get("sizes") and same["pixels"] <= allowed, f"{name}: a second picture of the same page is inside the limit", str(same))
                    moved = compare(first, shifted)
                    c.ok(bool(moved.get("sizes")) or moved["pixels"] > max(100, 10 * limit), f"{name}: a planted shift of {SHIFT} px is seen", str(moved)[:200])
        if not making and not os.environ.get("MEASURE"):
            c.ok(measured, f"an allowed difference from {SPREAD} runs is stored for {KIND}", f"look.json has {mine.get('runs', 'no entry') if mine else 'no entry'} for {KIND}")
        if spread > 1 and not making:
            wide = {n: {"pixels": 0, "step": 0} for n in NAMES}
            for run in range(1, spread):
                for theme in THEMES:
                    taken = take_sure(srv, theme, plant)
                    for part in PARTS:
                        name = f"{theme}-{part}"
                        d = compare(base[name], taken[part][0])
                        if d.get("sizes"):
                            c.ok(False, f"{name}: capture {run + 1} of the spread is the size of the first", str(d["sizes"]))
                            continue
                        wide[name]["pixels"] = max(wide[name]["pixels"], d["pixels"])
                        wide[name]["step"] = max(wide[name]["step"], d["step"])
            for name in NAMES:
                print(f"info look-375: spread of {spread} captures on {KIND}, {name}: at most {wide[name]['pixels']} pixels differ from the first capture (largest step {wide[name]['step']})")
            print(f"info look-375: spread of {spread} captures on {KIND}: the largest pixel difference is {max(v['pixels'] for v in wide.values())}")
            CANDIDATES.mkdir(parents=True, exist_ok=True)
            (CANDIDATES / f"look.{KIND}.json").write_text(json.dumps({KIND: {"runs": spread, **wide}}, indent=1, sort_keys=True) + "\n", encoding="utf-8")
            print(f"info look-375: wrote {CANDIDATES / f'look.{KIND}.json'}: the entry for {KIND} in scripts/fixtures/look/look.json")
        if os.environ.get("MEASURE") and not os.environ.get("MAKE"):
            facts[KIND] = {"runs": runs, **seen}
            FACTS.write_text(json.dumps(facts, indent=1, sort_keys=True) + "\n", encoding="utf-8")
            print(f"info look-375: wrote the allowed difference of {runs} clean runs for {KIND}: {facts[KIND]}")
    finally:
        h.stop_chrome(judge_chrome, judge_profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
