#!/usr/bin/env python3
"""Headless Chrome: Today tiles say something true in their title line (ZP-TILES-INFO), at 375 px and, with WIDTH=1440, 1440 px.

Run: python3 -I scripts/browser/test_today_tiles.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves four screenshots (empty and filled state); LIST=1 prints the tile lines.
Two states of the same 12 cards, example data only:
  empty:  most cards have nothing in them. They fold into one "Not set up yet" row; no tile shows a "nothing yet" line.
  filled: example tasks, habits, people, spending and stocks. Every tile shows a value, a count or a status; a tap on
          a name in the row puts the card back, open. Layout shift of Today stays at 0.1 or less.
"""
import base64
import os
import re
import shutil
import statistics
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import test_today as today
import today_data as data
import today_fixture as fx

FILL = """(async () => {
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js'), st = await import('/js/lib/store.js');
  const add = (lg, item) => log.append(lg, {op: 'add', id: log.newId(), item});
  let hb = log.emptyLog();
  hb = add(hb, {kind: 'habit', text: 'Walk 20 minutes', date: '0'});
  hb = add(hb, {kind: 'habit', text: 'Read a chapter', date: '0'});
  await pieces.handle('p-c-habits', 'habits', 'log').write(hb);
  const d = new Date(Date.now() + 5 * 86400000);
  await pieces.handle('p-c-people', 'people', 'doc').write({schema: 1, people: [{id: 'pe-1', name: 'Dana', month: d.getMonth() + 1, day: d.getDate(), year: 0, note: ''}]});
  let bd = log.emptyLog();
  bd = add(bd, {kind: 'exp', date: log.todayYmd(), minor: 4250, cur: 'USD', cat: 'food', note: 'Groceries', monthly: false});
  await pieces.handle('p-c-budget', 'budget', 'log').write(bd);
  await pieces.handle('p-c-stocks', 'stocks', 'doc').write({schema: 1, sma: 0, picks: ['ACME'], names: {}, days: {}, last: null});
  return true;
})()"""

MYCAL = """(async () => {
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js'), dl = await import('/js/lib/day-log.js'), st = await import('/js/lib/store.js');
  const lay = st.get('layout');
  lay.cards.push({cid: 'c-mycal', pieceId: null, type: 'mycal', collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', lay);
  await pieces.handle('p-c-mycal', 'mycal', 'log').write(dl.addNote(log.emptyLog(), log.addDays(log.todayYmd(), -1), 'Walked by the river'));
  return true;
})()"""

SUMS = """(() => [...document.querySelectorAll('.stack > .wcard')].map((e) => ({type: e.dataset.type, hidden: e.hidden || (getComputedStyle(e).display === 'none' && e.dataset.extra !== '1'), sum: (e.querySelector('.wcard-sum') || {}).textContent || '', empty: e.dataset.empty === '1'})))()"""
# Visible tiles that touch across or down, with the same form (MP-1c: no two neighbours look alike).
ALIKE = """(() => { const tiles = [...document.querySelectorAll('.stack > .wcard')].filter((e) => e.getClientRects().length).map((e) => ({t: e.dataset.type, f: e.dataset.face || 'line', b: e.getBoundingClientRect()}));
  const out = []; const over = (a1, a2, b1, b2) => Math.min(a2, b2) - Math.max(a1, b1) > 8;
  for (const a of tiles) for (const b of tiles) {
    if (a === b || a.f !== b.f) continue;
    const across = b.b.left >= a.b.right - 1 && b.b.left - a.b.right < 24 && over(a.b.top, a.b.bottom, b.b.top, b.b.bottom);
    const down = b.b.top >= a.b.bottom - 1 && b.b.top - a.b.bottom < 24 && over(a.b.left, a.b.right, b.b.left, b.b.right);
    if (across || down) out.push(`${a.t}+${b.t} ${a.f}`);
  }
  return {alike: out, faces: tiles.map((x) => `${x.t}:${x.f}`)}; })()"""
