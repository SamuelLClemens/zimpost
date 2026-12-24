#!/usr/bin/env python3
"""Headless Chrome: the Dayline on Today (ZP-RD2-2) at 375 x 812 (WIDTH=320 or 1440), with a fixed clock and zone.

Run: python3 -I scripts/browser/test_dayline.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The page clock is fixed by the ?at= address part (the test patches Date before the page starts), the browser's zone is
Europe/Zurich, and the saved place and its weather zone are made-up test values on a local page. Checks: noon in Geneva
shows the arc with sunrise and sunset, the sun about halfway, one text alternative (role img), the rail with "Now, 12:00"
and a labelled slider; dragging says the hour, keeps it through a repaint and leaves the sky photo alone; "Add at" and
quick add use the dragged hour, never over typed words, never for a past hour; "Back to now" returns; night, polar night
and polar day; a place in another zone writes sunrise in its own zone; a calendar that does not load is said so; no
saved place keeps the rail without the arc; contrast in light and dark; reduced motion; no sideways scroll, also with the
dot at both ends (the WIDTH=320 run is also what 200 percent zoom of a 640 px window gives); leaving Today leaves no timer behind.
The sky header (ZP-RD2-1): the photo behind the weekday is the day, sunset, night or sunrise one for the same clock and
place; white words keep 4.5:1 on the brightest pixel behind them (measured on a screenshot with the words hidden);
with no saved place the phone's clock picks day or night; a photo that cannot load leaves dark ink and white words.
"""
import base64
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import pixels
import test_news_screen as news
import today_data as data
import today_fixture as fx

# Fix the clock from ?at=ISO before any page script runs; window.__skyShift(ms) moves it on.
CLOCK = """(() => { const q = new URLSearchParams(location.search); const at = q.get('at'); if (!at) return; const D = Date; let delta = D.parse(at) - D.now();
  class F extends D { constructor(...a) { if (a.length === 0) super(D.now() + delta); else super(...a); } static now() { return D.now() + delta; } }
  window.Date = F; window.__skyShift = (ms) => { delta += ms; }; })()"""
# The weather stub answers with the device zone; the test sets the place's zone with ?off=seconds.
ZONE = """(() => { const real = window.fetch; const off = new URLSearchParams(location.search).get('off'); if (off === null) return;
  window.fetch = async (url, init) => { const r = await real(url, init); if (!String(url).startsWith('/api/weather')) return r; const j = await r.clone().json(); if (j && j.daily) j.utc_offset_seconds = Number(off); return new Response(JSON.stringify(j), { status: 200 }); }; })()"""
PLACE = """(async (lat, lon) => { const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-sky-' + Math.round(lat), name: 'Test place', lat, lon}]); st.set('fmt', {clock: '24', date: 'dm', units: 'metric'});
  const l = st.get('layout'); l.cards = l.cards.filter((c) => c.type !== 'weather'); l.cards.splice(1, 0, {cid: 'c-wx-' + Math.round(lat), pieceId: null, type: 'weather', collapsed: false, size: 'compact', span: 1, config: {placeId: 'pl-sky-' + Math.round(lat)}});
  st.set('layout', l); return true; })"""
NOWX = """(() => { if (!new URLSearchParams(location.search).get('nowx')) return; const real = window.fetch; window.fetch = async (u, i) => String(u).startsWith('/api/weather') ? new Response('{}', {status: 401}) : real(u, i); })()"""
NOPLACE = """(async () => { const st = await import('/js/lib/store.js'); st.set('places', []); st.remove('place'); const l = st.get('layout'); l.cards = l.cards.filter((c) => c.type !== 'weather'); st.set('layout', l); return true; })()"""
# ?fail=1: the calendar does not answer.
FAIL = """(() => { if (!new URLSearchParams(location.search).get('fail')) return; const real = window.fetch;
  window.fetch = (url, init) => String(url).startsWith('/api/calendar') ? Promise.resolve(new Response('{}', { status: 500 })) : real(url, init); })()"""
