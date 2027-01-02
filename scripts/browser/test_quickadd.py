#!/usr/bin/env python3
"""Headless Chrome: the Today quick add bar (ZP-QUICKADD-1 and -2) at 375 x 812 (WIDTH=1440 for wide).

Run: python3 -I scripts/browser/test_quickadd.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots, SCHEME=light or dark)
Checks: the bar is on Today; typing "Dentist Friday 9am" shows the reading and fills the date field; the add button
is a 44 px round target and the fields are at least 44 px; adding writes a dated, timed task to the To-do card and
clears the line; a typed line makes the page unsaved (an update waits), an empty bar does not; text typed by hand
in the date field wins over the words; the page does not scroll sideways. ZP-QUICKADD-2: the reading shows as
chips (day, time, list) before saving; a part that was not read is named and stops the first Add, the title stays
whole; a time set by hand answers the doubt; the saved time shows on Today, in the Calendar card (not "All day")
and in Search. MP-5a: each of the five kinds is previewed, saved once, undone, binned and restored; a kind without
its card is not offered; a save that does not reach the device keeps the line. MP-5b: repeats and promises.
"""
import base64
import os
import tempfile
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_fixture as fx

BAR = """(() => { const q = document.querySelector('.page:not([hidden]) .qa'); if (!q) return null; const hiddenAtRest = q.querySelector('.qa-fields').getBoundingClientRect().height === 0; q.querySelector('.qa-text').focus(); const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  return {go: r(q.querySelector('.plus')), text: r(q.querySelector('.qa-text')), date: r(q.querySelector('.qa-date')), time: r(q.querySelector('.qa-time')), list: r(q.querySelector('.qa-list')),
    goRadius: getComputedStyle(q.querySelector('.plus')).borderRadius, sw: document.documentElement.scrollWidth, W: innerWidth, top: Math.round(q.getBoundingClientRect().top),
    hiddenAtRest, inlineStyles: q.querySelectorAll('[style]').length}; })()"""
PIECE = """(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
  const type = '%s', data = await pieces.handle('p-c-' + type, type, type === 'notes' ? 'doc' : 'log').read();
  if (type === 'notes') return ((data && data.notes) || []).filter((n) => !n.deleted).map((n) => n.text);
  return log.fold(data || log.emptyLog()); })()"""
SUBMIT = "document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true"
SAID = "document.querySelector('.page:not([hidden]) .qa-preview').textContent"
TAP = "(() => { document.querySelector('.page:not([hidden]) .qa-kind[data-kind=%s]').click(); return true; })()"
TYPE = """((v) => { const i = document.querySelector('.page:not([hidden]) .qa-text'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })"""