# Tile words that are clipped or shortened.
CUT = """(() => [...document.querySelectorAll('.stack > .wcard .wcard-sum, .stack > .wcard .wcard-sum *')].filter((e) => e.getClientRects().length && ((e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') || (e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY !== 'visible') || /\\u2026|\\.\\.\\./.test(e.textContent))).map((e) => e.textContent.slice(0, 50)))()"""
NOTHING = re.compile(r"^(No |Nothing|List empty|Loading)|\byet$", re.I)


def load(cdp, srv, tag, extra=""):
    cdp.call("Page.navigate", url=srv.url + f"?t={tag}#/")
    h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12")
    h.settle(cdp, 1500, 12000)
    h.wait_for(cdp, "[...document.querySelectorAll('.wcard-sum')].every((e) => e.textContent.trim())", timeout=20)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    tag = str(width)
    tmp = tempfile.mkdtemp(prefix="zp-tiles-")
    c = h.Checks("today-tiles-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=today.CLS_OBSERVER)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(data.CARDS12, wait=True)
        cdp.value(data.SEED, wait=True)

        # State 1: empty cards fold into one row.
        load(cdp, srv, "empty")
        rows = cdp.value(SUMS)
        shown = [r for r in rows if not r["hidden"]]
        c.ok(all(r["sum"].strip() for r in shown), "no visible tile shows only a label", str([r["type"] for r in shown if not r["sum"].strip()]))
        c.ok(not [r for r in shown if NOTHING.search(r["sum"])], "no visible tile says nothing yet", str([(r["type"], r["sum"]) for r in shown if NOTHING.search(r["sum"])]))
        row = cdp.value("(() => { const n = document.querySelector('.notset'); return n && !n.hidden ? {n: Number(n.querySelector('.notset-cnt').textContent), label: n.querySelector('.notset-n').textContent, names: [...n.querySelectorAll('li button')].length} : null; })()")
        c.ok(row and row["label"] == "Not set up yet" and row["n"] == row["names"] == len([r for r in rows if r["hidden"]]), "one 'Not set up yet' row holds the hidden cards", str(row))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"tiles-empty-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]))
        # A tap on a name puts the card back, open.
        cdp.value("document.querySelector('.notset').open = true; true")
        first = cdp.value("document.querySelector('.notset li button').dataset.cid")
        cdp.value("document.querySelector('.notset li button').click(); true")
        h.settle(cdp, 500, 6000)
        back = cdp.value(f"(() => {{ const e = document.querySelector('.wcard[data-cid=\"{first}\"]'); return !e.hidden && e.dataset.collapsed === '0'; }})()")
        c.ok(back, "a tap on a name in the row opens that card", first)

        # State 2: example data in the cards.
        cdp.value(FILL, wait=True)
        shifts = []
        for i in range(4):
            cdp.call("Page.navigate", url=srv.url + f"?run={i}#/")
            h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12")
            h.settle(cdp, 1500, 12000)
            h.wait_for(cdp, "[...document.querySelectorAll('.wcard-sum')].every((e) => e.textContent.trim())", timeout=20)
            shifts.append(round(cdp.value("window.__cls"), 3))
        cls = statistics.median(shifts)
        alike = cdp.value(ALIKE)
        c.ok(not alike["alike"], "no two neighbouring tiles share a form", str(alike))
        cdp.value("document.querySelector('.more-cards').click(); true")
        alike = cdp.value(ALIKE)
        c.ok(not alike["alike"], "all tiles shown: no two neighbours share a form", str(alike))
        cut = cdp.value(CUT)
        c.ok(not cut, "no tile text is cut or shortened", str(cut))
        cdp.value("document.querySelector('.more-cards').click(); true")
        rows = cdp.value(SUMS)
        by = {r["type"]: r for r in rows}
        if os.environ.get("LIST"):
            for r in rows:
                print(f"  {r['type']:9} hidden={r['hidden']} empty={r['empty']} {r['sum']!r}")
        shown = [r for r in rows if not r["hidden"]]
        c.ok(all(r["sum"].strip() for r in shown), "filled: no visible tile shows only a label", str([r["type"] for r in shown if not r["sum"].strip()]))
        c.ok(len([r for r in shown if NOTHING.search(r["sum"])]) <= 1, "filled: at most one 'nothing yet' line on the tiles", str([(r["type"], r["sum"]) for r in shown if NOTHING.search(r["sum"])]))
        want = {"todo": r"^\d+ of \d+ today", "habits": r"^0 of 2 today", "people": r"^Dana ", "budget": r"this month\s*$", "stocks": r"^1 pick", "tools": r"^Tip", "weather": r"\d+.*C|\d+.*F", "calendar": r"next 7 days|Quiet week"}
        for k, rx in want.items():
            c.ok(k in by and not by[k]["hidden"] and re.search(rx, by[k]["sum"]), f"filled: {k} tile line holds a real value", repr(by.get(k)))
        # The fold (ZP-DESIGN2): only the first tiles show; the rest wait behind one button that says how many.
        fold = cdp.value("(() => { const s = document.querySelector('.stack'); const b = document.querySelector('.more-cards'); const live = [...s.querySelectorAll('.wcard')].filter((e) => !e.hidden); const shown = live.filter((e) => getComputedStyle(e).display !== 'none'); return {live: live.length, shown: shown.length, btn: b && !b.hidden ? b.textContent : null, order: live.slice(0, 3).map((e) => e.dataset.type)}; })()")
        want_shown = 6 if width >= 900 else 5
        c.ok(fold["shown"] == min(want_shown, fold["live"]) and fold["btn"] == f"Show {fold['live'] - fold['shown']} more cards", "the tile grid folds after the first tiles, the button counts the rest", str(fold))
        c.ok(fold["order"][0] == "weather", "Weather leads the tiles", str(fold["order"]))
        cdp.value("document.querySelector('.more-cards').click(); true")
        c.ok(cdp.value("[...document.querySelectorAll('.stack .wcard')].filter((e) => !e.hidden).every((e) => getComputedStyle(e).display !== 'none') && document.querySelector('.more-cards').textContent === 'Show fewer cards'"), "the button shows every tile and then offers fewer")
        cdp.value("document.querySelector('.more-cards').click(); true")
        notes = cdp.value("(() => { const n = document.querySelector('.notset'); return n && !n.hidden ? n.querySelectorAll('li button').length : 0; })()")
        c.ok(notes <= len([r for r in rows if r["hidden"]]), "the row lists only the hidden cards", str(notes))
        c.ok(cls <= 0.1, "layout shift of four loads on Today, median at most 0.1", f"{cls} of {shifts}")
        # A card that needs no setup, or whose log holds older entries, is never "Not set up yet".
        cdp.value(MYCAL, wait=True)
        load(cdp, srv, "mycal")
        by = {r["type"]: r for r in cdp.value(SUMS)}
        c.ok("mycal" in by and not by["mycal"]["hidden"], "My days with an entry from yesterday only stays a tile", repr(by.get("mycal")))
        c.ok("calm" in by and not by["calm"]["hidden"], "Calm needs no setup and stays a tile", repr(by.get("calm")))
        # The row keeps keyboard focus while tiles report changes (a running timer does it every second).
        cdp.value("document.querySelector('.notset').open = true; document.querySelector('.notset li button').focus(); window.__cid = document.querySelector('.notset li button').dataset.cid; "
                  "let n = 0; const iv = setInterval(() => { document.querySelector('.stack').dispatchEvent(new CustomEvent('zp-tile', {bubbles: true})); if (++n > 20) clearInterval(iv); }, 100); true")
        h.settle(cdp, 2500, 8000)
        kept = cdp.value("(() => { const a = document.activeElement; return !!(a && a.closest('.notset') && a.dataset.cid === window.__cid); })()")
        c.ok(kept, "focus on a name in the open row survives tile updates")
        cdp.value("document.querySelector('.notset li button').click(); true")
        h.settle(cdp, 500, 6000)
        c.ok(cdp.value("!!(document.activeElement && document.activeElement.closest('.wcard-head'))"), "after a tap on a name, focus lands on the opened card")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"tiles-filled-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