# ?long=1: a timed event that began two days before the day shown.
LONGEV = """(() => { if (!new URLSearchParams(location.search).get('long')) return; const real = window.fetch;
  window.fetch = (url, init) => String(url).startsWith('/api/calendar') ? Promise.resolve(new Response(JSON.stringify({events: [{id: 't1', title: 'Retreat', start: '2027-03-07T09:00:00Z', end: '2027-03-09T16:00:00Z', allDay: false}]}), {status: 200})) : real(url, init); })()"""
# ?slow=1: the calendar answers after 6 seconds.
SLOW = """(() => { if (!new URLSearchParams(location.search).get('slow')) return; const real = window.fetch;
  window.fetch = (url, init) => String(url).startsWith('/api/calendar') ? new Promise((r) => setTimeout(r, 6000)).then(() => real(url, init)) : real(url, init); })()"""
DAY = """(() => { const s = document.querySelector('.day'); if (!s) return null; const q = (x) => s.querySelector(x); const R = (e) => e.getBoundingClientRect();
  const arc = q('.day-arc'), sky = q('.day-sky'), sun = q('.day-sun'), moon = q('.day-moon'), range = q('.day-range'), add = q('.day-add');
  const out = [...s.querySelectorAll('*')].filter((e) => !e.closest('svg') && R(e).width > 0 && (R(e).left < R(s).left - 1 || R(e).right > R(s).right + 1)).map((e) => e.className);
  return {kind: arc.hidden ? '' : arc.dataset.kind, arcH: Math.round(R(arc).height), role: sky.getAttribute('role'), aria: sky.getAttribute('aria-label') || '', l: arc.hidden ? '' : q('.day-rise').textContent, r: arc.hidden ? '' : q('.day-set').textContent,
    at: sun && !sun.hidden ? (R(sun).left + R(sun).width / 2 - R(sky).left) / R(sky).width : -1, sun: !!sun && R(sun).width > 0, moon: !!moon && R(moon).width > 0 && !!moon.querySelector('svg.li-moon'), when: q('.day-when').textContent, title: q('.day-title').textContent, sub: q('.day-sub').textContent,
    value: range.value, min: range.min, max: range.max, label: range.getAttribute('aria-label'), vtext: range.getAttribute('aria-valuetext') || '', rh: Math.round(R(range).height), acts: !q('.day-acts').hidden, add: add.hidden ? '' : add.textContent, addH: Math.round(R(add).height), backH: Math.round(R(q('.day-back')).height),
    failed: !q('.day-fail').hidden, points: s.querySelectorAll('.day-marks .day-point, .day-marks .day-span').length, out, hero: Math.round(R(document.querySelector('.skyhead')).height), wx: document.querySelector('.sky-read').textContent, over: document.querySelector('.sky-over').dataset.cloud || '', sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth}; })()"""
CONTRAST = """(() => { const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, g) => { const x = lum(a), y = lum(g); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const bg = getComputedStyle(document.body).backgroundColor; const c = (q, p) => ratio(getComputedStyle(document.querySelector(q))[p || 'color'], bg);
  const casing = getComputedStyle(document.querySelector('.sky-case')).stroke;
  return {words: c('.day-wx-say'), dot: ratio(getComputedStyle(document.querySelector('.day-range')).accentColor === 'auto' ? 'rgb(214, 95, 0)' : 'rgb(214, 95, 0)', 'rgb(255, 255, 255)'),
    marks: Math.min(ratio(getComputedStyle(document.querySelector('.sky-sunway')).stroke, casing), ratio(getComputedStyle(document.querySelector('.sky-moonway')).stroke, casing))}; })()"""
