#!/usr/bin/env python3
"""Headless Chrome: Stocks, Sports and Tools (DS-2C) with fresh, old and missing data.

Run: python3 -I scripts/browser/test_more_cards.py   (needs Chrome; WIDTH=1440; DARK=1; SHOTS=dir)
Stand-ins only: every /api call fails in the page, so each card shows what is stored on the phone. Names and figures
are invented. Checks: the graph names its range, date and source; old readings are called old; missing data says so;
teams have a colour mark, a short name and the full name for a screen reader, and no picture; each tool has at most
one orange button; no sideways scroll; controls of at least 44 px.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

STUB = """(() => {
  const real = window.fetch.bind(window);
  window.fetch = (u, o) => String(u).startsWith('/api/') ? Promise.resolve(new Response('{"error":"rate_limited"}', {status: 429})) : real(u, o);
})()"""

# age: how old the stored readings are, in hours; null stores picks and leagues with no readings at all.
SETUP = """(async (age) => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('stocks'), mk('sports'), mk('tools')]});
  const pieces = await import('/js/lib/pieces.js');
  const at = age === null ? 0 : Date.now() - age * 3600000;
  const days = [...Array(12)].map((_, i) => [new Date(Date.now() - (12 - i) * 86400000).toISOString().slice(0, 10), 170 + i]);
  await pieces.handle('p-c-stocks', 'stocks', 'doc').write({schema: 1, picks: ['SAMPLEA', 'SAMPLEB'], names: {SAMPLEA: 'Sample Instruments'}, days: age === null ? {} : {SAMPLEA: days},
    last: age === null ? null : {fetchedAt: at, items: [{symbol: 'SAMPLEA', price: 182.4, change: 1.32, pct: 0.73, open: 181, low: 179.9, high: 183.9, prev: 181}, {symbol: 'SAMPLEB', price: 61.05, change: -0.84, pct: -1.36, open: 61.9, low: 60.5, high: 62.4, prev: 61.9}]}});
  const ev = (home, away, a, b) => ({home, away, homeScore: a, awayScore: b, status: a === null ? 'Scheduled' : 'Final', start: a === null ? '2026-12-20T15:00Z' : null, day: '2026-12-13'});
  await pieces.handle('p-c-sports', 'sports', 'doc').write({schema: 1, leagues: ['4328'], last: age === null ? null : {fetchedAt: at, items: [{league: '4328', label: 'Round 16',
    results: [ev('Manchester Sample United', 'Riverside Athletic FC', 2, 1), ev('Harbour Town', 'Westfield Rovers', 0, 0)], fixtures: [ev('Riverside Athletic FC', 'Harbour Town', null, null)]}]}});
  return true;
})"""

SMALL = "[...document.querySelectorAll('.page:not([hidden]) :is(.stk, .spt, .tl) :is(button, select, input:not([type=checkbox]), summary, textarea)')].filter((e) => e.getClientRects().length).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)"


def main():
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-dark' if dark else ''}"
    c = h.Checks("more-cards-" + tag)
    tmp = tempfile.mkdtemp(prefix="zp-more-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)

    def shoot(name, selector):
        if not shots:
            return
        box = cdp.value("(() => { const b = document.querySelector(%r).getBoundingClientRect(); return [b.x + scrollX, b.y + scrollY, b.width, b.height]; })()" % selector)
        png = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True, clip={"x": box[0], "y": box[1], "width": box[2], "height": box[3], "scale": 1})
        Path(shots, f"{name}-{tag}.png").write_bytes(base64.b64decode(png["data"]))

    try:
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        for i, (state, age) in enumerate((("fresh", "0"), ("old", "72"), ("missing", "null"))):
            c.ok(cdp.value(f"({SETUP})({age})", wait=True) is True, f"{state}: stored data set")
            cdp.call("Page.navigate", url=f"{srv.url}?s={i}#/more")
            h.wait_for(cdp, "!!document.querySelector('.stk-row') && !!document.querySelector('.spt-box') && !!document.querySelector('.tl-tab')", timeout=30)
            h.settle(cdp, 600, 8000)
            note = cdp.value("[...document.querySelectorAll('.stk-page .stk-cap')].map((e) => e.textContent).join(' ')")
            infos = cdp.value("[...document.querySelectorAll('.stk-foot .stk-info, .spt-info')].map((e) => e.textContent).join(' | ')")
            if state == "missing":
                c.ok(cdp.value("!document.querySelector('.stk-page') && /No reading yet/.test(document.querySelector('.stk-list').textContent)"), "missing: stocks say there is no reading")
                c.ok(cdp.value("/No scores yet/.test(document.querySelector('.spt-box').textContent)"), "missing: sports say there are no scores")
            else:
                c.ok("Day range" in note and "Source: Finnhub" in note and " 2026" in note, f"{state}: the day graph names range, date and source", note)
                cdp.value("document.querySelector('[data-range=all]').click(); true")
                note = cdp.value("document.querySelector('.stk-page .stk-cap').textContent")
                c.ok(note.startswith("Closing readings ") and "from 170.00 to 181.00" in note and "Source: Finnhub" in note, f"{state}: the line names range, dates and source", note)
                old = state == "old"
                foot = cdp.value("document.querySelector('.stk-foot .stk-info').textContent")
                c.ok(foot.endswith(" PM."), f"{state}: the full stop stays after the time", foot)
                c.ok(("readings are old" in infos) == old and ("scores are old" in infos) == old, f"{state}: old data is called old, fresh is not", infos)
                names = cdp.value("[...document.querySelector('.spt-ev').querySelectorAll('.spt-t')].map((e) => [e.querySelector('[aria-hidden]')?.textContent, e.querySelector('.lst-sr')?.textContent])")
                c.ok(names == [["Man Sample United", "Manchester Sample United"], ["Riverside Athletic", "Riverside Athletic FC"]], f"{state}: short names shown, full names for a screen reader", str(names))
                c.ok(cdp.value("document.querySelectorAll('.spt-mark').length === 6 && getComputedStyle(document.querySelector('.spt-mark')).backgroundColor !== 'rgba(0, 0, 0, 0)'"), f"{state}: each team has a colour mark")
            c.ok(cdp.value("!document.querySelector('.spt img, .spt image')"), f"{state}: no logo or picture")
            c.ok(cdp.value("['.stk-list', '.spt-box', '.tl-panel'].every((s) => document.querySelector(s).classList.contains('lr-sheet'))"), f"{state}: each card uses the list sheet")
            c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), f"{state}: no sideways scroll")
            inset = cdp.value("(() => { const s = document.querySelector('.stk-list').getBoundingClientRect(); return [document.querySelector('.stk-list .lr-chip').getBoundingClientRect().left - s.left, s.right - document.querySelector('.stk-x').getBoundingClientRect().right]; })()")
            c.ok(min(inset) >= 8, f"{state}: the stock rows keep clear of the sheet edges", str(inset))
            small = cdp.value(SMALL)
            c.ok(small == [], f"{state}: controls at least 44 x 44", str(small))
            shoot(f"stocks-{state}", ".wcard[data-type=stocks]")
            shoot(f"sports-{state}", ".wcard[data-type=sports]")
        for tab in ("tip", "units", "timer", "dice", "pick"):
            cdp.value("document.querySelector('.tl-tab[data-tab=%s]').click(); true" % tab)
            h.settle(cdp, 200, 8000)
            n = cdp.value("document.querySelectorAll('.tl .btn').length")
            want = 0 if tab in ("tip", "units") else 1
            c.ok(n == want, f"tools {tab}: {want} main button", str(n))
            orange = cdp.value("(() => { const a = getComputedStyle(document.querySelector('.tl')).getPropertyValue('--accent-fill').trim(); const p = document.createElement('i'); p.style.color = a; document.body.append(p); const rgb = getComputedStyle(p).color; p.remove(); return [...document.querySelectorAll('.tl button')].filter((b) => getComputedStyle(b).backgroundColor === rgb).length; })()")
            c.ok(orange == want, f"tools {tab}: orange only on the main button", str(orange))
            shoot(f"tools-{tab}", ".wcard[data-type=tools]")
        cdp.value("document.querySelector('.tl-tab[data-tab=dice]').click(); document.querySelector('[data-die=\"6\"]').click(); document.querySelector('[data-act=roll]').click(); true")
        c.ok(cdp.value("/^[1-6]$/.test(document.querySelector('.tl-big').textContent)"), "choose D6, then Roll gives 1 to 6")
        for sel, after in (("[data-tab=tip]", None), ("[data-tab=dice]", None), ('[data-die="20"]', None), ("[data-act=roll]", None), ("[data-tab=pick]", None), ("[data-act=choose]", None),
                           ("[data-tab=timer]", None), ('[data-min="1"]', None), ("[data-act=start]", "[data-act=pause]"), ("[data-act=pause]", "[data-act=start]")):
            cdp.value("(() => { const b = document.querySelector('.tl %s'); b.focus(); b.click(); return true; })()" % sel)
            h.settle(cdp, 200, 8000)
            want = after or sel
            c.ok(cdp.value("document.activeElement === document.querySelector('.tl %s')" % want), f"tools: focus stays after {sel}")
        cdp.value("document.querySelector('.tl').insertAdjacentHTML('beforeend', '<p id=dots>At 9:15 PM. Or 9:15 p.m. today</p>'); true")
        h.settle(cdp, 200, 8000)
        dots = cdp.value("document.getElementById('dots').textContent")
        c.ok(dots == "At 9:15 PM. Or 9:15 PM today", "a full stop after PM stays, and p.m. is read whole", dots)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
