#!/usr/bin/env python3
"""Headless Chrome: update delivery of the tales section (slice NR-2).

Run: python3 -I scripts/browser/test_tales_update.py   (needs Chrome; CHROME=path to override)
1. Clean /tales/ page: an old copy (release A) is open, release B is published, the page returns to the app:
   it moves to B by itself (version line, cache, reload).
2. /tales/ page with typed text: same publish. The page is NOT reloaded, the typed text is still there, it still
   runs release A's files, "Update ready" shows, both caches are kept. Once the text is cleared and the person
   leaves, it moves to B and the old cache is removed.
3. A Zimpost window and a /tales/ window with typed text are open at once. A Zimpost release is published: the
   Zimpost window moves to it anyway (an open tales window never holds back a Zimpost update), and the tales
   window keeps its text and its release.
"""
import json
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

ROOT = h.ROOT
TALES_MARK = 'window.__talesRelease = "B";'
ZP_MARK = 'window.__zpRelease = "B";'
TYPED = "typed-by-the-test"
# TYPE is retried by h.wait_for: the page module may attach its input listener after the worker is ready.
TYPE = f"""(() => {{
  const i = document.getElementById('wish-input');
  if (!i) return false;
  i.focus();
  i.value = {TYPED!r};
  i.dispatchEvent(new Event('input', {{bubbles: true}}));
  return i.dataset.dirty === '1';
}})()"""
CLEAR = """(() => {
  const i = document.getElementById('wish-input');
  i.value = '';
  i.dispatchEvent(new Event('input', {bubbles: true}));
  return i.dataset.dirty === undefined;
})()"""
RETURN = "document.dispatchEvent(new Event('visibilitychange')); true"
# The first window is in the background once a second window opens: say it is visible again.
RETURN_SHOWN = """(() => {
  Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'visible'});
  document.dispatchEvent(new Event('visibilitychange'));
  return true;
})()"""
LEAVE = """(() => {
  Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'});
  document.dispatchEvent(new Event('visibilitychange'));
  return true;
})()"""
STATE = """(async () => ({
  rel: window.__talesRelease || null,
  marker: window.__talesMarker || null,
  version: (document.getElementById('version') || {}).textContent || '',
  chip: !!document.getElementById('update-chip') && !document.getElementById('update-chip').hidden,
  caches: (await caches.keys()).filter(k => k.startsWith('tales-rel-')).sort(),
  ctl: navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).searchParams.get('v') : null,
  typed: (document.getElementById('wish-input') || {}).value || null,
  app: await (await fetch('js/app.js', {cache: 'no-store'})).text().then(t => t.includes('__talesRelease')),
}))()"""


def build(dest, tales_mark=None, zp_mark=None):
    """Copy site/ to dest, optionally mark the tales or the Zimpost app.js, rebuild both release lists."""
    dest = Path(dest)
    shutil.copytree(ROOT / "site", dest)
    if tales_mark:
        p = dest / "tales" / "js" / "app.js"
        p.write_text(p.read_text() + "\n" + tales_mark + "\n")
    if zp_mark:
        p = dest / "js" / "app.js"
        p.write_text(p.read_text() + "\n" + zp_mark + "\n")
    zp = h._manifest_module()
    zp.SITE = dest
    zm = zp.compute()
    (dest / "asset-manifest.json").write_text(json.dumps(zm, indent=1) + "\n")
    import importlib.util
    spec = importlib.util.spec_from_file_location("tales_build", ROOT / "scripts" / "tales" / "build_manifest.py")
    tb = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tb)
    tm = tb.compute(dest / "tales")
    (dest / "tales" / "asset-manifest.json").write_text(json.dumps(tm, indent=1) + "\n")
    return zm["version"], tm["version"]


def boot(cdp, url, ver, cache_prefix):
    cdp.call("Page.navigate", url=url)
    probe = f"""(async () => {{
      const r = await navigator.serviceWorker.getRegistration(location.href);
      const c = navigator.serviceWorker.controller;
      const own = location.pathname.startsWith('/tales/') ? !!c && c.scriptURL.includes('/tales/sw.js') : !!c;
      return !!(r && r.active && own && (await caches.keys()).includes('{cache_prefix}{ver}'));
    }})()"""
    ready = h.wait_for(cdp, probe, timeout=25)
    if not ready:
        cdp.call("Page.reload")
        ready = h.wait_for(cdp, probe, timeout=20)
    return ready


