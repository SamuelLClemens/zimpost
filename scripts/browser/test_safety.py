#!/usr/bin/env python3
"""Headless Chrome: the safety net (SAFE-0 with FAULT-1) at 375 px.

Run: python3 -I scripts/browser/test_safety.py   (needs Chrome; CHROME=path to override; SHOTS=folder saves pictures)
The browser's storage answers are stubbed both ways. The backup days are fixed old days or counted from the page's
own date, so the result does not depend on the time of day. The clipboard, the share sheet and the download are
stubbed: nothing leaves the page.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

STUB = """(() => {
  const yes = () => localStorage.getItem('test-kept') === 'yes';
  Object.defineProperty(navigator, 'storage', {configurable: true, value: {
    persist: async () => { window.__asked = (window.__asked || 0) + 1; return yes(); },
    persisted: async () => yes(),
    estimate: async () => ({usage: 2621440, quota: 1e9})}});
  window.__copied = null;
  Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async (x) => {
    if (window.__noCopy) throw new Error('refused'); window.__copied = x; }}});
  Object.defineProperty(navigator, 'canShare', {configurable: true, writable: true, value: undefined});
  HTMLAnchorElement.prototype.click = function () {};
})()"""

# Seen by a person: in the page, not hidden, with a box.
BAR = "(() => { const b = document.querySelector('.backup-bar'); return !!b && b.getClientRects().length > 0; })()"
SET = "(async () => { const s = await import('/js/lib/store.js'); s.set('quiz', {state: 'skipped'}); %s; return true; })()"
AGO = "const d = new Date(); d.setDate(d.getDate() - 10); const stamp = (await import('/js/lib/download.js')).stamp; s.set('lastExport', stamp(d))"
LAST = "(async () => (await import('/js/lib/store.js')).get('lastExport'))()"
ITEM = "(async () => { const p = await import('/js/lib/pieces.js'); const l = await import('/js/lib/cal-log.js'); await p.handle('p-c-todo', 'todo', 'log').update((c) => l.append(c || l.emptyLog(), %s)); return true; })()"
ADD = ITEM % "{op: 'add', id: 't1', item: {kind: 'todo', date: '', title: 'made up'}}"
DEL = ITEM % "{op: 'del', id: 't1'}"
# What a person can see and tap at the middle of the element, after scrolling to the end of the page.
CLEAR = "(() => { window.scrollTo(0, document.documentElement.scrollHeight); return ['#fault-btn', '#version'].map((q) => { const e = document.querySelector(q); const r = e.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const bar = document.querySelector('.backup-bar'); return e.contains(hit) && (!bar || bar.hidden || r.bottom <= bar.getBoundingClientRect().top + 0.5); }); })()"
ROOM = "document.documentElement.style.getPropertyValue('--bar-room')"
FOCUS = "(() => { const a = document.activeElement; return a === document.body ? 'BODY' : a.id || [...a.attributes].map((x) => x.name).find((n) => n.startsWith('data-due')) || a.textContent.trim(); })()"
TODAY = "(async () => (await import('/js/lib/download.js')).stamp())()"
TYPE = "(() => { const f = document.querySelector(%r); f.focus(); f.value = %r; f.dispatchEvent(new Event('input', {bubbles: true})); return true; })()"
SIZES = "(() => [...document.querySelectorAll(%r)].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }))()"


def main():
    tmp = tempfile.mkdtemp(prefix="zp-safe-")
    c = h.Checks("safety")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    shots = os.environ.get("SHOTS")
    n = [0]

    def open_app(path="#/"):
        n[0] += 1
        cdp.call("Page.navigate", url=f"{srv.url}?n={n[0]}{path}")
        ready = f"location.search === '?n={n[0]}' && /Version \\w/.test((document.getElementById('version') || {{}}).textContent || '')"
        assert h.wait_for(cdp, ready, timeout=30), "the app did not start"
        h.settle(cdp, 400, 8000)

    def go(path):
        cdp.value(f"location.hash = {path!r}; true")
        h.settle(cdp, 400, 8000)

    def put(code):
        cdp.value(SET % code, wait=True)

    def shot(name, sel=None):
        if not shots:
            return
        for scheme in ("light", "dark"):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
            if sel:
                cdp.value(f"document.querySelector({sel!r}).scrollIntoView(); true")
            h.settle(cdp, 300, 5000)
            Path(shots, f"{name}-{scheme}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def narrow(label):
        wide = cdp.value("document.documentElement.scrollWidth")
        c.ok(wide <= 376, f"no sideways scroll: {label}", str(wide))

    def tap(sel):
        cdp.value(f"document.querySelector({sel!r}).click(); true")

    def key(name, code, text=None):
        down = {"type": "keyDown", "key": name, "code": name, "windowsVirtualKeyCode": code}
        if text:
            down["text"] = text
        cdp.call("Input.dispatchKeyEvent", **down)
        cdp.call("Input.dispatchKeyEvent", type="keyUp", key=name, code=name, windowsVirtualKeyCode=code)

    def height(h_px):
        cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=h_px, deviceScaleFactor=1, mobile=False)

    def bar_is(want, label):
        got = h.wait_for(cdp, BAR if want else "!" + BAR, timeout=6)
        c.ok(bool(got), label)

    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        c.ok(h.wait_for(cdp, "/Version \\w/.test((document.getElementById('version') || {}).textContent || '')", timeout=30), "app booted")

        # Never exported: no reminder, and Settings says so.
        put("localStorage.setItem('test-kept', 'yes')")
        open_app()
        cdp.sleep(1500)
        c.ok(not cdp.value(BAR), "no reminder when no backup day is recorded")
        c.ok(cdp.value(LAST, wait=True) is None, "nothing is written at start")

        # Settings, both answers of the browser.
        for kept, start in (("yes", "Yes."), ("no", "No.")):
            put(f"localStorage.setItem('test-kept', '{kept}')")
            open_app("#/settings")
            text = "document.getElementById('persist-text').textContent"
            c.ok(h.wait_for(cdp, f"{text}.startsWith('{start}')", timeout=10), f"Settings says the answer: {kept}", str(cdp.value(text)))
            c.ok(cdp.value("window.__asked") == 1, "the browser was asked to keep the data, once")
            c.ok(h.wait_for(cdp, "document.getElementById('persist-space').textContent === 'Space used: about 2.5 MB, including the app itself.'", timeout=5), "the used space is shown")
            row = "[...document.querySelectorAll('.set-li')].find((l) => l.textContent.includes('Storage on this phone')).querySelector('.set-value').textContent"
            want = "Kept" if kept == "yes" else "Not guaranteed"
            c.ok(h.wait_for(cdp, f"{row} === {want!r}", timeout=10), "the overview row agrees", cdp.value(row))
            narrow(f"Settings, {kept}")
            shot(f"settings-kept-{kept}", "#persist-card")
        c.ok("Only your code or phrase opens it." in cdp.value("document.getElementById('backup').textContent"), "the backup card says the file is locked")
        c.ok("No backup is recorded" in cdp.value("document.getElementById('bk-last').textContent"), "the backup card says no backup is recorded")

        # No backup day at all, and the person has a saved item: reminded, in its own words. Deleted: not.
        cdp.value(ADD, wait=True)
        open_app()
        bar_is(True, "reminder shows with a saved item and no backup day")
        words = cdp.value("document.querySelector('.backup-bar').textContent")
        c.ok("No backup yet." in words and "Make a locked one." in words, "it says there is no backup yet", words)
        c.ok(cdp.value(LAST, wait=True) is None, "showing it writes no day")
        tap("[data-due-no]")
        cdp.value("document.dispatchEvent(new Event('visibilitychange')); true")
        cdp.sleep(1000)
        c.ok(not cdp.value(BAR), "once per opening with no backup day")
        cdp.value(DEL, wait=True)
        open_app()
        cdp.sleep(1500)
        c.ok(not cdp.value(BAR), "a deleted item only: no reminder")
        put("s.set('places', [{id: 'pl-t', name: 'Testville', lat: 1, lon: 1}])")
        open_app()
        bar_is(True, "a saved weather place counts as a saved item")
        put("s.set('places', [])")

        # Not yet a month: no reminder.
        put(AGO)
        open_app()
        cdp.sleep(1500)
        c.ok(not cdp.value(BAR), "no reminder ten days after a backup")

        # Over a month: shows, waits while something is typed, and is shown once.
        put("s.set('lastExport', '2020-01-01')")
        open_app()
        bar_is(True, "reminder shows over a month after the last backup")
        words = cdp.value("document.querySelector('.backup-bar').textContent")
        c.ok("Make a new locked one." in words, "the reminder asks for a new locked backup")
        sizes = cdp.value(SIZES % ".backup-bar button")
        c.ok(all(w >= 44 and ht >= 44 for w, ht in sizes), "reminder buttons are 44 px", str(sizes))
        narrow("reminder")
        shot("reminder")
        go("#/settings")
        cdp.value(TYPE % ("#city", "Testv"))
        bar_is(False, "reminder is put away while something is typed")
        cdp.value("document.activeElement.blur(); true")
        cdp.sleep(1300)
        c.ok(not cdp.value(BAR), "and stays away while the typed text is unsaved, without the keyboard")
        cdp.value(TYPE % ("#city", ""))
        cdp.value("document.activeElement.blur(); true")
        bar_is(True, "it comes back when nothing is unsaved")
        cdp.value("document.querySelector('#city').focus(); true")
        bar_is(False, "an empty field with the keyboard in it also puts it away")
        cdp.value("document.activeElement.blur(); true")
        bar_is(True, "and it returns after")
        # Another bar is up, typing starts, the other bar leaves: the reminder must not slide in over the typing.
        cdp.value("(async () => { const s = await import('/js/lib/bar-slot.js'); window.__other = document.createElement('div'); document.body.appendChild(window.__other); s.claim('done', window.__other); return true; })()", wait=True)
        cdp.value(TYPE % ("#city", "Te"))
        cdp.value("(async () => { (await import('/js/lib/bar-slot.js')).free('done', window.__other); return true; })()", wait=True)
        cdp.sleep(1300)
        c.ok(not cdp.value(BAR), "a waiting reminder does not appear over typing")
        cdp.value(TYPE % ("#city", ""))
        cdp.value("document.activeElement.blur(); true")
        bar_is(True, "it follows once the text is gone")
        cdp.value("window.__bar = document.querySelector('.backup-bar'); true")
        tap("[data-due-no]")
        bar_is(False, "Not now dismisses it")
        cdp.sleep(300)
        c.ok(cdp.value("window.__bar.hidden === true"), "the dismissed reminder does not take the bar place again")
        go("#/")
        cdp.sleep(1500)
        c.ok(not cdp.value(BAR), "it does not come back in this opening")
        c.ok(cdp.value(LAST, wait=True) == "2020-01-01", "dismissing changes no stored day")
        shot("reminder-dismissed")

        # Room under the end of every screen while the reminder is up, at a short phone size.
        height(667)
        for path in ("#/", "#/news", "#/calendar", "#/lists", "#/more", "#/settings"):
            open_app(path)
            bar_is(True, f"reminder shows on {path}")
            got = cdp.value(CLEAR)
            c.ok(got == [True, True], f"Note a fault and the version are clear of the reminder: {path}", str(got))
        tap("[data-due-no]")
        c.ok(h.wait_for(cdp, ROOM + " === ''", timeout=5), "the room goes when the reminder goes", cdp.value(ROOM))

        # Keyboard: Tab from the header reaches the buttons; "Not now" gives the focus back, never to the page body.
        open_app()
        bar_is(True, "reminder for the keyboard walk")
        cdp.value("document.querySelector('.top-link[data-nav=\\'/settings\\']').focus(); true")
        key("Tab", 9)
        c.ok(cdp.value(FOCUS) == "data-due-go", "Tab after the header reaches Back up", cdp.value(FOCUS))
        key("Tab", 9)
        c.ok(cdp.value(FOCUS) == "data-due-no", "then Not now", cdp.value(FOCUS))
        key("Enter", 13, "\r")
        bar_is(False, "Enter on Not now dismisses it")
        c.ok(cdp.value("document.activeElement.getAttribute('data-nav')") == "/settings", "focus returns where it came from", cdp.value(FOCUS))
        open_app()
        bar_is(True, "reminder again")
        cdp.value("document.activeElement.blur(); document.querySelector('[data-due-no]').focus(); true")
        key("Enter", 13, "\r")
        c.ok(cdp.value(FOCUS) == "page-title", "with nowhere to return to, focus goes to the page title", cdp.value(FOCUS))
        height(812)

        # The day falls due while the app stays in memory: it shows on the return to the app, and only once.
        put(AGO)
        open_app()
        cdp.sleep(1500)
        put("s.set('lastExport', '2020-01-01')")
        c.ok(not cdp.value(BAR), "nothing shows until the app is returned to")
        back = "document.dispatchEvent(new Event('visibilitychange')); true"
        cdp.value(back)
        bar_is(True, "it shows on the return to the app once due")
        tap("[data-due-no]")
        cdp.value(back)
        cdp.sleep(1300)
        c.ok(not cdp.value(BAR), "a later return does not bring a dismissed reminder back")
        put("s.set('lastExport', '2020-01-01')")

        # "Back up" leads to the backup card. A cancelled share records nothing; a saved file records today.
        open_app()
        bar_is(True, "it shows again at the next opening while no new backup exists")
        tap("[data-due-go]")
        c.ok(h.wait_for(cdp, "location.hash === '#/settings' && !!document.activeElement.closest('#backup')", timeout=10), "Back up opens the backup card")
        cdp.value("navigator.canShare = () => true; navigator.share = async () => { throw Object.assign(new Error('x'), {name: 'AbortError'}); }; true")
        def lock_file():
            tap("[data-bk-save]")
            code = h.wait_for(cdp, "(document.querySelector('[data-bk-code]') || {}).textContent", timeout=10)
            tap("[data-bk-stored]")
            cdp.value("document.querySelector('[data-bk-a]').value = %r; true" % code)
            tap("[data-bk-lock]")
            h.wait_for(cdp, "!!document.querySelector('[data-bk-share]')", timeout=60)

        lock_file()
        tap("[data-bk-share]")
        c.ok(h.wait_for(cdp, "/^Cancelled/.test(document.getElementById('bk-status').textContent)", timeout=10), "share cancelled")
        c.ok(cdp.value(LAST, wait=True) == "2020-01-01", "a cancelled export records nothing")
        cdp.value("navigator.share = async () => { throw Object.assign(new Error('x'), {name: 'NotAllowedError'}); }; true")
        tap("[data-bk-share]")
        c.ok(h.wait_for(cdp, "/^The share sheet did not open/.test(document.getElementById('bk-status').textContent)", timeout=10), "a failed share is said in words")
        c.ok(cdp.value(LAST, wait=True) == "2020-01-01", "a failed share records nothing")
        gap = cdp.value("document.querySelector('[data-bk-save]').getBoundingClientRect().top - document.getElementById('bk-last').getBoundingClientRect().bottom")
        c.ok(gap >= 8, "there is a gap between the backup line and the button", str(gap))
        cdp.value("navigator.share = async () => {}; true")
        tap("[data-bk-share]")
        c.ok(h.wait_for(cdp, "/^Handed over/.test(document.getElementById('bk-status').textContent)", timeout=10), "shared")
        c.ok(cdp.value(LAST, wait=True) == cdp.value(TODAY, wait=True), "a completed share records today")
        put("s.set('lastExport', '2020-01-01')")
        cdp.value("navigator.canShare = undefined; document.getElementById('bk-status').textContent = ''; true")
        lock_file()
        tap("[data-bk-share]")
        c.ok(h.wait_for(cdp, "/^Handed over/.test(document.getElementById('bk-status').textContent)", timeout=10), "export done")
        today = cdp.value(TODAY, wait=True)
        c.ok(cdp.value(LAST, wait=True) == today, "the export records today")
        c.ok(today in cdp.value("document.getElementById('bk-last').textContent"), "the backup card shows the day")
        open_app()
        cdp.sleep(1500)
        c.ok(not cdp.value(BAR), "no reminder after a new backup")

        # Note a fault: copies screen name and version, stores and requests nothing.
        go("#/calendar")
        cdp.sleep(1500)
        version = cdp.value("document.getElementById('version').textContent")
        stored = cdp.value("JSON.stringify(Object.entries(localStorage).sort())")
        cdp.call("Network.enable")
        # Count from a quiet second, so a late load of the screen is not taken for the button's.
        for _ in range(10):
            cdp.events.clear()
            cdp.sleep(1000)
            cdp.value("1")
            if not any(e.get("method") == "Network.requestWillBeSent" for e in cdp.events):
                break
        cdp.events.clear()
        tap("#fault-btn")
        copied = h.wait_for(cdp, "window.__copied", timeout=8)
        c.ok(copied == f"Zimpost fault\nScreen: Calendar\n{version}\nWhat happened: ", "the copied note has the screen and the version", repr(copied))
        c.ok(cdp.value("/^Copied/.test(document.getElementById('fault-status').textContent)"), "it says Copied")
        cdp.value("1")
        sent = [e["params"]["request"]["url"] for e in cdp.events if e.get("method") == "Network.requestWillBeSent"]
        c.ok(not sent, "Note a fault makes no request", str(sent))
        c.ok(cdp.value("JSON.stringify(Object.entries(localStorage).sort())") == stored, "Note a fault stores nothing")
        size = cdp.value(SIZES % "#fault-btn")[0]
        c.ok(size[1] >= 44 and size[0] >= 44, "the fault button is 44 px", str(size))
        go("#/c/c-todo")
        tap("#fault-btn")
        c.ok(h.wait_for(cdp, "(window.__copied || '').includes('Screen: Card\\n')", timeout=8), "a card page is named only Card", repr(cdp.value("window.__copied")))
        cdp.value("window.__noCopy = true; true")
        tap("#fault-btn")
        c.ok(h.wait_for(cdp, "(() => { const x = document.getElementById('fault-text'); return !x.hidden && x.value.startsWith('Zimpost fault'); })()", timeout=8), "a refused copy shows the text to copy by hand")
        narrow("fault text")
        shot("fault-by-hand", "#fault-btn")

        # Large text. The app's type sizes are fixed px tokens (css/tokens.css), so the test raises the six tokens by half.
        big = "(() => { for (const [k, v] of [['small', 13], ['ui', 15], ['body', 17], ['title', 22], ['display', 28], ['hero', 48]]) document.documentElement.style.setProperty('--fs-' + k, v * 1.5 + 'px'); return true; })()"
        put("s.set('lastExport', '2020-01-01'); localStorage.setItem('test-kept', 'no')")
        open_app("#/settings")
        cdp.value(big)
        h.settle(cdp, 400, 8000)
        bar_is(True, "reminder shows with large text")
        px = cdp.value("parseFloat(getComputedStyle(document.querySelector('.backup-bar span')).fontSize)")
        c.ok(px >= 19, "large text is in force on the reminder", str(px))
        narrow("large text, Settings with reminder")
        box = cdp.value("(() => { const r = document.querySelector('.backup-bar').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()")
        c.ok(box[0] >= 0 and box[1] >= 0 and box[2] <= 376 and box[3] <= 812, "the whole reminder is on the screen with large text", str(box))
        sizes = cdp.value(SIZES % ".backup-bar button")
        c.ok(all(w >= 44 and ht >= 44 for w, ht in sizes), "reminder buttons stay 44 px with large text", str(sizes))
        shot("large-reminder")
        # Doubled text on a short phone: the reminder stays a small part of the screen.
        cdp.value(big.replace("v * 1.5", "v * 2"))
        height(667)
        h.settle(cdp, 400, 8000)
        tall = cdp.value("document.querySelector('.backup-bar').offsetHeight")
        c.ok(tall <= 210, "at doubled text the reminder is at most 210 of 667 px", str(tall))
        sizes = cdp.value(SIZES % ".backup-bar button")
        c.ok(all(w >= 44 and ht >= 44 for w, ht in sizes), "buttons are 44 px at doubled text", str(sizes))
        right = cdp.value("Math.max(...[...document.querySelectorAll('.backup-bar *')].map((e) => e.getBoundingClientRect().right)) - document.querySelector('.backup-bar').getBoundingClientRect().right")
        rects = cdp.value("JSON.stringify([document.querySelector('.backup-bar'), ...document.querySelectorAll('.backup-bar *')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.slice(0, 12), r.left, r.right, getComputedStyle(e).fontSize, getComputedStyle(e).paddingLeft]; }))")
        c.ok(right <= 0, "nothing sticks out of the reminder at doubled text", f"{right} {rects}")
        got = cdp.value(CLEAR)
        c.ok(got == [True, True], "footer clear of the reminder at doubled text", str(got))
        shot("double-reminder")
        height(812)
        cdp.value(big)
        h.settle(cdp, 400, 8000)
        tap("[data-due-no]")
        shot("large-settings", "#persist-card")
        narrow("large text, storage card")
        cdp.value("document.querySelector('#fault-btn').scrollIntoView(); true")
        narrow("large text, footer")
        shot("large-footer", "#fault-btn")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
