#!/usr/bin/env python3
"""Headless Chrome: back up, then restore on an emptied phone (MP-3): a second, brand new browser profile.

Run: python3 -I scripts/browser/test_backup_empty.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves the sentence shown after the restore.
Compares the whole stored setup and every piece, not a list of expected names, so a forgotten setting shows. Left
out on purpose (LEFT_OUT): secrets, cached readings, drafts, per-card view state and one-day marks. Made-up data only.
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
import test_backup as tb

LEFT_OUT = ("schema", "secrets", "weather", "calcache", "hebcal", "draft.quick", "todaySnooze", "todayKept")

SEED = """(async () => {
  const st = await import('/js/lib/store.js'), places = await import('/js/lib/places.js'), pieces = await import('/js/lib/pieces.js');
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', ordered: true, cards: [mk('notes'), mk('weather'), mk('todo', {collapsed: true})]});
  places.add({name: 'Testville', lat: 10.5, lon: 20.25, country: 'Testland'});
  places.add({name: 'Sampleton', lat: 40.5, lon: 2.25, country: 'Testland'});
  places.move(places.list()[1].id, -1);   // the person's town is now Sampleton
  st.set('calendars', [{id: 'cal-t1', name: 'Family', colour: 'sky', kind: 'google', enabled: false}]);
  st.set('units', 'f');
  st.set('wxUnits', {temp: 'f', wind: 'kmh', pres: 'hPa', len: 'met'});
  st.set('fmt', {clock: '24', date: 'dm'});
  st.set('newsTextOnly', true);
  st.set('lang', 'en');
  st.set('foldS', {backup: 1, 'quiz-card': 0});
  st.set('foldN', {news: ['world:asia'], sports: ['4328']});
  st.set('quiz', {state: 'skipped', at: 1700000000000});
  for (let i = 0; i < 5; i++) await pieces.handle('p-t' + i, 'notes', 'doc').write({text: 'Seed note ' + i});
  return true;
})()"""

SNAP = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const all = JSON.parse(localStorage.getItem('myday.store') || '{}');
  const skip = %s;
  const store = Object.fromEntries(Object.entries(all).filter(([k]) => !skip.includes(k) && !k.startsWith('device.')).sort());
  return {store, pieces: (await p.allRecords()).map((r) => [r.pid, r.type, JSON.stringify(r.data)]).sort()};
})()""" % json.dumps(list(LEFT_OUT))


def boot(cdp, srv):
    cdp.call("Page.navigate", url=srv.url)
    return h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')", timeout=25)


def settings(cdp, srv):
    cdp.call("Page.navigate", url=srv.url + "?s#/settings")
    return h.wait_for(cdp, "!!document.querySelector('[data-bk-save]')", timeout=20)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-bke-")
    c = h.Checks("backup-empty")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(boot(cdp, srv), "first phone booted")
        c.ok(cdp.value(SEED, wait=True) is True, "seeded made-up data")
        c.ok(settings(cdp, srv), "Settings on the first phone")
        before = cdp.value(SNAP, wait=True)
        cdp.value(tb.HOOK)
        cdp.value("document.querySelector('[data-bk-save]').click(); true")
        saved = h.wait_for(cdp, "window.__saved", timeout=10)
        c.ok(bool(saved), "a backup file was made")
        h.stop_chrome(chrome, profile)          # the first phone is gone before the second one starts
        chrome, profile, cdp = h.start_chrome(375, 812)
        c.ok(boot(cdp, srv), "second, empty phone booted")
        empty = cdp.value(SNAP, wait=True)
        c.ok(not empty["pieces"] and not empty["store"].get("places"), "it starts empty", str(empty["store"].keys()))
        c.ok(settings(cdp, srv), "Settings on the empty phone")
        cdp.value(tb.PICK + "(" + json.dumps(saved) + ")", wait=True)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=8), "the confirm step shows")
        cdp.value("document.querySelector('[data-bk-go]').click(); true")
        c.ok(h.wait_for(cdp, "/^Restored/.test(document.querySelector('#bk-status').textContent)", timeout=10), "restore reports success")
        said = cdp.value("document.querySelector('#bk-status').textContent")
        c.ok("app key" in said and "calendar links" in said and "sign in" in said, "one sentence says what to enter again", said)
        shot = os.environ.get("SHOTS")
        if shot:
            cdp.value("document.querySelector('#bk-status').scrollIntoView({block: 'center'}); true")
            h.settle(cdp, 300, 6000)
            Path(shot, "restored-375.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        after = cdp.value(SNAP, wait=True)
        extra = [r for r in after["pieces"] if r not in before["pieces"]]
        lost = [r for r in before["pieces"] if r not in after["pieces"]]
        c.ok(not lost and len(before["pieces"]) >= 5, "every piece is back", f"{len(before['pieces'])} saved, lost {lost}")
        if extra:
            print("info backup-empty: the new phone also holds", str(extra)[:600])
        keys = sorted(set(before["store"]) | set(after["store"]))
        diff = [k for k in keys if before["store"].get(k) != after["store"].get(k)]
        c.ok(not diff, f"every stored choice is back ({len(keys)} names compared)", str([(k, before["store"].get(k), after["store"].get(k)) for k in diff])[:600])
        c.ok(after["store"]["place"]["name"] == "Sampleton", "the chosen town is the person's own", after["store"]["place"]["name"])
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
