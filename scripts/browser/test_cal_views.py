#!/usr/bin/env python3
"""Headless Chrome: the Calendar page's month, week and day (CAL-G) at 375 x 812.

Run: python3 -I scripts/browser/test_cal_views.py   (needs Chrome; CHROME=path to override)
Env: RTL=1 right to left; SHOTS=dir saves screens (light and dark at 375 px, and 1440 px).
With 0, 5 and 40 plans: no name is cut (whole name, else the start time), nothing scrolls sideways, the add button is
on the first screen. Also: a long event is one bar per week and says it goes on where the loaded range cuts it; an
event over midnight is on both days; a tap on a bar picks the day; a drag saves the event's own new time; looking
at the views writes nothing but the chosen view. Synthetic data only, fixed test clock (16 December 2026, 12:00 UTC).
"""
import base64
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

RTL = bool(os.environ.get("RTL"))
SHOTS = os.environ.get("SHOTS")


def timed(i, day, start, end, title, end_day=None):
    return {"id": i, "title": title, "place": "", "allDay": False, "start": f"2026-12-{day:02d}T{start}:00Z", "end": f"2026-12-{end_day or day:02d}T{end}:00Z"}


def all_day(i, start, end, title):
    return {"id": i, "title": title, "place": "", "allDay": True, "start": start, "end": end}


FIVE = [timed("t1", 16, "09:30", "10:30", "Budget review"), timed("t2", 16, "12:25", "13:25", "Team call with the Geneva office"),
        timed("t3", 18, "22:00", "01:30", "Night shift", 19), all_day("a1", "2026-12-11", "2026-12-16", "Lisbon"),
        all_day("a2", "2026-11-20", "2026-12-03", "Long stay")]
FORTY = FIVE + [timed(f"m{i}", 16, f"{6 + i % 14:02d}:{(i % 4) * 15:02d}", f"{7 + i % 14:02d}:00", f"Plan number {i}") for i in range(35)]

STUB = """(() => { const real = window.fetch.bind(window); window.ERRS = [];
  addEventListener('error', (e) => ERRS.push(String(e.message))); addEventListener('unhandledrejection', (e) => ERRS.push(String(e.reason)));
  window.fetch = async (url, init) => String(url).startsWith('/api/calendar') ? new Response(JSON.stringify({events: JSON.parse(sessionStorage.getItem('zp-test-events') || '[]')}), {status: 200}) : real(url, init); })()"""

SEED = """(async () => {
  const st = await import('/js/lib/store.js'), secrets = await import('/js/lib/secrets.js'), list = await import('/js/lib/cal-list.js');
  const pieces = await import('/js/lib/pieces.js'), log = await import('/js/lib/cal-log.js');
  await secrets.ready(); await secrets.setAppKey('k-test');
  st.set('quiz', {state: 'skipped', at: Date.now()}); st.set('lastExport', '2026-12-16');
  for (const [name, colour] of [['Family', 'purple'], ['Work', 'navy']]) {
    const e = list.add({name, colour, kind: 'link'});
    if (name === 'Family') await secrets.setLink(e.id, ['https://calendar.google.com', 'example', 'x'].join('/'));
  }
  const sets = {usa: false, israel: false, jewish: false, christian: false, muslim: false, parsha: false, shabbat: false};
  st.set('layout', {schema: 1, mode: 'stack', cards: [{cid: 'c-calendar', pieceId: null, type: 'calendar', collapsed: false, size: 'compact', span: 1, config: {il: false, sets}}]});
  await pieces.handle('p-c-calendar', 'calendar', 'log').update(() => log.append(log.emptyLog(), {op: 'add', id: 'ev-own', item: {date: '2026-12-16', time: '15:00', end: '16:00', title: 'Post office', type: 'event', allDay: false}}));
  return true;
})()"""

SAVED = """(async () => {
  const st = await import('/js/lib/store.js'), pieces = await import('/js/lib/pieces.js');
  const layout = JSON.parse(JSON.stringify(st.get('layout')));
  delete layout.cards[0].config.view;
  return JSON.stringify([layout, await pieces.handle('p-c-calendar', 'calendar', 'log').read()]);
})()"""

