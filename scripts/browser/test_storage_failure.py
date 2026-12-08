#!/usr/bin/env python3
"""Headless Chrome: storage failure (audit slice ZP-P11, covers the behaviour of PR 94).

Run: python3 -I scripts/browser/test_storage_failure.py   (needs Chrome; CHROME=path to override)
A write to localStorage throws (quota full, then blocked): the "Not saved" bar must show with the reason,
the value must stay in memory, and once storage works again the write is retried by itself and the bar goes.
Also the "Retry now" button, and the real stored value after the retry.
"""
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

BREAK = """(async (kind) => {
  window.__zpOrig = window.__zpOrig || Storage.prototype.setItem;
  window.__zpThrown = 0;
  Storage.prototype.setItem = function () {
    window.__zpThrown++;
    throw new DOMException('test', kind === 'full' ? 'QuotaExceededError' : 'SecurityError');
  };
  const s = await import('/js/lib/store.js');
  s.set('p11probe', 'value-' + kind);
  return s.get('p11probe');
})"""
HEAL = "(() => { Storage.prototype.setItem = window.__zpOrig; return true; })()"
BAR = """(() => {
  const b = document.querySelector('.save-bar');
  return b ? {hidden: b.hidden, text: b.textContent, shown: getComputedStyle(b).display !== 'none'} : null;
})()"""
STORED = """(() => {
  for (let i = 0; i < localStorage.length; i++) {
    const v = localStorage.getItem(localStorage.key(i));
    if (v && v.includes('p11probe')) return v.includes('value-%s');
  }
  return false;
})()"""


def run_case(c, cdp, kind, reason, via_button):
    got = cdp.value(BREAK + f"({kind!r})", wait=True)
    c.ok(got == f"value-{kind}", f"[{kind}] the value stays in memory when the write throws", str(got))
    c.ok((cdp.value("window.__zpThrown") or 0) >= 1, f"[{kind}] the write really threw")
    bar = h.wait_for(cdp, "(() => { const b = document.querySelector('.save-bar'); return b && !b.hidden; })()", timeout=5)
    state = cdp.value(BAR)
    c.ok(bool(bar) and state and state["shown"], f"[{kind}] the Not saved bar shows", str(state))
    c.ok(state and state["text"].startswith(f"Not saved, {reason}"), f"[{kind}] the bar says why ({reason})", str(state))
    c.ok(cdp.value(STORED % kind) is False, f"[{kind}] nothing reached the disk yet")
    thrown = cdp.value("window.__zpThrown")
    c.ok(cdp.value(HEAL) is True, f"[{kind}] storage works again")
    if via_button:
        cdp.value("document.querySelector('.save-bar button').click(); true")
    gone = h.wait_for(cdp, "document.querySelector('.save-bar').hidden", timeout=12)   # the app retries after 4 s by itself
    c.ok(bool(gone), f"[{kind}] the bar goes away " + ("after Retry now" if via_button else "by the automatic retry"), str(cdp.value(BAR)))
    c.ok(cdp.value(STORED % kind) is True, f"[{kind}] the retried write reached localStorage")
    cdp.value("""(async () => { const s = await import('/js/lib/store.js'); s.remove('p11probe'); })()""", wait=True)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-sto-")
    c = h.Checks("storage-failure")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.navigate", url=srv.url)
        c.ok(h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ') && !!document.querySelector('.save-bar')", timeout=25), "app booted with the save bar present")
        run_case(c, cdp, "full", "storage full", via_button=False)
        run_case(c, cdp, "blocked", "storage blocked", via_button=True)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
