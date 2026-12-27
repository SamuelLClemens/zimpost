#!/usr/bin/env python3
"""Headless Chrome: phones that installed Zimpost from an OLD configuration still reach the current release (ZP-UPD1).

Run: python3 -I scripts/browser/test_past_installs.py   (needs Chrome; CHROME=path to override)

Every past worker, page-side update script and manifest that a phone could hold is kept verbatim from git history in
scripts/browser/past/ (the file name carries the commit; CI has a shallow clone, so the files are committed, not read
from git). One scenario per distinct (worker, update script, manifest) combination:
  past-first-release    71d3a2b  worker 1 (takes over at install), update script 1, manifest "My Day"
  past-oauth-bypass     1b6b9e5  worker 2 (leaves /oauth alone), update script 1, manifest "My Day"
  past-checkup-shell    d6bed67  worker 3 (also caches ./checkup/), update script 1, manifest "Zimpost"
  past-hold-worker      5f7b651  worker 4 (a new release waits for a clean page), update script 2, manifest "Zimpost"
  past-lazy-maps        2b70089  worker 5 (map files fetched on demand), update script 2, manifest "Zimpost"
For each: install that configuration, store synthetic data (an old-shaped myday.store, extra local keys, an IndexedDB),
serve the CURRENT site, return to the app, then close the app and open it again if it did not move on its own.
Asserted: the current release is active (marker, version line, worker, only its cache left) and every stored value is
byte-identical (myday.store: every old key equal, only the schema number may rise).
The index page and app script of an old release are replaced by a small stub that calls the real old update script, so
the scenario exercises the old worker, the old update script and the old manifest, which decide update delivery.
"""
import json
import shutil
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

PAST = Path(__file__).resolve().parent / "past"
MARK = 'window.__zpRelease = "B";'

SCENARIOS = [
    ("past-first-release", "71d3a2b", "sw-71d3a2b.js", "update-71d3a2b.js", "manifest-71d3a2b.json"),
    ("past-oauth-bypass", "1b6b9e5", "sw-1b6b9e5.js", "update-71d3a2b.js", "manifest-71d3a2b.json"),
    ("past-checkup-shell", "d6bed67", "sw-d6bed67.js", "update-71d3a2b.js", "manifest-10fbd89.json"),
    ("past-hold-worker", "5f7b651", "sw-5f7b651.js", "update-5f7b651.js", "manifest-10fbd89.json"),
    ("past-lazy-maps", "2b70089", "sw-2b70089.js", "update-5f7b651.js", "manifest-10fbd89.json"),
]

INDEX = """<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Zimpost</title>
<link rel="manifest" href="manifest.webmanifest"></head><body>
<button id="update-chip" type="button" hidden>Update ready</button><span id="version">Version ...</span>
<script type="module" src="js/app.js"></script></body></html>
"""
APP = """import { initUpdates } from "./lib/update.js";
const line = document.getElementById("version");
initUpdates({
  onVersion: (v) => { if (v) line.textContent = "Version " + v; },
  onReady: () => { document.getElementById("update-chip").hidden = false; },
  isDirty: () => false,
});
"""

SEED = """(async () => {
  localStorage.setItem('myday.store', JSON.stringify({schema: 1, units: 'metric', city: 'Sampleville', notes: ['invented note one']}));
  localStorage.setItem('zp-past-seed-a', JSON.stringify({a: 1, b: ['x', 'y'], c: 'invented'}));
  localStorage.setItem('zp-past-seed-b', 'plain invented text');
  await new Promise((res, rej) => {
    const r = indexedDB.open('zp-past-test', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('rows', {keyPath: 'id'});
    r.onsuccess = () => {
      const tx = r.result.transaction('rows', 'readwrite');
      tx.objectStore('rows').put({id: 'r1', text: 'invented row one', n: 7});
      tx.objectStore('rows').put({id: 'r2', text: 'invented row two', n: 9});
      tx.oncomplete = () => { r.result.close(); res(); };
      tx.onerror = () => rej(tx.error);
    };
    r.onerror = () => rej(r.error);
  });
  return 'ok';
})()"""
SNAPSHOT = """(async () => {
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
  const rows = await new Promise((res, rej) => {
    const r = indexedDB.open('zp-past-test', 1);
    r.onsuccess = () => {
      const q = r.result.transaction('rows').objectStore('rows').getAll();
      q.onsuccess = () => { r.result.close(); res(JSON.stringify(q.result)); };
      q.onerror = () => rej(q.error);
    };
    r.onerror = () => rej(r.error);
  });
  return {ls, rows};
})()"""
STATE = """(async () => ({
  rel: window.__zpRelease || null,
  version: (document.getElementById('version') || {}).textContent || '',
  ctl: navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).searchParams.get('v') : null,
  waiting: await navigator.serviceWorker.getRegistration().then((r) => !!(r && r.waiting)),
  caches: (await caches.keys()).filter((k) => k.startsWith('myday-')).sort(),
}))()"""
RETURN = "document.dispatchEvent(new Event('visibilitychange')); true"