# The words on the photo: hidden for the picture, so the brightest pixel behind each can be measured.
SKYWORDS = """(() => [...document.querySelectorAll('.skyhead .day-when, .skyhead .day-title, .skyhead .day-sub, .skyhead .sky-read, .skyhead .day-ticks, .skyhead .day-rise, .skyhead .day-set')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height]; }).filter((b) => b[2] > 0 && b[3] > 0))()"""
SKYHIDE = """((on) => { for (const e of document.querySelectorAll('.skyhead .day-read, .skyhead .sky-read, .skyhead .day-ticks, .skyhead .day-legend')) { if (on) e.querySelectorAll('*').forEach((c) => c.style.setProperty('color', 'transparent', 'important')), e.querySelectorAll('text').forEach((c) => c.style.setProperty('fill', 'transparent', 'important')), e.querySelectorAll('*').forEach((c) => c.style.setProperty('text-shadow', 'none', 'important')); else e.querySelectorAll('*').forEach((c) => { c.style.removeProperty('color'); c.style.removeProperty('fill'); c.style.removeProperty('text-shadow'); }); } return true; })"""
# Drag the dot to a minute of the day, as a finger or an arrow key would report it.
DRAG = """((min) => { const r = document.querySelector('.day-range'); r.value = String(min); r.dispatchEvent(new Event('input', {bubbles: true})); return r.value; })"""
TYPE = """((text) => { const e = document.querySelector('.qa-text'); e.value = text; e.dispatchEvent(new Event('input', {bubbles: true})); return [document.querySelector('.qa-time').value, document.querySelector('.qa').dataset.dirty || '']; })"""
TASKS = """(async () => { const p = await import('/js/lib/pieces.js'); const log = await import('/js/lib/cal-log.js'); const all = log.fold((await p.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()); return all.filter((x) => x.text.startsWith('Test ')).map((x) => [x.text, x.due, x.time || '']); })()"""

GVA = (46.2, 6.14)
TRO = (69.65, 18.96)
SYD = (-33.87, 151.21)


# The sky header: which photo, whether it arrived, the colour of the words, and the box behind the words.
HEAD = """(() => { const e = document.querySelector('.skyhead'); if (!e) return null; const i = e.querySelector('.skyhead-pic img[data-on]'); const w = e.querySelector('.today-when'); const r = w.getBoundingClientRect(); const cs = getComputedStyle(w);
  const d = e.querySelector('.today-date'); const hr = e.getBoundingClientRect();
  return {state: e.dataset.skystate, src: i ? i.getAttribute('src') : '', loaded: !!i && i.complete && i.naturalWidth > 0, imgs: e.querySelectorAll('.skyhead-pic img').length, ink: getComputedStyle(e).backgroundColor,
    date: getComputedStyle(d).color, kick: getComputedStyle(e.querySelector('.today-kick')).color, oneLine: d.scrollWidth <= d.clientWidth + 1, inside: hr.left >= 0 && hr.right <= document.documentElement.clientWidth + 0.5,
    sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, hour: new Date().getHours(),
    box: [r.left + parseFloat(cs.paddingLeft), r.top + scrollY + parseFloat(cs.paddingTop), r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)]}; })()"""
HIDE = """(() => { for (const e of document.querySelectorAll('.skyhead .today-when *')) { e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); } return true; })()"""
SHOWN = """(() => { for (const e of document.querySelectorAll('.skyhead .today-when *')) { e.style.removeProperty('color'); e.style.removeProperty('text-shadow'); } return true; })()"""
# ?nopic=1: the sky photos cannot load (the address is changed to a file that does not exist).
NOPIC = """(() => { if (!new URLSearchParams(location.search).get('nopic')) return; const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { get() { return d.get.call(this); }, set(v) { d.set.call(this, /img\\/sky\\//.test(String(v)) ? '/img/sky/none.jpg' : v); } }); })()"""
WHITE = "rgb(255, 255, 255)"


