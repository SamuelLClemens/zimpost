#!/usr/bin/env python3
"""Headless Chrome: back up everything and restore (audit slice ZP-B1).

Run: python3 -I scripts/browser/test_backup.py   (needs Chrome; CHROME=path to override; SHOT=file.png saves the 375 px picture)
Seeds made-up data (never real data), saves a backup file through the Settings button, checks the file has no
key value and that no database named for the secret store was opened, then changes the data, restores from the
file with the confirm step, and checks every piece row came back and the secret store is untouched.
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

FAKE_KEY = "test-app-key-value-not-real"
SEED = """(async () => {
  const store = await import('/js/lib/store.js');
  const pieces = await import('/js/lib/pieces.js');
  store.set('layout', {schema: 1, mode: 'stack', cards: [
    {cid: 'c-notes', pieceId: null, type: 'notes', collapsed: false, size: 'compact', span: 1, config: {}},
    {cid: 'c-todo', pieceId: null, type: 'todo', collapsed: true, size: 'compact', span: 1, config: {}}]});
  store.set('places', [{id: 'pl-t1', name: 'Testville', lat: 10.5, lon: 20.25, country: 'Testland'}]);
  store.set('place', {id: 'pl-t1', name: 'Testville', lat: 10.5, lon: 20.25});
  store.set('calendars', [{id: 'cal-t1', name: 'Family', colour: 'sky', kind: 'link', enabled: true}]);
  store.set('units', 'f');
  for (let i = 0; i < 12; i++) await pieces.handle('p-t' + i, 'notes', 'doc').write({text: 'Seed <b>note</b> ' + i, n: [i, i * 2]});
  // A made-up secret in the secret store, put there by the test itself (the app code under test never reads it).
  await new Promise((res, rej) => {
    const r = indexedDB.open('zimpost-secrets', 1);
    r.onupgradeneeded = () => { for (const [n, k] of [['pending', 'state'], ['accounts', 'id'], ['keys', 'id']]) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, {keyPath: k}); };
    r.onsuccess = () => { const t = r.result.transaction('keys', 'readwrite'); t.objectStore('keys').put({id: 'app-key', value: '%s'}); t.oncomplete = () => { r.result.close(); res(); }; t.onerror = () => rej(t.error); };
    r.onerror = () => rej(r.error);
  });
  return true;
})()""" % FAKE_KEY

HOOK = """(() => {
  window.__opened = [];
  const o = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name, v) { window.__opened.push(name); return o.call(this, name, v); };
  window.__saved = null;
  const c = URL.createObjectURL;
  URL.createObjectURL = function (b) {   // the saved file, as base64 (a locked file is not text)
    const r = new FileReader(); r.onload = () => { window.__saved = r.result.slice(r.result.indexOf(',') + 1); }; r.readAsDataURL(b); return c.call(this, b); };
  Object.defineProperty(navigator, 'canShare', {value: undefined, configurable: true});
  HTMLAnchorElement.prototype.click = function () {};
  return true;
})()"""

SNAP = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const s = await import('/js/lib/store.js');
  const recs = (await p.allRecords()).sort((a, b) => a.pid.localeCompare(b.pid));
  return {pieces: recs.map((r) => [r.pid, r.type, JSON.stringify(r.data)]), layout: s.get('layout'), places: s.get('places'), calendars: s.get('calendars'), units: s.get('units')};
})()"""

PICK = """(async (text) => {
  const f = new File([text], 'b.json', {type: 'application/json'});
  const dt = new DataTransfer(); dt.items.add(f);
  const i = document.querySelector('[data-bk-file]'); i.files = dt.files;
  i.dispatchEvent(new Event('change', {bubbles: true}));
  return true;
})"""


PICK_BYTES = """(async (b64, to) => {
  const f = new File([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))], 'b.zplock');
  const dt = new DataTransfer(); dt.items.add(f);
  const i = document.querySelector(to); i.files = dt.files;
  i.dispatchEvent(new Event('change', {bubbles: true}));
  return true;
})"""


def click(cdp, selector):
    return cdp.value("document.querySelector(%s).click(); true" % json.dumps(selector))


def fill(cdp, selector, text):
    return cdp.value("document.querySelector(%s).value = %s; true" % (json.dumps(selector), json.dumps(text)))


def save_locked(cdp):
    """Make a locked backup with a new code through the Settings card. Returns (file as base64, code)."""
    cdp.value("window.__saved = null; true")
    click(cdp, "[data-bk-save]")
    code = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
    click(cdp, "[data-bk-stored]")
    fill(cdp, "[data-bk-a]", code)
    click(cdp, "[data-bk-lock]")
    h.wait_for(cdp, "!!document.querySelector('[data-bk-share]')", timeout=60)
    click(cdp, "[data-bk-share]")
    return h.wait_for(cdp, "window.__saved", timeout=15), code


