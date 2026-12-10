#!/usr/bin/env python3
"""Headless Chrome: the story reader of the tales section (slice NR-3) at 375 px and 1280 px, English and Hebrew.

Run: python3 -I scripts/browser/test_tales_reader.py   (needs Chrome; CHROME=path to override)
Checks: the library lists the test story and opens it; a tap on the forward half turns the page and a tap on the
other half turns it back; a swipe in each direction does the same (mirrored in Hebrew, which is right to left);
the made-up line times light every word once, in order, across the whole story, with the page following; in
Hebrew the lit words run right to left on screen; Play lights words by itself; no sideways scroll; 44 px
buttons; every request went to the page's own origin.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

PAGE = "(document.querySelector('.pos')||{}).textContent||''"
STAGE = """(() => { const r = document.querySelector('.page').getBoundingClientRect(); return {l: r.left, t: r.top, w: r.width, h: r.height}; })()"""

# Light every word through the made-up timeline; return the order they lit and the geometry of every page.
SEQUENCE = """(async () => {
  const m = await import('/tales/js/screens/reader.js');
  m.goTo(0);
  const seq = [];
  for (let t = 0; t < 14.2; t += 0.05) {
    const lit = m.setTime(t, true);
    if (!lit) continue;
    const on = document.querySelectorAll('.w.on');
    const key = lit.line + ':' + lit.word;
    if (on.length === 1 && on[0].parentElement.dataset.line === lit.line && on[0].dataset.i === String(lit.word) && seq[seq.length - 1] !== key) seq.push(key);
  }
  const dir = document.documentElement.dir;
  let rows = 0, wrong = 0;
  for (let p = 0; p < 3; p++) {
    m.goTo(p);
    for (const line of document.querySelectorAll('.line')) {
      const ws = Array.from(line.querySelectorAll('.w')).map(w => w.getBoundingClientRect());
      for (let i = 1; i < ws.length; i++) {
        if (Math.abs(ws[i].top - ws[i - 1].top) < 4) { rows++; if (dir === 'rtl' ? !(ws[i].left < ws[i - 1].left) : !(ws[i].left > ws[i - 1].left)) wrong++; }
      }
    }
  }
  m.goTo(0);
  return {seq, rows, wrong, dir};
})()"""


def click(cdp, x, y):
    cdp.call("Input.dispatchMouseEvent", type="mousePressed", x=x, y=y, button="left", clickCount=1)
    cdp.call("Input.dispatchMouseEvent", type="mouseReleased", x=x, y=y, button="left", clickCount=1)


def drag(cdp, x0, x1, y, y1=None):
    y1 = y if y1 is None else y1
    cdp.call("Input.dispatchMouseEvent", type="mousePressed", x=x0, y=y, button="left", clickCount=1)
    for k in range(1, 5):
        cdp.call("Input.dispatchMouseEvent", type="mouseMoved", x=x0 + (x1 - x0) * k / 4, y=y + (y1 - y) * k / 4, button="left")
    cdp.call("Input.dispatchMouseEvent", type="mouseReleased", x=x1, y=y1, button="left", clickCount=1)


def page_is(cdp, n):
    return bool(h.wait_for(cdp, f"({PAGE}).includes('{n} ') && ({PAGE}).match(/\\d+/)[0] === '{n}'", timeout=5))


def run(srv, width, lang):
    c = h.Checks(f"tales-reader-{width}-{lang}")
    chrome, profile, cdp = h.start_chrome(width, 812 if width < 500 else 900)
    try:
        cdp.call("Page.navigate", url=srv.url + "tales/")
        h.wait_for(cdp, "document.getElementById('name') && document.getElementById('name').textContent !== ''")
        if lang == "he":
            cdp.value("document.getElementById('lang').click(); true")
            h.wait_for(cdp, "document.documentElement.dir === 'rtl'")
        rtl = lang == "he"
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.story-card').length === 1")), "library lists the test story")
        c.ok(cdp.value("document.querySelector('.story-card').textContent.length > 4"), "the card has a title")
        cdp.value("document.querySelector('.story-card').click(); true")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.reader .line').length === 2")), "the story opens on page 1 with its two lines")
        c.ok(cdp.value("location.hash") == "#/read/test-1", "the address names the story")
        c.ok(cdp.value("document.documentElement.dir") == ("rtl" if rtl else "ltr"), "page direction")
        c.ok(cdp.value("document.querySelector('.reader .line').lang") == lang, "lines carry their language")
        c.ok(page_is(cdp, 1), "page 1 of 3", str(cdp.value(PAGE)))
        s = cdp.value(STAGE)
        y = s["t"] + s["h"] / 2
        fwd_x = s["l"] + s["w"] * (0.25 if rtl else 0.75)   # the forward half of the page
        back_x = s["l"] + s["w"] * (0.75 if rtl else 0.25)
        click(cdp, fwd_x, y)
        c.ok(page_is(cdp, 2), "a tap on the forward half turns to page 2", str(cdp.value(PAGE)))
        click(cdp, back_x, y)
        c.ok(page_is(cdp, 1), "a tap on the other half turns back", str(cdp.value(PAGE)))
        mid = s["l"] + s["w"] / 2
        fwd = 120 if rtl else -120   # a swipe forward moves the finger left in English and right in Hebrew
        drag(cdp, mid, mid + fwd, y)
        c.ok(page_is(cdp, 2), "a swipe forward turns to page 2", str(cdp.value(PAGE)))
        drag(cdp, mid, mid - fwd, y)
        c.ok(page_is(cdp, 1), "a swipe back turns to page 1", str(cdp.value(PAGE)))
        drag(cdp, mid, mid + 5, y - 60, y + 60)
        c.ok(page_is(cdp, 1), "a short sideways move or a vertical drag does not turn the page", str(cdp.value(PAGE)))
        c.ok(cdp.value("document.querySelector('.prev').disabled") is True, "Back is off on page 1")
        cdp.value("document.querySelector('.next').click(); document.querySelector('.next').click(); true")
        c.ok(page_is(cdp, 3) and cdp.value("document.querySelector('.next').disabled") is True, "buttons reach page 3 and Next is off")
        r = cdp.value(SEQUENCE, wait=True) or {}
        expect_n = {"en": 27, "he": 25}[lang]
        order = [(k.split(":")[0], int(k.split(":")[1])) for k in r.get("seq", [])]
        ok = bool(order) and all((order[i][0] == order[i - 1][0] and order[i][1] == order[i - 1][1] + 1) or order[i][1] == 0 for i in range(1, len(order)))
        c.ok(ok and len(order) == expect_n, f"every word lights once, in order ({len(order)} of {expect_n})", str(r.get("seq"))[:200])
        c.ok([o[0] for o in order if o[1] == 0] == ["l1", "l2", "l3", "l4", "l5"], "the five lines light in order, the page following")
        c.ok(r.get("dir") == ("rtl" if rtl else "ltr") and r.get("rows", 0) > 0 and r.get("wrong") == 0,
             "words run " + ("right to left" if rtl else "left to right") + " on screen", f"rows {r.get('rows')} wrong {r.get('wrong')}")
        cdp.value("document.querySelector('.play').click(); true")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.w.on').length === 1", timeout=8)), "Play lights a word by itself")
        cdp.value("document.querySelector('.play').click(); true")
        cdp.value("(async () => { const m = await import('/tales/js/screens/reader.js'); m.setTime(99); })()", wait=True)
        c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth"), "no sideways scroll", str(cdp.value("[document.documentElement.scrollWidth, window.innerWidth]")))
        sizes = cdp.value("""Array.from(document.querySelectorAll('.reader .chip')).map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })""")
        c.ok(bool(sizes) and all(w >= 44 and hh >= 44 for w, hh in sizes), "buttons are at least 44 px", str(sizes))
        c.ok(cdp.value("document.querySelector('.back').click(); true") and bool(h.wait_for(cdp, "document.querySelectorAll('.story-card').length === 1 && !document.getElementById('screen').hidden")), "Library goes back to the list")
        hosts = cdp.value("Array.from(new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).origin)))")
        c.ok(hosts == [srv.url.rstrip("/")], "every request went to the page's own origin", str(hosts))
    finally:
        h.stop_chrome(chrome, profile)
    return c.bad


def main():
    srv = h.Server(h.ROOT / "site")
    bad = 0
    try:
        for width in (375, 1280):
            for lang in ("en", "he"):
                bad += run(srv, width, lang)
    finally:
        srv.close()
    print("tales reader: " + ("all passed" if not bad else f"{bad} checks failed"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