def head(cdp, c, state, label):
    """The sky header shows `state`, its photo arrived, and white words keep 4.5:1 on the brightest pixel behind them."""
    h.wait_for(cdp, f"(() => {{ const e = document.querySelector('.skyhead'); return !!e && e.dataset.skystate === '{state}' && !!e.querySelector('.skyhead-pic img[data-on]'); }})()", timeout=10)
    cdp.sleep(900)
    # Quick add sits below the Now card, so using it scrolls the page; the pixels are read at the top.
    print(f"info {label}: scrolled to {cdp.value('scrollY')} before reading")
    cdp.value("window.scrollTo(0, 0); true")
    v = cdp.value(HEAD)
    c.ok(v["state"] == state and v["loaded"] and v["src"] == f"img/sky/sky-{state}.jpg" and v["imgs"] == 1, f"{label}: the {state} photo is behind the weekday, and only that one", str(v))
    c.ok(v["date"] == WHITE and v["kick"] == WHITE and v["oneLine"] and v["inside"] and v["sw"] <= v["W"], f"{label}: white words, the date on one line, no sideways scroll", str(v))
    cdp.value(HIDE)
    cdp.sleep(150)
    ratio = pixels.ratio_white(pixels.brightest(cdp, v["box"]))
    cdp.value(SHOWN)
    c.ok(ratio >= 4.5, f"{label}: white words keep 4.5:1 on the brightest pixel of the photo behind them", f"{ratio:.2f}")
    boxes = cdp.value(SKYWORDS)
    cdp.value(SKYHIDE + "(true)")
    cdp.sleep(150)
    each = [pixels.ratio_white(pixels.brightest(cdp, b)) for b in boxes]
    low = min(each or [21])
    cdp.value(SKYHIDE + "(false)")
    c.ok(low >= 4.5, f"{label}: the words on the sky keep 4.5:1", str([round(x, 2) for x in each]))
    return ratio


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"dayline-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-day-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        for src in (news.STUB, fx.STUB, ZONE, CLOCK, NOPIC, FAIL, SLOW, LONGEV, NOWX):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)

        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])

        def open_at(at, off, extra="", ready="document.querySelector('.day-title') && document.querySelector('.day-title').textContent !== ''"):
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off={off}{extra}&r={abs(hash((at, off, extra))) % 99999}#/")
            h.wait_for(cdp, ready, timeout=25)
            h.wait_for(cdp, "(() => { const a = document.querySelector('.day-arc'); return !!a && (a.hidden || a.dataset.kind !== 'wait'); })()", timeout=25)
            h.settle(cdp, 700, 8000)
            return cdp.value(DAY)

        def show(place, at, off, extra=""):
            cdp.value(PLACE + f"({place[0]}, {place[1]})", wait=True)
            return open_at(at, off, extra)

        def scheme(name):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": name}])
            h.settle(cdp, 300, 4000)

        def shot(name):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"dayline-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        def fits(v, label):
            c.ok(v["sw"] <= v["W"] and not v["out"], f"{label}: no sideways scroll, nothing sticks out of the line", f"{v['sw']}/{v['W']} {v['out']}")

        # 1. Day: noon in Geneva.
        d = show(GVA, "2026-12-17T11:00:00Z", 3600)
        c.ok(d["kind"] == "day" and d["role"] == "img" and d["l"].startswith("Sun rises 08:") and "sets 16:" in d["l"] and d["r"].startswith("Moon "), "noon in Geneva: the sky map, the sun's and the moon's times written", f"{d['kind']} {d['l']} {d['r']}")
        c.ok(abs(d["at"] - (720 - 360) / (1435 - 360)) < 0.02 and d["sun"] and d["aria"].startswith("At ") and "Sun rises " in d["aria"] and "Moon " in d["aria"], "the sun sits at 12:00 on the rail's own line of time, one text alternative", f"{d['at']} {d['aria']}")
        c.ok(d["wx"].strip().endswith("cloud") and d["over"] in ("clear", "some", "broken", "overcast") and d["hero"] <= 460, "the weather outside is written and laid over the photo; the sky is not too tall", f"{d['wx']} {d['over']} {d['hero']}")
        c.ok(d["when"] == "Now, 12:00" and d["value"] == "720" and d["min"] == "360" and d["max"] == "1435", "the dot is at now; the line runs from 6 AM to 23:55", str(d))
        c.ok(d["label"] == "Move through the day" and d["vtext"].startswith("Now, 12:00") and d["rh"] >= 44 and not d["acts"], "a labelled 44 px slider that speaks the line; no buttons before a drag", str(d))
        fits(d, "noon")
        height = d["arcH"]
        head(cdp, c, "day", "noon, light")
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["dot"] >= 3 and k["marks"] >= 3, "light contrast: words 4.5:1, dot and lines 3:1", str(k))
        shot("day")
        scheme("dark")
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["dot"] >= 3 and k["marks"] >= 3, "dark contrast: words 4.5:1, dot and lines 3:1", str(k))
        head(cdp, c, "day", "noon, dark")
        shot("day-dark")
        scheme("light")

        # 2. Drag to 20:00: the words, the sky map and the photo follow, and a repaint keeps the dot.
        cdp.value(DRAG + "(1200)")
        h.settle(cdp, 300, 4000)
        g = cdp.value(DAY)
        c.ok(g["when"].startswith("At 20:00") and g["kind"] == "night" and g["moon"] and not g["sun"], "dragged to 20:00: the hour is said, the sun is gone and the moon is up", f"{g['when']} {g['kind']} {g['l']}")
        c.ok(g["acts"] and g["add"] == "Add at 20:00" and g["addH"] >= 44 and g["backH"] >= 44, "Back to now and Add at 20:00, both 44 px", str(g))
        head(cdp, c, "night", "the dot at 20:00, the photo follows it")
        fits(g, "dragged")
        shot("dragged")
        cdp.value("window.__skyShift(60 * 1000); document.dispatchEvent(new Event('visibilitychange')); true")
        h.settle(cdp, 300, 4000)
        g = cdp.value(DAY)
        c.ok(g["value"] == "1200" and g["when"].startswith("At 20:00"), "a repaint does not move the held dot", f"{g['value']} {g['when']}")

        # 3. Quick add takes the dragged hour: not over typed words, not beside an unread part.
        v = cdp.value(TYPE + "('Test plain')")
        c.ok(v[1] == "1", "typing marks the form as holding unsaved words", str(v))
        cdp.value("document.querySelector('.day-add').click(); true")
        focused = cdp.value("document.activeElement === document.querySelector('.qa-text') && document.querySelector('.qa-text').value === 'Test plain'")
        c.ok(focused is True, "Add at puts the cursor in quick add and keeps the typed words")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
        cdp.value(DRAG + "(1200)")
        cdp.value(TYPE + "('Test words 9pm')")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
        cdp.value(DRAG + "(480)")
        g = cdp.value(DAY)
        c.ok(g["acts"] and g["add"] == "", "a past hour offers Back to now but no Add at", str(g["add"]))
        cdp.value(TYPE + "('Test past')")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
        cdp.value(DRAG + "(1200)")
        cdp.value(TYPE + "('Test dinner at 7')")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        cdp.sleep(600)
        asked = cdp.value("document.querySelector('.qa-text').value")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
        saved = {t[0]: (t[1], t[2]) for t in cdp.value(TASKS, wait=True)}
        c.ok(saved.get("Test plain") == ("2026-12-17", "20:00"), "plain words are saved at the dragged hour, today", str(saved))
        c.ok(saved.get("Test words", ("", ""))[1] == "21:00", "a time in the words wins over the dot", str(saved))
        c.ok(saved.get("Test past", ("x", "x"))[1] == "", "a past hour is not filled in", str(saved))
        c.ok(asked == "Test dinner at 7" and saved.get("Test dinner at 7", ("x", "x"))[1] == "", "an unread time is asked about first and the dot does not guess it", f"{asked!r} {saved}")
        h.wait_for(cdp, "document.querySelectorAll('.day-marks .day-point').length >= 2", timeout=10)
        cdp.value(DRAG + "(1200)")
        g = cdp.value(DAY)
        c.ok(g["title"] == "\u2068Test plain\u2069", "the added thing is on the line at its hour, its own direction kept", f"{g['title']} | {g['sub']}")
        cdp.value("document.querySelector('.day-back').click(); true")
        g = cdp.value(DAY)
        c.ok(g["when"].startswith("Now, 12:0") and not g["acts"] and g["value"] == "720", "Back to now returns the dot to the clock", str(g))
        after = cdp.value(TYPE + "('Test after')")
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
        saved = {t[0]: (t[1], t[2]) for t in cdp.value(TASKS, wait=True)}
        c.ok(saved.get("Test after", ("x", "x"))[1] == "", "after Back to now the hour is forgotten", str(saved))

        def add(words, before=""):
            cdp.value(TYPE + f"('{words}')")
            if before:
                cdp.value(before)
            cdp.value("document.querySelector('.qa').requestSubmit(); true")
            h.wait_for(cdp, "document.querySelector('.qa-text').value === ''", timeout=10)
            return {t[0]: (t[1], t[2]) for t in cdp.value(TASKS, wait=True)}.get(words, ("x", "x"))

        def later(ms):
            cdp.value(f"window.__skyShift({ms}); document.dispatchEvent(new Event('visibilitychange')); true")
            h.settle(cdp, 300, 4000)
            return cdp.value(DAY)

        # 3b. What the line offers and what is saved agree.
        cdp.value(DRAG + "(1200)")
        rest = cdp.value("""(async () => { const n = await import('/js/lib/nav.js'); return [document.querySelector('.qa-date').value, document.querySelector('.qa-time').value, n.anyUnsaved()]; })()""", wait=True)
        c.ok(rest == ["", "", False], "a drag alone fills no field and holds nothing back", str(rest))
        v = cdp.value(TYPE + "('Test shown')")
        prev = cdp.value("document.querySelector('.qa-preview').textContent")
        c.ok(v[0] == "20:00" and "20:00" in prev, "after a drag the hour is shown before anything is saved", f"{v} {prev}")
        got = add("Test shown")
        c.ok(got == ("2026-12-17", "20:00") and cdp.value(DAY)["add"] == "Add at 20:00", "the dot stays after an add", str(got))
        got = add("Test second")
        c.ok(got == ("2026-12-17", "20:00"), "the next add takes the hour the line still shows", str(got))
        got = add("Test cleared", "(() => { const e = document.querySelector('.qa-time'); e.value = ''; e.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
        c.ok(got[1] == "", "an emptied time field stays empty", str(got))
        cdp.value(DRAG + "(735)")
        got = add("Test slow", "window.__skyShift(20 * 60 * 1000); true")
        c.ok(got == ("2026-12-17", "12:15"), "an hour that passes while typing is still saved as shown", str(got))
        cdp.value("document.querySelector('.day-back').click(); true")
        later(-20 * 60 * 1000)

        # 3c. The clock moves on: a free dot follows it, a held dot is dropped on a new day.
        g = later(7 * 3600 * 1000)
        c.ok(g["when"].startswith("Now, 19:0") and g["kind"] == "night" and not g["acts"], "a free dot follows the clock into the night", f"{g['when']} {g['kind']}")
        head(cdp, c, "night", "seven hours on")
        later(-7 * 3600 * 1000)
        cdp.value(DRAG + "(1200)")
        kick = "document.querySelector('.skyhead .today-kick').textContent"
        before = cdp.value(kick)
        g = later(7 * 3600 * 1000)
        h.wait_for(cdp, "document.querySelector('.day-when') && document.querySelector('.day-when').textContent === 'At 20:00'", timeout=10)
        c.ok(cdp.value(kick) != before and cdp.value("document.querySelector('.day-range').value") == "1200", "a held dot survives a return to the app, and the header greeting still moves on", f"{before} {cdp.value(kick)}")
        later(-7 * 3600 * 1000)
        g = later(24 * 3600 * 1000)
        c.ok(g["when"].startswith("Now, 12:0") and not g["acts"], "a new day drops the held dot", f"{g['when']} {g['acts']}")
        v = cdp.value(TYPE + "('Test tomorrow')")
        c.ok(v[0] == "", "and quick add forgets the hour with it", str(v))
        cdp.value(TYPE + "('')")
        later(-24 * 3600 * 1000)

        # 4. Both ends of the line.
        for minute, name in ((360, "start"), (1435, "end")):
            cdp.value(DRAG + f"({minute})")
            h.settle(cdp, 300, 4000)
            fits(cdp.value(DAY), f"the dot at the {name}")


        # 5. Reduced motion: nothing transitions or animates.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        still = cdp.value("""(() => [...document.querySelectorAll('.day, .day *')].every((e) => { const s = getComputedStyle(e); return (s.animationName === 'none' || s.animationDuration === '0s') && (s.transitionDuration === '0s' || s.transitionProperty === 'none'); }))()""")
        c.ok(still is True, "reduced motion: nothing on the line animates or transitions")
        scheme("light")

        # 6. Night, early morning, another zone, polar night and day.
        n1 = show(GVA, "2026-12-17T19:00:00Z", 3600)
        c.ok(n1["kind"] == "night" and n1["moon"] and not n1["sun"] and "Moon " in n1["aria"] and n1["arcH"] == height, "20:00: a moon and no sun, the phase in words, same height", f"{n1['l']} {n1['r']} {n1['aria']}")
        head(cdp, c, "night", "20:00")
        shot("night")
        early = show(GVA, "2026-12-17T03:20:00Z", 3600)
        c.ok(early["min"] == "240" and early["value"] == "260" and early["when"] == "Now, 04:20", "at 04:20 the line starts at 4 AM so now is on it", f"{early['min']} {early['value']} {early['when']}")
        show(GVA, "2026-12-17T07:30:00Z", 3600)
        head(cdp, c, "sunrise", "08:30, just after sunrise")
        sy = show(SYD, "2026-12-17T01:00:00Z", 39600)
        c.ok(sy["kind"] == "day" and "sets 10:" in sy["l"] and "rises 19:" in sy["l"] and sy["when"] == "Now, 02:00", "a place in Sydney: its sunrise and sunset written in the phone's clock, like the line", f"{sy['l']} {sy['r']} {sy['when']}")
        p1 = show(TRO, "2026-12-17T11:00:00Z", 3600)
        c.ok(p1["kind"] == "polar-night" and p1["l"] == "No sunrise today" and not p1["sun"] and "No sunrise today" in p1["aria"], "Tromso in December: polar night, in words, a moon", p1["aria"])
        fits(p1, "polar night")
        head(cdp, c, "night", "polar night")
        p2 = show(TRO, "2026-06-21T10:00:00Z", 7200)
        c.ok(p2["kind"] == "polar-day" and p2["l"] == "Sun up all day" and p2["sun"] and "Sun up all day" in p2["aria"], "Tromso in June: polar day, in words", p2["aria"])
        head(cdp, c, "day", "polar day")

        late = show(GVA, "2026-12-17T22:58:00Z", 3600)
        c.ok(late["when"] == "Now, 23:58" and late["value"] == "1435", "just before midnight the words say the real time", f"{late['when']} {late['value']}")
        w = show(GVA, "2027-05-02T10:00:00Z", 7200, "&slow=1")
        c.ok(w["title"] == "Your calendar is loading" and w["sub"] == "", "while a calendar loads the line does not claim the day is free", f"{w['title']} | {w['sub']}")
        h.wait_for(cdp, "document.querySelector('.day-title').textContent !== 'Your calendar is loading'", timeout=20)

        # 6b. Words on the line: a right-to-left title, past midnight, more than a day, and still loading.
        he = "\u05d9\u05e9\u05d9\u05d1\u05d4 \u05e6\u05d5\u05d5\u05ea"
        cdp.value("""(async (title) => { const p = await import('/js/lib/pieces.js'); const log = await import('/js/lib/cal-log.js'); const l = await import('/js/lib/layout.js');
          const card = l.cards().find((x) => x.type === 'calendar' && !x.removed && !x.hidden);
          await p.handle(card.pieceId || 'p-' + card.cid, 'calendar', 'log').update((cur) => log.append(cur || log.emptyLog(), {op: 'add', id: log.newId(), item: {title, date: '2027-07-10', time: '22:00', end: '02:00'}})); return true; })""" + f"('{he}')", wait=True)
        r = show(GVA, "2027-07-10T21:00:00Z", 7200)
        rtl = cdp.value("(() => { const b = document.querySelector('.day-title'); return [getComputedStyle(b).direction, b.textContent]; })()")
        c.ok(rtl[0] == "ltr" and rtl[1] == f"\u2068{he}\u2069 until 02:00", "a Hebrew title stays in place in the sentence, and the end past midnight is said", str(rtl))
        shot("hebrew")
        words = cdp.value("""(async () => { const m = await import('/js/lib/dayline.js'); const x = [{start: 540, end: 2460, title: 'Fair'}];
          return [m.say(x, 600).title, m.say(x, 1500).title]; })()""", wait=True)
        c.ok(words == ["\u2068Fair\u2069", "\u2068Fair\u2069 until 17:00"], "a bare time is said only when the end is within a day", str(words))

        # 7. A calendar that does not answer is said so.
        f = show(GVA, "2027-03-02T11:00:00Z", 3600, "&fail=1")
        h.wait_for(cdp, "!document.querySelector('.day-fail').hidden", timeout=15)
        f = cdp.value(DAY)
        c.ok(f["failed"], "a calendar that does not load: the line says it may be incomplete", str(f))
        fits(f, "failed calendar")

        show(GVA, "2027-03-09T11:00:00Z", 3600, "&long=1")
        h.wait_for(cdp, "document.querySelector('.day').textContent.includes('Retreat')", timeout=15)
        c.ok("Retreat" in cdp.value(DAY)["title"] + cdp.value(DAY)["sub"], "a timed event in its third day is still on the line", str(cdp.value(DAY)))

        # A phone without the app key never gets a reading, so the line must not hold room for one.
        cdp.value("(async () => { await (await import('/js/lib/secrets.js')).setAppKey(''); return true; })()", wait=True)
        show((35.68, 139.69), "2026-12-17T11:00:00Z", 32400, "&nowx=1")
        c.ok(cdp.value("!document.querySelector('.day-wx').hasAttribute('data-wait')"), "no key: the line holds no empty room")
        cdp.value("(async () => { await (await import('/js/lib/secrets.js')).setAppKey('k-test'); return true; })()", wait=True)

        # 8. Leaving Today leaves nothing behind.
        cdp.value("location.hash = '#/calendar'; true")
        h.wait_for(cdp, "document.querySelector('.day') === null", timeout=10)
        cdp.value("document.dispatchEvent(new Event('visibilitychange')); true")
        left = cdp.value("""(async () => { const s = await import('/js/lib/dayline.js'); return s.active(); })()""", wait=True)
        c.ok(left == 0, "after leaving Today and one return to the app no line, timer or listener is left", str(left))

        # 9. No saved place: the line stays, the arc does not.
        cdp.value(NOPLACE, wait=True)
        z = open_at("2026-12-17T11:00:00Z", 3600, "&none=1")
        c.ok(z["kind"] == "" and z["arcH"] == 0 and z["when"] == "Now, 12:00" and z["rh"] >= 44, "no saved place: the line without the sky map", str(z))
        head(cdp, c, "day", "no saved place, the phone's clock says noon")

        # 10. A photo that cannot load: dark ink and white words, nothing broken.
        cdp.call("Page.navigate", url=srv.url + "?at=2026-12-17T11:00:00Z&nopic=1&r=nopic#/")
        h.wait_for(cdp, "document.querySelector('.skyhead') && document.querySelector('.skyhead').dataset.skystate !== 'wait'", timeout=25)
        h.settle(cdp, 600, 8000)
        v = cdp.value(HEAD)
        cdp.value(HIDE)
        cdp.sleep(150)
        ratio = pixels.ratio_white(pixels.brightest(cdp, v["box"]))
        c.ok(v["imgs"] == 0 and v["date"] == WHITE and ratio >= 4.5 and v["sw"] <= v["W"], "the photo cannot load: no broken picture, white words on dark ink", f"{v} {ratio:.2f}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
