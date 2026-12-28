#!/usr/bin/env python3
"""Headless Chrome: app search (ZP-SEARCH1) at 375 and 1280 px (WIDTH=1280), right to left with RTL=1.

Run: python3 -I scripts/browser/test_search.py   (needs Chrome; about 25 s). Synthetic data only; SHOTS=dir saves screens.
Real taps and typed text. One search at 375 px finds a note and an event (and a task), the hit words are marked,
accents and capitals do not matter, a miss says so, a result opens the page that holds it, the typed words survive a
visit to another tab, Clear and Escape reset the box, long groups fold behind "Show all", a setting is found by its
label, nothing leaves the phone (no fetch, no request to another origin), no sideways scroll, every control 44 x 44.
Every wait is asserted: wait_for returns quietly on a timeout.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SETUP = """(async () => {
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('notes'), mk('calendar'), mk('todo')]});
  const pieces = await import('/js/lib/pieces.js'), nd = await import('/js/lib/note-doc.js'), log = await import('/js/lib/cal-log.js');
  let doc = nd.emptyDoc();
  doc = nd.save(doc, 'nt-1', 'Lisbon trip plan\\nBook the flights and ask Dana about the hotel', 0, Date.now() - 1000);
  doc = nd.save(doc, 'nt-2', 'Groceries\\nmilk, eggs, fresh Café beans', 0, Date.now() - 2000);
  await pieces.handle('p-c-notes', 'notes', 'doc').write(doc);
  let cal = log.emptyLog();
  const day = (n) => log.addDays(log.todayYmd(), n);
  const ev = (title, date, extra = {}) => ({date, allDay: false, time: '09:30', end: '10:00', type: 'event', title, place: '', note: '', remind: 0, ...extra});
  cal = log.append(cal, {op: 'add', id: log.newId(), item: ev('Flight to Lisbon', day(3), {place: 'Airport hall B'})});
  cal = log.append(cal, {op: 'add', id: log.newId(), item: ev('Lisbon visa call', day(-10))});
  cal = log.append(cal, {op: 'add', id: log.newId(), item: ev('Team sync', day(1))});
  await pieces.handle('p-c-calendar', 'calendar', 'log').write(cal);
  let todo = log.emptyLog();
  for (const text of ['Pay the invoice', 'Call the dentist', 'Item one', 'Item two', 'Item three', 'Item four', 'Item five', 'Item six', 'Item seven', 'Item eight'])
    todo = log.append(todo, {op: 'add', id: log.newId(), item: {text, due: '', done: false}});
  await pieces.handle('p-c-todo', 'todo', 'log').write(todo);
  return true;
})()"""

# Counts every fetch, XHR and beacon from the moment a page loads; the test reads it after the searches.
SPY = """(() => { window.__net = 0; const f = window.fetch; window.fetch = function () { window.__net++; return f.apply(this, arguments); };
  const o = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function () { window.__net++; return o.apply(this, arguments); };
  if (navigator.sendBeacon) { const b = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function () { window.__net++; return b.apply(null, arguments); }; } })();"""


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def type_into_box(cdp, text):
    cdp.value("(() => { const i = document.querySelector('#sr-q'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
    tap(cdp, "document.querySelector('#sr-q')")
    cdp.call("Input.insertText", text=text)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    rtl = os.environ.get("RTL") == "1"
    shots = os.environ.get("SHOTS")
    tag = f"{width}{'-rtl' if rtl else ''}"
    c = h.Checks(f"search-{tag}")
    tmp = tempfile.mkdtemp(prefix="zp-search-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)

    def need(expr, label, timeout=20):
        got = h.wait_for(cdp, expr, timeout=timeout)
        c.ok(bool(got), label, "" if got else "(timed out)")
        return got

    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=SPY)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?c=1#/")
        need("document.querySelectorAll('.wcard').length >= 3", "Today shows the three seeded cards", 40)
        if rtl:
            cdp.value("document.documentElement.dir = 'rtl'; true")
        link = cdp.value("(() => { const a = document.querySelector('.top-link[href=\"#/search\"]'); if (!a) return null; const q = a.getBoundingClientRect(); return [q.width, q.height, a.getAttribute('aria-label')]; })()")
        c.ok(link is not None and link[0] >= 44 and link[1] >= 44, "the header has a Search link of at least 44 x 44", str(link))
        c.ok(link is not None and link[2] == "Search", "the icon is named Search", str(link))
        c.ok(tap(cdp, "document.querySelector('.top-link[href=\"#/search\"]')"), "Search is tapped")
        need("location.hash === '#/search' && !!document.querySelector('#sr-q')", "the Search page opens with its box")
        need("/Type to search/.test(document.querySelector('.sr-status').textContent)", "an empty box asks for words and says nothing is listed")
        c.ok(cdp.value("document.body.dataset.route === '/search' && document.getElementById('page-title').textContent === 'Search'"), "the page has its own title")
        cdp.value("window.__net = 0; true")

        # One search finds a note and an event (and the flights are marked).
        type_into_box(cdp, "lisbon")
        need("document.querySelectorAll('.sr-row').length >= 3", "a search for lisbon lists results")
        kinds = cdp.value("[...document.querySelectorAll('.sr-row')].map((e) => e.dataset.kind)")
        c.ok(kinds.count("note") == 1 and kinds.count("event") == 2, "it finds the note and both events", str(kinds))
        c.ok(cdp.value("[...document.querySelectorAll('.sr-row mark')].every((m) => m.textContent.toLowerCase() === 'lisbon') && document.querySelectorAll('.sr-row mark').length >= 3"), "the matching word is marked in each result")
        order = cdp.value("[...document.querySelectorAll('.sr-group[data-k=event] .sr-title')].map((e) => e.textContent)")
        c.ok(order == ["Flight to Lisbon", "Lisbon visa call"], "upcoming events come before past ones", str(order))
        c.ok(cdp.value("/Show all|result/.test(document.querySelector('.sr-status').textContent) && /3 results/.test(document.querySelector('.sr-status').textContent)"), "the status line counts the results", cdp.value("document.querySelector('.sr-status').textContent"))
        c.ok(cdp.value("/\\d{4}/.test(document.querySelector('.sr-group[data-k=event] .sr-sub').textContent) && /09:30/.test(document.querySelector('.sr-group[data-k=event] .sr-sub').textContent)"), "an event shows its date and time")
        c.ok(cdp.value("document.querySelector('.sr-group[data-k=note] .sr-snip') !== null"), "a note shows a snippet under its title")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"search-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        c.ok(cdp.value("document.querySelector('.page:not([hidden])').dataset.dirty === undefined && !!document.querySelector('.set-find[data-dirty=\"1\"]')"), "typed words count as unsaved input")

        # A body hit, a task, and accents and capitals.
        type_into_box(cdp, "DENTIST")
        need("!!document.querySelector('.sr-group[data-k=task] .sr-row')", "DENTIST in capitals finds the task")
        type_into_box(cdp, "cafe")
        need("!!document.querySelector('.sr-group[data-k=note] .sr-snip mark')", "cafe finds the note with the accented Café, marked")
        c.ok(cdp.value("document.querySelector('.sr-group[data-k=note] .sr-snip mark').textContent === 'Café'"), "the mark keeps the original spelling")
        type_into_box(cdp, "zebra")
        need("/Nothing matches/.test(document.querySelector('.sr-status').textContent) && document.querySelectorAll('.sr-row').length === 0", "a miss says Nothing matches and lists nothing")

        # Long groups fold.
        type_into_box(cdp, "item")
        need("document.querySelectorAll('.sr-group[data-k=task] .sr-row').length === 6", "a group of eight shows six rows first")
        c.ok(tap(cdp, "document.querySelector('.sr-more')"), "Show all is tapped")
        need("document.querySelectorAll('.sr-group[data-k=task] .sr-row').length === 8", "Show all lists the eight")
        c.ok(cdp.value("document.activeElement && document.activeElement.classList.contains('sr-more')"), "the focus stays on the fold button")

        # Settings by label.
        type_into_box(cdp, "back up")
        need("!!document.querySelector('.sr-group[data-k=setting] .sr-row')", "a setting is found by its label")

        # Local only.
        net = cdp.value("window.__net")
        far = cdp.value("performance.getEntriesByType('resource').filter((e) => new URL(e.name).origin !== location.origin).map((e) => e.name)")
        c.ok(net == 0 and far == [], "no request left the phone while searching", f"fetch/xhr/beacon {net}, other origins {far}")

        # Layout.
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        small = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .sr-row, .page:not([hidden]) button, .page:not([hidden]) input, .top-link')].filter((e) => e.getClientRects().length).map((e) => { const q = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(q.width), Math.round(q.height)]; }).filter((x) => x[1] < 44 || x[2] < 44)")
        c.ok(small == [], "every row, button and the box are at least 44 x 44", str(small))
        c.ok(cdp.value("parseFloat(getComputedStyle(document.querySelector('#sr-q')).fontSize) >= 16"), "the box is 16 px or larger (no zoom on iPhone)")

        # A result opens its page; the typed words survive the visit.
        type_into_box(cdp, "lisbon")
        need("!!document.querySelector('.sr-group[data-k=event] .sr-row')", "lisbon again lists the events")
        c.ok(tap(cdp, "document.querySelector('.sr-group[data-k=event] .sr-row')"), "the first event is tapped")
        need("location.hash === '#/calendar' && !!document.querySelector('.page:not([hidden]) [data-cid=c-calendar]')", "an event opens the Calendar page")
        cdp.value("location.hash = '#/search'; true")
        need("document.querySelector('#sr-q') && document.querySelector('#sr-q').value === 'lisbon' && document.querySelectorAll('.sr-row').length >= 3", "coming back, the typed words and the results are still there")
        c.ok(tap(cdp, "document.querySelector('.sr-group[data-k=note] .sr-row')"), "the note is tapped")
        need("location.hash === '#/lists' && !!document.querySelector('.page:not([hidden]) [data-cid=c-notes]')", "a note opens the Lists page that holds Notes")
        cdp.value("location.hash = '#/search'; true")
        need("document.querySelector('#sr-q') && document.querySelector('#sr-q').value === 'lisbon'", "the search page is back with its words")

        # Clear and Escape.
        c.ok(tap(cdp, "document.querySelector('.set-clear')"), "Clear is tapped")
        need("document.querySelector('#sr-q').value === '' && document.querySelectorAll('.sr-row').length === 0 && document.querySelector('.set-clear').hidden", "Clear empties the box and the results")
        c.ok(cdp.value("!document.querySelector('.set-find').dataset.dirty"), "an empty box is clean again")
        type_into_box(cdp, "team")
        need("document.querySelectorAll('.sr-row').length === 1", "team finds one event")
        cdp.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape", windowsVirtualKeyCode=27)
        cdp.call("Input.dispatchKeyEvent", type="keyUp", key="Escape", code="Escape", windowsVirtualKeyCode=27)
        need("document.querySelector('#sr-q').value === ''", "Escape empties the box")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
