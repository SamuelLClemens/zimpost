#!/usr/bin/env python3
"""Headless Chrome: search everything (FIND-1) at 375 x 812.

Run: python3 -I scripts/browser/test_find.py   (needs Chrome). Synthetic data only; SHOTS=dir saves screens.
Private words stay out: a private-layer entry (unlocked and locked), a note in the private folder, a calendar
link and the app key are planted, and none is found or shown. 0, 1 and 200 results. Hebrew. Each kind opens
its own item (two notes in turn, a finished task, a shopping item, a past event, a My days note). A deleted
note leaves the list. Search and opening work with the server gone. Every wait is asserted.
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
  await secrets.setAppKey('zzqappword');
  await secrets.setLink('gmail', 'https://calendar.example.invalid/zzqlinkword.ics');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: true, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: ['notes', 'calendar', 'todo', 'shopping', 'mycal'].map(mk)});
  const pieces = await import('/js/lib/pieces.js'), nd = await import('/js/lib/note-doc.js'), log = await import('/js/lib/cal-log.js'), dl = await import('/js/lib/day-log.js');
  let doc = nd.emptyDoc();
  doc = nd.save(doc, 'nt-a', 'Alpha memo\\nshared word quartz', 0, Date.now() - 1000);
  doc = nd.save(doc, 'nt-b', 'Beta memo\\nshared word quartz', 0, Date.now() - 2000);
  doc = nd.save(doc, 'nt-p', 'Quartz private title\\nzzqgoneword', 0, Date.now() - 500, 'fd-gone');
  doc = nd.save(doc, 'nt-h', 'רשימה לסוף שבוע\\nחלב, ביצים, שָׁלוֹם', 0, Date.now() - 3000);
  await pieces.handle('p-c-notes', 'notes', 'doc').write(doc);
  const add = (l, item, id) => log.append(l, {op: 'add', id, item});
  const day = (n) => log.addDays(log.todayYmd(), n);
  let cal = log.emptyLog();
  cal = add(cal, {date: day(-70), allDay: false, time: '09:30', end: '10:00', type: 'event', title: 'Harbour visit', place: '', note: '', remind: 0}, 'ev-old');
  await pieces.handle('p-c-calendar', 'calendar', 'log').write(cal);
  let todo = add(log.emptyLog(), {text: 'Return the ladder', due: '', done: true}, 'td-done');
  for (let i = 0; i < 200; i++) todo = add(todo, {text: 'bulk item ' + i, due: '', done: false}, 'td-' + i);
  await pieces.handle('p-c-todo', 'todo', 'log').write(todo);
  await pieces.handle('p-c-shopping', 'shopping', 'log').write(add(log.emptyLog(), {text: 'Oat milk', done: false}, 'sh-1'));
  let my = dl.addNote(log.emptyLog(), day(-40), 'Planted the fig tree');
  my = dl.addHabit(my, 'zzqhabitword');
  await pieces.handle('p-c-mycal', 'mycal', 'log').write(my);
  const pv = await import('/js/lib/private-vault.js');
  await pv.setup('246810');
  await pv.update((d) => ({...d, entries: [{id: 'pv-1', layer: 'mood', kind: 'Note', date: day(0), note: 'zzqvaultword'}]}));
  return JSON.stringify(pv.snapshot()).includes('zzqvaultword');
})()"""

PRIVATE = ["zzqvaultword", "zzqgoneword", "zzqlinkword", "zzqappword", "zzqhabitword", "246810"]
PAGE = ".page:not([hidden])"


def tap(cdp, expr):
    r = cdp.value(f"(() => {{ const b = {expr}; if (!b) return null; b.scrollIntoView({{block: 'center'}}); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }})()")
    if not r:
        return False
    for t in ("mouseMoved", "mousePressed", "mouseReleased"):
        cdp.call("Input.dispatchMouseEvent", type=t, x=r[0], y=r[1], button="left", clickCount=1)
    return True