def kinds(c, cdp, width):
    """MP-5a: shopping, note, spending, event and a second task through the one line."""
    def piece(kind):
        return cdp.value(PIECE % kind, wait=True) or []

    def add(line, tap=None):
        cdp.value(TYPE + "(%r)" % line)
        if tap:
            cdp.value(TAP % tap)
        h.settle(cdp, 400, 8000)
        chips = cdp.value("(document.querySelector('.qa-chips') || {}).textContent || ''")
        cdp.value(SUBMIT)
        h.settle(cdp, 600, 8000)
        return chips

    def undo():
        cdp.value("document.querySelector('.snack-undo').click(); true")
        h.settle(cdp, 600, 8000)

    cdp.value("""(async () => { const st = await import('/js/lib/store.js'), l = st.get('layout');
      for (const type of ['shopping', 'notes', 'budget']) l.cards.push({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: type === 'budget' ? {home: 'USD'} : {}});
      st.set('layout', l); return true; })()""", wait=True)
    cdp.call("Page.navigate", url=cdp.value("location.origin") + "/?kinds=1#/")
    h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
    cdp.value("document.querySelector('.page:not([hidden]) .qa-text').focus(); true")   # the working part comes on the first touch
    h.wait_for(cdp, "document.querySelectorAll('.qa-kind').length === 5 && !document.querySelector('.qa-kinds').hidden")
    h.settle(cdp, 600, 8000)
    row = cdp.value("[...document.querySelectorAll('.qa-kind')].map((b) => { const r = b.getBoundingClientRect(); b.closest('form').querySelector('.qa-text').focus(); const s = b.getBoundingClientRect(); return [b.dataset.kind, Math.round(s.width), Math.round(s.height), !!b.getAttribute('aria-label')]; })")
    c.ok([x[0] for x in row] == ["task", "shopping", "note", "spending", "event"] and all(x[1:] == [44, 44, True] for x in row), "five named 44 px kind buttons", str(row))
    cases = [
        ("shopping", "buy oat milk", None, "shopping", lambda d: [x.get("text") for x in d].count("oat milk"), "Shopping"),
        ("note", "note: gate code 4411", None, "notes", lambda d: d.count("gate code 4411"), "Note"),
        ("spending", "spent 12 on lunch", None, "budget", lambda d: sum(1 for x in d if x.get("note") == "lunch" and x.get("minor") == 1200 and x.get("cat") == "other"), "Other"),
        ("event", "Optician tomorrow 3pm", "event", "calendar", lambda d: sum(1 for x in d if x.get("title") == "Optician" and x.get("time") == "15:00" and x.get("end") == "16:00"), "Reminder"),
    ]
    for kind, line, tap, card, found, chip in cases:
        chips = add(line, tap)
        c.ok(chip in chips, f"{kind}: the reading names the kind and what is filled in", chips)
        c.ok(found(piece(card)) == 1 and cdp.value("document.querySelector('.qa-text').value") == "", f"{kind}: saved once and the line is clear", str(piece(card))[:300])
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-{kind}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        undo()
        c.ok(found(piece(card)) == 0, f"{kind}: Undo takes it away", str(piece(card))[:300])
    # two fast Enters
    cdp.value(TYPE + "('Water plants')")
    cdp.value("(() => { const f = document.querySelector('.page:not([hidden]) .qa'); f.requestSubmit(); f.requestSubmit(); return true; })()")
    h.settle(cdp, 800, 8000)
    c.ok([x.get("text") for x in piece("todo")].count("Water plants") == 1, "two fast Adds save one task")
    # an event without a day is asked for, not guessed
    add("Haircut", "event")
    c.ok("Which day" in cdp.value(SAID) and cdp.value("document.querySelector('.qa-text').value") == "Haircut" and not [x for x in piece("calendar") if x.get("title") == "Haircut"], "an event without a day is not saved", cdp.value(SAID))
    # a long note line does not fit another kind: refused, never cut
    long = "x" * 200
    cdp.value(TAP % "note")
    cdp.value(TYPE + "(%r)" % long)
    cdp.value(TAP % "task")
    c.ok(cdp.value("document.querySelector('.qa-text').value.length") == 200 and "Only a note" in cdp.value(SAID), "switching kind keeps a long line", cdp.value(SAID))
    cdp.value(TYPE + "('')")
    cdp.value(TAP % "task")
    # a save that does not reach the device keeps the words, and the retry does not make a copy
    cdp.value("(() => { window.__tx = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, mode) { if (mode === 'readwrite') throw new DOMException('full', 'QuotaExceededError'); return window.__tx.apply(this, arguments); }; return true; })()")
    add("spent 7 on parking", "spending")
    said = cdp.value(SAID)
    c.ok(cdp.value("document.querySelector('.qa-text').value") == "spent 7 on parking" and "Added" not in said, "a save that failed keeps the line and does not say Added", said)
    cdp.value("(() => { IDBDatabase.prototype.transaction = window.__tx; return true; })()")
    cdp.value(SUBMIT)
    h.settle(cdp, 800, 8000)
    c.ok(sum(1 for x in piece("budget") if x.get("note") == "parking") == 1 and cdp.value("document.querySelector('.qa-text').value") == "", "the retry saves it once", str(piece("budget"))[:300])
    # the bin: the undone items wait there; restore and delete for good leave the other notes alone
    add("note: keep this one")
    cdp.value("location.hash = '#/bin'; true")
    h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .bin-row')")
    names = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .bin-name')].map((e) => e.textContent)")
    c.ok(any("oat milk" in n for n in names) and any("gate code" in n for n in names) and any(n.startswith("lunch, ") for n in names) and "Optician" in names, "the bin lists the four kinds", str(names))

    def press(name, act):
        cdp.value("(() => { const li = [...document.querySelectorAll('.page:not([hidden]) .bin-row')].find((e) => e.querySelector('.bin-name').textContent.includes(%r)); li.querySelector('[data-act=%s]').click(); return true; })()" % (name, act))
        h.settle(cdp, 600, 8000)

    press("lunch", "restore")
    c.ok(sum(1 for x in piece("budget") if x.get("note") == "lunch") == 1, "an expense comes back from the bin")
    press("gate code", "restore")
    c.ok(sorted(piece("notes")) == ["gate code 4411", "keep this one"], "restoring a note keeps every note", str(piece("notes")))
    cdp.value("location.hash = '#/'; true")
    h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
    cdp.value("(async () => { const p = await import('/js/lib/pieces.js'), nd = await import('/js/lib/note-doc.js'); await p.handle('p-c-notes', 'notes', 'doc').update((d) => nd.remove(d, d.notes.find((n) => n.text === 'gate code 4411').id)); return true; })()", wait=True)
    cdp.value("location.hash = '#/bin'; true")
    h.wait_for(cdp, "[...document.querySelectorAll('.page:not([hidden]) .bin-name')].some((e) => e.textContent.includes('gate code'))")
    press("gate code", "ask-one")
    cdp.value("document.querySelector('.page:not([hidden]) [data-act=yes-one]').click(); true")
    h.settle(cdp, 1000, 8000)
    names = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .bin-name')].map((e) => e.textContent)")
    c.ok(piece("notes") == ["keep this one"] and not any("gate code" in n for n in names), "delete for good empties that note only", str([piece("notes"), names]))
    cdp.value("location.hash = '#/'; true")
    h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
    # a kind whose card is gone is not offered, and its words stay a task
    cdp.value("(async () => { const l = await import('/js/lib/layout.js'); l.update('c-budget', { hidden: true }); return true; })()", wait=True)
    cdp.call("Page.navigate", url=cdp.value("location.origin") + "/?third=1#/")
    h.wait_for(cdp, "document.querySelectorAll('.qa-kind').length > 0")
    cdp.value(TYPE + "('spent 5 on gum')")
    h.settle(cdp, 600, 8000)
    have = cdp.value("[...document.querySelectorAll('.qa-kind')].map((b) => b.dataset.kind)")
    c.ok("spending" not in have and len(have) == 4 and "Task" in cdp.value("document.querySelector('.qa-chips').textContent"), "without a Budget card there is no Spending kind", str(have))


