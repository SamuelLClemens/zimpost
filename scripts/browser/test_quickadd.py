#!/usr/bin/env python3
"""Headless Chrome: the Today quick add bar (ZP-QUICKADD-1 and -2) at 375 x 812 (WIDTH=1440 for wide).

Run: python3 -I scripts/browser/test_quickadd.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots, SCHEME=light or dark)
Checks: the bar is on Today; typing "Dentist Friday 9am" shows the reading and fills the date field; the add button
is a 44 px round target and the fields are at least 44 px; adding writes a dated, timed task to the To-do card and
clears the line; a typed line makes the page unsaved (an update waits), an empty bar does not; text typed by hand
in the date field wins over the words; the page does not scroll sideways. ZP-QUICKADD-2: the reading shows as
chips (day, time, list) before saving; a part that was not read is named and stops the first Add, the title stays
whole; a time set by hand answers the doubt; the saved time shows on Today, in the Calendar card (not "All day")
and in Search.
"""
import base64
import os
import tempfile
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_fixture as fx

BAR = """(() => { const q = document.querySelector('.page:not([hidden]) .qa'); if (!q) return null; const hiddenAtRest = q.querySelector('.qa-fields').getBoundingClientRect().height === 0; q.querySelector('.qa-text').focus(); const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  return {go: r(q.querySelector('.plus')), text: r(q.querySelector('.qa-text')), date: r(q.querySelector('.qa-date')), time: r(q.querySelector('.qa-time')), list: r(q.querySelector('.qa-list')),
    goRadius: getComputedStyle(q.querySelector('.plus')).borderRadius, sw: document.documentElement.scrollWidth, W: innerWidth, top: Math.round(q.getBoundingClientRect().top),
    hiddenAtRest, inlineStyles: q.querySelectorAll('[style]').length}; })()"""
