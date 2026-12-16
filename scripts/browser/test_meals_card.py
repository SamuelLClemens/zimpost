#!/usr/bin/env python3
"""Headless Chrome: the Meals card (E7) at 375 and 1280 px (WIDTH=1280), right to left with RTL=1.

Run: python3 -I scripts/browser/test_meals_card.py   (needs Chrome; about 25 s). Invented recipes only;
SHOTS=dir saves screens. Real taps and typed text: write a recipe, plan it for dinner today, send the week's
ingredients to the Shopping list card (twice: the second time adds nothing), a reload keeps the plan, Delete
needs two taps, no sideways scroll, every control at least 44 x 44. Every wait fails the check when it times out.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SETUP = """(async () => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('meals'), mk('shopping')]});
  return true;
})()"""


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def act(name, extra=""):
    return f"document.querySelector('.mls [data-act={name}]{extra}')"


def main():
    width = int(os.environ.get("WIDTH", "375"))
    rtl = os.environ.get("RTL") == "1"
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-rtl' if rtl else ''}"
    c = h.Checks(f"meals-{tag}")
    tmp = tempfile.mkdtemp(prefix="zp-meals-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.mls .mls-tabs')", timeout=40)), "the Meals card draws")
        h.open_tiles(cdp)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        c.ok(cdp.value("document.querySelectorAll('.mls-day').length === 7"), "the week shows seven days")
        c.ok(cdp.value("document.querySelector('[data-act=week-shop]').disabled"), "with no recipe the week button is off")
        # A recipe, typed.
        tap(cdp, act("view", "[data-view=recipes]"))
        tap(cdp, act("new"))
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.mls-form')", timeout=10)), "New recipe opens the form")
        tap(cdp, "document.querySelector('.mls-form [name=name]')")
        cdp.call("Input.insertText", text="Onion rice")
        tap(cdp, "document.querySelector('.mls-form [name=ingredients]')")
        cdp.call("Input.insertText", text="2 onions\n500 g rice")
        c.ok(cdp.value("document.querySelector('.mls').dataset.dirty === '1'"), "a half-typed recipe counts as unsaved input")
        tap(cdp, "document.querySelector('.mls-form button[type=submit]')")
        c.ok(bool(h.wait_for(cdp, "/Onion rice/.test(document.querySelector('.mls-list') ? document.querySelector('.mls-list').textContent : '') && !document.querySelector('.mls').dataset.dirty", timeout=15)), "Save lists the recipe and the card is clean")
        c.ok(cdp.value("/2 ingredients/.test(document.querySelector('.mls-list').textContent)"), "the recipe holds two ingredients (one per line)")
        # Plan it for dinner today.
        tap(cdp, act("view", "[data-view=week]"))
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.mls-day.is-today')", timeout=10)), "back on the week, today is marked")
        tap(cdp, "document.querySelector('.mls-day.is-today input[data-slot=dinner]')")
        cdp.call("Input.insertText", text="Onion rice")
        cdp.value("document.activeElement.blur(); true")
        c.ok(bool(h.wait_for(cdp, "/Dinner: Onion rice/.test(document.querySelector('.wcard[data-type=meals]').textContent)", timeout=15)), "the card summary names tonight's dinner")
        c.ok(cdp.value("!document.querySelector('[data-act=week-shop]').disabled && /\\(2\\)/.test(document.querySelector('[data-act=week-shop]').textContent)"), "the week button counts 2 ingredients")
        tap(cdp, act("week-shop"))
        c.ok(bool(h.wait_for(cdp, "/Added 2 items/.test(document.querySelector('.mls .hint').textContent)", timeout=15)), "the week's ingredients are added to the shopping list")
        c.ok(bool(h.wait_for(cdp, "/2 onions/.test(document.querySelector('.wcard[data-type=shopping]').textContent) && /500 g rice/.test(document.querySelector('.wcard[data-type=shopping]').textContent)", timeout=15)), "both items show on the Shopping list card")
        tap(cdp, act("week-shop"))
        c.ok(bool(h.wait_for(cdp, "/already on the shopping list/.test(document.querySelector('.mls .hint').textContent)", timeout=15)), "a second tap adds nothing twice")
        # Persistence.
        h.settle(cdp, 600, 8000)
        cdp.call("Page.reload")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length > 0", timeout=40)
        h.open_tiles(cdp)
        c.ok(bool(h.wait_for(cdp, "/Dinner: Onion rice/.test((document.querySelector('.wcard[data-type=meals]') || {textContent: ''}).textContent)", timeout=40)), "a reload keeps the plan")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        small = cdp.value("[...document.querySelectorAll('.mls button, .mls input')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)")
        c.ok(small == [], "every control on the card is at least 44 x 44", str(small))
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            tap(cdp, "document.querySelector('.mls-day.is-today')")
            (Path(shots) / f"meals-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # Delete needs two taps.
        tap(cdp, act("view", "[data-view=recipes]"))
        tap(cdp, act("open"))
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.mls [data-act=del]')", timeout=10)), "the recipe opens with a Delete button")
        tap(cdp, act("del"))
        c.ok(cdp.value("/Tap again/.test(document.querySelector('.mls [data-act=del]').textContent)"), "the first Delete tap asks again")
        tap(cdp, act("del"))
        c.ok(bool(h.wait_for(cdp, "/No recipes yet/.test(document.querySelector('.mls').textContent)", timeout=10)), "the second tap deletes the recipe")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
