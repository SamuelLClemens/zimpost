#!/usr/bin/env python3
"""Headless Chrome: the People card (E6) at 375 and 1280 px (WIDTH=1280), right to left with RTL=1.

Run: python3 -I scripts/browser/test_people_card.py   (needs Chrome; about 20 s). Invented names only;
SHOTS=dir saves screens. Real taps and typed text: a wrong day is refused with a message and the typed
text stays, add two people (the nearer birthday first), a half-typed form counts as unsaved, Edit changes
a person, a reload keeps both, Remove needs two taps, no sideways scroll, every control at least 44 x 44.
No request leaves the page (the card has no network code).
"""
import base64
import os
import shutil
import sys
import tempfile
from datetime import timedelta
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
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('people')]});
  return true;
})()"""


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def fill(cdp, key, text):
    tap(cdp, f"document.querySelector('[data-f={key}]')")
    cdp.value(f"document.querySelector('[data-f={key}]').select(); true")
    cdp.call("Input.insertText", text=text)


def pick_month(cdp, month):
    cdp.value(f"(() => {{ const s = document.querySelector('[data-f=month]'); s.value = '{month}'; s.dispatchEvent(new Event('change', {{bubbles: true}})); return true; }})()")


def main():
    width = int(os.environ.get("WIDTH", "375"))
    rtl = os.environ.get("RTL") == "1"
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-rtl' if rtl else ''}"
    c = h.Checks(f"people-{tag}")
    tmp = tempfile.mkdtemp(prefix="zp-people-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    soon = h.today() + timedelta(days=3)     # the page's own day (the test clock), not the machine's
    later = h.today() + timedelta(days=40)
    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        h.wait_for(cdp, "!!document.querySelector('.ppl-form')", timeout=40)
        h.open_tiles(cdp)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        if cdp.value("!document.querySelector('.ppl-form').offsetParent"):
            tap(cdp, "document.querySelector('.wcard[data-type=people] .wcard-head button')")
            h.settle(cdp, 400, 8000)
        c.ok(cdp.value("!!document.querySelector('.ppl .wcard-note')"), "an empty card explains how to add a person")
        # A wrong day is refused and the typed text stays.
        fill(cdp, "name", "Dana Testwell")
        c.ok(cdp.value("document.querySelector('.ppl').dataset.dirty === '1'"), "a half-typed form counts as unsaved input")
        pick_month(cdp, 2)
        fill(cdp, "day", "31")
        tap(cdp, "document.querySelector('.ppl-form button[type=submit]')")
        c.ok(cdp.value("!document.querySelector('[data-err]').hidden && /day from 1 to 29/.test(document.querySelector('[data-err]').textContent)"), "day 31 in February is refused with a message")
        c.ok(cdp.value("document.querySelector('[data-f=name]').value === 'Dana Testwell'"), "the typed name is kept after the message")
        fill(cdp, "day", str(later.day))
        pick_month(cdp, later.month)
        fill(cdp, "year", "1990")
        tap(cdp, "document.querySelector('.ppl-form button[type=submit]')")
        h.wait_for(cdp, "document.querySelectorAll('.ppl-row').length === 1", timeout=15)
        c.ok(cdp.value("!document.querySelector('.ppl').dataset.dirty"), "after Add the form is clean")
        # A second person with a nearer birthday sorts first.
        fill(cdp, "name", "Eli Sample")
        pick_month(cdp, soon.month)
        fill(cdp, "day", str(soon.day))
        tap(cdp, "document.querySelector('.ppl-form button[type=submit]')")
        h.wait_for(cdp, "document.querySelectorAll('.ppl-row').length === 2", timeout=15)
        c.ok(cdp.value("document.querySelector('.ppl-name').textContent === 'Eli Sample'"), "the nearer birthday is listed first")
        c.ok(cdp.value("/In 3 days/.test(document.querySelector('.ppl-when').textContent)"), "the first row says In 3 days")
        c.ok(cdp.value("/turns \\d+/.test(document.querySelectorAll('.ppl-row')[1].textContent)"), "a given year shows the age they turn")
        # Edit.
        tap(cdp, "document.querySelector('[data-act=edit]')")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('[data-f=name]').value === 'Eli Sample'", timeout=8)), "Edit fills the form with the person")
        fill(cdp, "note", "Likes cake")
        tap(cdp, "document.querySelector('.ppl-form button[type=submit]')")
        c.ok(bool(h.wait_for(cdp, "/Likes cake/.test(document.querySelector('.ppl-list').textContent)", timeout=10)), "Edit saves a note on the person")
        h.settle(cdp, 800, 8000)
        cdp.call("Page.reload")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.ppl-row').length === 2", timeout=40)), "a reload keeps both people")
        h.open_tiles(cdp)
        c.ok(cdp.value("/Likes cake/.test(document.querySelector('.ppl-list').textContent)"), "a reload keeps the edited note", cdp.value("document.querySelector('.ppl-list').textContent"))
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        small = cdp.value("[...document.querySelectorAll('.ppl button, .ppl input, .ppl select')].filter((e) => e.getClientRects().length).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)")
        c.ok(small == [], "every control on the card is at least 44 x 44", str(small))
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"people-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        tap(cdp, "document.querySelector('[data-act=del]')")
        c.ok(cdp.value("/Tap again/.test(document.querySelector('[data-act=del]').textContent) && document.querySelectorAll('.ppl-row').length === 2"), "the first Remove tap asks again and removes nothing")
        tap(cdp, "document.querySelector('[data-act=del]')")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.ppl-row').length === 1", timeout=10)), "the second tap removes the person")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