def open_locked(cdp, saved, code, to="[data-bk-file]"):
    """Pick a locked file and type its code."""
    cdp.value("document.querySelector('#bk-status').textContent = ''; true")
    cdp.value(PICK_BYTES + "(%s, %s)" % (json.dumps(saved), json.dumps(to)), wait=True)
    h.wait_for(cdp, "!!document.querySelector('[data-bk-pass]')", timeout=10)
    fill(cdp, "[data-bk-pass]", code)
    click(cdp, "[data-bk-open]")


def main():
    tmp = tempfile.mkdtemp(prefix="zp-bk-")
    c = h.Checks("backup")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        c.ok(h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')", timeout=25), "app booted")
        c.ok(cdp.value(SEED, wait=True) is True, "seeded made-up data")
        before = cdp.value(SNAP, wait=True)
        c.ok(len(before["pieces"]) == 12, "12 seeded pieces", str(len(before["pieces"])))
        cdp.call("Page.navigate", url=srv.url + "#/settings")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-save]')", timeout=15), "the Back up everything card shows in Settings")
        cdp.value(HOOK)

        saved, code = save_locked(cdp)
        c.ok(bool(saved), "a backup file was produced")
        raw = base64.b64decode(saved)
        c.ok(raw.startswith(b"ZPLOCK01"), "the file is locked")
        c.ok(all(w not in raw for w in (b"Seed", b"Testville", b"Family", FAKE_KEY.encode(), code.encode())), "nothing saved, and not the code, can be read in the file")
        opened = cdp.value("window.__opened")
        c.ok("zimpost-secrets" not in opened, "the secret store was not opened during the backup", str(opened))
        # Change the data, then restore.
        cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'); const s = await import('/js/lib/store.js');
          await p.replaceAll([{pid: 'p-other', type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: 1, data: {text: 'other'}}]);
          s.set('places', []); s.remove('place'); s.set('layout', {schema: 1, mode: 'stack', cards: []}); return true; })()""", wait=True)
        changed = cdp.value(SNAP, wait=True)
        c.ok(len(changed["pieces"]) == 1, "data changed before the restore")

        # A bad file is refused and changes nothing.
        cdp.value(PICK + "(" + json.dumps('{"format":"nope"}') + ")", wait=True)
        c.ok(h.wait_for(cdp, "/not a Zimpost backup/.test(document.querySelector('#bk-status').textContent)", timeout=5), "a wrong file is refused in plain words")
        c.ok(cdp.value(SNAP, wait=True) == changed, "the refused file changed nothing")

        open_locked(cdp, saved, "not the code of this file")
        c.ok(h.wait_for(cdp, "/does not open this file/.test(document.querySelector('#bk-status').textContent)", timeout=20), "a wrong code is refused in plain words")
        c.ok(cdp.value(SNAP, wait=True) == changed, "the wrong code changed nothing")

        # A good file shows the preview first.
        open_locked(cdp, saved, code)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=30), "the preview and confirm button show")
        rows = cdp.value("[...document.querySelectorAll('.bk-table tbody tr')].map((r) => [...r.children].map((x) => x.textContent))")
        c.ok(rows and rows[0][1:] == ["1", "12"], "the preview shows current and file counts for pieces", str(rows))
        c.ok(cdp.value(SNAP, wait=True) == changed, "nothing changed before the confirm")
        shot = os.environ.get("SHOT")
        if shot:
            cdp.value("document.querySelector('#backup').scrollIntoView(); true")
            h.settle(cdp, 300, 8000)
            Path(shot).write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        c.ok(cdp.value("document.documentElement.scrollWidth <= 376"), "no sideways scroll at 375 px")
        cdp.value("""(() => { window.__opened.length = 0; document.querySelector('[data-bk-go]').click(); return true; })()""")
        c.ok(h.wait_for(cdp, "/^Restored/.test(document.querySelector('#bk-status').textContent)", timeout=10), "restore reports success")
        after = cdp.value(SNAP, wait=True)
        c.ok(after["pieces"] == before["pieces"], "all 12 piece rows restored exactly (100 percent)")
        c.ok(all(after[k] == before[k] for k in ("layout", "places", "calendars", "units")), "layout, places, calendars and settings restored")
        c.ok("zimpost-secrets" not in cdp.value("window.__opened"), "the secret store was not opened during the restore")
        left = cdp.value("""(async () => new Promise((res) => { const r = indexedDB.open('zimpost-secrets'); r.onsuccess = () => { const q = r.result.transaction('keys').objectStore('keys').get('app-key'); q.onsuccess = () => { r.result.close(); res(q.result && q.result.value); }; }; }))()""", wait=True)
        c.ok(left == FAKE_KEY, "the secret store still holds its value, untouched")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
