#!/usr/bin/env python3
"""Headless Chrome: update delivery (audit slice ZP-P11, covers the behaviour of PR 97).

Run: python3 -I scripts/browser/test_update_delivery.py   (needs Chrome; CHROME=path to override)
1. Clean page: an old copy (release A) is open, release B is published, the page returns to the app:
   it moves to B (version line, cache, reload) with no tap.
2. Page with typed text (also after switching tabs and back): same publish. The page is NOT reloaded, the typed text is still there, the page still
   runs release A's files (no mix), "Update ready" shows and both caches are kept.
3. The text is cleared and the person leaves the app: the page moves to B and the old cache is removed.
Runs 2 and 3 four times: with the Settings calendar form, with the Today quick add (ZP-UI3: the to-do field), and with the
add line of the Shopping list on the Lists tab (ZP-UI4), and with the News search box (ZP-UI5; the text also survives a tab switch).
"""
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

MARK = 'window.__zpRelease = "B";'
TYPED = "typed-by-the-test"
OPEN_FORM = """(async () => {
  location.hash = '#/settings';
  await new Promise(r => setTimeout(r, 500));
  const add = document.querySelector('[data-cal-add] [data-act=add]');
  if (!add) return 'no add button';
  add.click();
  await new Promise(r => setTimeout(r, 300));
  return document.querySelector('#calendars input[type=text]') ? 'ok' : 'no input';
})()"""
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
OPEN_NEWS = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  location.hash = '#/news';
  await new Promise(r => setTimeout(r, 1500));
  return document.querySelector(%r) ? 'ok' : 'no search box';
})()""" % NEWS_FIELD
OPEN_LISTS = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('todo'), mk('shopping')]});
  location.hash = '#/lists';
  await new Promise(r => setTimeout(r, 1500));
  return document.querySelector(%r) ? 'ok' : 'no add line';
})()""" % LISTS_FIELD
OPEN_TODAY = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  location.hash = '#/';
  await new Promise(r => setTimeout(r, 1200));
  return document.querySelector(%r) ? 'ok' : 'no quick add';
})()""" % QUICK_FIELD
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
            elif field == QUICK_FIELD:
                c.ok(cdp.value(OPEN_TODAY, wait=True) == "ok", "Today quick add shown")
            else:
                c.ok(cdp.value(OPEN_FORM, wait=True) == "ok", "settings form opened")
            c.ok(cdp.value(swap(TYPE)) is True, "typed text marks the page unsaved")
            # ZP-UI2: leave through the tabs and come back; the text is kept and the page keeps its state.
            away = "lists" if field == NEWS_FIELD else "news"
            cdp.value("location.hash = '#/%s'; true" % away)
            cdp.sleep(600)
            c.ok(cdp.value("document.querySelector('.tab[aria-current=page]').dataset.nav") == "/" + away, "%s is the open tab" % away)
            cdp.value("location.hash = '#/' + %r; true" % {QUICK_FIELD: "", LISTS_FIELD: "lists", NEWS_FIELD: "news"}.get(field, "settings"))
            cdp.sleep(600)
            back = cdp.value(swap(STATE), wait=True) or {}
            c.ok(back.get("typed") == TYPED, "text typed before switching tabs is still there after coming back", str(back))
        srv.root = str(dir_b)   # publish release B
        cdp.value(RETURN)
        if not dirty:
            moved = h.wait_for(cdp, "window.__zpRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % ver_b, timeout=30)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(bool(moved), "clean page moved to the new release by itself", str(s))
            c.ok(s.get("marker") is None, "page was reloaded", str(s))
            c.ok(s.get("caches") == [f"myday-{ver_b}"], "only the new release cache is left", str(s))
        else:
            h.wait_for(cdp, "document.getElementById('update-chip') && !document.getElementById('update-chip').hidden", timeout=20)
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


def main():
    tmp = tempfile.mkdtemp(prefix="zp-upd-")
    bad = 0
    try:
        for name, dirty, field in (("update-clean-page", False, SETTINGS_FIELD), ("update-unsaved-text", True, SETTINGS_FIELD), ("update-unsaved-quick-add", True, QUICK_FIELD), ("update-unsaved-lists-add-line", True, LISTS_FIELD), ("update-unsaved-news-search", True, NEWS_FIELD)):
            sub = Path(tmp) / name
            sub.mkdir()
            c = scenario(sub, name, dirty, field)
            print(f"{name}: {c.n - c.bad} of {c.n} checks passed")
            bad += c.bad
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