TYPE = """((v) => { const i = document.querySelector('.page:not([hidden]) .qa-text'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })"""


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"quickadd-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-qa-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if os.environ.get("SCHEME"):   # SCHEME=light for design shots (headless Chrome is dark by default)
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": os.environ["SCHEME"]}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?again=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6 && !!document.querySelector('.qa')")
        m = cdp.value(BAR)
        c.ok(m is not None, "the quick add bar is on Today")
        c.ok(m["go"] == [44, 44] and m["goRadius"] == "999px", "the add button is a round 44 px target", str(m["go"]))
        c.ok(m["hiddenAtRest"], "date and list wait until the line has focus or text (ZP-DESIGN2)")
        c.ok(min(m["text"][1], m["date"][1], m["time"][1], m["list"][1]) >= 44, "line, date, time and list are at least 44 px high", str([m["text"], m["date"], m["time"], m["list"]]))
        c.ok(m["sw"] <= m["W"], "the page does not scroll sideways", f"{m['sw']} of {m['W']}")
        c.ok(m["inlineStyles"] == 0, "no inline styles in the bar")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === undefined"), "an empty bar is not unsaved input")
        cdp.value(TYPE + "('Dentist Friday 9am')")
        h.wait_for(cdp, "document.querySelectorAll('.qa-chip.is-set').length === 2")  # the word reader loads with the bar
        prev = cdp.value("document.querySelector('.qa-preview').textContent")
        c.ok(prev.startswith("Will add: Dentist") is False and "Dentist" in prev and ("09:00" in prev or "9:00" in prev) and "To-do" in prev, "the preview shows title, date, time and list", prev)
        c.ok(bool(cdp.value("/^\\d{4}-\\d{2}-\\d{2}$/.test(document.querySelector('.qa-date').value)")), "the date field follows the words")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === '1'"), "typed text makes the page unsaved (an update waits)")
        chips = cdp.value("[...document.querySelectorAll('.qa-chip')].map((e) => [e.textContent, e.classList.contains('is-set')])")
        c.ok(len(chips) == 3 and chips[0][1] and chips[1][1] and not chips[2][1] and not cdp.value("!!document.querySelector('.qa-warn')"), "day, time and list show as chips, no warning", str(chips))
        c.ok(cdp.value("document.querySelector('.qa-time').value") == "09:00", "the time field follows the words")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("document.querySelector('.qa-text').value === ''"), "adding clears the line")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === undefined"), "after adding nothing is unsaved")
        got = h.wait_for(cdp, "document.querySelector('[data-cid=c-todo]').textContent.includes('Dentist')", timeout=10)
        c.ok(bool(got), "the To-do card now lists Dentist")
        item = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text === 'Dentist'); })()""", wait=True)
        c.ok(len(item) == 1 and item[0]["time"] == "09:00" and item[0]["due"] > "2000" and item[0]["done"] is False, "stored as one open task with a due date and time", str(item))
        # a date typed by hand wins over the words; unknown words stay in the title
        cdp.value(TYPE + "('Buy milk tomorrow')")
        cdp.value("""(() => { const d = document.querySelector('.page:not([hidden]) .qa-date'); d.value = '2031-01-02'; d.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        item = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text === 'Buy milk'); })()""", wait=True)
        c.ok(len(item) == 1 and item[0]["due"] == "2031-01-02", "a date set by hand wins", str(item))
        c.ok(cdp.value("document.querySelector('.qa-date').value === ''"), "the date field is empty again after adding")
        # ZP-QUICKADD-2: a part that was not read is named, and the first Add saves nothing
        count = """(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text.startsWith('Dinner')); })()"""
        cdp.value(TYPE + "('Dinner with Sam today at 7')")
        warn = cdp.value("(document.querySelector('.qa-warn') || {}).textContent || ''")
        c.ok('"at 7"' in warn and cdp.value("document.querySelector('.qa-title').textContent") == "Dinner with Sam at 7", "the part that was not read is named and stays in the title", warn)
        c.ok(cdp.value("document.querySelector('.qa-time').value") == "", "no time is guessed for 'at 7'")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-unsure-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        c.ok(len(cdp.value(count, wait=True)) == 0 and cdp.value("document.querySelector('.qa-text').value") == "Dinner with Sam today at 7", "the first Add saves nothing and keeps the line")
        c.ok("Add again" in cdp.value("(document.querySelector('.qa-warn') || {}).textContent || ''"), "the form says how to go on")
        # a time set by hand answers the doubt: the warning goes and the next Add saves it
        cdp.value("""(() => { const d = document.querySelector('.page:not([hidden]) .qa-time'); d.value = '19:00'; d.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        c.ok(not cdp.value("!!document.querySelector('.qa-warn')") and "7:00" in cdp.value("document.querySelector('.qa-chips').textContent").replace("19:00", "7:00"), "a time set by hand clears the warning and shows as a chip")
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        item = cdp.value(count, wait=True)
        c.ok(len(item) == 1 and item[0]["time"] == "19:00" and item[0]["due"] == cdp.value("(async () => (await import('/js/lib/cal-log.js')).todayYmd())()", wait=True), "saved once, today at 19:00", str(item))
        said = cdp.value("document.querySelector('.qa-preview').textContent")
        c.ok("Today" in said and ("7:00" in said or "19:00" in said), "the line after saving names the day and the time", said)
        # the saved time shows on Today, in the Calendar card and in Search
        h.settle(cdp, 800, 8000)
        cal = h.wait_for(cdp, "(() => { const li = [...document.querySelectorAll('[data-cid=c-calendar] .cal-item')].find((e) => e.textContent.includes('Dinner with Sam')); return li ? (li.querySelector('.cal-when') || {textContent: 'NONE'}).textContent : null; })()", timeout=10)
        c.ok(cal in ("19:00", "7:00 PM"), "the Calendar card shows the task at its time, not All day", str(cal))
        page = cdp.value("document.querySelector('.page:not([hidden])').innerText")
        c.ok(any(("Dinner with Sam" in ln or i and "Dinner with Sam" in page.splitlines()[i - 1]) and ("7:00" in ln or "19:00" in ln) for i, ln in enumerate(page.splitlines())) or bool(cdp.value("[...document.querySelectorAll('.page:not([hidden]) *')].some((e) => e.children.length < 6 && /Dinner with Sam at 7/.test(e.textContent) && /7:00|19:00/.test(e.textContent) && e.textContent.length < 160)")), "Today shows the task with its time")
        if os.environ.get("SHOTS"):
            cdp.value("document.querySelector('[data-cid=c-calendar]').scrollIntoView({block: 'center'}); true")
            Path(os.environ["SHOTS"], f"quickadd-calendar-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("location.hash = '#/search'; true")
        h.wait_for(cdp, "!!document.querySelector('#sr-q')")
        cdp.value("(() => { const i = document.querySelector('#sr-q'); i.focus(); i.value = 'dinner'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
        sub = h.wait_for(cdp, "(document.querySelector('.sr-group[data-k=task] .sr-sub') || {}).textContent", timeout=10)
        c.ok(bool(sub) and sub.startswith("Due ") and ("7:00" in sub or "19:00" in sub), "Search shows the due day and the time", str(sub))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-search-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("location.hash = '#/'; true")
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
        # nothing typed: Add does nothing and nothing is dropped
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("document.activeElement.classList.contains('qa-text')"), "an empty add puts the focus back on the line")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
