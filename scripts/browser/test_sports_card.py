#!/usr/bin/env python3
"""Headless Chrome: the Sports card (E1) at 375 and 1280 px (WIDTH=1280), right to left with RTL=1.

Run: python3 -I scripts/browser/test_sports_card.py   (needs Chrome; about 20 s). Synthetic scores only, the
request to /api/sports is answered inside the page; SHOTS=dir saves screens.
Follow a league with real taps, see results and a next fixture, the "not live" line and the source line,
no sideways scroll, every control at least 44 px, no request leaves the origin, Remove works.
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
  const real = window.fetch;
  window.__sports = [];
  window.fetch = (u, o) => {
    if (/\\/api\\/sports/.test(String(u))) {
      window.__sports.push(String(u));
      const body = {provider: 'TheSportsDB', delayed: true, fetchedAt: Date.now(), items: [{league: '4328', name: 'English Premier League', sport: 'Soccer', label: 'Round 16',
        results: [{home: 'Arsenal', away: 'Liverpool', homeScore: 2, awayScore: 1, status: 'Final', start: null, day: '2026-12-13'},
                  {home: 'Harbour Town', away: 'Westfield Rovers', homeScore: 0, awayScore: 0, status: 'Final', start: null, day: '2026-12-13'}],
        fixtures: [{home: 'Riverside Athletic', away: 'Harbour Town', homeScore: null, awayScore: null, status: 'Scheduled', start: '2026-12-20T15:00Z', day: '2026-12-20'}]},
        {league: '4391', name: 'NFL', sport: 'American Football', label: 'Round 16', fixtures: [],
        results: [{home: 'Green Bay Packers', away: 'Chicago Bears', homeScore: 24, awayScore: 17, status: 'Final', start: null, day: '2026-12-13'}]}]};
      return Promise.resolve(new Response(JSON.stringify(body), {status: 200, headers: {'content-type': 'application/json'}}));
    }
    return real.call(window, u, o);
  };
  return true;
})()"""

