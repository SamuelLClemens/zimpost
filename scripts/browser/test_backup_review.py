#!/usr/bin/env python3
"""Headless Chrome: the findings of the MP-7 security review that need a real page (F1 to F4, F7 to F10).

Run: python3 -I scripts/browser/test_backup_review.py   (needs Chrome; CHROME=path to override)
Env: SHOTS=dir saves 375 px pictures of the new screens.
Made-up data only. A made-up phrase is typed; none is real.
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

SHOTS = os.environ.get("SHOTS")
PHRASE = "made up test phrase only"
STORE = "JSON.parse(localStorage.getItem('myday.store') || '{}')"

PIECE = "{pid: %s, type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: %s, data: {text: %s}}"
TEXTS = """(async () => { const p = await import('/js/lib/pieces.js');
  return (await p.allRecords()).map((r) => r.pid + '=' + (r.data && r.data.text)).filter((x) => x.startsWith('p-r')).sort().join(); })()"""
COPIES = """new Promise((res) => { const r = indexedDB.open('zimpost-safety', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('copies', {keyPath: 'id'});
  r.onsuccess = () => { const q = r.result.transaction('copies').objectStore('copies').getAll();
    q.onsuccess = () => { r.result.close(); res(q.result.map((c) => [c.id, c.at, JSON.stringify(c.pieces.map((p) => p.data))])); }; }; })"""
PUT_COPY = """((id, at) => new Promise((res, rej) => { const r = indexedDB.open('zimpost-safety', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('copies', {keyPath: 'id'});
  r.onsuccess = () => { const t = r.result.transaction('copies', 'readwrite');
    t.objectStore('copies').put({id, at, day: '2020-01-01', config: {units: 'c', quiz: {state: 'done'}, layout: {schema: 1, mode: 'stack', cards: [{cid: 'c-notes', pieceId: null, type: 'notes', collapsed: false, size: 'compact', span: 1, config: {}}]}}, pieces: [%s]});
    t.oncomplete = () => { r.result.close(); res(true); }; t.onerror = () => rej(t.error); }; }))""" % (PIECE % ("'p-r1'", 1, "'BEFORE'"))
# Makes every write to the pieces database fail, while the session says so.
BREAK = """(() => { const real = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...a) { if (this.name === 'pieces' && sessionStorage.getItem('zpBreak')) throw new DOMException('full', 'QuotaExceededError'); return real.apply(this, a); }; })()"""


# A half restore as the app writes it: the copy and the marker under one lock. The page's own daily tidy (a moment after
# the first paint) removes a "next" that has no marker, so seeded in two steps it could take the copy away.
HALF_DONE = """(async (at, extra) => { const m = await import('/js/lib/safety-copy.js'), s = await import('/js/lib/store.js');
  await m.locked(async () => { await %s('next', at); Object.entries(extra).forEach(([k, v]) => s.set(k, v)); s.set('restoring', {yes: true, at}); });
  sessionStorage.setItem('zpBreak', '1'); return true; })""" % PUT_COPY


def booted(cdp, srv, tag, path=""):
    cdp.call("Page.navigate", url=srv.url + f"?{tag}{path}")
    return h.wait_for(cdp, "location.search === '?%s' && document.getElementById('version') && document.querySelector('#screen').children.length > 0" % tag, timeout=25)


def settings(cdp, srv, tag):
    cdp.call("Page.navigate", url=srv.url + f"?{tag}#/settings")
    ok = h.wait_for(cdp, "location.search === '?%s' && !!document.querySelector('[data-bk-save]')" % tag, timeout=25)
    cdp.value(tb.HOOK)
    return ok


def shot(cdp, name, selector):
    if not SHOTS:
        return
    Path(SHOTS).mkdir(parents=True, exist_ok=True)
    cdp.value("document.querySelector(%s).scrollIntoView(); true" % json.dumps(selector))
    h.settle(cdp, 250, 6000)
    Path(SHOTS, f"{name}-375.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def seed(cdp, text):
    return cdp.value("(async () => { const p = await import('/js/lib/pieces.js'); return p.replaceAll([%s]); })()" % (PIECE % ("'p-r1'", 1, json.dumps(text))), wait=True)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-bkr-")
    c = h.Checks("backup-review")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=BREAK)
        c.ok(booted(cdp, srv, "a"), "app booted")
        cdp.value("(async () => { const s = await import('/js/lib/store.js'); s.set('quiz', {state: 'done'}); return true; })()", wait=True)

        # F3: the replace step refuses when a piece changed since it was read.
        seed(cdp, "OLD")
        got = cdp.value("""(async () => { const p = await import('/js/lib/pieces.js');
          const read = await p.allRecords();
          await p.handle('p-r2', 'notes', 'doc').write({text: 'MEANWHILE'});
          return p.replaceAll([%s], read); })()""" % (PIECE % ("'p-r1'", 1, "'FILE'")), wait=True)
        c.ok(got == "changed", "F3: a changed piece stops the replace", str(got))
        c.ok(cdp.value(TEXTS, wait=True) == "p-r1=OLD,p-r2=MEANWHILE", "F3: and everything is still there")

        # F1: a real restore promotes "next" to "before" in one step.
        seed(cdp, "MINE")
        res = cdp.value("""(async () => { const b = await import('/js/lib/backup.js');
          return (await b.restore({layout: {schema: 1, mode: 'stack', cards: []}, pieces: [%s], places: [], calendars: [], settings: {}})).ok; })()""" % (PIECE % ("'p-r1'", 1, "'FILE'")), wait=True)
        copies = {row[0]: row[2] for row in cdp.value(COPIES, wait=True)}
        c.ok(res is True and "MINE" in copies.get("before", "") and "next" not in copies, "F1: after a restore the old data is 'before' and no third copy is left", str(sorted(copies)))

        # F4: a write that waits for the safety copy counts as unsaved, and goes to disk when the page is left.
        for leave in ("visibilitychange", "pagehide"):
            booted(cdp, srv, "w" + leave)
            out = cdp.value("""(async (kind) => {
              const p = await import('/js/lib/pieces.js'), save = await import('/js/lib/save-state.js');
              Object.defineProperty(navigator, 'locks', {value: {request: () => new Promise(() => {})}, configurable: true});
              const real = Date.prototype.toDateString;   // a new day for the gate
              Date.prototype.toDateString = function () { return 'another day ' + kind; };
              const t0 = performance.now();
              const w = p.handle('p-r3', 'notes', 'doc').write({text: 'TYPED-' + kind});
              const pending = save.isPending();
              await new Promise((r) => setTimeout(r, 100));
              if (kind === 'visibilitychange') Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true});
              (kind === 'pagehide' ? window : document).dispatchEvent(new Event(kind));
              await w;
              Date.prototype.toDateString = real;
              return {pending, ms: performance.now() - t0, after: save.isPending()};
            })(%s)""" % json.dumps(leave), wait=True)
            c.ok(out["pending"] is True and out["after"] is False, f"F4 ({leave}): the waiting write counts as unsaved until it lands", str(out))
            c.ok(out["ms"] < 1500, f"F4 ({leave}): leaving the page frees the write at once", str(out))

        # F2: a repair that fails leaves a page with Try again, and the app does not start.
        booted(cdp, srv, "b")
        seed(cdp, "HALF")
        cdp.value(HALF_DONE + "(5000, {units: 'f'})", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?c")
        c.ok(h.wait_for(cdp, "location.search === '?c' && !!document.querySelector('[data-repair-again]')", timeout=25), "F2: the Try again page shows")
        stored = cdp.value("localStorage.getItem('myday.store')")
        for where in ("#/calendar", "#/settings", "#/"):
            cdp.value("location.hash = %s; true" % json.dumps(where))
            h.settle(cdp, 400, 8000)
        c.ok(cdp.value("!!document.querySelector('[data-repair-again]') && !document.querySelector('[data-bk-save], .wcard')"), "F2: no other screen is drawn behind it")
        c.ok(cdp.value("localStorage.getItem('myday.store')") == stored and cdp.value(TEXTS, wait=True) == "p-r1=HALF", "F2: and nothing is written")
        c.ok(cdp.value("!document.querySelector('[data-repair-keep]')"), "F2: with the copy there, only Try again is offered")
        c.ok(cdp.value("document.documentElement.scrollWidth <= 376"), "F2: no sideways scroll at 375 px")
        shot(cdp, "12-repair-failed", "[data-repair]")
        c.ok(h.wait_for(cdp, "performance.getEntriesByType('resource').some((e) => e.name.includes('asset-manifest.json'))", timeout=15), "R5: the stuck page looks for a new version")
        cdp.value("sessionStorage.removeItem('zpBreak'); document.querySelector('[data-repair-again]').click(); true")
        c.ok(h.wait_for(cdp, "!(%s).restoring && !!document.querySelector('#screen .wcard')" % STORE, timeout=25), "F2: Try again puts the data back and starts the app")
        c.ok(cdp.value(TEXTS, wait=True) == "p-r1=BEFORE", "F2: the copy is back")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-rolled]:not([hidden])')", timeout=15), "S1: the start says the restore was rolled back")
        shot(cdp, "18-rolled-back", "[data-rolled]")
        if cdp.value("!!document.querySelector('[data-rolled] button')"):
            tb.click(cdp, "[data-rolled] button")
        c.ok(cdp.value("!document.querySelector('[data-rolled]') && !(%s).rolledBack" % STORE), "S1: and stops saying it once seen")

        # R5: a second failure in a row offers to keep what is here, with a warning, and every copy stays.
        seed(cdp, "STUCK")
        cdp.value(HALF_DONE + "(6000, {})", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?r1")
        c.ok(h.wait_for(cdp, "location.search === '?r1' && !!document.querySelector('[data-repair-again]')", timeout=25) and cdp.value("!document.querySelector('[data-repair-keep]')"), "R5: the first failure offers Try again only")
        cdp.value("window.__old = true; true")
        tb.click(cdp, "[data-repair-again]")
        c.ok(h.wait_for(cdp, "!window.__old && !!document.querySelector('[data-repair-keep]') && !!document.querySelector('[data-repair-warn]')", timeout=25), "R5: the second one also offers to keep what is here, with a warning")
        shot(cdp, "16-repair-second", "[data-repair]")
        tb.click(cdp, "[data-repair-keep]")
        c.ok(h.wait_for(cdp, "!(%s).restoring && !!document.querySelector('#screen .wcard')" % STORE, timeout=25), "R5: and the app starts")
        copies = {row[0]: row[2] for row in cdp.value(COPIES, wait=True)}
        c.ok("BEFORE" in copies.get("kept-next-6000", "") and cdp.value(TEXTS, wait=True) == "p-r1=STUCK", "R5: the copy stays, under its own name", str(sorted(copies)))
        cdp.value("sessionStorage.removeItem('zpBreak'); true")

        # R kept: Settings offers the kept copy, and removes it only after a confirm.
        c.ok(settings(cdp, srv, "k"), "Settings opens")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-undo=\"kept-next-6000\"]')", timeout=15), "R kept: Settings offers it")
        c.ok(cdp.value("document.documentElement.scrollWidth <= 376"), "R kept: no sideways scroll at 375 px")
        shot(cdp, "17-kept", "#bk-undo")
        tb.click(cdp, "[data-bk-drop=\"kept-next-6000\"]")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-drop-yes]')", timeout=10)
        c.ok("kept-next-6000" in [row[0] for row in cdp.value(COPIES, wait=True)], "R kept: nothing goes before the confirm")
        tb.click(cdp, "[data-bk-drop-yes]")
        c.ok(h.wait_for(cdp, "!document.querySelector('[data-bk-undo=\"kept-next-6000\"]') && /copy was removed/.test(document.querySelector('#bk-status').textContent)", timeout=10), "R kept: then it is removed")

        # R8: a recording stored as text on the phone becomes a recording at the next start.
        cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'); const all = await p.allRecords();
          all.push({pid: 'p-mark', type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: 1,
            data: {schema: 1, notes: [{id: 'n1', text: 'm', rev: 1, created: 1, updated: 1, audio: [{id: 'cl-m', type: 'video/mp4', ms: 1, created: 1, blob: {$blob: btoa('abc'), type: 'video/mp4'}}]}]}});
          return p.replaceAll(all); })()""", wait=True)
        booted(cdp, srv, "m")
        c.ok(h.wait_for(cdp, "(async () => { const p = await import('/js/lib/pieces.js'); const r = (await p.allRecords()).find((x) => x.pid === 'p-mark'); const b = r && r.data.notes[0].audio[0].blob; return b instanceof Blob && b.size === 3 && b.type === 'video/mp4'; })()", timeout=20), "R8: it is repaired on the phone")

        # F8: the copy is gone. The page says so and offers to keep what is here.
        seed(cdp, "LIVE")
        cdp.value("(async () => { const s = await import('/js/lib/store.js'); s.set('restoring', {yes: true, at: 123}); return true; })()", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?d")
        c.ok(h.wait_for(cdp, "location.search === '?d' && !!document.querySelector('[data-repair-keep]')", timeout=25), "F8: with no copy, 'Keep what is on this phone' is offered")
        shot(cdp, "13-repair-nocopy", "[data-repair]")
        tb.click(cdp, "[data-repair-keep]")
        c.ok(h.wait_for(cdp, "!(%s).restoring && !!document.querySelector('#screen .wcard')" % STORE, timeout=25), "F8: and the app starts")
        c.ok(cdp.value(TEXTS, wait=True) == "p-r1=LIVE", "F8: with what was on the phone")

        # F8: no "Delete for good" while a restore marker is set.
        cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'), s = await import('/js/lib/store.js'), log = await import('/js/lib/cal-log.js');
          let l = log.append(log.emptyLog(), {op: 'add', id: 'a', item: {text: 'binned item'}});
          l = log.append(l, {op: 'del', id: 'a'});
          s.set('layout', {schema: 1, mode: 'stack', cards: [{cid: 'c-todo', pieceId: 'p-bin', type: 'todo', collapsed: false, size: 'compact', span: 1, config: {}}]});
          await p.handle('p-bin', 'todo', 'log').write(l);
          s.set('restoring', {yes: true, at: 1});
          location.hash = '#/bin'; return true; })()""", wait=True)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-act=ask-one]')", timeout=10), "F8: the bin shows the item")
        tb.click(cdp, "[data-act=ask-one]")
        h.settle(cdp, 300, 5000)
        c.ok(cdp.value("!document.querySelector('[data-act=yes-one]') && /nothing can be deleted for good/.test(document.querySelector('[data-bin-say]').textContent)"), "F8: Delete for good is refused, and says why")
        tb.click(cdp, "[data-act=ask-all]")
        h.settle(cdp, 300, 5000)
        c.ok(cdp.value("!document.querySelector('[data-act=yes-all]')"), "F8: so is Empty the bin")
        cdp.value("(async () => { const s = await import('/js/lib/store.js'); s.remove('restoring'); return true; })()", wait=True)

        # S4: a failed clean-up of the safety copies leaves the item in the bin, to try again.
        cdp.value("""(() => { const put = IDBObjectStore.prototype.put, del = IDBObjectStore.prototype.delete; window.__breakCopies = true;
          IDBObjectStore.prototype.put = function (...a) { if (this.name === 'copies' && window.__breakCopies) throw new DOMException('full', 'QuotaExceededError'); return put.apply(this, a); };
          IDBObjectStore.prototype.delete = function (...a) { if (this.name === 'copies' && window.__breakCopies) throw new DOMException('x', 'UnknownError'); return del.apply(this, a); }; return true; })()""")
        cdp.value(PUT_COPY.replace("t.objectStore('copies').put(", "window.__breakCopies = false; t.objectStore('copies').put(") + "('before', Date.now())", wait=True)
        cdp.value("""(async () => { const s = await import('/js/lib/safety-copy.js'); const p = await import('/js/lib/pieces.js');
          const all = await p.allRecords(); const bin = all.find((x) => x.pid === 'p-bin');
          await new Promise((res) => { const r = indexedDB.open('zimpost-safety', 1); r.onsuccess = () => { const t = r.result.transaction('copies', 'readwrite'); t.objectStore('copies').put({id: 'before', at: Date.now(), day: 'x', config: {}, pieces: [bin]}); t.oncomplete = () => { r.result.close(); res(true); }; }; });
          window.__breakCopies = true; return true; })()""", wait=True)
        tb.click(cdp, "[data-act=ask-one]")
        h.wait_for(cdp, "!!document.querySelector('[data-act=yes-one]')", timeout=10)
        tb.click(cdp, "[data-act=yes-one]")
        c.ok(h.wait_for(cdp, "/Not saved/.test(document.querySelector('[data-bin-say]').textContent)", timeout=10), "S4: the failure is said")
        c.ok(cdp.value("!!document.querySelector('[data-act=ask-one]')"), "S4: the item is still there to try again")
        cdp.value("window.__breakCopies = false; true")
        if cdp.value("!!document.querySelector('[data-act=ask-one]')"):
            tb.click(cdp, "[data-act=ask-one]")
            h.wait_for(cdp, "!!document.querySelector('[data-act=yes-one]')", timeout=10)
            tb.click(cdp, "[data-act=yes-one]")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bin-empty]')", timeout=10), "S4: the second try deletes it")
        left = [row for row in cdp.value(COPIES, wait=True) if "binned item" in row[2]]
        c.ok(not left, "S4: and no safety copy holds it", str([row[0] for row in left]))

        # F7: the damaged flag stays across starts, keeps yesterday, and the person can dismiss it.
        cdp.value(PUT_COPY + "('yesterday', 1000)", wait=True)
        cdp.value("localStorage.setItem('myday.store', '{damaged text'); true")
        booted(cdp, srv, "e")
        booted(cdp, srv, "f")
        c.ok(cdp.value("(%s).damaged > 0" % STORE), "F7: the flag is still set at the next start")
        c.ok(settings(cdp, srv, "g"), "Settings opens")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-damaged]')", timeout=15), "F7: Settings says what happened")
        copies = {row[0]: row[1] for row in cdp.value(COPIES, wait=True)}
        c.ok(copies.get("kept-damaged-1000") == 1000 and copies.get("yesterday", 0) > 1000, "F7: the earlier copy is kept beside today's", str(copies))
        shot(cdp, "14-damaged", "#bk-undo")
        tb.click(cdp, "[data-bk-keep]")
        c.ok(h.wait_for(cdp, "!document.querySelector('[data-bk-damaged]') && !(%s).damaged" % STORE, timeout=10), "F7: dismissing ends it")

        # F10: a simple run is refused as a phrase.
        tb.click(cdp, "[data-bk-save]")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-own]')", timeout=10)
        tb.click(cdp, "[data-bk-own]")
        for phrase, want in (("Password12345678", "easy to guess"), ("1234567890123456", "simple run"), ("aabbaaabbbaabbab", "very few different")):
            tb.fill(cdp, "[data-bk-a]", phrase)
            tb.fill(cdp, "[data-bk-b]", phrase)
            tb.click(cdp, "[data-bk-lock]")
            c.ok(h.wait_for(cdp, "document.querySelector('#bk-status').textContent.includes(%s)" % json.dumps(want), timeout=5), "F10: phrase refused: " + want)
        tb.click(cdp, "[data-bk-stop]")

        # F9: a file that is not locked says so before the restore.
        plain = cdp.value("(async () => (await import('/js/lib/backup.js')).build())()", wait=True)
        cdp.value(tb.PICK + "(" + json.dumps(plain) + ")", wait=True)
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=20), "an old plain file reaches the confirm step")
        held = "document.body.dataset.hold === '1' && document.body.dataset.dirty === '1'"
        free = "!document.body.dataset.hold && !document.body.dataset.dirty"
        c.ok(cdp.value(held), "S1: the preview holds app updates")
        c.ok(cdp.value("(document.querySelector('[data-bk-unlocked]') || {}).textContent") == "This file is not locked. Zimpost cannot tell whether someone changed it.", "F9: it says the file is not locked")
        shot(cdp, "15-restore-unlocked", "#bk-preview")
        tb.click(cdp, "[data-bk-no]")
        c.ok(cdp.value(free), "S1: cancel releases them")

        # S2: this window's own answer is not "another window".
        mine = cdp.value("(async () => { const s = await import('/js/lib/safety-copy.js'); document.body.dataset.dirty = '1'; const r = await s.othersDirty(); delete document.body.dataset.dirty; return r; })()", wait=True)
        c.ok(mine is False, "S2: a window does not answer its own question", str(mine))

        # S1: leaving the page while the restore is written does not release the hold.
        cdp.value(tb.PICK + "(" + json.dumps(plain) + ")", wait=True)
        h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=20)
        during = cdp.value("(() => { document.querySelector('[data-bk-go]').click(); location.hash = '#/more'; return new Promise((r) => setTimeout(() => r(%s), 100)); })()" % held, wait=True)
        c.ok(during is True, "S1: a restore that is running still holds updates after the page is left")
        c.ok(h.wait_for(cdp, free, timeout=20), "S1: and releases them when done")
        c.ok(settings(cdp, srv, "g2"), "Settings opens again")

        # S1: an undo preview whose page is left while it is still reading takes no hold afterwards.
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-undo]')", timeout=20), "S1: there is a copy to go back to")
        cdp.value("document.querySelector('[data-bk-undo]').click(); location.hash = '#/more'; 1")
        cdp.value("new Promise((r) => setTimeout(() => r(1), 1500))", wait=True)
        c.ok(cdp.value(free), "S1: leaving while a preview is read leaves updates free")
        c.ok(settings(cdp, srv, "g2b"), "Settings opens again after a left preview")

        # F10: recordings left out are said at restore.
        partly = cdp.value("""(async () => { const b = await import('/js/lib/backup.js'), p = await import('/js/lib/pieces.js');
          const all = await p.allRecords();
          all.push({pid: 'p-voice', type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: 1,
            data: {schema: 1, notes: [{id: 'n1', text: 'v', rev: 1, created: 1, updated: 1, audio: [{id: 'cl-1', type: 'audio/mp4', ms: 1, created: 1, blob: new Blob(['abc'], {type: 'audio/mp4'})}]}]}});
          await p.replaceAll(all);
          const made = await b.buildLocked(%s, %s, {max: 1048578});
          let s = ''; for (const x of made.bytes) s += String.fromCharCode(x); return btoa(s); })()""" % (json.dumps(PHRASE), json.dumps(PHRASE)), wait=True)
        tb.open_locked(cdp, partly, PHRASE)
        c.ok(h.wait_for(cdp, "/left out when this file was made: 1/.test((document.querySelector('[data-bk-omitted]') || {}).textContent)", timeout=30), "F10: the restore says how many voice notes were left out")
        tb.click(cdp, "[data-bk-go]")
        c.ok(h.wait_for(cdp, "/^Restored.*left out when this file was made: 1/.test(document.querySelector('#bk-status').textContent)", timeout=20), "F10: and says it again after")

        # F10: the privacy page and the copy note.
        c.ok(cdp.value("/not locked/.test(document.querySelector('#backup').textContent) && /7 days/.test(document.querySelector('#backup').textContent)"), "F10: the card says copies are not locked, and for how long one is kept")
        cdp.value("location.hash = '#/privacy'; true")
        c.ok(h.wait_for(cdp, "/the size of each one/.test(document.querySelector('#screen').textContent) && /copies are not locked/.test(document.querySelector('#screen').textContent)", timeout=10), "F10: the privacy page says the same, and that each voice note size shows")

        # R4: after a half done restore nothing more is written to the pieces on disk.
        booted(cdp, srv, "h")
        out = cdp.value("""(async () => { const p = await import('/js/lib/pieces.js'), save = await import('/js/lib/save-state.js');
          await p.handle('p-r9', 'notes', 'doc').write({text: 'SAVED'});
          p.freeze();
          await p.handle('p-r9', 'notes', 'doc').write({text: 'AFTER'});
          await p.handle('p-r9', 'notes', 'doc').update((d) => ({text: d.text + '+MORE'}));
          const disk = await new Promise((res) => { const r = indexedDB.open('zimpost'); r.onsuccess = () => { const q = r.result.transaction('pieces').objectStore('pieces').get('p-r9'); q.onsuccess = () => { r.result.close(); res(q.result.data.text); }; }; });
          return [disk, (await p.handle('p-r9', 'notes', 'doc').read()).text, save.isPending()]; })()""", wait=True)
        c.ok(out == ["SAVED", "AFTER+MORE", True], "R4: a frozen page keeps the change on screen as not saved, and leaves the disk", str(out))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
