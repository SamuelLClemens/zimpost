#!/usr/bin/env python3
"""Headless Chrome: the locked backup, Check my backup, restore and the safety copies (MP-7).

Run: python3 -I scripts/browser/test_backup_lock.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves 375 px pictures of each new screen (light, dark, large text).
Made-up data only. A made-up code or phrase is typed; none is real.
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
from test_backup_voice import SNAP as AUDIO

SHOTS = os.environ.get("SHOTS")

VOICE = """(async () => {
  const p = await import('/js/lib/pieces.js'), nd = await import('/js/lib/note-doc.js');
  const clip = (id, seed) => ({id, type: 'audio/mp4', ms: 5000, created: 1,
    blob: new Blob([Uint8Array.from({length: 40000}, (_, i) => (i * 7 + seed) % 256)], {type: 'audio/mp4'})});
  let d = nd.save(nd.emptyDoc(), 'nt-a', 'With voice', 0);
  d = nd.addClip(d, 'nt-a', clip('cl-1', 1));
  const all = await p.allRecords();
  all.push({pid: 'p-voice', type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: 1, data: d});
  return p.replaceAll(all);
})()"""

# Every piece and the setup, as text that can be compared.
ALL = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const s = JSON.parse(localStorage.getItem('myday.store') || '{}');
  const recs = (await p.allRecords()).map((r) => [r.pid, r.type, JSON.stringify(r.data)]).sort();
  return JSON.stringify([recs, s.layout, s.places || [], s.calendars || [], s.units || null]);
})()"""

DROP_COPIES = "new Promise((res) => { const r = indexedDB.deleteDatabase('zimpost-safety'); r.onsuccess = r.onerror = () => res(true); })"
ADD_NOTE = """(async () => { const p = await import('/js/lib/pieces.js');
  await p.handle('p-later', 'notes', 'doc').write({text: 'Written after the backup'}); return true; })()"""
STORED = "Object.values(localStorage).join(' ')"
PV_SEED = """(async () => { const v = await import('/js/lib/private-vault.js');
  await v.setup('2468');
  await v.update((d) => ({...d, entries: [{id: 'e1', layer: 'mood', date: '2026-12-01', kind: 'Good', note: 'MARKERprivate'}]}));
  return true; })()"""
PV_MORE = """(async () => { const v = await import('/js/lib/private-vault.js');
  await v.unlock('1357');
  await v.update((d) => ({...d, entries: [{...d.entries[0], note: 'changed here'}, {id: 'e2', layer: 'habits', date: '2026-12-02', kind: 'Water', note: ''}]}));
  v.lock(); return true; })()"""
PV_READ = """(async () => { const v = await import('/js/lib/private-vault.js');
  const r = await v.copy('1357'); return r.ok ? r.data.entries.map((e) => e.id + ':' + e.note).join() : 'locked out'; })()"""


def status(cdp, pattern, timeout=40):
    return h.wait_for(cdp, "/%s/.test(document.querySelector('#bk-status').textContent)" % pattern, timeout=timeout)