SETUP = """(async () => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('sports')]});
  return true;
})()"""


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def main():
    width = int(os.environ.get("WIDTH", "375"))
    rtl = os.environ.get("RTL") == "1"
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-rtl' if rtl else ''}"
    c = h.Checks(f"sports-{tag}")
    tmp = tempfile.mkdtemp(prefix="zp-sports-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        h.wait_for(cdp, "!!document.querySelector('.spt')", timeout=40)
        h.open_tiles(cdp)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        if cdp.value("!!document.querySelector('.wcard[data-type=sports].collapsed, .wcard[data-type=sports][data-collapsed=true]')"):
            tap(cdp, "document.querySelector('.wcard[data-type=sports] .wcard-head button')")
            h.settle(cdp, 400, 8000)
        c.ok(cdp.value("!!document.querySelector('.spt-add select')"), "the card offers a league list")
        c.ok(cdp.value("document.querySelectorAll('.spt-box').length === 0"), "no league is followed at first")
        cdp.value("(() => { const s = document.querySelector('.spt-add select'); s.value = '4328'; s.dispatchEvent(new Event('change', {bubbles: true})); return true; })()")
        c.ok(tap(cdp, "document.querySelector('.spt-add button')"), "Follow is tapped")
        h.wait_for(cdp, "document.querySelectorAll('.spt-ev').length >= 3", timeout=20)
        c.ok(cdp.value("document.querySelectorAll('.spt-ev').length === 3"), "two results and one next fixture are drawn")
        c.ok(cdp.value("document.querySelectorAll('.spt-ev .spt-art').length === 2 && document.querySelectorAll('.spt-ev .spt-mark').length === 4"), "known teams get a drawing, the others keep the colour mark")
        c.ok(cdp.value("[...document.querySelectorAll('.spt-ev .spt-art')].every((e) => e.getBoundingClientRect().width === 24)"), "the drawings are 24 px wide (their stylesheet is in)")
        c.ok(cdp.value("document.querySelector('.spt-lg').textContent === 'English Premier League'"), "the league name is shown")
        c.ok(cdp.value("/not live/i.test(document.querySelector('.spt-info').textContent) && /TheSportsDB/.test(document.querySelector('.spt-info').textContent)"), "the card says scores are not live and names the source")
        c.ok(cdp.value("window.__sports.length >= 1"), "the scores came from /api/sports")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        small = cdp.value("[...document.querySelectorAll('.spt button, .spt select')].filter((e) => e.getClientRects().length).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)")
        c.ok(small == [], "every control on the card is at least 44 x 44", str(small))
        over = cdp.value("(() => { const r = [...document.querySelectorAll('.spt-ev > *')].map((e) => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) n++; } return n; })()")
        c.ok(over == 0, "no overlapping text in the rows", str(over))
        # The whole title line folds and opens the card (not only the chevron), and the folded card shows a score.
        c.ok(tap(cdp, "document.querySelector('.wcard[data-type=sports] .wcard-title')"), "the title text is tapped")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.wcard[data-type=sports]').dataset.collapsed === '1' && document.querySelector('.wcard[data-type=sports] .wcard-body').hidden", timeout=5)), "a tap on the title folds the card")
        c.ok(cdp.value("document.querySelector('.wcard-sum').textContent === 'Arsenal 2 - 1 Liverpool'"), "the folded card shows the newest score")
        c.ok(cdp.value("document.querySelectorAll('.wcard-sum svg.spt-art').length === 2"), "the folded card draws both teams")
        c.ok(tap(cdp, "document.querySelector('.wcard[data-type=sports] .wcard-sum')"), "the summary line is tapped")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.wcard[data-type=sports]').dataset.collapsed === '0' && !document.querySelector('.wcard[data-type=sports] .wcard-body').hidden", timeout=5)), "a tap on the summary opens the card")
        c.ok(tap(cdp, "document.querySelector('.wcard[data-type=sports] .wcard-fold')"), "the chevron is tapped")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.wcard[data-type=sports]').dataset.collapsed === '1'", timeout=5)), "the chevron still folds the card, once")
        c.ok(tap(cdp, "document.querySelector('.wcard[data-type=sports] .wcard-head')"), "the head beside the title is tapped")
        c.ok(bool(h.wait_for(cdp, "document.querySelector('.wcard[data-type=sports]').dataset.collapsed === '0'", timeout=5)), "a tap beside the title opens the card")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"sports-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # Folding a league: a per-device choice (foldN), never written into the sports piece.
        folded = "(() => { const b = document.querySelector('.spt-lg button'); const body = document.querySelector('.spt-head + div'); return [b.getAttribute('aria-expanded'), body.hidden, document.querySelector('.spt-ev').getClientRects().length > 0, document.querySelector('.spt-x').getClientRects().length > 0]; })()"
        c.ok(cdp.value(folded) == ["true", False, True, True], "a league starts open", str(cdp.value(folded)))
        c.ok(tap(cdp, "document.querySelector('.spt-lg button')"), "the league heading is tapped")
        c.ok(cdp.value(folded) == ["false", True, False, True], "the league folds and Remove stays", str(cdp.value(folded)))
        c.ok(cdp.value("document.activeElement === document.querySelector('.spt-lg button')"), "the focus stays on the heading")
        cdp.call("Page.navigate", url=srv.url + "?c=2#/")
        h.wait_for(cdp, "!!document.querySelector('.spt')", timeout=40)
        h.open_tiles(cdp)
        h.wait_for(cdp, "!!document.querySelector('.spt-ev')", timeout=20)
        h.settle(cdp, 600, 8000)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        c.ok(cdp.value(folded) == ["false", True, False, True], "the league is still folded after a reload", str(cdp.value(folded)))
        kept = cdp.value("(async () => [(await import('/js/lib/store.js')).get('foldN'), JSON.stringify(await (await import('/js/lib/pieces.js')).allRecords())])()", wait=True)
        c.ok(kept[0] == {"news": [], "sports": ["4328"]}, "the choice is in foldN", str(kept[0]))
        c.ok("4328" in kept[1] and "fold" not in kept[1], "the sports piece holds the league and no fold state")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll when folded")
        if shots:
            cdp.value("document.querySelector('.spt').scrollIntoView(); true")
            (Path(shots) / f"sports-folded-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        c.ok(tap(cdp, "document.querySelector('.spt [data-foldall=open]')"), "Open all is tapped")
        c.ok(cdp.value(folded) == ["true", False, True, True], "Open all opens it", str(cdp.value(folded)))
        c.ok(tap(cdp, "document.querySelector('.spt [data-foldall=fold]')"), "Fold all is tapped")
        c.ok(cdp.value(folded) == ["false", True, False, True], "Fold all folds it", str(cdp.value(folded)))
        c.ok(tap(cdp, "document.querySelector('.spt-x')"), "Remove is tapped")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.spt-box').length === 0", timeout=10)), "the league is gone")
        c.ok(cdp.value("document.querySelector('.spt [data-foldall]') === null"), "no league: no Fold all or Open all")
        # A second league with drawings, followed while the first league's drawings are already in.
        cdp.value("(() => { const s = document.querySelector('.spt-add select'); s.value = '4391'; s.dispatchEvent(new Event('change', {bubbles: true})); return true; })()")
        c.ok(tap(cdp, "document.querySelector('.spt-add button')"), "NFL is followed")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.spt-ev .spt-helmet').length === 2", timeout=20)), "both NFL teams get a helmet")
        c.ok(cdp.value("[...document.querySelectorAll('.spt-ev .spt-helmet')].every((e) => { const q = e.getBoundingClientRect(); return q.width === 33 && q.height === 28; })"), "the helmets are 33 x 28 px")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll with helmets")
        if shots:
            cdp.value("document.querySelector('.spt-ev').scrollIntoView({block: 'center'}); true")
            (Path(shots) / f"sports-nfl-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


main()
