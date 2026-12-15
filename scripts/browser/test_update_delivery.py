#!/usr/bin/env python3
"""Headless Chrome: update delivery (audit slice ZP-P11, covers the behaviour of PR 97).

Run: python3 -I scripts/browser/test_update_delivery.py   (needs Chrome; CHROME=path to override)
1. Clean page: an old copy (release A) is open, release B is published, the page returns to the app:
   it moves to B (version line, cache, reload) with no tap.
2. Page with typed text (also after switching tabs and back): same publish. The page is NOT reloaded, the typed text is still there, the page still
   runs release A's files (no mix), "Update ready" shows and both caches are kept.
3. The text is cleared and the person leaves the app: the page moves to B and the old cache is removed.
Runs 2 and 3 four times: with the Settings calendar form, with the Today quick add (ZP-UI3: the to-do field), and with the
add line of the Shopping list on the Lists tab (ZP-UI4), and with the News search box (ZP-UI5; the text also survives a tab switch). The clean-page run also stores saved news stories and an older-shaped
watch list before the update and reads them back, and opens News Saved and More, after it (ZP-UI5).
ZP-UI4b: the existing user also has a removed task and a removed event (a \"del\" op); the Bin shows them, the live items are unchanged, opening the Bin writes nothing.
ZP-UI6 adds two scenarios: update-unsaved-first-run (a city typed in the first run, also across a tab switch, is never
reloaded away) and update-existing-user (an install with cards, a place, lists, events, saved stories and a watch list
gets the new release: every stored value is byte-identical, Today opens and not the first run, and an older store
without a quiz record is migrated to "none" and is never sent to the first run).
"""
import json
import os
import shutil
import time
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

