#!/usr/bin/env python3
"""Headless Chrome: the header and the taps (HEAD-1). Logo home, icon links, the date tab, date to Calendar, weather
icon to the weather card, the View Transition and its plain cut, 320 px, right to left and doubled text.

Run: python3 -I scripts/browser/test_header.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves 375 x 812 pictures of Today, Calendar and News, light and dark.
Data: the made-up fixture of the Today tests (today_fixture.py, the news stand-in). No network, no personal data.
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
from test_ring import widen
import today_fixture as fx

ROUTES = ["/", "/news", "/calendar", "/lists", "/more", "/settings", "/search", "/bin", "/privacy"]
# A second weather card for another town, standing first: the icon must open the card of the shown town.
OTHER = """(async () => { const st = await import('/js/lib/store.js');
  st.set('places', [...st.get('places'), {id: 'pl-2', name: 'Testville', lat: 10, lon: 10}]);
  const l = st.get('layout'); l.cards.unshift({cid: 'c-weather-2', pieceId: null, type: 'weather', collapsed: true, size: 'compact', span: 1, config: {placeId: 'pl-2'}});
  st.set('layout', l); return true; })()"""
# Counts real View Transitions without changing them.
SPY = """(() => { window.__vt = 0; const real = document.startViewTransition;
  if (real) document.startViewTransition = function (fn) { window.__vt += 1; const v = real.call(document, fn);
    v.ready.then(() => { const a = document.getAnimations().filter((x) => String(x.effect && x.effect.pseudoElement).includes('(zp-date)'));
      window.__vtOk = a.some((x) => x.effect.pseudoElement === '::view-transition-group(zp-date)');
      if (window.__vtHold) a.concat(document.getAnimations()).forEach((x) => { x.pause(); x.currentTime = 140; }); }, () => { window.__vtOk = false; }); return v; }; })()"""
# Box of an element, and whether a finger on its centre and just inside its lower edge reaches it.
HIT = """((sel, at) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({block: 'center'});
  const b = e.getBoundingClientRect(); const x = b.left + b.width / 2;
  const ys = at ? [b.top + b.height * at] : [b.top + b.height / 2, b.bottom - 4];
  return {w: Math.round(b.width), h: Math.round(b.height), x, y: ys[0], label: e.getAttribute('aria-label'), href: e.getAttribute('href'), text: e.textContent.trim(),
    hit: ys.every((y) => e.contains(document.elementFromPoint(x, y)))}; })"""
NAMES = "[...document.querySelectorAll('header.top a')].map((e) => [e.getAttribute('aria-label'), e.textContent.trim(), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)])"
# No sideways scroll, and no two things of the header on top of each other.
FLOW = """(() => { const a = [...document.querySelectorAll('header.top a')].map((e) => e.getBoundingClientRect()); const W = document.documentElement.clientWidth;
  const over = a.some((p, i) => a.some((q, k) => k > i && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1));
  return {sw: document.documentElement.scrollWidth, W, over, inside: a.every((r) => r.left >= -6 && r.right <= W + 1),
    date: ((e) => e.getBoundingClientRect().width <= e.parentElement.clientWidth + 1)(document.querySelector('.tabbar .tab-label')),
    wide: [...document.querySelectorAll('.tab-label')].filter((e) => e.getBoundingClientRect().width > e.parentElement.clientWidth + 1).map((e) => e.textContent)}; })()"""
# The words of the two top corners of the ring do not touch or leave the screen; the date of the tab is one line.
HEAD = """(() => { const rects = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth).flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return e.matches('svg') ? [e.getBoundingClientRect()] : [...r.getClientRects()]; });
  const a = rects('.rg-c1 > *, .rg-word, .rg-line span'), b = rects('.rg-unit, .rg-wx svg'), W = document.documentElement.clientWidth;
  const hit = a.some((p) => b.some((q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1));
  const t = document.querySelector('.tabbar [data-i18n="shell.today"]'), h = t.getBoundingClientRect().height;
  return {clear: a.length > 0 && b.length > 0 && !hit && a.concat(b).every((r) => r.left >= -1 && r.right <= W + 1), line: h < parseFloat(getComputedStyle(t).fontSize) * 1.8, h}; })()"""
LEVEL = """(() => { const p = document.querySelector('.day-wx-say'), i = p.querySelector('.day-wx-go svg').getBoundingClientRect(); const r = document.createRange();
  r.selectNode([...p.childNodes].find((n) => n.nodeType === 3)); const l = r.getClientRects()[0]; return Math.round((i.top + i.bottom) / 2 - (l.top + l.bottom) / 2); })()"""
# The logo is a CSS background: its file has to load.
LOGO = """(async () => { const a = document.querySelector('.brand-home'); if (a.querySelector('img')) return false;
  const m = getComputedStyle(a, '::before').backgroundImage.match(/url\("(.+)"\)/); if (!m) return false;
  const i = new Image(); i.src = m[1]; await i.decode(); return i.naturalWidth > 0; })()"""
BIG = "(() => { for (const [k, v] of [['small', 13], ['ui', 15], ['body', 17], ['title', 22], ['display', 28], ['hero', 48]]) document.documentElement.style.setProperty('--fs-' + k, v * 2 + 'px'); window.dispatchEvent(new Event('resize')); return true; })()"


def tap(cdp, x, y):
    for kind in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)


def tap_on(cdp, c, sel, what, at=0):
    v = cdp.value(f"{HIT}({sel!r}, {at})")
    c.ok(bool(v) and v["w"] >= 44 and v["h"] >= 44 and v["hit"], f"{what}: at least 44 x 44 and reachable", str(v))
    if v:
        tap(cdp, v["x"], v["y"])
    return v or {}


def need(cdp, c, expr, what):
    h.wait_for(cdp, expr)
    c.ok(True, what)


def shoot(cdp, name):
    shots = os.environ.get("SHOTS")
    if shots:
        Path(shots).mkdir(parents=True, exist_ok=True)
        h.settle(cdp, 600, 8000)
        Path(shots, f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def go(cdp, url, ready):
    cdp.call("Page.navigate", url=url)
    h.wait_for(cdp, ready, timeout=25)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-header-")
    c = h.Checks("header-375")
    h.build_release(Path(tmp) / "site")
    if os.environ.get("FONT") == "wide":
        widen(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    day = f"{h.today():%b} {h.today().day}"
    home = "location.hash === '#/' && document.body.dataset.route === '/'"
    on_calendar = "location.hash === '#/calendar' && document.body.dataset.route === '/calendar' && !document.documentElement.dataset.grow"
    ring = "!!document.querySelector('.rg-c1 b') && !!document.querySelector('.rg-wx svg')"
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        light = [{"name": "prefers-color-scheme", "value": "light"}]
        cdp.call("Emulation.setEmulatedMedia", features=light)
        for source in (news.STUB, fx.STUB, SPY):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)
        go(cdp, srv.url, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(OTHER, wait=True)
        go(cdp, srv.url + "?a=1#/", ring)

        names = cdp.value(NAMES)
        c.ok([n[0] for n in names] == ["Zimpost, home", "Search", "Settings"] and all(not n[1] for n in names), "the header has the logo, Search and Settings as named pictures, no words", str(names))
        c.ok(all(n[2] >= 44 and n[3] >= 44 for n in names), "each is at least 44 x 44", str(names))
        c.ok(cdp.value(LOGO, wait=True) is True, "the logo picture is drawn, and it is not a page picture (text-only News has none)")
        tab = cdp.value("(() => { const a = document.querySelector('.tabbar .tab[data-nav=\"/\"]'); return [a.textContent.trim(), a.getAttribute('aria-label')]; })()")
        c.ok(tab == [day, f"Today, {day}"], "the Today tab shows the date and keeps the word in its name", str(tab))
        cdp.value("document.querySelector('.tabbar .tab-label').textContent = 'old'; document.dispatchEvent(new Event('visibilitychange')); true")
        c.ok(cdp.value("document.querySelector('.tabbar .tab-label').textContent") == day, "the date is written anew on return to the app")

        for route in ROUTES[1:]:
            cdp.value(f"location.hash = '#{route}'; true")
            h.wait_for(cdp, f"document.body.dataset.route === '{route}'")
            v = tap_on(cdp, c, ".brand-home", f"the logo on {route}")
            need(cdp, c, home, f"a tap on it on {route} goes home")
        cdp.value("location.hash = '#/c/c-weather'; true")
        h.wait_for(cdp, "document.body.dataset.route === '/c/c-weather'")
        tap_on(cdp, c, ".brand-home", "the logo on a card page")
        need(cdp, c, home, "a card page goes home too")
        for sel, route in (('.top-link[href="#/search"]', "/search"), ('.top-link[href="#/settings"]', "/settings")):
            tap_on(cdp, c, sel, f"the icon of {route}")
            need(cdp, c, f"document.body.dataset.route === '{route}'", f"its tap opens {route}")

        # The date of the ring grows into the Calendar.
        go(cdp, srv.url + "?b=1#/", ring)
        h.settle(cdp, 600, 8000)
        shoot(cdp, "today-light")
        before = cdp.value("window.__vt")
        v = tap_on(cdp, c, ".rg-c1", "the date at the top left of the ring")
        c.ok(v.get("label", "").endswith(", open calendar") and str(h.today().day) in v.get("label", ""), "it says the date and that it opens the calendar", str(v.get("label")))
        need(cdp, c, on_calendar, "a tap on the date opens Calendar")
        c.ok(cdp.value("window.__vt") == before + 1, "one View Transition ran", str(cdp.value("window.__vt")))
        c.ok(cdp.value("window.__vtOk") is True, "the date grows: both ends are named once and their group moves", str(cdp.value("window.__vtOk")))
        shoot(cdp, "calendar-light")
        before = cdp.value("window.__vt")
        cdp.value("location.hash = '#/news'; true")
        h.wait_for(cdp, "document.body.dataset.route === '/news'")
        c.ok(cdp.value("window.__vt") == before, "no transition for any other move")
        h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")
        shoot(cdp, "news-light")

        if os.environ.get("SHOTS"):
            go(cdp, srv.url + "?v=1#/", ring)
            h.settle(cdp, 600, 8000)
            cdp.value("window.__vtHold = true; delete window.__vtOk; document.querySelector('.rg-c1').click(); true")
            h.wait_for(cdp, "window.__vtOk !== undefined")
            Path(os.environ["SHOTS"], "transition-middle.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
            cdp.value("window.__vtHold = false; document.getAnimations().forEach((x) => x.finish()); true")

        # The weather icon opens the card of the shown town, not the first weather card.
        go(cdp, srv.url + "?w=1#/", ring)
        h.settle(cdp, 600, 8000)
        v = tap_on(cdp, c, ".rg-wx", "the weather icon of the ring", at=0.8)  # below the temperature inside it
        c.ok(v.get("href") == "#/c/c-weather" and v.get("label", "").endswith("open weather"), "it is named and points at the card of that town", str(v))
        need(cdp, c, "document.body.dataset.route === '/c/c-weather' && !!document.querySelector('.page:not([hidden]) .wcard')", "a tap on it opens the weather card")
        go(cdp, srv.url + "?u=1#/", ring)
        h.settle(cdp, 600, 8000)
        # TEMP-1: the switch stands inside the sky shape and covers its middle; the way to the card reaches on below it.
        both = cdp.value("(() => { const a = document.querySelector('.rg-wx').getBoundingClientRect(), b = document.querySelector('.rg-unit').getBoundingClientRect(); const low = document.elementFromPoint(a.left + a.width / 2, b.bottom + 22); const mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return [!!low?.closest('.rg-wx'), !!mid?.closest('.rg-unit'), Math.round(a.bottom - b.bottom), Math.round(b.width), Math.round(b.height)]; })()")
        c.ok(both[0] and both[1] and min(both[2:]) >= 44, "the temperature switch and the way to the weather card each have 44 px", str(both))

        # Rain later today: the words say so, the icon stays the sky of now.
        go(cdp, srv.url + "?r=1#/", ring)
        cdp.value("(async () => { const p = await import('/js/lib/pieces.js'); const x = p.handle('p-c-weather', 'weather', 'doc'); const r = await x.read(); r.rec.hourly.forEach((q) => { if (Number(q.t.slice(11, 13)) >= 16) { q.precip = 2; } }); await x.update(() => r); return true; })()", wait=True)
        h.wait_for(cdp, "/^Rain at /.test(document.querySelector('.rg-word').textContent)")
        rain = cdp.value("[document.querySelector('.rg-word').textContent, document.querySelector('.rg-wx svg').innerHTML]")
        c.ok(rain[0].startswith("Rain at ") and "l-1 2.5" not in rain[1], "with rain later today the icon is not a rain icon", str(rain[0]))

        # Less motion, then a browser without the feature: a plain cut, the same place.
        cdp.call("Emulation.setEmulatedMedia", features=light + [{"name": "prefers-reduced-motion", "value": "reduce"}])
        go(cdp, srv.url + "?m=1#/", ring)
        h.settle(cdp, 600, 8000)
        tap_on(cdp, c, ".rg-c1", "the date with less motion")
        need(cdp, c, on_calendar, "with less motion the date still opens Calendar")
        c.ok(cdp.value("window.__vt") == 0, "with less motion no transition runs")
        cdp.call("Emulation.setEmulatedMedia", features=light)
        go(cdp, srv.url + "?n=1#/", ring)
        h.settle(cdp, 600, 8000)
        cdp.value("document.startViewTransition = undefined; true")
        tap_on(cdp, c, ".rg-c1", "the date without the feature")
        need(cdp, c, on_calendar, "without View Transitions the date still opens Calendar")

        # The Line look: its date and its weather icon.
        cdp.value(fx.LINE, wait=True)
        line = "!!document.querySelector('a.today-when .today-date') && !!document.querySelector('.day-wx-go svg')"
        go(cdp, srv.url + "?l=1#/", line)
        h.settle(cdp, 800, 8000)
        shoot(cdp, "line")
        off = cdp.value(LEVEL)
        c.ok(abs(off) <= 4, "the weather icon of the Line is level with its sentence", str(off))
        v = tap_on(cdp, c, ".day-wx-go", "the weather icon of the Line")
        c.ok(v.get("href") == "#/c/c-weather" and v.get("label") == "Open weather", "it is named and points at the card of that town", str(v))
        need(cdp, c, "document.body.dataset.route === '/c/c-weather'", "a tap on it opens the weather card")
        go(cdp, srv.url + "?l=2#/", line)
        h.settle(cdp, 800, 8000)
        tap_on(cdp, c, "a.today-when", "the date of the Line")
        need(cdp, c, on_calendar, "a tap on the date of the Line opens Calendar")
        c.ok(cdp.value("window.__vtOk") is True, "the date of the Line grows too", str(cdp.value("window.__vtOk")))
        cdp.value("(async () => (await import('/js/lib/store.js')).set('look', 'ring'))()", wait=True)

        # Reflow: 320 px, right to left, doubled text.
        for label, width, rtl, size in (("320 px", 320, False, ""), ("right to left", 375, True, ""), ("320 px right to left", 320, True, ""), ("doubled text", 375, False, "x2"), ("doubled text at 320 px", 320, False, "x2")):
            cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812, deviceScaleFactor=1, mobile=True)
            go(cdp, srv.url + f"?f={width}{int(rtl)}{len(size)}#/", ring)
            if rtl:
                cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; window.dispatchEvent(new Event('resize')); true")
            if size:
                cdp.value(BIG)
            h.settle(cdp, 600, 8000)
            f = cdp.value(FLOW)
            if size:
                px = cdp.value("parseFloat(getComputedStyle(document.querySelector('.rg-c1 b')).fontSize)")
                c.ok(px >= 40, f"{label}: the large text is in force", str(px))
            c.ok(f["sw"] <= f["W"] and not f["over"] and f["inside"] and f["date"] and not f["wide"], f"{label}: header and tabs fit, nothing overlaps, no sideways scroll", str(f))
            head = cdp.value(HEAD)
            c.ok(head["clear"] and head["line"], f"{label}: the day and the weather stay apart, the date tab is one line", str(head))
            shoot(cdp, f"reflow-{width}-{'rtl' if rtl else 'ltr'}-{size or 'x1'}")
            if rtl:
                left = cdp.value("[document.querySelector('.brand-home').getBoundingClientRect().left, document.querySelector('.top-link').getBoundingClientRect().left]")
                c.ok(left[0] > left[1], f"{label}: the logo stands at the right", str(left))
        cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)

        # The two plain pages have the logo too.
        for page in ("checkup/", "404.html"):
            go(cdp, srv.url + page, "document.readyState === 'complete' && !!document.querySelector('.brand-home')")
            c.ok(cdp.value(LOGO, wait=True) is True, f"the logo is drawn on {page}")
            tap_on(cdp, c, ".brand-home", f"the logo on {page}")
            need(cdp, c, "location.pathname === '/' && !!document.querySelector('.tabbar')", f"a tap on it on {page} goes home")

        if os.environ.get("SHOTS"):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark"}])
            go(cdp, srv.url + "?d=1#/", ring)
            shoot(cdp, "today-dark")
            cdp.value("location.hash = '#/calendar'; true")
            h.wait_for(cdp, "document.body.dataset.route === '/calendar' && !!document.querySelector('.cal-grid')")
            shoot(cdp, "calendar-dark")
            cdp.value("location.hash = '#/news'; true")
            h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")
            shoot(cdp, "news-dark")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