def main():
    shots = os.environ.get("SHOTS")
    c = h.Checks("find")
    tmp = tempfile.mkdtemp(prefix="zp-find-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)

    def need(expr, label, timeout=20):
        got = h.wait_for(cdp, expr, timeout=timeout)
        c.ok(bool(got), label, "" if got else "(timed out)")
        return got

    def shot(name):
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            (Path(shots) / f"find-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def search(text):
        cdp.value("location.hash = '#/search'; true")
        need(f"!!document.querySelector('{PAGE} #sr-q') && !/Reading/.test(document.querySelector('{PAGE} .sr-status').textContent)", "the search page is ready")
        cdp.value("(() => { const i = document.querySelector('#sr-q'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})); i.focus(); return true; })()")
        cdp.call("Input.insertText", text=text)

    def titles():
        return cdp.value(f"[...document.querySelectorAll('{PAGE} .sr-title')].map((e) => e.textContent)")

    def private_stays_out(state):
        for word in PRIVATE:
            search(word)
            need(f"/Nothing matches/.test(document.querySelector('{PAGE} .sr-status').textContent)", f"{state}: {word} is not found")
            rest = cdp.value("(() => { const m = document.getElementById('screen').cloneNode(true); return [m.querySelectorAll('.sr-row').length, m.textContent]; })()")
            c.ok(rest[0] == 0 and word not in rest[1], f"{state}: {word} is nowhere on the page")

    def open_row(kind, text, label):
        ok = tap(cdp, f"[...document.querySelectorAll('{PAGE} .sr-row[data-kind={kind}]')].find((a) => a.textContent.includes({text!r}))")
        c.ok(ok, f"{label}: the result is tapped")

    try:
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(SETUP, wait=True) is True, "the private layers hold the planted word")
        private_stays_out("unlocked")
        cdp.value("import('/js/lib/private-vault.js').then((m) => m.lock())", wait=True)
        private_stays_out("locked")
        cdp.call("Page.navigate", url=srv.url + "?c=1#/search")
        need("!!document.querySelector('#sr-q')", "after a reload")
        private_stays_out("after a reload")

        search("qqqq")
        need(f"/Nothing matches.*Calendar or Lists/.test(document.querySelector('{PAGE} .sr-status').textContent) && !document.querySelector('{PAGE} .sr-row')", "0 results say what to do")
        shot("0")
        search("oat")
        need(f"document.querySelectorAll('{PAGE} .sr-row').length === 1 && /^1 result\\./.test(document.querySelector('{PAGE} .sr-status').textContent)", "1 result")
        shot("1")
        search("bulk")
        need(f"/200 results/.test(document.querySelector('{PAGE} .sr-status').textContent) && document.querySelectorAll('{PAGE} .sr-row').length === 6", "200 results are counted, six shown")
        shot("200")
        c.ok(tap(cdp, f"document.querySelector('{PAGE} .sr-more')"), "Show all is tapped")
        need(f"document.querySelectorAll('{PAGE} .sr-row').length === 200", "all 200 are listed")
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")

        search("quartz")
        need(f"document.querySelectorAll('{PAGE} .sr-row').length === 2", "two notes, the private one left out")
        c.ok(sorted(titles()) == ["Alpha memo", "Beta memo"], "the two notes are the open ones", str(titles()))
        search("חלב")
        need(f"document.querySelector('{PAGE} .sr-row mark') && document.querySelector('{PAGE} .sr-row mark').textContent === 'חלב'", "Hebrew is found and marked")
        shot("hebrew")
        search("שלום")
        need(f"document.querySelectorAll('{PAGE} .sr-row').length === 1", "Hebrew is found without its vowel marks")

        for title in ("Alpha memo", "Beta memo"):
            search("quartz")
            open_row("note", title, title)
            need(f"location.hash === '#/c/c-notes' && !!document.querySelector('{PAGE} .nts-ed textarea') && document.querySelector('{PAGE} .nts-ed textarea').value.startsWith({title!r})", f"{title} opens in the editor")
        search("ladder")
        open_row("task", "ladder", "done task")
        need(f"(() => {{ const r = document.querySelector('{PAGE} .find-hit[data-id=td-done]'); return !!r && r.closest('details').open && r.querySelector('input').checked; }})()", "the finished task is shown, unfolded and still done")
        search("oat")
        open_row("shopping", "Oat", "shopping")
        need(f"!!document.querySelector('{PAGE} .find-hit[data-id=sh-1]')", "the shopping item is marked")
        search("harbour")
        open_row("event", "Harbour", "past event")
        need(f"location.hash === '#/c/c-calendar' && !!document.querySelector('{PAGE} li.find-hit [data-id=ev-old]')", "the past event is shown on its own day")
        shot("event")
        search("fig tree")
        open_row("note", "fig", "My days note")
        need(f"location.hash === '#/c/c-mycal' && !!document.querySelector('{PAGE} .find-hit') && /fig tree/.test(document.querySelector('{PAGE} .find-hit').textContent)", "the My days note is shown on its day")

        search("ladder")
        cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'), log = await import('/js/lib/cal-log.js'); const h = p.handle('p-c-todo', 'todo', 'log');
          await h.write(log.append(await h.read(), {op: 'del', id: 'td-done'})); location.hash = '#/'; return true; })()""", wait=True)
        cdp.value("location.hash = '#/search'; true")
        need(f"document.querySelector('{PAGE} #sr-q').value === 'ladder' && !document.querySelector('{PAGE} .sr-row')", "a deleted item leaves the kept results")

        c.ok(bool(cdp.value("navigator.serviceWorker.ready.then(() => true)", wait=True)), "the service worker is ready")
        cdp.call("Page.navigate", url=srv.url + "?c=2#/search")
        need("!!document.querySelector('#sr-q') && !!navigator.serviceWorker.controller", "the worker controls the page", 40)
        srv.close()
        srv.httpd.server_close()
        cdp.call("Page.navigate", url=srv.url + "?c=3#/search")
        need("!!document.querySelector('#sr-q')", "with the server gone the page still opens", 40)
        search("oat")
        need(f"document.querySelectorAll('{PAGE} .sr-row').length === 1", "offline, search finds the item")
        open_row("shopping", "Oat", "offline")
        need(f"!!document.querySelector('{PAGE} .find-hit[data-id=sh-1]')", "offline, the item opens")
        shot("offline")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