# LAYER-1: a card saved before the chips (no holidays key), with one holiday set on.
OLD = """(async () => {
  const st = await import('/js/lib/store.js'), layout = st.get('layout');
  layout.cards[0].config.sets.christian = true;
  delete layout.cards[0].config.holidays; delete layout.cards[0].config.show;
  layout.cards.push({cid: 'c-todo', pieceId: null, type: 'todo', collapsed: false, size: 'compact', span: 1, config: {}});
  layout.cards.push({cid: 'c-glance', pieceId: null, type: 'glance', collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', layout);
  const pieces = await import('/js/lib/pieces.js'), log = await import('/js/lib/cal-log.js');
  await pieces.handle('p-c-todo', 'todo', 'log').update(() => log.append(log.emptyLog(), {op: 'add', id: 'tk', item: {text: 'Water the fern', due: '2026-12-16', done: false}}));
  return true;
})()"""
ROW = "document.querySelector('.page:not([hidden]) .cal-onerow')"
STATE = f"(() => {{ const p = document.querySelector('.page:not([hidden])'); return {{chips: [...{ROW}.children].map((b) => [b.textContent, b.getAttribute('aria-pressed'), b.getBoundingClientRect().height]), holidays: p.querySelectorAll('.cal-mk.set-christian').length, moon: p.querySelector('.cal-astro') ? p.querySelector('.cal-astro').textContent.includes('lit') : false, sheet: p.querySelector('.cal-day-panel').textContent}}; }})()"
# What Today shows of the plans, and the file a layout export writes.
TODAY = """(() => { const p = location.hash === '#/' && document.querySelector('.today-top')?.closest('.page:not([hidden])');
  if (!p) return null;
  const copy = p.cloneNode(true);
  copy.querySelector('[data-cid="c-todo"]')?.remove();  // the To-do card keeps its own list
  return copy.textContent; })()"""
KEPT = """(async () => {
  const x = await import('/js/lib/export.js'), layout = (await import('/js/lib/store.js')).get('layout');
  return JSON.stringify(x.parse(x.build(layout.cards)));
})()"""


def today_text(cdp):
    """Back to Today inside the app (no reload), its text, and back to the Calendar."""
    cdp.value("location.hash = '#/'; true")
    h.wait_for(cdp, TODAY, timeout=20)
    h.settle(cdp, 700, 8000)
    text = cdp.value(TODAY)
    cdp.value("location.hash = '#/calendar'; true")
    h.wait_for(cdp, f"!!{ROW}")
    h.settle(cdp, 500, 8000)
    return text


def set_all(cdp, on):
    for i in range(cdp.value(f"{ROW}.children.length")):
        if cdp.value(f"{ROW}.children[{i}].getAttribute('aria-pressed')") != ("true" if on else "false"):
            cdp.value(f"{ROW}.children[{i}].click(); true")
    h.settle(cdp, 400, 5000)


# The page's clock moved on to 23:50 of the test day.
LATE = """(() => { const D = Date, off = D.parse('2026-12-16T23:50:00Z') - D.now();
  window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])); } static now() { return D.now() + off; } }; })()"""

PAGE = "document.querySelector('.page:not([hidden])')"

SHABBAT = """(async () => {
  const st = await import('/js/lib/store.js'), layout = st.get('layout');
  layout.cards[0].config.sets.shabbat = true;
  layout.cards[0].config.place = {name: 'Testville', lat: 40, lon: 0, country: ''};
  st.set('layout', layout);
  return true;
})()"""

# Every place of the week view that writes a time without being a switch itself.
CLOCKS = """(() => { const p = document.querySelector('.page:not([hidden])');
  const all = (s) => [...p.querySelectorAll(s)].map((e) => e.textContent).filter((t) => /\\d/.test(t));
  return {hours: all('.cw-hr'), now: all('.cw-nowt'), head: all('.cw-h .cal-mk-t'), blocks: all('.cw-ev .cw-tm, .cw-ev .cw-et').filter((t) => /\\d:\\d\\d/.test(t)),
    labels: [...p.querySelectorAll('.cw-ev[aria-label]')].map((e) => e.getAttribute('aria-label').split(',')[0])}; })()"""