FULL = """(() => { window.__tx = window.__tx || IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, mode) {
  if (mode === 'readwrite') throw new DOMException('full', 'QuotaExceededError'); return window.__tx.apply(this, arguments); }; return true; })()"""
FREE = "(() => { IDBDatabase.prototype.transaction = window.__tx; return true; })()"
# What is on the disk itself, not what the app still holds in memory.
DISK = """(async () => { const log = await import('/js/lib/cal-log.js'); const db = await new Promise((r) => { const o = indexedDB.open('zimpost'); o.onsuccess = () => r(o.result); });
  const rec = await new Promise((r) => { const q = db.transaction('pieces').objectStore('pieces').get('p-c-%s'); q.onsuccess = () => r(q.result); });
  db.close(); return log.fold((rec && rec.data) || log.emptyLog()).map((x) => x.text || x.title || x.note); })()"""
RETRY = "(() => { const b = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /retry/i.test(e.textContent)); if (b) b.click(); return !!b; })()"
# Is every kind button the thing a finger would hit, also with the row where the fixed Undo bar sits?
HIT = """(() => { const row = document.querySelector('.page:not([hidden]) .qa-kinds'); let r = row.getBoundingClientRect(); window.scrollBy(0, (r.top + r.height / 2) - (innerHeight - 100));
  return [...row.children].filter((b) => { const q = b.getBoundingClientRect(); const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !hit || hit.closest('.qa-kind') !== b; }).map((b) => b.dataset.kind); })()"""


