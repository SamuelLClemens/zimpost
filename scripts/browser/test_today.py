#!/usr/bin/env python3
"""Headless Chrome: Today as mock-up B (ZP-TODAY-B) at 375 x 812 with insets 47 and 34 (and 1440 px with WIDTH=1440).

Run: python3 -I scripts/browser/test_today.py   (needs Chrome; CHROME=path to override)
Env: LIST=1 prints the measured numbers; DARK=1 dark mode; SHOTS=dir saves screenshots; CARDS12=1 uses 12 cards (the mock-up count).
Fixture: a stand-in for /api/weather and /api/calendar (today_fixture.py) and made-up tasks and events (today_data.py).
Checks: Now above the fold with the right task; Next holds two rows; the folded rest is closed and counts its rows; one tile per live
card, two columns on a phone; a tap opens a tile at full width and writes nothing to the layout; Done, This evening and Add
write through the real pieces; no control under 44 px; no sideways scroll; layout shift of four loads (median under 0.1);
reduced motion stops the animations; a moved card keeps the person's own order; Calendar, Lists and More still draw cards.
Second case (ENG-2), 375 px only: the same page opened at 23:40, when the diary event of 25 minutes later falls on the
next day; both Next items stay above the tab bar (721 against a limit of 713 before the DS-1A fix).
"""
import base64
import json
import os
import shutil
import statistics
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_data as data
import today_fixture as fx

CLS_OBSERVER = """(() => { window.__cls = 0; window.__src = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__src.push([Math.round(e.startTime), +e.value.toFixed(3), (e.sources || []).map((x) => (x.node && (x.node.nodeName + '.' + (x.node.className || '')) || '?').toString().slice(0, 40) + ' ' + Math.round(x.previousRect.y) + '>' + Math.round(x.currentRect.y))]); } }).observe({type: 'layout-shift', buffered: true}); } catch (e) {} })()"""

MEASURE = """(() => {
  const page = document.querySelector('.page:not([hidden])');
  const vis = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden'; };
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(b.left), Math.round(b.right)]; };
  const bar = document.querySelector('.tabbar');
  const tiles = [...page.querySelectorAll('.stack > .wcard')];
  const controls = [...document.querySelectorAll('button, a[href], input, select, summary, textarea')].filter(vis);
  const small = controls.filter((e) => { const b = e.getBoundingClientRect(); return b.height < 43.5 || (b.width < 43.5 && e.tagName !== 'INPUT'); });
  const rows = (sel) => [...page.querySelectorAll(sel)].length;
  return {
    H: innerHeight, W: innerWidth, sw: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
    barTop: bar && getComputedStyle(bar).display !== 'none' ? r(bar)[0] : innerHeight,
    now: r(page.querySelector('.now')), nowText: r(page.querySelector('.now-title')), nowTitle: page.querySelector('.now-title').textContent, nowState: page.querySelector('.now').dataset.state,
    nextRows: rows('.nx .trow:not(.trow-empty)'), laterRows: rows('.later-list .trow'), laterOpen: page.querySelector('.later').open,
    laterCount: page.querySelector('.later-cnt').textContent,
    tiles: tiles.length, tileTops: tiles.slice(2, 4).map((e) => Math.round(e.getBoundingClientRect().top)), tileOpen: tiles.filter((e) => e.dataset.collapsed === '0').length,
    cardsHead: page.querySelector('.cards-h small').textContent,
    controls: controls.length, small: small.map((e) => e.tagName + '.' + (e.className.baseVal === undefined ? e.className : '') + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 8),
    foot: r(document.querySelector('.foot')), cls: window.__cls,
    h2: [...page.querySelectorAll('h2, h3')].map((e) => e.tagName).join(''),
  };
})()"""