def tales_scenario(tmp, name, dirty):
    c = h.Checks(name)
    _, ta = build(Path(tmp) / "a")
    _, tb = build(Path(tmp) / "b", tales_mark=TALES_MARK)
    c.ok(ta != tb, "two different tales releases built")
    srv = h.Server(Path(tmp) / "a")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(boot(cdp, srv.url + "tales/", ta, "tales-rel-"), "old copy installed and controlled by its own worker")
        c.ok(bool(h.wait_for(cdp, f"document.getElementById('version').textContent.includes('{ta}')")), "version line shows release A")
        cdp.value("window.__talesMarker = 'still-here'")
        if dirty:
            c.ok(h.wait_for(cdp, TYPE, timeout=20) is True, "typed text marks the page unsaved")
        srv.root = str(Path(tmp) / "b")
        cdp.value(RETURN)
        if not dirty:
            moved = h.wait_for(cdp, "window.__talesRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % tb, timeout=30)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(bool(moved), "clean page moved to the new release by itself", str(s))
            c.ok(s.get("marker") is None, "page was reloaded", str(s))
            c.ok(s.get("caches") == [f"tales-rel-{tb}"], "only the new release cache is left", str(s))
        else:
            h.wait_for(cdp, "document.getElementById('update-chip') && !document.getElementById('update-chip').hidden", timeout=20)
            cdp.sleep(3500)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(s.get("marker") == "still-here", "page with typed text was not reloaded", str(s))
            c.ok(s.get("typed") == TYPED, "typed text is still there", str(s))
            c.ok(s.get("chip") is True, "Update ready is shown", str(s))
            c.ok(ta in s.get("version", ""), "version line still shows the old release", str(s))
            c.ok(s.get("ctl") == ta, "old worker still controls the page", str(s))
            c.ok(s.get("app") is False, "page still gets the old release files (no mix)", str(s))
            c.ok(s.get("caches") == sorted([f"tales-rel-{ta}", f"tales-rel-{tb}"]), "both release caches kept", str(s))
            c.ok(cdp.value(CLEAR) is True, "text cleared, page is clean")
            cdp.value(LEAVE)
            moved = h.wait_for(cdp, "window.__talesRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % tb, timeout=30)
            s = cdp.value(STATE, wait=True) or {}
            c.ok(bool(moved), "once clean, the page moves to the new release", str(s))
            c.ok(s.get("caches") == [f"tales-rel-{tb}"], "old release cache removed after the move", str(s))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    return c


def port_of(chrome):
    for a in chrome.args:
        if a.startswith("--remote-debugging-port="):
            return int(a.split("=", 1)[1])
    raise RuntimeError("no debugging port")


def zimpost_scenario(tmp):
    c = h.Checks("zimpost-not-held-by-tales")
    za, ta = build(Path(tmp) / "a")
    zb, tb = build(Path(tmp) / "b", zp_mark=ZP_MARK)
    c.ok(za != zb and ta == tb, "a Zimpost-only release was built (tales release unchanged)")
    srv = h.Server(Path(tmp) / "a")
    chrome, profile, cdp = h.start_chrome(375, 812)
    cdp2 = None
    try:
        c.ok(boot(cdp, srv.url, za, "myday-"), "Zimpost window installed and controlled")
        h.wait_for(cdp, f"document.getElementById('version').textContent.includes('{za}')")
        req = urllib.request.Request(f"http://127.0.0.1:{port_of(chrome)}/json/new?about:blank", method="PUT")
        with urllib.request.urlopen(req, timeout=10) as r:
            target = json.loads(r.read())
        cdp2 = h.CDP(target["webSocketDebuggerUrl"])
        cdp2.call("Page.enable")
        c.ok(boot(cdp2, srv.url + "tales/", ta, "tales-rel-"), "tales window installed and controlled")
        c.ok(h.wait_for(cdp2, TYPE, timeout=20) is True, "tales window holds typed text (unsaved)")
        cdp.value("window.__zpMarker = 'still-here'")
        srv.root = str(Path(tmp) / "b")
        moved = False
        for _ in range(4):   # a background window may need the return signal more than once
            cdp.value(RETURN_SHOWN)
            moved = h.wait_for(cdp, "window.__zpRelease === 'B' && document.getElementById('version').textContent.includes(%r)" % zb, timeout=15)
            if moved:
                break
            print("note: return signal sent again,", cdp.value("""(async () => { const r = await navigator.serviceWorker.getRegistration('/');
              return {waiting: !!(r && r.waiting), installing: !!(r && r.installing)}; })()""", wait=True))
        zs = cdp.value("""(async () => { const r = await navigator.serviceWorker.getRegistration('/');
          return {rel: window.__zpRelease || null, waiting: !!(r && r.waiting), installing: !!(r && r.installing),
                  active: r && r.active ? r.active.scriptURL.slice(-14) : null, vis: document.visibilityState,
                  version: (document.getElementById('version') || {}).textContent}; })()""", wait=True)
        c.ok(bool(moved), "the Zimpost window moved to its new release although a tales window has unsaved text", f"want {zb}: {zs}")
        s = cdp2.value(STATE, wait=True) or {}
        c.ok(s.get("typed") == TYPED and s.get("marker") is None, "the tales window kept its typed text", str(s))
        c.ok(s.get("ctl") == ta, "the tales window still runs its own release", str(s))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    return c


def main():
    tmp = tempfile.mkdtemp(prefix="tales-upd-")
    bad = 0
    try:
        runs = [("tales-update-clean-page", lambda d: tales_scenario(d, "tales-update-clean-page", False)),
                ("tales-update-unsaved-text", lambda d: tales_scenario(d, "tales-update-unsaved-text", True)),
                ("zimpost-not-held-by-tales", zimpost_scenario)]
        for name, fn in runs:
            sub = Path(tmp) / name
            sub.mkdir()
            c = fn(sub)
            print(f"{name}: {c.n - c.bad} of {c.n} checks passed")
            bad += c.bad
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