def review(c, cdp):
    """The review of PR 252: nothing saved is ever purged, the same words can be added again, the Undo bar covers no
    control of the box, and an event is not called a task."""
    def fresh(q):
        cdp.call("Page.navigate", url=cdp.value("location.origin") + "/?%s=1#/" % q)
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
        cdp.value("document.querySelector('.page:not([hidden]) .qa-text').focus(); true")
        h.wait_for(cdp, "!!document.querySelector('.qa-kinds') && !document.querySelector('.qa-kinds').hidden")
        h.settle(cdp, 600, 8000)

    def send(line, wait=800):
        cdp.value(TYPE + "(%r)" % line)
        h.settle(cdp, 300, 8000)
        cdp.value(SUBMIT)
        h.settle(cdp, wait, 8000)

    def disk(card):
        return cdp.value(DISK % card, wait=True) or []

    def value():
        return cdp.value("document.querySelector('.page:not([hidden]) .qa-text').value")

    cdp.value("(async () => { (await import('/js/lib/layout.js')).update('c-budget', { hidden: false }); return true; })()", wait=True)
    fresh("loss")
    cdp.value(FULL)
    send("buy LOSSMILK")
    cdp.value(FREE)
    c.ok(cdp.value(RETRY), "a failed add shows Retry")
    h.settle(cdp, 1200, 8000)
    c.ok(disk("shopping").count("LOSSMILK") == 1 and value() == "", "Retry saves it and the line is done", str([disk("shopping"), value()]))
    send("buy LOSSEGGS")
    c.ok(disk("shopping").count("LOSSMILK") == 1 and disk("shopping").count("LOSSEGGS") == 1, "the next add keeps the saved one", str(disk("shopping")))
    fresh("dup")
    cdp.value(FULL)
    send("spent 4 on DUP")
    cdp.value(FREE)
    cdp.value(RETRY)
    h.settle(cdp, 1200, 8000)
    cdp.value(TYPE + "('')")
    send("spent 4 on DUP")
    c.ok(disk("budget").count("DUP") == 2, "the same words again are a second expense", str(disk("budget")))
    # a changed line after Retry, with the words edited before it saved
    fresh("edit")
    cdp.value(FULL)
    send("buy KEEPA")
    cdp.value(TYPE + "('buy KEEPAB')")
    cdp.value(FREE)
    cdp.value(RETRY)
    h.settle(cdp, 1200, 8000)
    cdp.value(SUBMIT)
    h.settle(cdp, 800, 8000)
    c.ok(disk("shopping").count("KEEPA") == 1 and disk("shopping").count("KEEPAB") == 1, "a saved item stays when the line was edited", str(disk("shopping")))
    fresh("cover")
    send("Ring mum")
    cdp.value(TYPE + "('Optician')")
    h.settle(cdp, 400, 8000)
    c.ok(cdp.value("!!document.querySelector('.snack-undo')"), "the Undo bar is still there")
    covered = cdp.value(HIT)
    c.ok(covered == [], "the Undo bar covers no kind button", str(covered))
    cdp.value(TAP % "event")
    send("Optician tomorrow 3pm", 600)
    said = cdp.value(SAID)
    c.ok("Calendar" in said and "due" not in said and "Optician" in said, "an event is said to be on the Calendar", said)


LOG = """(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
  return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text.startsWith('Bins')); })()"""


