#!/usr/bin/env python3
"""Headless Chrome: "Left to spend" and "a day" on the Budget card (MP-13 C).

Run: python3 -I scripts/browser/test_money_left.py   (needs Chrome; CHROME=path to override)
Env: WIDTH=1440, DARK=1, SHOTS=dir saves screens.
An entry made before saving is not subtracted, one added after is; the numbers survive a reload; "Clear Left"
removes the amount from the log and the safety copies; a write that fails says "Not saved on this phone yet".
The test clock is 16 December 2026. Synthetic data only.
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
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  st.set('layout', {schema: 1, mode: 'stack', cards: [{cid: 'c-budget', pieceId: 'p-c-budget', type: 'budget', collapsed: false, size: 'full', span: 1, config: {}}]});
  const p = await import('/js/lib/pieces.js');
  await p.handle('p-c-budget', 'budget', 'log').write({schema: 1, ops: [{op: 'add', id: 'ex-old', at: 1, item:
    {kind: 'exp', date: '2026-12-10', minor: 5000, cur: 'USD', cat: 'food', note: 'Bread', monthly: false}}]});
  return true;
})()"""
STORED = "(async () => JSON.stringify(((await (await import('/js/lib/pieces.js')).allRecords()).find((r) => r.pid === 'p-c-budget') || {}).data))()"
COPY = "(async () => JSON.stringify(await (await import('/js/lib/safety-copy.js')).read('yesterday')))()"
CARD = "document.querySelector('.page:not([hidden]) [data-cid=c-budget]')"
BOX = "[...%s.querySelectorAll('.bud-total.bud-pair strong')].map((e) => e.textContent)" % CARD
TEXT = "%s.querySelector('.bud').innerText" % CARD
BREAK = """(() => { window.__put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { throw new DOMException('test', 'QuotaExceededError'); }; return true; })()"""


def main():
    shots = os.environ.get("SHOTS")
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    tag = f"{width}{'-dark' if dark else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-left-")
    c = h.Checks("money-left-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)

    def until(expr):
        return bool(h.wait_for(cdp, expr, timeout=15))

    def shoot(name):
        if shots:
            cdp.value("%s.querySelector('.bud-month').scrollIntoView(); true" % CARD)
            Path(shots, f"{tag}-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def click(sel):
        cdp.value("(() => { %s.querySelector(%r).click(); return true; })()" % (CARD, sel))

    def submit(form, values):
        cdp.value("""(() => { const f = %s.querySelector('[data-form=%s]');
          for (const [k, v] of Object.entries(%r)) { f.elements[k].value = v; f.elements[k].dispatchEvent(new Event('input', {bubbles: true})); }
          f.requestSubmit(); return true; })()""" % (CARD, form, values))

    def open_card(n):
        cdp.call("Page.navigate", url=srv.url + f"?s={n}#/more")
        c.ok(until("document.body.dataset.route === '/more' && !!%s && !!%s.querySelector('.bud-total')" % (CARD, CARD)), "the Budget card is drawn")

    def set_left(amount):
        click("[data-act=left]")
        until("!!%s.querySelector('[data-form=left]')" % CARD)
        submit("left", {"amount": amount, "until": "2026-12-31"})

    try:
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0", timeout=60)
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture set")
        open_card(1)
        c.ok(cdp.value(BOX) == [] and "Set Left to spend" in cdp.value(TEXT), "nothing set: a button, no number")
        set_left("1000")
        c.ok(until("(%s).length === 2" % BOX), "two numbers after saving")
        c.ok(cdp.value(BOX) == ["$1,000.00", "$62.50"], "the earlier entry is not subtracted; 16 days", str(cdp.value(BOX)))
        click("[data-act=addtoggle]")
        submit("add", {"amount": "40", "note": "Soap"})
        c.ok(until("(%s)[0] === '$960.00'" % BOX) and cdp.value(BOX)[1] == "$60.00", "an entry added after is subtracted", str(cdp.value(BOX)))
        text = cdp.value(TEXT)
        for words in ("left to spend until", "a day for 16 days", "Entries up to", "$1,000.00 typed on",
                      "Information only, from what you entered. Bills not entered are not included.", "typed before setting Left to spend"):
            c.ok(words in text, f"the card says: {words}")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        shoot("left")
        click("[data-act=left]")
        c.ok(until("!!%s.querySelector('[data-form=left]')" % CARD) and cdp.value("%s.querySelector('[data-form=left] [name=amount]').value" % CARD) == "", "tapping the number opens an empty amount")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll with the form open")
        cdp.value("%s.querySelector('[data-form=left]').scrollIntoView({block: 'center'}); true" % CARD)
        if shots:
            Path(shots, f"{tag}-form.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        click("[data-act=leftcancel]")

        open_card(2)
        c.ok(until("(%s)[0] === '$960.00'" % BOX), "the numbers survive a reload", str(cdp.value(BOX)))
        c.ok('"bud-safe"' in cdp.value(STORED, wait=True), "the amount is in the log")
        click("[data-act=left]")
        until("!!%s.querySelector('[data-act=leftclear]')" % CARD)
        click("[data-act=leftclear]")
        c.ok(until("(%s).length === 0" % BOX), "Clear Left removes the numbers")
        stored, copy = cdp.value(STORED, wait=True), cdp.value(COPY, wait=True)
        c.ok("bud-safe" not in stored and "ex-old" in stored and "Soap" in stored, "the amount left the log, the entries stayed")
        c.ok(copy != "null" and "bud-safe" not in copy, "and the safety copy")

        cdp.value(BREAK)
        set_left("500")
        c.ok(until("(%s).includes('Not saved on this phone yet')" % TEXT), "a failed save says so", cdp.value(TEXT)[:300])
        c.ok(cdp.value("!!%s.querySelector('[data-form=left]')" % CARD), "and the form stays open")
        cdp.value("IDBObjectStore.prototype.put = window.__put; true")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