def late_evening(c, srv, dark):
    """Today at 23:40 on a phone: the event 25 minutes on is tomorrow's, so the task is Now and both Next items show."""
    chrome, profile, cdp = h.start_chrome(375, 812, clock="23:40")
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)
        cdp.value(fx.LINE, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?late=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6")
        h.wait_for(cdp, "document.querySelector('.later-cnt') && document.querySelector('.later-cnt').textContent.length > 0", timeout=20)
        clock = cdp.value("(() => { const d = new Date(), s = new Date(Date.now() + 25 * 60000); return [d.getHours(), d.getMinutes(), s.getDate() !== d.getDate()]; })()")
        c.ok(clock[0] == 23 and 40 <= clock[1] <= 59 and clock[2] is True, "23:40: the page clock says late evening and 25 minutes on is the next day", str(clock))
        h.wait_for(cdp, "document.querySelector('.now-title').textContent === 'Call the dentist'", timeout=20)
        cdp.value("document.activeElement.blur(); window.scrollTo(0, 0); true")
        h.settle(cdp, 600, 8000)
        m = cdp.value(MEASURE)
        nx_end = cdp.value("Math.round(document.querySelector('.tl .nx').getBoundingClientRect().bottom + scrollY)")
        c.ok(m["nowTitle"] == "Call the dentist", "23:40: the task due today is Now", m["nowTitle"])
        c.ok(m["nextRows"] == 2, "23:40: Next holds two rows", str(m["nextRows"]))
        c.ok(m["barTop"] < m["H"] and nx_end <= m["barTop"], "23:40: both Next items are above the tab bar", f"{nx_end} of {m['barTop']}")
        if os.environ.get("LIST"):
            print("   23:40 next ends", nx_end, "of", m["barTop"], clock)
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"today-2340{'-dark' if dark else ''}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    finally:
        h.stop_chrome(chrome, profile)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    tag = f"{width}{'-dark' if dark else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-today-")
    c = h.Checks("today-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024 and not os.environ.get("NOINSETS"):   # NOINSETS=1: page heights comparable with the mock-up, which has none
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=CLS_OBSERVER)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(fx.SETUP, wait=True) is True, "fixture set")
        if os.environ.get("CARDS12"):
            cdp.value(data.CARDS12, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True) if not os.environ.get("CARDS12") else cdp.value(data.CARDS12, wait=True)
        cdp.value(data.SEED, wait=True)
        cdp.value(fx.LINE, wait=True)  # Now and Next on the first screen is a promise of the Line
        n_cards = cdp.value("(async () => (await import('/js/lib/layout.js')).cards().filter((c) => !c.hidden && !c.removed).length)()", wait=True)
        # Layout shift: four cold loads, the median counts (one reading is noise).
        shifts = []
        for i in range(4):
            cdp.call("Page.navigate", url=srv.url + f"?run={i}#/")
            h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6")
            h.wait_for(cdp, "document.querySelector('.later-cnt') && document.querySelector('.later-cnt').textContent.length > 0", timeout=20)
            h.settle(cdp, 1500, 12000)
            shifts.append(round(cdp.value("window.__cls"), 3))
            if os.environ.get("LIST"):
                print("   shift sources", cdp.value("JSON.stringify(window.__src)"))
        cls = statistics.median(shifts)
        # The diary stand-in starts an event 25 minutes from now; across midnight it becomes an all-day event, which ranks behind a task due today.
        soon = cdp.value("new Date(Date.now() + 25 * 60000).getDate() === new Date().getDate()")
        want = "Team call with the Geneva office" if soon else "Call the dentist"
        h.wait_for(cdp, f"document.querySelector('.now-title').textContent === {want!r}", timeout=20)   # the diary answers after the tasks
        cdp.value("document.activeElement.blur(); window.scrollTo(0, 0); true")
        h.settle(cdp, 600, 8000)
        m = cdp.value(MEASURE)
        open_h = cdp.value("(() => { const l = document.querySelector('.later'); l.open = true; const v = document.documentElement.scrollHeight; l.open = false; return v; })()")
        print(f"info today-{tag}: page height {m['height']} px closed, {open_h} px with Later open, {m['controls']} controls ({len(m['small'])} under 44 px), {n_cards} cards")
        if os.environ.get("LIST"):
            print(f"  {tag}: {m} shifts {shifts}")
        c.ok(cls < 0.1, "layout shift of four loads, median under 0.1", f"{cls} of {shifts}")
        c.ok(m["sw"] <= m["W"], "scroll width equals the viewport", f"{m['sw']} of {m['W']}")
        limit = m["barTop"] if width < 1024 else m["H"]
        c.ok(width >= 900 or m["now"][1] <= limit, "MP-3: the whole Now card, with the weather picture showing, is on the first screen", f"{m['now'][1]} of {limit}")
        nx_end = cdp.value("Math.round(document.querySelector('.tl .nx').getBoundingClientRect().bottom + scrollY)")
        c.ok(width >= 900 or nx_end <= limit, "MP-3: both Next items are above the tab bar, with the weather reading", f"{nx_end} of {limit}")
        if os.environ.get("LIST"):
            print("   next ends", nx_end, "of", limit)
        # ZP-RD2-2: the Dayline sits above, so the card may end below the fold; its title (what is next) must not.
        c.ok(m["nowTitle"] == want and m["nowText"][1] <= limit, "Now holds the first item by the rule and its title sits above the fold", f"{m['nowTitle']} {m['nowText']} of {limit}")
        c.ok(m["nextRows"] == 2, "Next holds two rows", str(m["nextRows"]))
        c.ok(not m["laterOpen"] and m["laterRows"] >= 1 and m["laterCount"] == f"{m['laterRows']} more", "Later is closed and shows its count", f"{m['laterCount']} of {m['laterRows']}")
        c.ok(m["tiles"] == n_cards and m["cardsHead"] == str(n_cards), "one tile per live card and the count in the heading", f"{m['tiles']} {m['cardsHead']} of {n_cards}")
        c.ok(m["tileOpen"] == 0, "every tile starts closed")
        if width < 1024:
            c.ok(m["tileTops"][0] == m["tileTops"][1], "two tiles side by side on a phone (Weather and News lead at full width, so the third and fourth)", str(m["tileTops"]))
        c.ok(not m["small"], f"0 controls under 44 px (of {m['controls']})", str(m["small"]))
        c.ok(m["h2"].startswith("H2H3H2H2H3"), "headings: Now with its title, Next, Your cards, then card titles as h3", m["h2"])
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"today-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True)["data"]))
        # The date heading stays on one line, also with wide letters.
        DATE = """(() => { const e = document.querySelector('.today-date'); const cs = getComputedStyle(e); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
          return {text: e.textContent, lines: Math.round(e.getBoundingClientRect().height / lh), fits: e.scrollWidth <= e.clientWidth, need: e.scrollWidth, room: e.clientWidth}; })()"""
        dm = cdp.value(DATE)
        c.ok(dm["lines"] == 1 and dm["fits"], "the date heading is on one line and fits its box", str(dm))
        cdp.value("document.querySelector('.today-date').style.letterSpacing = '12px'; window.dispatchEvent(new Event('resize')); true")
        h.settle(cdp, 500, 8000)
        dw = cdp.value(DATE)
        c.ok(dw["lines"] == 1 and dw["fits"], "wide letters: still one line", str(dw))
        cdp.value("document.querySelector('.today-date').style.letterSpacing = ''; window.dispatchEvent(new Event('resize')); true")
        # Reduced motion: nothing animates.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}, {"name": "prefers-reduced-motion", "value": "reduce"}])
        anim = cdp.value("[...document.querySelectorAll('.wcard, .tick::before, .later-chev')].map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none')")
        c.ok(not anim, "reduced motion: no animation on tiles", str(anim))
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        # A tap on a tile opens the card at full width and writes nothing to the layout.
        before = cdp.value("JSON.stringify((async () => 0)()) && (async () => JSON.stringify((await import('/js/lib/layout.js')).cards().map((c) => [c.cid, !!c.collapsed])))()", wait=True)
        cdp.value("document.querySelector('.stack > .wcard[data-type=todo] .wcard-fold').click(); true")
        h.settle(cdp, 400, 8000)
        o = cdp.value("""(() => { const e = document.querySelector('.stack > .wcard[data-type=todo]'); return [e.dataset.collapsed, Math.round(e.getBoundingClientRect().width), document.querySelector('.stack').getBoundingClientRect().width | 0, !!e.querySelector('form')]; })()""")
        c.ok(o[0] == "0" and o[1] >= o[2] - 2 and o[3], "a tap opens the card at full width", str(o))
        after = cdp.value("(async () => JSON.stringify((await import('/js/lib/layout.js')).cards().map((c) => [c.cid, !!c.collapsed])))()", wait=True)
        c.ok(before == after, "opening a tile writes nothing to the layout", f"{before} {after}")
        cdp.value("document.querySelector('.stack > .wcard[data-type=todo] .wcard-fold').click(); true")
        h.settle(cdp, 300, 8000)
        # The diary stand-in's event starts soon and would hold Now; take the diary link away so the task is Now.
        c.ok(m["nowState"] != "event" or cdp.value("!!document.querySelector('.now a[href=\"#/calendar\"]') && !document.querySelector('.now [data-act=done]')"), "an event in Now has an Open calendar link and no Done button")
        cdp.value("""(async () => { const cl = await import('/js/lib/cal-list.js'); cl.list().forEach((x) => cl.remove(x.id)); return true; })()""", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?second=1#/")
        h.wait_for(cdp, "document.querySelector('.now-title') && document.querySelector('.now-title').textContent === 'Call the dentist'", timeout=20)
        h.settle(cdp, 600, 8000)
        # Add a task: typing marks the page unsaved, Enter writes it, the field empties.
        cdp.value("""(() => { const f = document.querySelector('.qa'); const i = f.querySelector('.qa-text'); i.focus(); i.value = 'Send the card'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        c.ok(cdp.value("document.querySelector('[data-dirty=\"1\"]') !== null"), "typed text marks the page unsaved")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        saved = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
          return log.fold(await p.handle('p-c-todo', 'todo', 'log').read()).some((t) => t.text === 'Send the card'); })()""", wait=True)
        c.ok(saved and cdp.value("document.querySelector('.qa-text').value") == "" and cdp.value("document.querySelector('[data-dirty=\"1\"]') === null"), "Add writes the task to the To-do piece and empties the field")
        # Done on Now: the task is done in the piece and Now moves on to the next item.
        cdp.value("document.querySelector('.now [data-act=done]').click(); true")
        h.settle(cdp, 600, 8000)
        done = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
          return log.fold(await p.handle('p-c-todo', 'todo', 'log').read()).filter((t) => t.text === 'Call the dentist' && t.done).length; })()""", wait=True)
        nt = cdp.value("document.querySelector('.now-title').textContent")
        c.ok(done == 1 and nt != "Call the dentist", "Done ticks the task in the piece and Now shows the next one", f"{done} {nt}")
        # Later, then Tomorrow, moves a task's day. Now may be an event, so the first task that can be answered is used.
        cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js'), h = p.handle('p-c-todo', 'todo', 'log');
          await h.write(log.append(await h.read(), {op: 'add', id: 'due-now', item: {text: 'Water the plants', due: log.todayYmd(), time: '', done: false}})); return true; })()""", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?third=1#/")
        h.wait_for(cdp, "!!document.querySelector('.today-top [data-act=later], .today-top .day-ask')", timeout=20)
        h.settle(cdp, 600, 8000)
        tid = cdp.value("""(() => { let b = document.querySelector('.today-top [data-act=later]');
          if (!b) { const ask = document.querySelector('.day-ask'); if (ask) ask.click(); b = document.querySelector('.today-top [data-act=later]'); }
          if (!b) { const fold = document.querySelector('.today-top .later'); if (fold) fold.open = true; b = fold && fold.querySelector('[data-act=later]'); }
          if (!b) return ''; b.click(); return b.dataset.id; })()""")
        h.settle(cdp, 400, 8000)
        c.ok(bool(tid) and cdp.value("!!document.querySelector('.day-choose [data-act=tomorrow]')"), "Later opens its choices")
        cdp.value("document.querySelector('.day-choose [data-act=tomorrow]').click(); true")
        h.settle(cdp, 500, 8000)
        moved = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
          const t = log.fold(await p.handle('p-c-todo', 'todo', 'log').read()).find((x) => x.id === %s); return !!t && t.due === log.addDays(log.todayYmd(), 1); })()""" % json.dumps(tid), wait=True)
        c.ok(moved is True, "Later, Tomorrow moves the task to tomorrow", str(tid))
        # A moved card keeps the person's own order.
        cdp.value("""(async () => { const l = await import('/js/lib/layout.js'); const c = l.cards(); l.moveBefore(c[c.length - 1].cid, c[0].cid); return true; })()""", wait=True)
        cdp.value("location.hash = '#/news'; true")
        h.settle(cdp, 500, 8000)
        cdp.value("location.hash = '#/'; true")
        h.settle(cdp, 600, 8000)
        first = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .stack > .wcard')][0].dataset.cid")
        last = cdp.value("(async () => { const c = (await import('/js/lib/layout.js')).cards(); return c[0].cid; })()", wait=True)
        c.ok(first == last, "after a move, Today keeps the person's own order", f"{first} {last}")
        # Calendar, Lists and More still draw their cards through the same code, folded or open as the layout says.
        for route, want in (("/calendar", "c-calendar"), ("/lists", "c-todo")):
            cdp.value(f"location.hash = '#{route}'; true")
            h.settle(cdp, 600, 8000)
            c.ok(cdp.value(f"!!document.querySelector('.page:not([hidden]) [data-cid={want}]')"), f"{route} still shows {want}")
    finally:
        h.stop_chrome(chrome, profile)
    try:
        if width == 375:
            late_evening(c, srv, dark)
    finally:
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