MARK = 'window.__zpRelease = "B";'
# In-page condition wait (ZP-FLAKE1): the page is read when it is ready, never after a guessed time.
UNTIL = "const until = async (f, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 50)); } return f(); };"
TYPED = "typed-by-the-test"
OPEN_FORM = """(async () => {
  %s
  location.hash = '#/settings';
  const add = await until(() => document.querySelector('[data-cal-add] [data-act=add]'));
  if (!add) return 'no add button';
  add.click();
  return await until(() => document.querySelector('#calendars input[type=text]')) ? 'ok' : 'no input';
})()""" % UNTIL
TYPE = f"""(() => {{
  const i = document.querySelector('#calendars input[type=text]');
  i.focus();
  i.value = {TYPED!r};
  i.dispatchEvent(new Event('input', {{bubbles: true}}));
  i.dispatchEvent(new Event('change', {{bubbles: true}}));
  return !!document.querySelector("[data-dirty='1']");
}})()"""
CLEAR = """(() => {
  const i = document.querySelector('#calendars input[type=text]');
  i.value = '';
  i.dispatchEvent(new Event('input', {bubbles: true}));
  i.dispatchEvent(new Event('change', {bubbles: true}));
  return !document.querySelector("[data-dirty='1']");
})()"""
# The field the typed text goes in; the quick add on Today replaces the Settings field for the third scenario.
SETTINGS_FIELD = "#calendars input[type=text]"
QUICK_FIELD = "[data-cid=c-todo] .td-add input[type=text]"
LISTS_FIELD = "[data-cid=c-shopping] input[type=text]"
NEWS_FIELD = "#nws-q"
FIRST_FIELD = "#fr-city"
SEARCH_FIELD = "#set-q"   # ZP-UI7: the Settings search box
OPEN_SEARCH = """(async () => {
  %s
  location.hash = '#/settings';
  return await until(() => document.querySelector('#set-q')) ? 'ok' : 'no search box';
})()""" % UNTIL
# ZP-UI6: a fresh install runs the first run (quiz state pending). Walk to step 3, where the city is typed.
OPEN_FIRST = """(async () => {
  %s
  location.hash = '#/quiz';
  for (let i = 0; i < 2; i++) {
    const b = await until(() => document.querySelector('.fr [data-main]'));
    if (!b) return 'no first run';
    b.click();
    await until(() => document.querySelector('.fr [data-main]') !== b);   // the next step is drawn
  }
  return await until(() => document.querySelector(%r)) ? 'ok' : 'no city field';
})()""" % (UNTIL, FIRST_FIELD)
OPEN_NEWS = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  %s
  location.hash = '#/news';
  return await until(() => document.querySelector(%r)) ? 'ok' : 'no search box';
})()""" % (UNTIL, NEWS_FIELD)
OPEN_LISTS = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('todo'), mk('shopping')]});
  %s
  location.hash = '#/lists';
  return await until(() => document.querySelector(%r)) ? 'ok' : 'no add line';
})()""" % (UNTIL, LISTS_FIELD)
OPEN_TODAY = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  %s
  location.hash = '#/';
  return await until(() => document.querySelector(%r)) ? 'ok' : 'no quick add';
})()""" % (UNTIL, QUICK_FIELD)
# ZP-UI5: saved news stories and an older-shaped stocks list (no names, no indicator) are stored before the update and
# must open unchanged after it. Invented values only. The check reads them back through the new release's own modules.
SEED_PIECES = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('news'), mk('stocks', {size: 'full'})]});
  const P = await import('/js/lib/pieces.js');
  const saved = [{id: 'sv-test0001', url: 'https://www.bbc.co.uk/news/invented-1', feed: 'bbc-world', outlet: 'Invented Outlet', published: null, saved: '2026-12-01T10:00:00Z', title: 'Invented saved headline', summary: 'An invented summary.', note: 'my own note', tags: []}];
  const stocks = {schema: 1, picks: ['SAMPLEA', 'SAMPLEB'], days: {SAMPLEA: [['2026-12-01', 100.5], ['2026-12-02', 101.25], ['2026-12-03', 99.75]]}, last: null};
  await P.handle('p-c-news', 'news', 'doc').write({saved});
  await P.handle('p-c-stocks', 'stocks', 'doc').write(stocks);
  localStorage.setItem('zp-test-seed2', JSON.stringify({saved, picks: stocks.picks, days: stocks.days}));
  return 'ok';
})()"""
CHECK_PIECES = """(async () => {
  const seed = JSON.parse(localStorage.getItem('zp-test-seed2'));
  const P = await import('/js/lib/pieces.js');
  const n = await P.handle('p-c-news', 'news', 'doc').read();
  const s = await P.handle('p-c-stocks', 'stocks', 'doc').read();
  if (JSON.stringify(n.saved) !== JSON.stringify(seed.saved)) return 'saved stories changed: ' + JSON.stringify(n).slice(0, 200);
  if (JSON.stringify(s.picks) !== JSON.stringify(seed.picks) || JSON.stringify(s.days) !== JSON.stringify(seed.days)) return 'watch list changed: ' + JSON.stringify(s).slice(0, 200);
  return 'same';
})()"""
SHOW_SAVED = """(async () => {
  %s
  location.hash = '#/news';
  const tab = await until(() => document.querySelector('[data-tab=saved]')); if (!tab) return 'no Saved tab';
  tab.click();
  await until(() => document.querySelector('.nws-main') && document.querySelector('.nws-main').textContent.includes('Invented saved headline'));
  return document.querySelector('.nws-main').textContent.includes('Invented saved headline') ? 'ok' : document.querySelector('.nws-main').textContent.slice(0, 120);
})()""" % UNTIL
SHOW_STOCKS = """(async () => {
  %s
  location.hash = '#/more';
  await until(() => document.querySelectorAll('.page:not([hidden]) .stk-sym').length >= 2);
  const syms = [...document.querySelectorAll('.page:not([hidden]) .stk-sym')].map(e => e.firstChild.textContent);
  return syms.join();
})()""" % UNTIL
# Returning to the app: the page checks for a release on visibilitychange to visible.
RETURN = "document.dispatchEvent(new Event('visibilitychange')); true"
# Leaving the app with nothing unsaved: the page moves unseen. The state is faked for this one call.
LEAVE = """(() => {
  Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'});
  document.dispatchEvent(new Event('visibilitychange'));
  return true;
})()"""
STATE = """(async () => ({
  rel: window.__zpRelease || null,
  marker: window.__zpMarker || null,
  version: (document.getElementById('version') || {}).textContent || '',
  chip: !!document.getElementById('update-chip') && !document.getElementById('update-chip').hidden,
  caches: (await caches.keys()).filter(k => k.startsWith('myday-')).sort(),
  ctl: navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).searchParams.get('v') : null,
  typed: (document.querySelector('#calendars input[type=text]') || {}).value || null,
  app: await (await fetch('js/app.js', {cache: 'no-store'})).text().then(t => t.includes('__zpRelease')),
}))()"""


