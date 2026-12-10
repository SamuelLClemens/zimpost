#!/usr/bin/env python3
"""Headless Chrome: IndexedDB failure and storage robustness (slice ZP-B2).

Run: python3 -I scripts/browser/test_idb_failure.py   (needs Chrome; CHROME=path to override)
1. Persistent storage is asked for on the first save and navigator.storage.persisted() is true after it.
2. IndexedDB cannot be opened at all: a typed note stays readable from memory, the "Not saved" bar shows
   with the reason, and nothing is thrown at the page.
3. IndexedDB opens but every write throws: same result, and once it works again the write is retried.
4. A damaged myday.store (cannot be parsed) leaves a damaged copy with no secret member and no private
   calendar address in it, also for a copy an older release left behind. Typed text beside it is kept.
Assertions look at patterns and counts only; test values are made up and never printed.
"""
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

NOTE = "typed-note-marker-zp-b2"
BOOT = "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ') && !!document.querySelector('.save-bar')"
BAR = """(() => { const b = document.querySelector('.save-bar');
  return b ? {hidden: b.hidden, text: b.textContent, shown: getComputedStyle(b).display !== 'none'} : null; })()"""

# Installed before any page script runs.
NO_IDB = "indexedDB.open = function () { const r = {}; setTimeout(() => r.onerror && r.onerror(new Event('error')), 0); return r; };"
WRITE_THROWS = """(() => {
  window.__zpIdbBroken = true;
  const real = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) {
    if (window.__zpIdbBroken && a[1] === 'readwrite') throw new DOMException('test', 'QuotaExceededError');
    return real.apply(this, a);
  };
})();"""

