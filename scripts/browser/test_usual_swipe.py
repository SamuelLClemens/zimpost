#!/usr/bin/env python3
"""Headless Chrome: the usual shop and swipe on rows (MP-13 A and B), real touch events.

Run: python3 -I scripts/browser/test_usual_swipe.py   (needs Chrome; CHROME=path to override)
Env: WIDTH=1440, DARK=1, SHOTS=dir saves screens.
Usual shop: no button without history; two taps add the shop, under 20 seconds, no duplicates; Undo restores the
stored list exactly; a write that fails says "Not saved on this phone yet" and never "Added".
Swipe: one way Done, the other Delete, both with an Undo that restores the stored list; a short swipe, a swipe from
the screen edge and an up or down move do nothing (the page scrolls); reduced motion keeps the row still; a held card
title still lifts the card. Synthetic data only.
"""
import base64
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SETUP = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: 'p-c-' + type, type, collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('shopping'), mk('todo')]});
  return true;
})()"""

# Milk, Bread and Eggs bought on two past days and cleared; Tea bought once.
HISTORY = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const day = 86400000, ops = [];
  let n = 0;
  for (const [text, ago] of [['Milk', 9], ['Milk', 2], ['Bread', 9], ['Bread', 2], ['Eggs', 16], ['Eggs', 9], ['Tea', 2]]) {
    const id = 'h' + (++n), at = Date.now() - ago * day;
    ops.push({op: 'add', id, at: at - 1000, item: {text}}, {op: 'edit', id, at, patch: {done: true}}, {op: 'del', id, at: at + 1000});
  }
  await p.handle('p-c-shopping', 'shopping', 'log').write({schema: 1, ops});
  // An old export day: the backup reminder is due on every later load, so Undo is tested with it up.
  (await import('/js/lib/store.js')).set('lastExport', '2020-01-01');
  return true;
})()"""

STORED = "(async () => JSON.stringify(((await (await import('/js/lib/pieces.js')).allRecords()).find((r) => r.pid === 'p-c-%s') || {}).data))()"
CARD = "document.querySelector('.page:not([hidden]) [data-cid=c-%s]')"
NAMES = "[...document.querySelectorAll('.page:not([hidden]) [data-cid=c-%s] .lr-list > li:not(.is-done) .lr-t')].map((e) => e.firstChild.textContent.trim())"
BREAK = """(() => { window.__put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { throw new DOMException('test', 'QuotaExceededError'); }; return true; })()"""


REPEAT = """(async () => {
  const p = await import('/js/lib/pieces.js');
  await p.handle('p-c-todo', 'todo', 'log').write({schema: 1, ops: [{op: 'add', id: 'ev-1', at: 1, item: {text: 'Bins', done: false, repeat: {every: 'day'}}}]});
  return true;
})()"""
MOVE = """(async () => {
  const p = await import('/js/lib/pieces.js');
  await p.handle('p-c-todo', 'todo', 'log').update((log) => ({...log, ops: [...log.ops, {op: 'edit', id: log.ops.find((o) => o.op === 'add' && o.id !== 'ev-1').id, at: Date.now(), patch: {due: '2099-01-01'}}]}));
  return true;
})()"""


def stored(cdp, card):
    return cdp.value(STORED % card, wait=True)


def until(cdp, expr):
    return bool(h.wait_for(cdp, expr, timeout=15))


def centre(cdp, js):
    return cdp.value("(() => { const e = %s; e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()" % js)


def touch(cdp, kind, x=None, y=None):
    cdp.call("Input.dispatchTouchEvent", type=kind, touchPoints=[] if x is None else [{"x": x, "y": y}])


def tap(cdp, js):
    x, y = centre(cdp, js)
    touch(cdp, "touchStart", x, y)
    touch(cdp, "touchEnd")


def drag(cdp, x, y, dx, dy, end=True):
    touch(cdp, "touchStart", x, y)
    for i in range(1, 9):
        touch(cdp, "touchMove", x + dx * i / 8, y + dy * i / 8)
        cdp.sleep(16)
    if end:
        lift(cdp, x + dx, y + dy)


def lift(cdp, x, y):
    # The finger rests before it lifts: a fast lift starts a fling, and Linux Chrome eats the next tap to stop it.
    cdp.sleep(150)
    touch(cdp, "touchMove", x, y)
    touch(cdp, "touchEnd")
    cdp.sleep(400)