def make_old_site(dest, sw, upd, manifest):
    dest = Path(dest)
    (dest / "js" / "lib").mkdir(parents=True)
    (dest / "index.html").write_text(INDEX)
    (dest / "checkup").mkdir()   # workers 3 and later precache ./checkup/, the install fails without it
    (dest / "checkup" / "index.html").write_text(INDEX)
    (dest / "js" / "app.js").write_text(APP)
    shutil.copy(PAST / sw, dest / "sw.js")
    shutil.copy(PAST / upd, dest / "js" / "lib" / "update.js")
    shutil.copy(PAST / manifest, dest / "manifest.webmanifest")
    mod = h._manifest_module()
    mod.SITE = dest
    m = mod.compute()
    (dest / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
    return m["version"]


def boot(cdp, url, ver):
    cdp.call("Page.navigate", url=url)
    ready = h.wait_for(cdp, f"""(async () => {{
      const r = await navigator.serviceWorker.getRegistration();
      return !!(r && r.active && navigator.serviceWorker.controller && (await caches.keys()).includes('myday-{ver}'));
    }})()""", timeout=25)
    if not ready:
        cdp.call("Page.reload")
        ready = h.wait_for(cdp, "navigator.serviceWorker.controller !== null", timeout=20)
    return bool(ready)


MOVING = {"new", "installing", "installed", "activating"}   # worker states that are not final


def worker_took_over(watch, url, timeout=30):
    """Wait until no worker of this address is still new, installing, waiting or activating: with no window left, the
    browser promotes a waiting worker on its own, in its own time. `watch` is a blank tab with the ServiceWorker domain
    on; it is no window of the app, so it holds no worker back. Returns (settled, seconds waited, last states).
    Measured 2026-12-27 (Chrome 159, 56 waits): the promotion took 0.1 to 8.9 s. In 4 waits Chrome left the new worker
    waiting for as long as no window was open (150 s tried once); the page still reached the current release when it
    opened (4 of 4). So the wait is bounded: after `timeout` the page is opened anyway, and the checks after it decide,
    as they always did."""
    seen, start = {}, time.time()
    while True:
        for e in watch.events:
            if e.get("method") == "ServiceWorker.workerVersionUpdated":
                for v in e["params"]["versions"]:
                    if v.get("scriptURL", "").startswith(url):
                        seen[v["versionId"]] = v["status"]
        del watch.events[:]
        states = sorted(seen.values())
        if "activated" in states and not MOVING & set(states):
            return True, time.time() - start, states
        if time.time() - start > timeout:
            return False, time.time() - start, states
        watch.sleep(100)   # waits inside the blank tab, so the worker events keep arriving


def reopen(chrome, url):
    """Close the app tab and open the address again in a new tab (the phone: the app is closed, later opened).
    Between the two it waits for the real condition, not a fixed time: the waiting worker has taken over. A fixed pause
    opened the page before the promotion on a loaded machine, and that page was then held by the old worker."""
    port = next(a.split("=")[1] for a in chrome.args if a.startswith("--remote-debugging-port="))
    base = f"http://127.0.0.1:{port}"
    req = urllib.request.Request(f"{base}/json/new?about:blank", method="PUT")
    blank = json.loads(urllib.request.urlopen(req, timeout=10).read())
    watch = h.CDP(blank["webSocketDebuggerUrl"])
    watch.call("ServiceWorker.enable")
    tabs = json.loads(urllib.request.urlopen(f"{base}/json/list", timeout=5).read())
    for t in tabs:
        if t.get("url", "").startswith(url):
            urllib.request.urlopen(f"{base}/json/close/{t['id']}", timeout=5).read()
    settled, waited, states = worker_took_over(watch, url)   # no window is left: a waiting worker may take over now
    print(f"info reopen: {'the worker took over' if settled else 'NO worker took over'} after {waited:.1f} s with no window open (worker states: {', '.join(states) or 'none seen'})")
    req = urllib.request.Request(f"{base}/json/new?{url}", method="PUT")
    target = json.loads(urllib.request.urlopen(req, timeout=10).read())
    cdp = h.CDP(target["webSocketDebuggerUrl"])
    cdp.call("Page.enable")
    cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    watch.sock.close()
    urllib.request.urlopen(f"{base}/json/close/{blank['id']}", timeout=5).read()
    return cdp


FOLDS = {"news": ["world:asia", "places:pl-x"], "sports": ["4328"]}
READ_FOLDS = "(async () => (await import('/js/lib/store.js')).get('foldN'))()"


def next_release(c, chrome, cdp, srv, dir_c, ver_b):
    """Folded headings (foldN) written by the current release are unchanged after one more version bump."""
    cdp.value("(async () => (await import('/js/lib/store.js')).set('foldN', %s))()" % json.dumps(FOLDS), wait=True)
    stored = cdp.value("JSON.parse(localStorage.getItem('myday.store')).foldN")
    c.ok(stored == FOLDS, "the current release stores the folded headings", str(stored))
    ver_c = h.build_release(dir_c, mutate='window.__zpRelease = "C";')
    c.ok(ver_c != ver_b, "one more version bump")
    srv.root = str(dir_c)
    cdp.value(RETURN)
    moved = h.wait_for(cdp, "window.__zpRelease === 'C'", timeout=12)
    if not moved:
        cdp = reopen(chrome, srv.url)
        moved = h.wait_for(cdp, "window.__zpRelease === 'C'", timeout=25)
        if not moved:
            cdp.call("Page.reload")
            moved = h.wait_for(cdp, "window.__zpRelease === 'C'", timeout=25)
    c.ok(bool(moved), "the next release is running")
    got = cdp.value(READ_FOLDS, wait=True)
    c.ok(got == FOLDS, "foldN is unchanged after the next version", str(got))
    return cdp


def scenario(tmp, name, commit, sw, upd, manifest):
    c = h.Checks(name)
    dir_a, dir_b = Path(tmp) / "a", Path(tmp) / "b"
    ver_a = make_old_site(dir_a, sw, upd, manifest)
    ver_b = h.build_release(dir_b, mutate=MARK)
    c.ok(ver_a != ver_b, f"old configuration ({commit}) and the current release are different releases")
    srv = h.Server(dir_a)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(boot(cdp, srv.url, ver_a), "old copy installed and controlled by its old worker")
        h.wait_for(cdp, f"document.getElementById('version').textContent.includes('{ver_a}')")
        c.ok(cdp.value(SEED, wait=True) == "ok", "synthetic data stored (old-shaped myday.store, local keys, an IndexedDB)")
        before = cdp.value(SNAPSHOT, wait=True)
        srv.root = str(dir_b)   # publish the current release at the same address
        cdp.value(RETURN)
        moved = h.wait_for(cdp, "window.__zpRelease === 'B'", timeout=12)
        s = cdp.value(STATE, wait=True) or {}
        print(f"info {name}: after returning to the app the page {'moved by itself' if moved else 'kept the old release and waits (worker waiting: %s)' % s.get('waiting')}")
        if not moved:
            cdp = reopen(chrome, srv.url)
            moved = h.wait_for(cdp, "window.__zpRelease === 'B'", timeout=25)
            if not moved:
                cdp.call("Page.reload")
                moved = h.wait_for(cdp, "window.__zpRelease === 'B'", timeout=25)
        h.wait_for(cdp, f"document.getElementById('version') && document.getElementById('version').textContent.includes('{ver_b}')", timeout=20)
        s = cdp.value(STATE, wait=True) or {}
        c.ok(bool(moved), "the current release is running", str(s))
        c.ok(ver_b in s.get("version", ""), "the visible version line shows the current release", str(s))
        c.ok(s.get("ctl") == ver_b, "the current worker controls the page", str(s))
        c.ok(s.get("caches") == [f"myday-{ver_b}"], "only the current release cache is left", str(s))
        after = cdp.value(SNAPSHOT, wait=True)
        same_ls = all(after["ls"].get(k) == v for k, v in before["ls"].items() if k != "myday.store")
        c.ok(same_ls, "every other local key is byte-identical", str({k for k in before["ls"] if after["ls"].get(k) != before["ls"][k]}))
        old = json.loads(before["ls"]["myday.store"])
        new = json.loads(after["ls"].get("myday.store") or "{}")
        c.ok(all(new.get(k) == v for k, v in old.items() if k != "schema") and new.get("schema", 0) >= old["schema"],
             "the old-shaped store keeps every key (only the schema number may rise)", str(new)[:200])
        c.ok(after["rows"] == before["rows"], "the IndexedDB rows are byte-identical")
        if name == SCENARIOS[-1][0]:
            cdp = next_release(c, chrome, cdp, srv, Path(tmp) / "c", ver_b)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    return c


def main():
    tmp = tempfile.mkdtemp(prefix="zp-past-")
    bad = 0
    try:
        for name, commit, sw, upd, manifest in SCENARIOS:
            sub = Path(tmp) / name
            sub.mkdir()
            c = scenario(sub, name, commit, sw, upd, manifest)
            print(f"{name}: {c.n - c.bad} of {c.n} checks passed")
            bad += c.bad
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