WRITE = f"""(async () => {{
  const p = await import('/js/lib/pieces.js');
  const hd = p.handle('zp-b2-probe', 'note', 'doc');
  await hd.write({{ text: {NOTE!r} }});
  const back = await hd.read();
  return back && back.text === {NOTE!r};
}})()"""
UPDATE = f"""(async () => {{
  const p = await import('/js/lib/pieces.js');
  const hd = p.handle('zp-b2-probe2', 'note', 'doc');
  const d = await hd.update(() => ({{ text: {NOTE!r} }}));
  const back = await hd.read();
  return !!d && d.text === {NOTE!r} && back && back.text === {NOTE!r};
}})()"""
ON_DISK = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const all = await p.allRecords();
  return all.filter((r) => r.pid.startsWith('zp-b2-probe')).length;
})()"""
BAR_VISIBLE = "(() => { const b = document.querySelector('.save-bar'); return !!(b && !b.hidden); })()"


def start(c, srv, script=None):
    chrome, profile, cdp = h.start_chrome(375, 812)
    if script:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=script)
    cdp.call("Page.navigate", url=srv.url)
    c.ok(h.wait_for(cdp, BOOT, timeout=25), "app booted with the save bar present")
    return chrome, profile, cdp


SPY = """(() => { window.__zpPersistCalls = 0; const real = navigator.storage.persist.bind(navigator.storage);
  navigator.storage.persist = function () { window.__zpPersistCalls++; return real(); }; })();"""


def case_persist(c, srv):
    chrome, profile, cdp = start(c, srv, SPY)
    try:
        c.ok(cdp.value("window.__zpPersistCalls") == 0, "persistent storage is not asked for before a save")
        c.ok(cdp.value(WRITE, wait=True) is True, "[persist] first save works and reads back")
        got = h.wait_for(cdp, "navigator.storage.persisted()", timeout=8)
        if not got:
            # A real phone decides on engagement signals; this bare profile has none, so grant what a phone would.
            try:
                cdp.call("Browser.grantPermissions", permissions=["durableStorage"], origin=srv.url.rstrip("/"))
            except Exception as err:  # noqa: BLE001
                print("note: grantPermissions refused:", str(err)[:120])
            got = h.wait_for(cdp, "navigator.storage.persisted()", timeout=8)
        c.ok(cdp.value("window.__zpPersistCalls") == 1, "persist() was called once by the first save", str(cdp.value("window.__zpPersistCalls")))
        c.ok(cdp.value(UPDATE, wait=True) is True, "[persist] a second save works")
        c.ok(cdp.value("window.__zpPersistCalls") == 1, "persist() is not asked again on the second save")
        c.ok(got is True, "navigator.storage.persisted() is true after the first save", str(got))
        c.ok(cdp.value(ON_DISK, wait=True) == 2, "[persist] both pieces reached IndexedDB")
        c.ok(not cdp.value(BAR_VISIBLE), "[persist] no Not saved bar when saving works")
    finally:
        h.stop_chrome(chrome, profile)


def case_no_idb(c, srv):
    chrome, profile, cdp = start(c, srv, NO_IDB)
    try:
        c.ok(cdp.value(WRITE, wait=True) is True, "[no IndexedDB] the typed note is kept and reads back from memory")
        c.ok(cdp.value(UPDATE, wait=True) is True, "[no IndexedDB] an atomic update keeps the typed note too")
        c.ok(bool(h.wait_for(cdp, BAR_VISIBLE, timeout=6)), "[no IndexedDB] the Not saved bar shows")
        state = cdp.value(BAR) or {}
        c.ok(state.get("text", "").startswith("Not saved, storage blocked"), "[no IndexedDB] the bar says why", str(state))
        c.ok(cdp.value(ON_DISK, wait=True) == 2, "[no IndexedDB] both pieces are still listed for a backup (memory)")
    finally:
        h.stop_chrome(chrome, profile)


def case_write_throws(c, srv):
    chrome, profile, cdp = start(c, srv, WRITE_THROWS)
    try:
        c.ok(cdp.value(WRITE, wait=True) is True, "[writes throw] the typed note is kept and reads back")
        c.ok(bool(h.wait_for(cdp, BAR_VISIBLE, timeout=6)), "[writes throw] the Not saved bar shows")
        state = cdp.value(BAR) or {}
        c.ok(state.get("text", "").startswith("Not saved, storage full"), "[writes throw] the bar says storage full", str(state))
        cdp.value("window.__zpIdbBroken = false; true")
        cdp.value("document.querySelector('.save-bar button').click(); true")
        gone = h.wait_for(cdp, "document.querySelector('.save-bar').hidden", timeout=12)
        c.ok(bool(gone), "[writes throw] the bar goes away once the write is retried")
        c.ok(cdp.value(ON_DISK, wait=True) == 1, "[writes throw] the retried write is in IndexedDB")
    finally:
        h.stop_chrome(chrome, profile)


SEED = """(() => {
  const fakeKey = ['FAKE', 'APPKEY', '0123456789'].join('');
  const fakeLink = 'https://calendar.example.test/ical/x/' + ['private', 'abcdef0123456789'].join('-') + '/basic.ics';
  const secrets = '"secrets":{"appKey":"' + fakeKey + '","links":{"gmail":"' + fakeLink + '"}}';
  // Both are text that JSON.parse refuses, as a damaged store is.
  localStorage.setItem('myday.store', '{"schema":14,"note":"%(note)s",' + secrets + ',"tail":');
  localStorage.setItem('myday.store.damaged', '{"appKey":"' + fakeKey + '","x":"' + fakeLink + '"');
  localStorage.removeItem('myday.store.probe');
  return true;
})()""" % {"note": NOTE}
DAMAGED = """(() => {
  const d = localStorage.getItem('myday.store.damaged') || '';
  return {len: d.length, fakeKey: (d.match(/FAKEAPPKEY/g) || []).length, secretsMember: (d.match(/"secrets"\\s*:\\s*\\{/g) || []).length,
          privateAddr: (d.match(/private-|basic\\.ics|\\/ical\\//g) || []).length, note: d.includes('%s')};
})()""" % NOTE


def case_damaged(c, srv):
    chrome, profile, cdp = start(c, srv)
    try:
        cdp.value(SEED)
        cdp.call("Page.navigate", url=srv.url)
        c.ok(h.wait_for(cdp, BOOT, timeout=25), "[damaged] app booted again with a damaged store")
        d = cdp.value(DAMAGED) or {}
        c.ok(d.get("len", 0) > 0, "[damaged] a damaged copy exists", str(d))
        c.ok(d.get("fakeKey") == 0 and d.get("secretsMember") == 0 and d.get("privateAddr") == 0,
             "[damaged] the damaged copy holds no key value, no secrets member, no private calendar address", str(d))
        c.ok(d.get("note") is True, "[damaged] text typed beside the secrets is still in the damaged copy", str(d))
        c.ok(cdp.value("(() => { try { JSON.parse(localStorage.getItem('myday.store')); return true; } catch (e) { return false; } })()") is True,
             "[damaged] the live store starts fresh and valid")
    finally:
        h.stop_chrome(chrome, profile)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-idb-")
    c = h.Checks("idb-failure")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    try:
        case_persist(c, srv)
        case_no_idb(c, srv)
        case_write_throws(c, srv)
        case_damaged(c, srv)
    finally:
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