LOOK = """(() => { const p = document.querySelector('.page:not([hidden])'), d = document.documentElement;
  const vis = (e) => e.getClientRects().length > 0;
  const texts = [...p.querySelectorAll('.cal-p, .cw-ev .cw-et, .cw-pill .cw-et')].filter(vis);
  const cut = texts.filter((e) => { const box = e.closest('.cal-p, .cw-ev, .cw-pill'); const r = document.createRange(); r.selectNodeContents(e);
    const t = r.getBoundingClientRect(), b = box.getBoundingClientRect(); return t.width > 0 && (t.right > b.right + 1 || t.left < b.left - 1); }).map((e) => e.textContent);
  const add = p.querySelector('.cal-add'), tabs = document.querySelector('.tabbar').getBoundingClientRect();
  const a = add ? add.getBoundingClientRect() : null;
  const low = [...p.querySelectorAll('.cw-ev, .cw-pill, .cw-n')].filter(vis).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.className);
  const blank = [...p.querySelectorAll('.cw-ev .cw-et')].filter((e) => !e.textContent).length;
  const tall = [...p.querySelectorAll('.cw-ev .cw-et')].filter((e) => e.getBoundingClientRect().bottom > e.closest('.cw-ev').getBoundingClientRect().bottom + 1).map((e) => e.textContent);
  const hrs = [...p.querySelectorAll('.cw-hr')].map((e) => e.textContent).filter(Boolean);
  const now = p.querySelector('.cw-nowt'), box = p.querySelector('.cw-scroll');
  const clipped = box ? [...box.querySelectorAll('.cw-hr')].filter((e) => { const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return r.top < b.top - 0.5 && r.bottom > b.top + 0.5; }).length : 0;
  return {low, blank, tall, hrs, now: now ? now.textContent : '', clipped, cut, side: d.scrollWidth - d.clientWidth, addOk: !!a && a.bottom <= tabs.top && a.top > 0 && a.width >= 44, texts: texts.map((e) => e.textContent), errs: window.ERRS}; })()"""


def open_view(cdp, srv, view, events, tag):
    cdp.value(f"sessionStorage.setItem('zp-test-events', {json.dumps(json.dumps(events))}); localStorage.removeItem('zp.calcache'); true")
    cdp.value("(async () => { (await import('/js/lib/store.js')).set('calcache', {}); return true; })()", wait=True)
    cdp.call("Page.navigate", url=srv.url + f"?n={tag}#/calendar")
    h.wait_for(cdp, f"location.search === '?n={tag}' && !!{PAGE}.querySelector('.cal-day-panel')")
    h.settle(cdp, 500, 8000)
    if RTL:
        cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")
    cdp.value(f"{PAGE}.querySelector('[data-view={view}]').click(); true")
    h.settle(cdp, 600, 8000)
    cdp.value("window.scrollTo(0, 0); true")