def shot(c, cdp, name, selector="#backup"):
    """A 375 px picture of one step, in light, dark and with large text; no sideways scroll in any."""
    for mode, scheme, size in (("light", "light", ""), ("dark", "dark", ""), ("large", "light", "150%")):
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
        cdp.value("document.documentElement.style.fontSize = %s; document.querySelector(%s).scrollIntoView(); true" % (json.dumps(size), json.dumps(selector)))
        h.settle(cdp, 250, 6000)
        c.ok(cdp.value("document.documentElement.scrollWidth <= 376"), f"{name} ({mode}): no sideways scroll at 375 px")
        if SHOTS:
            Path(SHOTS, f"{name}-{mode}-375.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
    cdp.value("document.documentElement.style.fontSize = ''; true")


def settings(cdp, srv, tag):
    cdp.call("Page.navigate", url=srv.url + f"?{tag}#/settings")
    ok = h.wait_for(cdp, "location.search === '?%s' && !!document.querySelector('[data-bk-save]')" % tag, timeout=25)
    cdp.value(tb.HOOK)
    return ok


def private_layers(c, srv, chrome, profile, cdp):
    """D4: the switch, then a clean phone, then a phone that already has private layers."""
    c.ok(cdp.value(PV_SEED, wait=True) is True, "made-up private entry on this phone")
    c.ok(settings(cdp, srv, "p"), "Settings for the private layers file")
    tb.click(cdp, "[data-bk-save]")
    code = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
    tb.click(cdp, "[data-bk-stored]")
    c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-pv]') && !document.querySelector('[data-bk-pv]').checked", timeout=10), "the switch is there and off")
    c.ok(cdp.value("[...document.querySelectorAll('.bk-show')].every((l) => { const b = l.querySelector('input').getBoundingClientRect(); return b.width <= 28 && b.height <= 28 && l.getBoundingClientRect().height >= 44; })"), "normal checkboxes inside 44 px rows")
    tb.fill(cdp, "[data-bk-a]", code)
    cdp.value("document.querySelector('[data-bk-pv]').click(); true")
    tb.fill(cdp, "[data-bk-pin]", "9999")
    shot(c, cdp, "12-private-switch", "#bk-flow")
    tb.click(cdp, "[data-bk-lock]")
    c.ok(status(cdp, "That PIN did not work", 20) and cdp.value("!document.querySelector('[data-bk-share]')"), "a wrong PIN makes no file")
    tb.fill(cdp, "[data-bk-pin]", "2468")
    cdp.value("window.__saved = null; true")
    tb.click(cdp, "[data-bk-lock]")
    c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-share]')", timeout=60), "locked with the private layers")
    tb.click(cdp, "[data-bk-share]")
    saved = h.wait_for(cdp, "window.__saved", timeout=15)
    tb.click(cdp, "[data-bk-save]")
    h.wait_for(cdp, "!!document.querySelector('[data-bk-stored]')", timeout=10)
    tb.click(cdp, "[data-bk-stored]")
    c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-pv]') && !document.querySelector('[data-bk-pv]').checked", timeout=10), "the switch is off again next time")

    h.stop_chrome(chrome, profile)
    chrome, profile, cdp = h.start_chrome(375, 812)

    def open_and_replace(tag):
        c.ok(settings(cdp, srv, tag), "Settings on the other phone")
        tb.open_locked(cdp, saved, code)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=40), "preview")
        c.ok("also holds private layers" in cdp.value("document.querySelector('#bk-preview').textContent"), "the preview says what the file holds")
        tb.click(cdp, "[data-bk-go]")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-pv-add]')", timeout=40), "the private step follows the restore")

    open_and_replace("q")
    tb.fill(cdp, "[data-bk-pin]", "1357")
    tb.fill(cdp, "[data-bk-pin2]", "1358")
    tb.click(cdp, "[data-bk-pv-add]")
    c.ok(status(cdp, "The two PINs differ", 10), "a typing slip in the new PIN is caught")
    tb.fill(cdp, "[data-bk-pin2]", "1357")
    shot(c, cdp, "13-private-new-pin", "#bk-preview")
    tb.click(cdp, "[data-bk-pv-add]")
    c.ok(status(cdp, "Private entries added: 1", 20), "added on the clean phone")
    c.ok(cdp.value(PV_READ, wait=True) == "e1:MARKERprivate", "vault to vault under the new PIN")

    c.ok(cdp.value(PV_MORE, wait=True) is True, "this phone's private layers change")
    open_and_replace("r")
    c.ok(cdp.value("!document.querySelector('[data-bk-pin2]')"), "an existing vault asks for its own PIN only")
    tb.fill(cdp, "[data-bk-pin]", "9999")
    tb.click(cdp, "[data-bk-pv-add]")
    c.ok(status(cdp, "That PIN did not work", 20), "a wrong PIN adds nothing")
    tb.fill(cdp, "[data-bk-pin]", "1357")
    shot(c, cdp, "14-private-existing", "#bk-preview")
    tb.click(cdp, "[data-bk-pv-add]")
    c.ok(status(cdp, "Private entries added: 0", 20), "nothing was missing")
    c.ok("nothing changed" not in cdp.value("document.querySelector('#bk-status').textContent"), "no claim that nothing changed beside the private count")
    c.ok(cdp.value(PV_READ, wait=True) == "e1:changed here,e2:", "what was on the phone is neither replaced nor removed")
    open_and_replace("s")
    tb.click(cdp, "[data-bk-pv-skip]")
    c.ok(status(cdp, "were left out", 10), "they can be left out")
    return chrome, profile, cdp


