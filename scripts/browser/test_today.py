#!/usr/bin/env python3
"""Headless Chrome: Today in look D (ZP-UI3) at 375 x 812 with insets 47 and 34 (and 1440 px with WIDTH=1440).

Run: python3 -I scripts/browser/test_today.py   (needs Chrome; CHROME=path to override)
Env: LIST=1 prints the measured numbers; DARK=1 dark mode; SHOTS=dir saves a screenshot.
Fixture: a stand-in for /api/weather and /api/calendar (today_fixture.py), two to-dos typed through the real form.
Font sizes count all HTML text (SVG text is in drawing units, scaled by its picture), the calendar week grid included (ZP-UI4 moved it to 13 px).
Checks: weather, the next event (summary and tile) and the first to-do above the fold; the order weather, To-do,
Next up, Calendar, News, Tools; 0 labels over 2 lines and 0 short labels wrapped; scroll width equals the viewport;
at most 6 font sizes of visible text; no search field; a moved card keeps the person's own order.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_fixture as fx

MEASURE = """(() => {
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const page = document.querySelector('.page:not([hidden])');
  const lineCount = (e) => { const cs = getComputedStyle(e); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return Math.round(e.getBoundingClientRect().height / lh); };
  const LABELS = '.wcard-title, .wcard-sum, .tile-name, .tile-label, .tile-num, .td-t, .td-due, .tab-label, .brand, .wx-more';
  const labels = [...document.querySelectorAll(LABELS)].filter(vis);
  const text = [...page.querySelectorAll('*')].filter((e) => !e.closest('svg') && vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const types = [...page.querySelectorAll('.stack > .wcard, .stack > .tile')].map((e) => e.dataset.type || 'tile');
  const bar = document.querySelector('.tabbar');
  const row = page.querySelector('[data-cid=c-todo] .td-row');
  return {
    H: innerHeight, W: innerWidth, sw: document.documentElement.scrollWidth,
    barTop: bar && getComputedStyle(bar).display !== 'none' ? r(bar)[0] : innerHeight,
    weather: r(page.querySelector('[data-type=weather]')), todoRow: row ? r(row) : null,
    sum: page.querySelector('.today-sum').getBoundingClientRect().bottom, sumText: page.querySelector('.today-sum').textContent,
    tile: (() => { const t = page.querySelector('.tile'); return t && !t.hidden ? [r(t), t.querySelector('.tile-label').textContent, t.getAttribute('title')] : null; })(),
    types,
    over2: labels.filter((e) => lineCount(e) > 2).map((e) => e.className + ':' + e.textContent.slice(0, 30)),
    wrapped: labels.filter((e) => e.textContent.trim().length <= 16 && lineCount(e) > 1).map((e) => e.className + ':' + e.textContent.slice(0, 30)),
    sizes: [...new Set(text.map((e) => getComputedStyle(e).fontSize))].sort((a, b) => parseFloat(a) - parseFloat(b)),
    bigSmall: text.filter((e) => ['10px', '30px'].includes(getComputedStyle(e).fontSize)).map((e) => e.tagName + '.' + (e.getAttribute('class') || '') + ' in ' + ((e.closest('[data-cid]') || {}).dataset || {}).cid).slice(0, 4),
    search: document.querySelectorAll('.top [type=search], .tabbar [type=search]').length,
    radius: getComputedStyle(page.querySelector('.wcard')).borderRadius, shadow: getComputedStyle(page.querySelector('.wcard')).boxShadow,
    chip: [...page.querySelectorAll('.wcard-icon')].map((e) => Math.round(e.getBoundingClientRect().width)),
    titleSize: getComputedStyle(page.querySelector('.wcard-title')).fontSize,
  };
})()"""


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
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(fx.SETUP, wait=True) is True, "fixture set")
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?again=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6")
        h.wait_for(cdp, "document.querySelector('.wx-top') !== null", timeout=20)
        for word in ("Call the dentist", "Pay the invoice"):
            cdp.value(f"""(() => {{ const f = document.querySelector('[data-cid=c-todo] form'); const i = f.querySelector('input[type=text]');
              i.value = {word!r}; i.dispatchEvent(new Event('input', {{bubbles: true}})); f.requestSubmit(); return true; }})()""")
            h.settle(cdp, 500, 8000)
        cdp.value("document.activeElement.blur(); window.scrollTo(0, 0); true")
        h.wait_for(cdp, "!!document.querySelector('.tile:not([hidden])')", timeout=15)
        h.settle(cdp, 600, 8000)
        m = cdp.value(MEASURE)
        if os.environ.get("LIST"):
            print(f"  {tag}: {m}")
        got = h.wait_for(cdp, "/(°|\\d).+\\./.test((document.querySelector('.page:not([hidden]) .today-sum') || {textContent: ''}).textContent)", timeout=15)
        dropped = cdp.value("document.querySelector('.page:not([hidden]) .today-sum').dataset.wx === 'dropped'")
        c.ok(bool(got) or dropped, "the summary quotes the weather reading, or leaves it out when it would take a third line", str(cdp.value("document.querySelector('.page:not([hidden]) .today-sum').textContent")))
        c.ok(m["sw"] <= m["W"], "scroll width equals the viewport", f"{m['sw']} of {m['W']}")
        c.ok(m["types"][:6] == ["weather", "todo", "tile", "calendar", "news", "tools"], "order: weather, To-do, Next up, Calendar, News, Tools", str(m["types"]))
        limit = m["barTop"] if width < 1024 else m["H"]   # the tab bar on a phone; on a wide screen the bar is a side rail, so the window bottom
        diag = ""
        if width < 1024:
            c.ok(m["weather"][1] <= limit, "weather above the fold (375 x 812, insets 47 and 34)", f"bottom {m['weather'][1]} of {limit}")
            c.ok(m["sum"] <= limit and "Team call" in m["sumText"], "the next event is in the summary above the fold", f"{m['sum']} {m['sumText']}")
        if not (m["todoRow"] is not None and m["todoRow"][1] <= limit):   # evidence for a CI-only miss: what stands above the row
            diag = " " + str(cdp.value("""(() => { const p = document.querySelector('.page:not([hidden])'); const row = p.querySelector('[data-cid=c-todo] .td-row'); const d = p.querySelector('[data-cid=c-todo] input[type=date]');
              return {above: [...p.querySelectorAll('.stack > *, [data-cid=c-todo] .wcard-body > *')].map((e) => [e.tagName + '.' + e.className.toString().slice(0, 24), Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().height)]).slice(0, 14),
                dateShown: d ? getComputedStyle(d).display : null, focus: document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className : null, rowTop: row ? Math.round(row.getBoundingClientRect().top) : null}; })()"""))
        c.ok(m["todoRow"] is not None and m["todoRow"][1] <= limit, "the first to-do is above the fold", f"{m['todoRow']} of {limit}{diag}")
        # ZP-UI7 fix: the date line stays on one line on every font and for every long date.
        DATE = """(() => { const e = document.querySelector('.today-date'); const cs = getComputedStyle(e); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
          return {text: e.textContent, lines: Math.round(e.getBoundingClientRect().height / lh), fits: e.scrollWidth <= e.clientWidth, long: new Intl.DateTimeFormat(undefined, {weekday: 'long', day: 'numeric', month: 'long'}).format(new Date())}; })()"""
        dm = cdp.value(DATE)
        c.ok(dm["lines"] == 1 and dm["fits"], "the date heading is on one line and fits its box", str(dm))
        cdp.value("document.querySelector('.today-date').style.letterSpacing = '12px'; window.dispatchEvent(new Event('resize')); true")
        h.settle(cdp, 500, 8000)
        dw = cdp.value(DATE)
        c.ok(dw["lines"] == 1 and dw["fits"] and (len(dw["text"]) < len(dw["long"]) if width < 1024 else len(dw["text"]) <= len(dw["long"])), "wide letters (12 px spacing): still one line, and a shorter form of the date when the full one no longer fits", str(dw))
        mw = cdp.value(MEASURE)
        c.ok(mw["todoRow"] is not None and mw["todoRow"][1] <= limit, "wide letters: the first to-do is still above the fold", f"{mw['todoRow']} of {limit}")
        cdp.value("document.querySelector('.today-date').style.letterSpacing = ''; window.dispatchEvent(new Event('resize')); true")
        h.settle(cdp, 300, 8000)
        c.ok(m["tile"] is not None and "Team call" in m["tile"][1] and "Next up" in m["tile"][2], "Next up tile holds the event and its full text", str(m["tile"]))
        c.ok(not m["over2"], "0 labels over 2 lines", str(m["over2"]))
        c.ok(not m["wrapped"], "0 short labels wrapped", str(m["wrapped"]))
        c.ok(len(m["sizes"]) <= 6, "at most 6 font sizes of visible text", str(m["sizes"]))
        c.ok(m["search"] == 0, "no search field", str(m["search"]))
        c.ok(m["radius"] == "20px" and m["shadow"] == "none", "card: 20 px corner, hairline, no shadow", f"{m['radius']} {m['shadow']}")
        c.ok(all(w == 32 for w in m["chip"] if w) and m["titleSize"] == "15px", "card head: 32 px chip, 15 px title", f"{m['chip']} {m['titleSize']}")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"today-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        # ZP-CAL4: an own event with a reminder in the coming week adds "N coming up" to the summary and the tile shows it.
        cdp.value("""(async () => {
          const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          const d = log.addDays(log.todayYmd(), 2);
          const item = {date: d, allDay: false, time: '10:00', end: '11:00', type: 'event', title: 'Own coming up test', place: '', note: '', remind: 60};
          await pieces.handle('p-c-calendar', 'calendar', 'log').write(log.append(log.emptyLog(), {op: 'add', id: log.newId(), item}));
          location.hash = '#/news'; return true; })()""", wait=True)
        h.settle(cdp, 500, 8000)
        cdp.value("location.hash = '#/'; true")
        got = h.wait_for(cdp, "(document.querySelector('.page:not([hidden]) .today-sum') || {textContent: ''}).textContent.includes('coming up')", timeout=15)
        c.ok(bool(got), "the summary counts what is coming up (1 own event with a reminder)", str(cdp.value("document.querySelector('.page:not([hidden]) .today-sum').textContent")))
        c.ok("1 coming up" in cdp.value("document.querySelector('.page:not([hidden]) .tile .tile-fine').textContent"), "the Next up tile shows the count too")
        # A moved card keeps the person's own order: News goes before Weather, and Today now shows the stored order (glance, news, weather).
        cdp.value("""(async () => { (await import('/js/lib/layout.js')).moveBefore('c-news', 'c-weather'); return true; })()""", wait=True)
        cdp.value("location.hash = '#/news'; true")
        h.settle(cdp, 500, 8000)
        cdp.value("location.hash = '#/'; true")
        h.settle(cdp, 600, 8000)
        first = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .stack > .wcard')].map((e) => e.dataset.type).slice(0, 2).join()")
        c.ok(first == "glance,news", "after a move, Today keeps the person's own order", str(first))
        # Calendar, Lists and More still draw their cards through the same code.
        for route, want in (("/calendar", "c-calendar"), ("/lists", "c-todo"), ("/more", "c-tools")):
            cdp.value(f"location.hash = '#{route}'; true")
            h.settle(cdp, 600, 8000)
            c.ok(cdp.value(f"!!document.querySelector('.page:not([hidden]) [data-cid={want}]')"), f"{route} still shows {want}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