def shoot(cdp, name):
    if SHOTS:
        Path(SHOTS, f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def mouse(cdp, kind, x, y):
    cdp.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", buttons=0 if kind == "mouseReleased" else 1, clickCount=1)


def main():
    tag = "-rtl" if RTL else ""
    c = h.Checks("cal-views" + tag)
    tmp = tempfile.mkdtemp(prefix="zp-calv-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    n = 0
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])  # headless Chrome is dark by default
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(SEED, wait=True) is True, "fixture set")
        open_view(cdp, srv, "month", [], 0)  # the first draw gives the card its piece id: the baseline is after it
        before = cdp.value(SAVED, wait=True)
        for count, events in ((0, []), (5, FIVE), (40, FORTY)):
            for view in ("month", "week", "day"):
                n += 1
                open_view(cdp, srv, view, events, n)
                m = cdp.value(LOOK)
                label = f"{view}, {count} plans"
                c.ok(m["cut"] == [], f"{label}: no name is cut", str(m["cut"][:5]))
                c.ok(m["side"] <= 0, f"{label}: no sideways scroll", str(m["side"]))
                c.ok(m["addOk"], f"{label}: the add button is on the first screen, above the tabs")
                c.ok(m["errs"] == [], f"{label}: no script error", str(m["errs"]))
                c.ok(m["low"] == [], f"{label}: every block and bar is 44 px high", str(m["low"][:5]))
                c.ok(m["blank"] == 0 and m["tall"] == [], f"{label}: no blank block and no name cut at the foot", f'{m["blank"]} {m["tall"][:5]}')
                c.ok(m["clipped"] == 0, f"{label}: the top hour label is whole", str(m["clipped"]))
                if view != "month":
                    half = all(x.endswith(("AM", "PM")) for x in m["hrs"])
                    full = all(x.endswith(":00") for x in m["hrs"])
                    c.ok(bool(m["hrs"]) and (half or full) and bool(m["now"]), f"{label}: one clock in the hour column, and the time now", f'{m["hrs"][:3]} {m["now"]}')
                shoot(cdp, f"{view}-light-375{tag}" + ("" if count == 5 else f"-{count}"))
        after = cdp.value(SAVED, wait=True)
        c.ok(after == before, "looking at the views changed no saved event, setting or layout but the view", f"{before} -> {after}")

        n += 1
        open_view(cdp, srv, "month", FIVE, n)
        bars = cdp.value(f"[...{PAGE}.querySelectorAll('.cal-wrow')].map((r) => [...r.querySelectorAll('.cal-p')].filter((e) => e.textContent === 'Lisbon').length)")
        c.ok(sum(bars) == 2 and max(bars) == 1, "a five day event over two weeks is one bar in each", str(bars))
        c.ok(cdp.value(f"!!{PAGE}.querySelector('.cal-wrow .cal-p.cal-from')"), "an event that began before the loaded range says it goes on")
        c.ok(cdp.value(f"[...{PAGE}.querySelectorAll('[data-day=\"2026-12-19\"]')][0].getAttribute('aria-label').includes('Night shift')"), "an event over midnight is named on the second day too")
        n40 = f"(() => {{ const cell = {PAGE}.querySelector('.cal-cell[data-day=\"2026-12-16\"]'); return cell.querySelector('.cal-n') ? cell.querySelector('.cal-n').textContent : ''; }})()"
        n += 1
        open_view(cdp, srv, "month", FORTY, n)
        more = cdp.value(n40)
        c.ok(more.startswith("+") and int(more[1:]) >= 30, "a full day counts the rest as +N", more)
        n += 1
        open_view(cdp, srv, "month", FIVE, n)
        at = cdp.value(f"(() => {{ const b = [...{PAGE}.querySelectorAll('.cal-p')].find((e) => e.textContent === 'Lisbon'); b.scrollIntoView({{block: 'center'}}); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
        mouse(cdp, "mousePressed", *at)
        mouse(cdp, "mouseReleased", *at)
        h.settle(cdp, 400, 5000)
        picked = cdp.value(f"{PAGE}.querySelector('.cal-cell[aria-pressed=true]').dataset.day")
        c.ok("2026-12-11" <= picked <= "2026-12-13", "a tap on a bar picks the day under it", picked)
        c.ok(cdp.value(f"{PAGE}.querySelector('.cal-day-panel').textContent.includes('Lisbon')"), "the sheet shows that day")
        chip = f"{PAGE}.querySelector('.cal-onerow [data-act=src]')"
        cdp.value(chip + ".click(); true")
        h.settle(cdp, 400, 5000)
        off = cdp.value(f"[{chip}.getAttribute('aria-pressed'), getComputedStyle({chip}).textDecorationLine]")
        c.ok(off == ["false", "none"], "a layer switched off is not struck through", str(off))
        cdp.value(chip + ".click(); true")
        h.settle(cdp, 400, 5000)

        cdp.value(f"(() => {{ const i = {PAGE}.querySelector('#cal-gname'); i.value = 'Home'; i.dispatchEvent(new Event('input', {{bubbles: true}})); {PAGE}.querySelector('[data-view=week]').click(); return true; }})()")
        h.settle(cdp, 400, 5000)
        c.ok(cdp.value(f"{PAGE}.querySelector('#cal-gname').value") == "Home", "a typed group name survives a view switch")

        n += 1
        open_view(cdp, srv, "day", FIVE, n)
        block = f"{PAGE}.querySelector('.cw-ev[data-id=ev-own]')"
        at = cdp.value(f"(() => {{ const b = {block}; b.scrollIntoView({{block: 'center'}}); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 8]; }})()")
        mouse(cdp, "mousePressed", *at)
        for step in (12, 30, 44):
            mouse(cdp, "mouseMoved", at[0], at[1] + step)
        mouse(cdp, "mouseReleased", at[0], at[1] + 44)
        h.settle(cdp, 600, 8000)
        ops = json.loads(cdp.value(SAVED, wait=True))[1]["ops"]
        c.ok(len(ops) == 2 and ops[1].get("patch") == {"date": "2026-12-16", "time": "16:00", "end": "17:00"}, "a drag of one hour saves one change with the new times", str(ops[1:]))

        cdp.call("Emulation.setDeviceMetricsOverride", width=1440, height=900, deviceScaleFactor=1, mobile=False)
        for view in ("month", "week", "day"):
            n += 1
            open_view(cdp, srv, view, FIVE, n)
            m = cdp.value(LOOK)
            wide = cdp.value(f"{PAGE}.querySelector('.cal-grid, .cw').getBoundingClientRect().width")
            c.ok(wide > 900 and m["side"] <= 0, f"{view} at 1440 px fills the page with no sideways scroll", str(wide))
            c.ok(m["cut"] == [] and m["errs"] == [], f"{view} at 1440 px: no name is cut and no script error", str(m["cut"][:5] + m["errs"]))

        cdp.value(SHABBAT, wait=True)
        for width in (375, 1440):
            cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812 if width < 800 else 900, deviceScaleFactor=1, mobile=width < 500)
            n += 1
            open_view(cdp, srv, "week", FIVE, n)
            tap = f"{PAGE}.querySelector('.cal-day-panel .f-tap[data-f=clock]')"
            was = cdp.value(tap + ".textContent").endswith("M")
            for twelve in (not was, was):
                cdp.value(tap + ".click(); true")
                h.settle(cdp, 400, 5000)
                m = cdp.value(CLOCKS)
                right = all(m.values()) and all(x.endswith(("AM", "PM")) == twelve for k in ("hours", "now", "head", "labels") for x in m[k]) and all(("M" in x) == twelve for x in m["blocks"] if " to " in x)
                c.ok(right, f"week at {width} px: a tapped time turns the whole grid to {'12' if twelve else '24'} hours at once", str(m))
                c.ok(cdp.value("document.activeElement.dataset.f === 'clock'"), f"week at {width} px: the focus stays on a time switch")

        cdp.value(OLD, wait=True)
        n += 1
        open_view(cdp, srv, "month", FIVE, n)
        m = cdp.value(STATE)
        names = [x[0] for x in m["chips"]]
        c.ok(names[0] == "Mine" and "Family" in names and names[-2:] == ["Holidays", "Moon"], "one row holds the calendars, holidays and moon", str(names))
        c.ok(all(x[1] == "true" and x[2] >= 43.5 for x in m["chips"]) and m["holidays"] > 0 and m["moon"], "old saved data: every chip is on and 44 px", str(m["chips"]))
        text = today_text(cdp)
        c.ok("task due" in text and ("events today" in text or "event today" in text), "all on: At a glance counts the events and the task", text[-600:])
        set_all(cdp, False)
        m = cdp.value(STATE)
        c.ok(m["holidays"] == 0 and not m["moon"] and "Post office" not in m["sheet"] and "Budget review" not in m["sheet"], "all off: no plan, holiday or moon", m["sheet"][:200])
        text = today_text(cdp)
        left = [x for x in ("Team call", "Post office", "Water the fern", "Budget review", "task due", "events today", "event today", "Next:", "Tomorrow:") if x in text]
        c.ok(not left, "all off: Today, its ring and At a glance leave out Mine, the calendar and the tasks", f"{left} {text[-600:]}")
        n += 1
        open_view(cdp, srv, "month", FIVE, n)
        c.ok(all(x[1] == "false" for x in cdp.value(STATE)["chips"]), "all off survives a reload")
        kept = json.dumps(cdp.value(KEPT, wait=True), separators=(",", ":")).replace("\\", "")
        c.ok('"holidays":false' in kept and '"moon":false' in kept and '"mine":false' in kept, "an export keeps the choice", kept[:300])
        cdp.value(f"{ROW}.children[{names.index('Family')}].click(); true")
        h.settle(cdp, 500, 5000)
        m = cdp.value(STATE)
        c.ok("Budget review" in m["sheet"] and "Post office" not in m["sheet"], "one on: only that calendar, and nothing was deleted", m["sheet"][:200])
        text = today_text(cdp)
        c.ok("Team call" in text and "Post office" not in text, "Family on: Today shows it again, Mine stays off", text[:300])
        set_all(cdp, True)
        m = cdp.value(STATE)
        c.ok("Post office" in m["sheet"] and m["holidays"] > 0 and m["moon"], "all on: everything is back", m["sheet"][:200])
        text = today_text(cdp)
        c.ok(all(x in text for x in ("Team call", "Post office", "Water the fern")), "all on: Today has them all, nothing was deleted", text[:400])
        for width in (375, 1440):
            for theme in ("light", "dark"):
                if SHOTS:
                    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812 if width < 800 else 900, deviceScaleFactor=1, mobile=width < 500)
                    cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": theme}])
                    n += 1
                    open_view(cdp, srv, "month", FIVE, n)
                    shoot(cdp, f"layers-{theme}-{width}{tag}")
        cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])

        # The private Habits layer has a chip in the row only while the private layers are open.
        n += 1
        open_view(cdp, srv, "month", FIVE, n)
        habits = f"{ROW}.querySelector('[data-act=pv-layer][data-id=habits]')"
        c.ok(cdp.value(f"!{habits} && !{ROW}.textContent.includes('Habits')"), "locked: the row does not name a private layer")
        cdp.value(f"{PAGE}.querySelector('[data-act=pv-open]').click(); true")
        h.wait_for(cdp, f"!!{PAGE}.querySelector('#pv-pin2')")
        cdp.value(f"(() => {{ const f = {PAGE}.querySelector('.cal-pvform'); f.elements.pin.value = f.elements.pin2.value = '0'.repeat(6); f.requestSubmit(); return true; }})()")
        h.wait_for(cdp, f"!!{habits}", timeout=30)
        was = cdp.value(f"{habits}.getAttribute('aria-pressed')")
        cdp.value(f"{habits}.click(); true")
        h.wait_for(cdp, f"{habits}.getAttribute('aria-pressed') === 'false'")
        both = cdp.value(f"[...{PAGE}.querySelectorAll('[data-act=pv-layer][data-id=habits]')].map((b) => b.getAttribute('aria-pressed'))")
        c.ok(was == "true" and both == ["false", "false"], "open: the Habits chip switches the private layer", f"{was} {both}")
        cdp.value(f"{PAGE}.querySelector('[data-act=pv-lock]').click(); true")
        h.wait_for(cdp, f"!{habits}")
        c.ok(cdp.value(f"!{habits}"), "locked again: the chip is gone")

        # Near midnight the time now is in sight in the grid, on a fresh view and after a view switch.
        SEEN = f"(() => {{ const p = {PAGE}, b = p.querySelector('.cw-scroll').getBoundingClientRect(), r = p.querySelector('.cw-nowt').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(r.top), Math.round(r.bottom)]; }})()"
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=LATE)
        for width in (375, 1440):
            cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812 if width < 800 else 900, deviceScaleFactor=1, mobile=width < 500)
            n += 1
            open_view(cdp, srv, "day", FIVE, n)
            for view in ("day", "week", "day", "week"):
                cdp.value(f"{PAGE}.querySelector('[data-view={view}]').click(); true")
                h.settle(cdp, 500, 8000)
                v = cdp.value(SEEN)
                c.ok(v[0] <= v[2] and v[3] <= v[1], f"23:50, {view} at {width} px: the time now is inside the grid", str(v))

        if SHOTS:
            for width, theme in ((375, "dark"), (1440, "light"), (1440, "dark")):
                cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812 if width < 800 else 900, deviceScaleFactor=1, mobile=width < 500)
                cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": theme}])
                for view in ("month", "week", "day"):
                    n += 1
                    open_view(cdp, srv, view, FIVE, n)
                    shoot(cdp, f"{view}-{theme}-{width}{tag}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