def main():
    tmp = tempfile.mkdtemp(prefix="zp-bkl-")
    c = h.Checks("backup-lock")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    if SHOTS:
        Path(SHOTS).mkdir(parents=True, exist_ok=True)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        c.ok(settings(cdp, srv, "a"), "Settings shows the backup card")
        c.ok(cdp.value(tb.SEED, wait=True) is True and cdp.value(VOICE, wait=True) is True, "seeded made-up data with a recording")
        cdp.value(DROP_COPIES, wait=True)
        c.ok(settings(cdp, srv, "b"), "reopened")
        audio = cdp.value(AUDIO, wait=True)
        start = cdp.value(ALL, wait=True)
        shot(c, cdp, "01-card")

        # ---------- save
        tb.click(cdp, "[data-bk-save]")
        code = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
        c.ok(bool(code) and len(code.replace("-", "")) == 20, "a 20 character code is shown")
        c.ok("not even us" in cdp.value("document.querySelector('#bk-flow').textContent"), "it says a lost code cannot be helped")
        shot(c, cdp, "02-code")
        tb.click(cdp, "[data-bk-stored]")
        c.ok(cdp.value("!document.querySelector('[data-bk-code]')"), "the code is off the screen while it is typed back")
        tb.fill(cdp, "[data-bk-a]", "not the code")
        tb.click(cdp, "[data-bk-lock]")
        c.ok(status(cdp, "That is not the code", 5), "a wrong type back is refused")
        shot(c, cdp, "03-type-back")
        tb.click(cdp, "[data-bk-again]")
        c.ok(cdp.value("document.querySelector('[data-bk-code]').textContent") == code, "Show the code again gives the same code")
        tb.click(cdp, "[data-bk-own]")
        for first, second, want in (("short", "short", "at least 16"), ("abababababababababab", "abababababababababab", "pattern repeated"),
                                    ("made up test phrase one", "made up test phrase two", "not the same")):
            tb.fill(cdp, "[data-bk-a]", first)
            tb.fill(cdp, "[data-bk-b]", second)
            tb.click(cdp, "[data-bk-lock]")
            c.ok(status(cdp, want, 5), "own phrase refused: " + want)
        shot(c, cdp, "04-own-phrase")
        tb.click(cdp, "[data-bk-stop]")
        c.ok(cdp.value("!window.__saved && document.querySelector('#bk-flow').innerHTML === ''"), "cancel makes no file")

        tb.click(cdp, "[data-bk-save]")
        code = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
        tb.click(cdp, "[data-bk-stored]")
        tb.fill(cdp, "[data-bk-a]", code.lower().replace("-", " "))
        tb.click(cdp, "[data-bk-lock]")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-share]')", timeout=60), "the file is locked and waits for its own tap")
        c.ok(cdp.value("!window.__saved"), "nothing is handed over before that tap")
        shot(c, cdp, "05-ready")
        tb.click(cdp, "[data-bk-share]")
        saved = h.wait_for(cdp, "window.__saved", timeout=15)
        c.ok(bool(saved), "no share sheet: the locked file is downloaded")
        c.ok(status(cdp, "^Handed over", 10), "it says so and asks for a check")
        c.ok(cdp.value("!!JSON.parse(localStorage.getItem('myday.store')).lastExport"), "the day is recorded")
        kept = cdp.value(STORED)
        c.ok(code not in kept and code.replace("-", "") not in kept and code not in cdp.value("document.body.textContent"), "the code is nowhere in storage or on the page")

        # The share sheet gets the file and its name, never any part of the code.
        cdp.value("Object.defineProperty(navigator, 'canShare', {value: () => true, configurable: true}); navigator.share = async (d) => { window.__shared = [d.title, d.text || '', d.files[0].name, Object.keys(d).join()]; }; true")
        tb.click(cdp, "[data-bk-save]")
        second = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
        tb.click(cdp, "[data-bk-stored]")
        tb.fill(cdp, "[data-bk-a]", second)
        tb.click(cdp, "[data-bk-lock]")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-share]')", timeout=60)
        tb.click(cdp, "[data-bk-share]")
        shared = h.wait_for(cdp, "window.__shared", timeout=10)
        said = " ".join(shared or []).upper()
        c.ok(bool(shared) and shared[2].endswith(".zplock") and not any(part in said for part in second.split("-")), "no part of the code in the share title, text or file name", str(shared))
        cdp.value("Object.defineProperty(navigator, 'canShare', {value: undefined, configurable: true}); true")

        # ---------- check my backup writes nothing
        tb.open_locked(cdp, saved, code, "[data-bk-check]")
        c.ok(status(cdp, "This backup opens. Nothing was changed."), "Check my backup opens the file")
        c.ok(cdp.value(ALL, wait=True) == start and not cdp.value("!!document.querySelector('[data-bk-go]')"), "and changes nothing")
        c.ok(cdp.value("!!JSON.parse(localStorage.getItem('myday.store')).lastCheck"), "the check day is recorded")
        shot(c, cdp, "06-checked", "#bk-preview")

        # ---------- restore, then undo the restore
        c.ok(cdp.value(ADD_NOTE, wait=True) is True, "a note written after the backup")
        changed = cdp.value(ALL, wait=True)
        cdp.value(tb.PICK_BYTES + "(%s, '[data-bk-file]')" % json.dumps(saved), wait=True)
        h.wait_for(cdp, "!!document.querySelector('[data-bk-pass]')", timeout=10)
        shot(c, cdp, "07-passphrase", "#bk-preview")
        tb.fill(cdp, "[data-bk-pass]", code)
        tb.click(cdp, "[data-bk-open]")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=40), "the preview shows")
        c.ok(cdp.value("!!document.querySelector('[data-bk-older]')"), "it warns that the file is older than changes here")
        c.ok(cdp.value(ALL, wait=True) == changed, "nothing changed before the confirm")
        shot(c, cdp, "08-restore", "#bk-preview")
        tb.click(cdp, "[data-bk-go]")
        c.ok(status(cdp, "^Restored"), "restored")
        restored = cdp.value(ALL, wait=True)
        c.ok("Written after the backup" not in restored, "the file is what is on the phone now")
        c.ok(cdp.value(AUDIO, wait=True) == audio, "the recording is byte for byte the same")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-undo=before]')", timeout=10), "the way back is offered")
        shot(c, cdp, "09-undo-buttons", "#bk-undo")

        c.ok(settings(cdp, srv, "c"), "reopened after the restore")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-undo=before]')", timeout=10)
        tb.click(cdp, "[data-bk-undo=before]")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=10), "undo asks first")
        shot(c, cdp, "10-undo-confirm", "#bk-preview")
        tb.click(cdp, "[data-bk-go]")
        c.ok(status(cdp, "^Done"), "undone")
        c.ok(cdp.value(ALL, wait=True) == changed, "everything from before the restore is back, item by item")
        c.ok(cdp.value(AUDIO, wait=True) == audio, "the recording is still the same")

        # ---------- a restore that stopped half way is put right at the next start
        c.ok(cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'), s = await import('/js/lib/store.js');
          const at = await new Promise((res) => { const r = indexedDB.open('zimpost-safety'); r.onsuccess = () => { const t = r.result.transaction('copies', 'readwrite'), s2 = t.objectStore('copies'); let when; const q = s2.get('before'); q.onsuccess = () => { when = q.result.at; s2.put(Object.assign(q.result, {id: 'next'})); }; t.oncomplete = () => { r.result.close(); res(when); }; }; });
          await p.replaceAll([]); s.set('places', []); s.set('restoring', {yes: true, at}); return true; })()""", wait=True) is True, "made a half restored phone")
        c.ok(settings(cdp, srv, "d"), "started again")
        h.wait_for(cdp, "!JSON.parse(localStorage.getItem('myday.store')).restoring", timeout=20)
        c.ok(cdp.value(ALL, wait=True) == restored, "the copy from before the last change is back, whole")
        c.ok(cdp.value(AUDIO, wait=True) == audio, "with its recording")

        # ---------- a brand new phone
        h.stop_chrome(chrome, profile)
        chrome, profile, cdp = h.start_chrome(375, 812)
        cdp.call("Page.navigate", url=srv.url)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-have]')", timeout=25), "the welcome offers 'I have a backup'")
        shot(c, cdp, "11-welcome", "[data-have]")
        tb.click(cdp, "[data-have]")
        c.ok(h.wait_for(cdp, "location.hash === '#/settings' && !!document.querySelector('[data-bk-file]')", timeout=20), "it opens the backup card")
        tb.open_locked(cdp, saved, code)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=40), "the new phone shows the preview")
        tb.click(cdp, "[data-bk-go]")
        c.ok(status(cdp, "^Restored"), "restored on the new phone")
        c.ok(cdp.value(ALL, wait=True) == start, "every piece and the setup are back, item by item")
        c.ok(cdp.value(AUDIO, wait=True) == audio, "the recording is byte for byte the same on the new phone")

        # ---------- a second window: unsaved text there stops an undo; afterwards it reloads and keeps the result
        other = h.open_tab(chrome)
        other.call("Page.navigate", url=srv.url + "?two#/settings")
        c.ok(h.wait_for(other, "!!document.querySelector('[data-bk-save]')", timeout=25), "a second window is open")
        h.settle(other, 500, 8000)
        other.value("window.__old = true; document.querySelector('#screen').insertAdjacentHTML('beforeend', '<i data-dirty=\"1\"></i>'); true")
        c.ok(settings(cdp, srv, "e"), "first window reopened")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-undo=before]')", timeout=10)
        tb.click(cdp, "[data-bk-undo=before]")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=10)
        tb.click(cdp, "[data-bk-go]")
        c.ok(status(cdp, "Another Zimpost window holds unsaved text"), "unsaved text in the other window stops the undo")
        c.ok(cdp.value(ALL, wait=True) == start, "and nothing changes")
        other.value("document.querySelector('[data-dirty]').remove(); true")
        tb.click(cdp, "[data-bk-go]")
        c.ok(status(cdp, "^Done"), "with that text gone the undo runs")
        undone = cdp.value(ALL, wait=True)
        c.ok(h.wait_for(other, "!window.__old && !!document.getElementById('version')", timeout=20), "the other window reloads")
        h.settle(other, 500, 8000)
        c.ok(cdp.value(ALL, wait=True) == undone, "and the undone state stays")
        h.close_tab(chrome, other)
        chrome, profile, cdp = private_layers(c, srv, chrome, profile, cdp)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
