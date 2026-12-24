#!/usr/bin/env python3
"""Headless Chrome: half-typed text in an add field survives closing the app (ZP-MP-1c).

Run: python3 -I scripts/browser/test_draft.py   (needs Chrome; CHROME=path to override)
Types in the Today quick add line and in the To-do card's own add field, closes Chrome for real (the process ends),
opens it again on the same profile and reads both fields. Then saving and emptying must remove the kept text.
Also: an overdue task shows its plain date, with no word and no red.
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_data as data
import today_fixture as fx

FIELDS = """(() => { const q = document.querySelector('.qa-text'); const c = document.querySelector('.td-add input[type=text]');
  return {quick: q ? q.value : null, card: c ? c.value : null, dirty: !!document.querySelector("[data-dirty='1']")}; })()"""
TYPE = """((sel, text) => { const e = document.querySelector(sel); e.value = text; e.dispatchEvent(new Event('input', {bubbles: true})); return true; })"""
LATE = """(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
  await pieces.handle('p-c-todo', 'todo', 'log').write(log.append(log.emptyLog(), {op: 'add', id: log.newId(), item: {text: 'Old task', due: log.addDays(log.todayYmd(), -3), done: false}}));
  return true; })()"""
OLD = """(() => { const e = document.querySelector('.td-due'); if (!e) return null;
  const probe = document.body.appendChild(document.createElement('span')); probe.style.color = 'var(--muted)';
  const muted = getComputedStyle(probe).color; probe.remove();
  return {text: e.textContent, colour: getComputedStyle(e).color, muted, all: document.body.textContent.includes('Overdue')}; })()"""
CARD = "document.querySelector('.td-add input[type=text]')"


def quit_chrome(chrome, cdp):
    """Close the browser the way a person closes the app: it ends by itself and writes its storage."""
    try:
        cdp.call("Browser.close")
    except (RuntimeError, ConnectionError, OSError):
        pass
    chrome.wait(timeout=20)


def main():
    c = h.Checks("draft-375")
    tmp = tempfile.mkdtemp(prefix="zp-draft-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")  # stays up: the same port is the same origin, so the same storage
    chrome, profile, cdp = h.start_chrome(375, 812)

    def open_app(path=""):
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url + path)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")

    def card_page():
        cdp.value("location.hash = '#/c/c-todo'; true")
        h.wait_for(cdp, f"!!{CARD}")
        h.settle(cdp, 600, 8000)

    def today():
        cdp.value("location.hash = '#/'; true")
        h.wait_for(cdp, "!!document.querySelector('.qa-text')")
        h.settle(cdp, 600, 8000)

    def reopen():
        nonlocal chrome, cdp
        quit_chrome(chrome, cdp)
        c.ok(chrome.poll() is not None, "the browser process has ended before the reopen")
        chrome, _, cdp = h.start_chrome(375, 812, profile=profile)
        open_app()
        today()

    try:
        open_app()
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(data.CARDS12, wait=True)
        cdp.value(LATE, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?seeded#/")
        h.wait_for(cdp, "!!document.querySelector('.qa-text')")
        card_page()
        old = cdp.value(OLD)
        c.ok(old and "Overdue" not in old["text"] and not old["all"], "a past task shows its plain date, no word", str(old))
        c.ok(old and old["colour"] == old["muted"], "the date is in the muted colour", str(old))
        cdp.value(TYPE + "('.td-add input[type=text]', 'Half a card ta')")
        today()
        cdp.value(TYPE + "('.qa-text', 'Half a quick li')")
        f = cdp.value(FIELDS)
        c.ok(f["dirty"], "typed text still holds back an update", str(f))
        reopen()
        f = cdp.value(FIELDS)
        c.ok(f["quick"] == "Half a quick li", "quick add text is back after close and reopen", str(f))
        c.ok(not f["dirty"], "a kept draft does not hold back an update", str(f))
        card_page()
        f = cdp.value(FIELDS)
        c.ok(f["card"] == "Half a card ta", "the card's add field text is back after close and reopen", str(f))
        cdp.value("document.querySelector('.td-add').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        today()
        cdp.value("document.querySelector('.qa').requestSubmit(); true")
        h.wait_for(cdp, "document.querySelector('.qa-text').value === ''")
        h.settle(cdp, 600, 8000)
        reopen()
        f = cdp.value(FIELDS)
        card_page()
        g = cdp.value(FIELDS)
        c.ok(f["quick"] == "" and g["card"] == "", "saving removes the kept text", str((f, g)))
        today()
        cdp.value(TYPE + "('.qa-text', 'to be emptied')")
        cdp.value(TYPE + "('.qa-text', '')")
        card_page()
        cdp.value(TYPE + "('.td-add input[type=text]', 'to be emptied')")
        cdp.value(TYPE + "('.td-add input[type=text]', '')")
        reopen()
        f = cdp.value(FIELDS)
        card_page()
        g = cdp.value(FIELDS)
        c.ok(f["quick"] == "" and g["card"] == "", "clearing the field removes the kept text", str((f, g)))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