def row(card, word):
    return "[...%s.querySelectorAll('.lr')].find((l) => l.textContent.includes(%r)).querySelector('.lr-t')" % (CARD % card, word)


def snack(cdp):
    return cdp.value("(document.querySelector('.snack-t') || {}).textContent || ''")


def main():
    shots = os.environ.get("SHOTS")
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    tag = f"{width}{'-dark' if dark else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-usual-")
    c = h.Checks("usual-swipe-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)

    def shoot(name):
        if shots:
            Path(shots, f"{tag}-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def media(motion):
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"},
                                                         {"name": "prefers-reduced-motion", "value": motion}])

    def open_lists(n):
        cdp.call("Page.navigate", url=srv.url + f"?s={n}#/lists")
        c.ok(until(cdp, "document.body.dataset.route === '/lists' && !!%s.querySelector('.shp-add') && !!%s.querySelector('.td-add')" % (CARD % "shopping", CARD % "todo")), "the Lists page is drawn")

    def clear_of_bar(label):
        # The backup reminder is up (saved items, no backup yet): Undo must sit above it and take the tap.
        up = until(cdp, "!!document.querySelector('.bar-card[data-bar=backup]:not([hidden])')")
        top = cdp.value("(() => { const b = document.querySelector('.snack-undo'), r = b.getBoundingClientRect(); return [document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b, r.bottom <= document.querySelector('.bar-card:not([hidden])').getBoundingClientRect().top]; })()")
        c.ok(up and top == [True, True], label, f"bar up {up}; {top}")

    def undo(card, before, label):
        cdp.value("window.__seen = []; for (const t of ['pointerdown', 'pointercancel', 'click']) addEventListener(t, (e) => __seen.push(t + ':' + e.target.className), {capture: true}); true")
        tap(cdp, "document.querySelector('.snack-undo')")
        closed = until(cdp, "!document.querySelector('.snack')")
        now = stored(cdp, card)
        c.ok(closed and now == before, label, f"closed {closed}; seen {cdp.value('__seen')}; added since: {(now or '')[len(before or '') - 2:][:200]}")

    try:
        cdp.call("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=1)
        media("no-preference")
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0", timeout=60)
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture set")
        open_lists(1)
        c.ok(cdp.value("!%s.querySelector('[data-act=usual]')" % (CARD % "shopping")), "no history: no Usual shop button")

        cdp.value(HISTORY, wait=True)
        open_lists(2)
        button = "%s.querySelector('[data-act=usual]')" % (CARD % "shopping")
        c.ok(until(cdp, "!!" + button) and cdp.value(button + ".textContent") == "Usual shop", "with history the button is there")
        before = stored(cdp, "shopping")
        start = time.time()
        tap(cdp, button)
        add = "%s.querySelector('[data-act=usual-add]')" % (CARD % "shopping")
        c.ok(until(cdp, "!!" + add) and cdp.value(add + ".textContent") == "Add 3", "the sheet offers the three usual items, all picked")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll with the sheet open")
        shoot("sheet")
        tap(cdp, add)
        c.ok(until(cdp, "(%s).length === 3" % (NAMES % "shopping")), "two taps add the shop", str(cdp.value(NAMES % "shopping")))
        c.ok(time.time() - start < 20, "under 20 seconds")
        c.ok(sorted(cdp.value(NAMES % "shopping")) == ["Bread", "Eggs", "Milk"], "each once")
        c.ok(snack(cdp) == "Added 3", "the bar says Added 3", snack(cdp))
        c.ok(cdp.value("!" + button), "all usual items are on the list: the button is gone")
        clear_of_bar("usual shop: the backup reminder does not cover Undo")
        undo("shopping", before, "Undo restores the stored list exactly")

        # A write that does not reach the disk is never called a success.
        cdp.value(BREAK)
        tap(cdp, button)
        until(cdp, "!!" + add)
        tap(cdp, add)
        c.ok(until(cdp, "(document.querySelector('.snack-t') || {}).textContent === 'Not saved on this phone yet'"), "failed save: the bar says not saved", snack(cdp))
        c.ok("Not saved on this phone yet" in cdp.value("(%s.querySelector('.shp-note') || {}).textContent || ''" % (CARD % "shopping")), "and so does the card")
        cdp.value("IDBObjectStore.prototype.put = window.__put; true")

        # ---- Swipe ----
        open_lists(3)
        for card, words in (("shopping", ("Soap", "Salt")), ("todo", ("Call home", "Water plants"))):
            for word in words:
                cdp.value("(() => { const f = %s.querySelector('form'), i = f.querySelector('input[type=text]'); i.value = %r; i.dispatchEvent(new Event('input', {bubbles: true})); f.requestSubmit(); return true; })()" % (CARD % card, word))
                until(cdp, "(%s).includes(%r)" % (NAMES % card, word))
        cdp.value("document.activeElement.blur(); true")
        for card, word in (("shopping", "Soap"), ("todo", "Call home")):
            before = stored(cdp, card)
            x, y = centre(cdp, row(card, word))
            drag(cdp, x, y, 50, 0)
            c.ok(stored(cdp, card) == before and not snack(cdp).startswith("Done"), f"[{card}] a short swipe does nothing")
            drag(cdp, x, y, 170, 0, end=False)
            hint = cdp.value("[document.querySelector('.lr-hint').textContent, getComputedStyle(document.querySelector('.is-sw .lr-main')).transform]")
            c.ok(hint[0] == "Done" and hint[1] != "none", f"[{card}] the row follows the finger and says Done", str(hint))
            shoot(f"swipe-{card}")
            lift(cdp, x + 170, y)
            c.ok(until(cdp, f"(document.querySelector('.snack-t') || {{}}).textContent === 'Done: \"{word}\"'") and word not in cdp.value(NAMES % card), f"[{card}] a swipe to the right ticks it", snack(cdp))
            undo(card, before, f"[{card}] Undo takes the tick back, nothing left behind")
            x, y = centre(cdp, row(card, word))
            drag(cdp, x, y, -170, 0)
            c.ok(until(cdp, f"(document.querySelector('.snack-t') || {{}}).textContent === 'Removed \"{word}\"'") and word not in cdp.value(NAMES % card), f"[{card}] a swipe to the left deletes it", snack(cdp))
            clear_of_bar(f"[{card}] the backup reminder does not cover Undo after a delete")
            tap(cdp, "document.querySelector('.snack-undo')")
            c.ok(until(cdp, "(%s).includes(%r)" % (NAMES % card, word)), f"[{card}] Undo brings it back")

        # A repeating task: the next one is moved before Undo, and stays.
        cdp.value(REPEAT, wait=True)
        open_lists(4)
        x, y = centre(cdp, row("todo", "Bins"))
        drag(cdp, x, y, 170, 0)
        until(cdp, """(document.querySelector('.snack-t') || {}).textContent === 'Done: "Bins"'""")
        cdp.value(MOVE, wait=True)
        tap(cdp, "document.querySelector('.snack-undo')")
        until(cdp, "!document.querySelector('.snack')")
        c.ok(until(cdp, "(%s).filter((t) => t === 'Bins').length === 2" % (NAMES % "todo")), "Undo un-ticks and keeps the moved next task", str(cdp.value(NAMES % "todo")))

        before = stored(cdp, "shopping")
        x, y = centre(cdp, row("shopping", "Soap"))
        drag(cdp, 12, y, 200, 0)
        c.ok(stored(cdp, "shopping") == before, "a swipe from the screen edge is left to the phone")
        media("reduce")
        x, y = centre(cdp, row("shopping", "Soap"))
        drag(cdp, x, y, 170, 0, end=False)
        c.ok(cdp.value("getComputedStyle(document.querySelector('.is-sw .lr-main')).transform") == "none", "reduced motion: the row stays still")
        touch(cdp, "touchCancel")
        c.ok(cdp.value("!document.querySelector('.is-sw, .lr-hint')") and stored(cdp, "shopping") == before, "a cancelled touch does nothing")

        cdp.value("document.body.append(Object.assign(document.createElement('div'), {id: 'tall'})); document.getElementById('tall').style.height = '2000px'; true")
        x, y = centre(cdp, row("shopping", "Soap"))
        top = cdp.value("scrollY")
        drag(cdp, x, y, 20, -200)
        c.ok(until(cdp, f"scrollY > {top} + 50") and stored(cdp, "shopping") == before, "an up and down move scrolls the page and changes nothing")

        x, y = centre(cdp, "%s.querySelector('.wcard-head h2, .wcard-head')" % (CARD % "shopping"))
        cdp.sleep(500)
        x, y = centre(cdp, "%s.querySelector('.wcard-head h2, .wcard-head')" % (CARD % "shopping"))
        touch(cdp, "touchStart", x, y)
        c.ok(until(cdp, "!!document.querySelector('.wcard.is-lifted')"), "a held card title still lifts the card")
        touch(cdp, "touchEnd")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