def return_until(cdp, expression, timeout=30, every=4):
    """Return to the app (the check runs on every return) and wait for `expression`; return again every `every` seconds until
    it holds or `timeout` passes. A person who sees no update opens the app again: the test does the same, no fixed wait."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        cdp.value(RETURN)
        got = h.wait_for(cdp, expression, timeout=min(every, max(1, deadline - time.time())))
        if got:
            return got
    return False


def boot(cdp, url, ver):
    cdp.call("Page.navigate", url=url)
    ready = h.wait_for(cdp, f"""(async () => {{
      const r = await navigator.serviceWorker.getRegistration();
      return !!(r && r.active && navigator.serviceWorker.controller && (await caches.keys()).includes('myday-{ver}'));
    }})()""", timeout=25)
    if not ready:   # first load: the worker claims the page; one reload gives a controlled page
        cdp.call("Page.reload")
        ready = h.wait_for(cdp, f"navigator.serviceWorker.controller !== null && document.getElementById('version').textContent.includes('{ver}')", timeout=20)
    return ready


def scenario(tmp, name, dirty, field=SETTINGS_FIELD):
    c = h.Checks(name)
    swap = lambda js: js.replace(SETTINGS_FIELD, field)
    dir_a, dir_b = Path(tmp) / "a", Path(tmp) / "b"
    ver_a = h.build_release(dir_a)
    ver_b = h.build_release(dir_b, mutate=MARK)
    c.ok(ver_a != ver_b, "two different releases built")
    srv = h.Server(dir_a)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(boot(cdp, srv.url, ver_a), "old copy installed and controlled by its worker")
        h.wait_for(cdp, f"document.getElementById('version').textContent.includes('{ver_a}')")
        cdp.value("window.__zpMarker = 'still-here'")
        if dirty:
            if field == NEWS_FIELD:
                c.ok(cdp.value(OPEN_NEWS, wait=True) == "ok", "News search box shown")
            elif field == LISTS_FIELD:
                c.ok(cdp.value(OPEN_LISTS, wait=True) == "ok", "Lists add line shown")
            elif field == FIRST_FIELD:
                c.ok(cdp.value(OPEN_FIRST, wait=True) == "ok", "first run step 3 shown")
            elif field == SEARCH_FIELD:
                c.ok(cdp.value(OPEN_SEARCH, wait=True) == "ok", "Settings search box shown")
            elif field == QUICK_FIELD:
                c.ok(cdp.value(OPEN_TODAY, wait=True) == "ok", "Today quick add shown")
            else:
                c.ok(cdp.value(OPEN_FORM, wait=True) == "ok", "settings form opened")
            c.ok(cdp.value(swap(TYPE)) is True, "typed text marks the page unsaved")
            # ZP-UI2: leave through the tabs and come back; the text is kept and the page keeps its state.
            away = "lists" if field == NEWS_FIELD else "news"
            cdp.value("location.hash = '#/%s'; true" % away)
            h.settle(cdp, 400)
            c.ok(cdp.value("document.querySelector('.tab[aria-current=page]').dataset.nav") == "/" + away, "%s is the open tab" % away)
            cdp.value("location.hash = '#/' + %r; true" % {QUICK_FIELD: "", LISTS_FIELD: "lists", NEWS_FIELD: "news", FIRST_FIELD: "quiz"}.get(field, "settings"))
            h.settle(cdp, 400)
            back = cdp.value(swap(STATE), wait=True) or {}
            c.ok(back.get("typed") == TYPED, "text typed before switching tabs is still there after coming back", str(back))
        if not dirty:
            c.ok(cdp.value(SEED_PIECES, wait=True) == "ok", "saved news stories and an older-shaped watch list stored before the update")
        srv.root = str(dir_b)   # publish release B
        if not dirty:
            moved = return_until(cdp, "window.__zpRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % ver_b, timeout=40)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(bool(moved), "clean page moved to the new release by itself", str(s))
            c.ok(s.get("marker") is None, "page was reloaded", str(s))
            c.ok(s.get("caches") == [f"myday-{ver_b}"], "only the new release cache is left", str(s))
            same = cdp.value(CHECK_PIECES, wait=True)
            c.ok(same == "same", "after the update the saved stories and the watch list are stored exactly as before", str(same))
            shown = cdp.value(SHOW_SAVED, wait=True)
            c.ok(shown == "ok", "after the update News, Saved lists the saved story", str(shown))
            c.ok(cdp.value(SHOW_STOCKS, wait=True) == "SAMPLEA,SAMPLEB", "after the update More lists the stored watch list")
        else:
            return_until(cdp, "document.getElementById('update-chip') && !document.getElementById('update-chip').hidden", timeout=40)
            cdp.sleep(3500)   # longer than the worker's 1.5 s question to other windows
            s = cdp.value(swap(STATE), wait=True) or {}
            c.ok(s.get("marker") == "still-here", "page with typed text was not reloaded", str(s))
            c.ok(s.get("typed") == TYPED, "typed text is still there", str(s))
            c.ok(s.get("chip") is True, "Update ready is shown", str(s))
            c.ok(ver_a in s.get("version", ""), "version line still shows the old release", str(s))
            c.ok(s.get("ctl") == ver_a, "old worker still controls the page", str(s))
            c.ok(s.get("app") is False, "page still gets the old release files (no mix)", str(s))
            c.ok(s.get("caches") == sorted([f"myday-{ver_a}", f"myday-{ver_b}"]), "both release caches kept", str(s))
            c.ok(cdp.value(swap(CLEAR)) is True, "text cleared, page is clean")
            cdp.value(LEAVE)
            moved = h.wait_for(cdp, "window.__zpRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % ver_b, timeout=30)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(bool(moved), "once clean, the page moves to the new release", str(s))
            c.ok(s.get("caches") == [f"myday-{ver_b}"], "old release cache removed after the move", str(s))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    return c


# ZP-UI6: an existing install. Invented values only. Everything is written through the app's own modules, then the page
# is taken to Today so every card has mounted (lazy piece ids are written then), and a snapshot of every stored value is taken.
SEED_EXISTING = """(async () => {
  const st = await import('/js/lib/store.js');
  const L = await import('/js/lib/cal-log.js');
  const P = await import('/js/lib/pieces.js');
  st.set('quiz', {state: 'done', preset: 'morning', at: 1700000000000, sig: 'seed'});
  st.set('places', [{id: 'pl-seed1', name: 'Sampleville', lat: 10.12, lon: 20.43}]);
  const lay = st.get('layout');
  lay.cards.find((c) => c.type === 'weather').collapsed = true;
  lay.cards.find((c) => c.type === 'news').size = 'compact';
  st.set('layout', lay);
  const mk = (items) => items.reduce((log, item, i) => L.append(log, {op: 'add', id: 'ev-seed000' + i, item}), L.emptyLog());
  // One removed task and one removed event, as every earlier release stored them: a "del" op, nothing else (ZP-UI4b: they are the Bin).
  const gone = (log, id) => L.append(log, {op: 'del', id});
  await P.handle('p-c-todo', 'todo', 'log').write(gone(mk([{text: 'Invented task one', done: false}, {text: 'Invented task two', done: true}, {text: 'Invented task gone', done: false}]), 'ev-seed0002'));
  await P.handle('p-c-shopping', 'shopping', 'log').write(mk([{text: 'Invented item one', done: false}]));
  await P.handle('p-c-calendar', 'calendar', 'log').write(gone(mk([{title: 'Invented meeting', date: '2026-12-20', time: '09:30'}, {title: 'Invented event gone', date: '2026-12-21', time: '10:00'}]), 'ev-seed0001'));
  await P.handle('p-c-news', 'news', 'doc').write({saved: [{id: 'sv-seed0001', url: 'https://www.bbc.co.uk/news/invented-1', feed: 'bbc-world', outlet: 'Invented Outlet', published: null, saved: '2026-12-01T10:00:00Z', title: 'Invented saved headline', summary: 'An invented summary.', note: 'my own note', tags: []}]});
  await P.handle('p-c-stocks', 'stocks', 'doc').write({schema: 1, picks: ['SAMPLEA'], days: {SAMPLEA: [['2026-12-01', 100.5]]}, last: null});
  location.hash = '#/';
  await new Promise(r => setTimeout(r, 100));
  const end = Date.now() + 20000;
  while (Date.now() < end && document.querySelectorAll('.page:not([hidden]) .wcard').length < 6) await new Promise(r => setTimeout(r, 50));
  return document.querySelectorAll('.page:not([hidden]) .wcard').length;
})()"""
SNAPSHOT = """(async () => {
  const P = await import('/js/lib/pieces.js');
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
  const recs = (await P.allRecords()).map((r) => JSON.stringify(r)).sort();
  return {ls, recs};
})()"""
STATE_EXISTING = """(async () => ({
  hash: location.hash, quiz: !!document.querySelector('.qz'), fr: !!document.querySelector('.fr'),
  cards: document.querySelectorAll('.page:not([hidden]) .wcard').length,
  version: (document.getElementById('version') || {}).textContent || '',
  rel: window.__zpRelease || null,
  record: (await import('/js/lib/store.js')).get('quiz'),
}))()"""


def diff_snapshots(a, b, ignore=()):
    out = []
    for k in sorted(set(a["ls"]) | set(b["ls"])):
        if k in ignore:
            continue
        if a["ls"].get(k) != b["ls"].get(k):
            out.append(k)
    if sorted(a["recs"]) != sorted(b["recs"]):
        out.append("pieces: %s vs %s" % ([r[:80] for r in set(a["recs"]) - set(b["recs"])], [r[:80] for r in set(b["recs"]) - set(a["recs"])]))
    return out


def existing_user(tmp):
    name = "update-existing-user"
    c = h.Checks(name)
    dir_a, dir_b = Path(tmp) / "a", Path(tmp) / "b"
    old = os.environ.get("OLD_SITE")   # a site/ folder of an older release (the real update); CI builds both from this tree
    if old:
        shutil.copytree(old, dir_a)
        mod = h._manifest_module()
        mod.SITE = dir_a
        m = mod.compute()
        (dir_a / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
        ver_a = m["version"]
    else:
        ver_a = h.build_release(dir_a)
    ver_b = h.build_release(dir_b, mutate=MARK)
    c.ok(ver_a != ver_b, "two different releases built" + (" (A is the older tree in OLD_SITE)" if old else " (both from this tree)"))
    srv = h.Server(dir_a)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(boot(cdp, srv.url, ver_a), "old copy installed and controlled by its worker")
        h.wait_for(cdp, f"document.getElementById('version').textContent.includes('{ver_a}')")
        n = cdp.value(SEED_EXISTING, wait=True)
        h.settle(cdp, 1500)   # every card has mounted: lazy piece ids are written then, before the snapshot
        c.ok(isinstance(n, int) and n >= 6, "an existing install: cards, a place, lists, events, saved stories and a watch list are stored and Today shows", str(n))
        before = cdp.value(SNAPSHOT, wait=True)
        c.ok(len(before["recs"]) >= 5, "the snapshot holds every stored piece", str(len(before["recs"])))
        srv.root = str(dir_b)
        moved = return_until(cdp, "window.__zpRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % ver_b, timeout=40)
        c.ok(bool(moved), "the clean page moved to the new release")
        h.settle(cdp, 1000)
        s = cdp.value(STATE_EXISTING, wait=True)
        c.ok(s["hash"] in ("", "#/") and not s["quiz"] and not s["fr"] and s["cards"] >= 6, "after the update Today opens, not the first run", str(s))
        c.ok(s["record"] == {"state": "done", "preset": "morning", "at": 1700000000000, "sig": "seed"}, "the quiz record is untouched", str(s["record"]))
        after = cdp.value(SNAPSHOT, wait=True)
        d = diff_snapshots(before, after)
        c.ok(not d, "every stored value is byte-identical after the update (all local keys and every piece)", str(d))
        # ZP-UI7: the new Settings screen shows the stored values, and opening it writes nothing.
        cdp.value("location.hash = '#/settings'; true")
        h.wait_for(cdp, "document.querySelectorAll('.set-row').length === 8", timeout=15)
        h.settle(cdp, 400)
        rows = cdp.value("Object.fromEntries([...document.querySelectorAll('.set-li')].map((l) => [l.querySelector('.set-label').textContent, l.querySelector('.set-value').textContent]))")
        c.ok(rows.get("Weather places") == "1 place" and rows.get("Set up Home again") == "Done", "after the update the Settings rows show the stored place and quiz state", str(rows))
        type_into = cdp.value("(() => { const i = document.querySelector('#set-q'); i.value = 'cal'; i.dispatchEvent(new Event('input', {bubbles: true})); return document.querySelectorAll('.set-li:not([hidden])').length; })()")
        c.ok(type_into == 2, "after the update the Settings search filters the rows", str(type_into))
        cdp.value("(() => { const i = document.querySelector('#set-q'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})); location.hash = '#/'; return true; })()")
        h.settle(cdp, 500)
        after_settings = cdp.value(SNAPSHOT, wait=True)
        d = diff_snapshots(before, after_settings)
        c.ok(not d, "opening and searching Settings wrote nothing (every stored value still byte-identical)", str(d))
        # ZP-UI4b: what an earlier release deleted is in the new Bin, the live items are untouched, and opening the Bin writes nothing.
        cdp.value("location.hash = '#/bin'; true")
        h.wait_for(cdp, "document.querySelectorAll('.bin-row').length === 2", timeout=15)
        binned = cdp.value("[...document.querySelectorAll('.bin-name')].map((e) => e.textContent.trim()).sort()")
        c.ok(binned == ["Invented event gone", "Invented task gone"], "after the update the Bin lists what the old release deleted", str(binned))
        live = cdp.value("(async () => { const L = await import('/js/lib/cal-log.js'); const P = await import('/js/lib/pieces.js'); const f = async (pid, ty) => L.fold(await P.handle(pid, ty, 'log').read()).map((x) => x.text || x.title); return [await f('p-c-todo', 'todo'), await f('p-c-shopping', 'shopping'), await f('p-c-calendar', 'calendar')]; })()", wait=True)
        c.ok(live == [["Invented task one", "Invented task two"], ["Invented item one"], ["Invented meeting"]], "the live items are exactly the ones before the update", str(live))
        cdp.value("location.hash = '#/'; true")
        h.settle(cdp, 400)
        after_bin = cdp.value(SNAPSHOT, wait=True)
        d = diff_snapshots(before, after_bin)
        c.ok(not d, "opening the Bin wrote nothing (every stored value still byte-identical)", str(d))
        # An older store without a quiz record (made before the quiz existed): migrated to "none", never sent to the first run.
        cdp.value("""(() => { const raw = JSON.parse(localStorage.getItem('myday.store')); delete raw.quiz; raw.schema = 12; localStorage.setItem('myday.store', JSON.stringify(raw)); return true; })()""")
        cdp.call("Page.navigate", url=srv.url + "?old=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.page:not([hidden]) .wcard').length > 0", timeout=20)
        h.settle(cdp, 800)
        s = cdp.value(STATE_EXISTING, wait=True)
        c.ok(s["hash"] in ("", "#/") and not s["fr"] and s["cards"] >= 6, "an older store with no quiz record opens Today, not the first run", str(s))
        c.ok(s["record"] == {"state": "none"}, "its quiz record becomes none", str(s["record"]))
        again = cdp.value(SNAPSHOT, wait=True)
        d = diff_snapshots(before, again, ignore=("myday.store",))
        c.ok(not d, "its pieces are byte-identical too", str(d))
        lay_a = json.loads(before["ls"]["myday.store"])["layout"]
        lay_b = json.loads(again["ls"]["myday.store"])["layout"]
        c.ok(lay_a == lay_b, "its layout is the same, card for card", str(lay_b)[:200])
        a_keys = json.loads(before["ls"]["myday.store"])
        b_keys = json.loads(again["ls"]["myday.store"])
        c.ok(all(a_keys[k] == b_keys[k] for k in a_keys if k not in ("quiz", "schema")), "every other stored key is the same", str([k for k in a_keys if k not in ("quiz", "schema") and a_keys[k] != b_keys.get(k)]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    return c


def main():
    tmp = tempfile.mkdtemp(prefix="zp-upd-")
    bad = 0
    try:
        for name, dirty, field in (("update-clean-page", False, SETTINGS_FIELD), ("update-unsaved-text", True, SETTINGS_FIELD), ("update-unsaved-quick-add", True, QUICK_FIELD), ("update-unsaved-lists-add-line", True, LISTS_FIELD), ("update-unsaved-news-search", True, NEWS_FIELD), ("update-unsaved-first-run", True, FIRST_FIELD), ("update-unsaved-settings-search", True, SEARCH_FIELD)):
            sub = Path(tmp) / name
            sub.mkdir()
            c = scenario(sub, name, dirty, field)
            print(f"{name}: {c.n - c.bad} of {c.n} checks passed")
            bad += c.bad
        sub = Path(tmp) / "update-existing-user"
        sub.mkdir()
        c = existing_user(sub)
        print(f"update-existing-user: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