def repeats(c, cdp, width):
    """MP-5b: a repeat and a promise from the line, the next one on a tick, and back on an un-tick."""
    cdp.call("Page.navigate", url=cdp.value("location.origin") + "/?rep=1#/")
    h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
    cdp.value("document.querySelector('.page:not([hidden]) .qa-text').focus(); true")
    h.wait_for(cdp, "!!document.querySelector('.qa-promise') && !document.querySelector('.qa-kinds').hidden")
    h.settle(cdp, 600, 8000)

    def promise(name):
        cdp.value("((v) => { const i = document.querySelector('.page:not([hidden]) .qa-promise'); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })(%r)" % name)

    def items():
        return cdp.value(LOG, wait=True)

    cdp.value(TAP % "event")
    cdp.value(TYPE + "('Bins every day')")
    h.settle(cdp, 400, 8000)
    cdp.value(SUBMIT)
    h.settle(cdp, 600, 8000)
    c.ok("cannot repeat" in cdp.value(SAID) and cdp.value("document.querySelector('.qa-text').value") == "Bins every day", "a repeating event is refused and the words stay", cdp.value(SAID))
    cdp.value(TAP % "task")
    cdp.value(TYPE + "('Bins every Monday')")
    promise("Sam")
    h.settle(cdp, 400, 8000)
    chips = cdp.value("document.querySelector('.qa-chips').textContent")
    box = cdp.value("(() => { const r = document.querySelector('.qa-promise').getBoundingClientRect(); return [Math.round(r.height), document.documentElement.scrollWidth <= innerWidth]; })()")
    c.ok("Every Monday" in chips and "Promised to Sam" in chips and box[0] >= 44 and box[1], "the repeat and the promise show before saving, 44 px, no sideways scroll", str([chips, box]))
    c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === '1'"), "a typed name is unsaved input")
    if os.environ.get("SHOTS"):
        Path(os.environ["SHOTS"], f"quickadd-repeat-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    cdp.value(SUBMIT)
    h.settle(cdp, 800, 8000)
    got = items()
    c.ok(len(got) == 1 and got[0]["repeat"] == {"every": "week", "day": 1} and got[0]["promise"] == {"who": "Sam"} and got[0]["text"] == "Bins" and cdp.value("document.querySelector('.qa-promise').value") == "", "saved once with both fields", str(got))
    tick = "(() => { const b = [...document.querySelectorAll('[data-cid=c-todo] .td-row')].find((e) => e.textContent.includes('Bins') && %s e.classList.contains('is-done')).querySelector('.lr-box'); b.click(); return true; })()"
    row = h.wait_for(cdp, "([...document.querySelectorAll('[data-cid=c-todo] .td-row')].find((e) => e.textContent.includes('Bins')) || {}).textContent", timeout=10)
    c.ok(bool(row) and "Every Monday" in row and "Promised to Sam" in row, "the To-do row says both", str(row))
    cdp.value(tick % "!")
    h.settle(cdp, 800, 8000)
    got = items()
    c.ok(sorted(x["done"] for x in got) == [False, True] and len({x["due"] for x in got}) == 2, "one tick makes one next task", str(got))
    cdp.value(tick % "")
    h.settle(cdp, 800, 8000)
    got = items()
    c.ok(len(got) == 1 and got[0]["done"] is False, "the un-tick takes the untouched next one back", str(got))
    today = cdp.value("""(async () => { const tp = await import('/js/lib/today-plan.js'), cards = tp.todoCards(), log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
      const read = async () => log.fold(await pieces.handle(cards[0].pid, 'todo', 'log').read()).filter((x) => x.text === 'Bins');
      const it = { id: (await read())[0].id, pid: cards[0].pid }; await tp.complete(it); const a = (await read()).length; await tp.reopen(it); return [a, (await read()).length]; })()""", wait=True)
    c.ok(today == [2, 1], "Today's tick and its Undo do the same", str(today))


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"quickadd-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-qa-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if os.environ.get("SCHEME"):   # SCHEME=light for design shots (headless Chrome is dark by default)
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": os.environ["SCHEME"]}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?again=1#/")
        h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 6 && !!document.querySelector('.qa')")
        m = cdp.value(BAR)
        c.ok(m is not None, "the quick add bar is on Today")
        c.ok(m["go"] == [44, 44] and m["goRadius"] == "999px", "the add button is a round 44 px target", str(m["go"]))
        c.ok(m["hiddenAtRest"], "date and list wait until the line has focus or text (ZP-DESIGN2)")
        c.ok(min(m["text"][1], m["date"][1], m["time"][1], m["list"][1]) >= 44, "line, date, time and list are at least 44 px high", str([m["text"], m["date"], m["time"], m["list"]]))
        c.ok(m["sw"] <= m["W"], "the page does not scroll sideways", f"{m['sw']} of {m['W']}")
        c.ok(m["inlineStyles"] == 0, "no inline styles in the bar")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === undefined"), "an empty bar is not unsaved input")
        cdp.value(TYPE + "('Dentist Friday 9am')")
        h.wait_for(cdp, "document.querySelectorAll('.qa-chip.is-set').length === 2")  # the word reader loads with the bar
        prev = cdp.value("document.querySelector('.qa-preview').textContent")
        c.ok(prev.startswith("Will add: Dentist") is False and "Dentist" in prev and ("09:00" in prev or "9:00" in prev) and "To-do" in prev, "the preview shows title, date, time and list", prev)
        c.ok(bool(cdp.value("/^\\d{4}-\\d{2}-\\d{2}$/.test(document.querySelector('.qa-date').value)")), "the date field follows the words")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === '1'"), "typed text makes the page unsaved (an update waits)")
        chips = cdp.value("[...document.querySelectorAll('.qa-chip')].map((e) => [e.textContent, e.classList.contains('is-set')])")
        c.ok([x[1] for x in chips] == [False, True, True, False] and not cdp.value("!!document.querySelector('.qa-warn')"), "kind, day, time and list show as chips, no warning", str(chips))
        c.ok(cdp.value("document.querySelector('.qa-time').value") == "09:00", "the time field follows the words")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("document.querySelector('.qa-text').value === ''"), "adding clears the line")
        c.ok(cdp.value("document.querySelector('.qa').dataset.dirty === undefined"), "after adding nothing is unsaved")
        got = h.wait_for(cdp, "document.querySelector('[data-cid=c-todo]').textContent.includes('Dentist')", timeout=10)
        c.ok(bool(got), "the To-do card now lists Dentist")
        item = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text === 'Dentist'); })()""", wait=True)
        c.ok(len(item) == 1 and item[0]["time"] == "09:00" and item[0]["due"] > "2000" and item[0]["done"] is False, "stored as one open task with a due date and time", str(item))
        # a date typed by hand wins over the words; unknown words stay in the title
        cdp.value(TYPE + "('Get milk tomorrow')")
        cdp.value("""(() => { const d = document.querySelector('.page:not([hidden]) .qa-date'); d.value = '2031-01-02'; d.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        item = cdp.value("""(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text === 'Get milk'); })()""", wait=True)
        c.ok(len(item) == 1 and item[0]["due"] == "2031-01-02", "a date set by hand wins", str(item))
        c.ok(cdp.value("document.querySelector('.qa-date').value === ''"), "the date field is empty again after adding")
        # ZP-QUICKADD-2: a part that was not read is named, and the first Add saves nothing
        count = """(async () => { const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
          return log.fold((await pieces.handle('p-c-todo', 'todo', 'log').read()) || log.emptyLog()).filter((x) => x.text.startsWith('Dinner')); })()"""
        cdp.value(TYPE + "('Dinner with Sam today at 7')")
        warn = cdp.value("(document.querySelector('.qa-warn') || {}).textContent || ''")
        c.ok('"at 7"' in warn and cdp.value("document.querySelector('.qa-title').textContent") == "Dinner with Sam at 7", "the part that was not read is named and stays in the title", warn)
        c.ok(cdp.value("document.querySelector('.qa-time').value") == "", "no time is guessed for 'at 7'")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-unsure-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        c.ok(len(cdp.value(count, wait=True)) == 0 and cdp.value("document.querySelector('.qa-text').value") == "Dinner with Sam today at 7", "the first Add saves nothing and keeps the line")
        c.ok("Add again" in cdp.value("(document.querySelector('.qa-warn') || {}).textContent || ''"), "the form says how to go on")
        # a time set by hand answers the doubt: the warning goes and the next Add saves it
        cdp.value("""(() => { const d = document.querySelector('.page:not([hidden]) .qa-time'); d.value = '19:00'; d.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        c.ok(not cdp.value("!!document.querySelector('.qa-warn')") and "7:00" in cdp.value("document.querySelector('.qa-chips').textContent").replace("19:00", "7:00"), "a time set by hand clears the warning and shows as a chip")
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 600, 8000)
        item = cdp.value(count, wait=True)
        c.ok(len(item) == 1 and item[0]["time"] == "19:00" and item[0]["due"] == cdp.value("(async () => (await import('/js/lib/cal-log.js')).todayYmd())()", wait=True), "saved once, today at 19:00", str(item))
        said = cdp.value("document.querySelector('.qa-preview').textContent")
        c.ok("Today" in said and ("7:00" in said or "19:00" in said), "the line after saving names the day and the time", said)
        # the saved time shows on Today, in the Calendar card and in Search
        h.settle(cdp, 800, 8000)
        cal = h.wait_for(cdp, "(() => { const li = [...document.querySelectorAll('[data-cid=c-calendar] .cal-item')].find((e) => e.textContent.includes('Dinner with Sam')); return li ? (li.querySelector('.cal-when') || {textContent: 'NONE'}).textContent : null; })()", timeout=10)
        c.ok(cal in ("19:00", "7:00 PM"), "the Calendar card shows the task at its time, not All day", str(cal))
        page = cdp.value("document.querySelector('.page:not([hidden])').innerText")
        c.ok(any(("Dinner with Sam" in ln or i and "Dinner with Sam" in page.splitlines()[i - 1]) and ("7:00" in ln or "19:00" in ln) for i, ln in enumerate(page.splitlines())) or bool(cdp.value("[...document.querySelectorAll('.page:not([hidden]) *')].some((e) => e.children.length < 6 && /Dinner with Sam at 7/.test(e.textContent) && /7:00|19:00/.test(e.textContent) && e.textContent.length < 160)")), "Today shows the task with its time")
        if os.environ.get("SHOTS"):
            cdp.value("document.querySelector('[data-cid=c-calendar]').scrollIntoView({block: 'center'}); true")
            Path(os.environ["SHOTS"], f"quickadd-calendar-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("location.hash = '#/search'; true")
        h.wait_for(cdp, "!!document.querySelector('#sr-q')")
        cdp.value("(() => { const i = document.querySelector('#sr-q'); i.focus(); i.value = 'dinner'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
        sub = h.wait_for(cdp, "(document.querySelector('.sr-group[data-k=task] .sr-sub') || {}).textContent", timeout=10)
        c.ok(bool(sub) and sub.startswith("Due ") and ("7:00" in sub or "19:00" in sub), "Search shows the due day and the time", str(sub))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"quickadd-search-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.value("location.hash = '#/'; true")
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .qa-text')")
        # nothing typed: Add does nothing and nothing is dropped
        cdp.value("document.querySelector('.page:not([hidden]) .qa').requestSubmit(); true")
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("document.activeElement.classList.contains('qa-text')"), "an empty add puts the focus back on the line")
        kinds(c, cdp, width)
        review(c, cdp)
        repeats(c, cdp, width)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
