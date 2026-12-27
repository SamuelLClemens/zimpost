#!/usr/bin/env python3
"""Headless Chrome: a short Today (MP-3) at 375 x 812 with insets 47 and 34 (and WIDTH=1440).

Run: python3 -I scripts/browser/test_mp3.py   (needs Chrome; CHROME=path to override)
Env: DARK=1 night colours; SHOTS=dir saves pictures; LIST=1 prints the measured first screen.
The page runs on a set clock (today, 10:00), so "This evening" is the same at any hour of the run. Made-up data only.
Rules: a task put off stays in one folded line with a count and returns at 18:00; Today, Later and Drop answer every
task due today or earlier, each with Undo; a dropped task comes back from the bin after the app was closed; a write
that does not reach the device is taken back and said; a tap on a free time fills the add field; the day ends.
"""
import base64
import datetime
import itertools
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_fixture as fx

# Today at 10:00, running on: one offset for the whole run, so a reload never steps back (the log orders by time).
# The offset is counted from the test clock of the harness (ENG-2), which this clock sits on top of.
_NOW = h.now()
OFFSET = int((_NOW.replace(hour=10, minute=0, second=0, microsecond=0) - _NOW).total_seconds() * 1000)
CLOCK = """(() => {
  const Real = Date;
  window.__off = %d;
  window.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + window.__off); }
    static now() { return Real.now() + window.__off; }
  };
})()""" % OFFSET

LONG = "Renew the household insurance and send the signed form back to the office before it closes for the holidays"
SEED = """(async () => {
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js'), st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Testville', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: type === 'weather' ? {placeId: 'pl-1'} : {}});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('weather'), mk('todo'), mk('calendar'), mk('notes')]});
  const t = log.todayYmd();
  let todo = log.emptyLog();
  const add = (id, text, due, time) => { todo = log.append(todo, {op: 'add', id, item: {text, due, time: time || '', done: false}}); };
  add('a', 'Call the dentist', t, '08:00');
  add('b', 'Pay water bill', log.addDays(t, -14));
  add('c', '%s', log.addDays(t, -3));
  for (let i = 0; i < 40; i++) add('o' + i, 'Old task ' + i, log.addDays(t, -2));
  await pieces.handle('p-c-todo', 'todo', 'log').write(todo);
  return true;
})()""" % LONG

# The stored tasks by id: {due, done}, and the ids in the bin.
TASKS = """(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
  const d = await p.handle('p-c-todo', 'todo', 'log').read();
  return {live: Object.fromEntries(log.fold(d).map((x) => [x.id, [x.due, !!x.done, x.text]])), bin: log.binned(d).map((x) => x.id)}; })()"""

# The first screen: where the day's parts end, what is cut.
SCREEN = """(() => {
  const q = (s) => document.querySelector(s);
  const bar = q('.tabbar'); const floor = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
  const bot = (s) => { const e = q(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().bottom) : null; };
  const cut = [...document.querySelectorAll('.today-top *')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && ['hidden', 'clip'].includes(getComputedStyle(e).overflowX) && !e.matches('.sr-only, .now-body, input, .skyhead, .skyhead *, .day-sky *')).map((e) => e.className + ':' + e.textContent.slice(0, 30));
  const small = [...document.querySelectorAll('.today-top button, .today-top summary, .today-top input')].filter((e) => e.getClientRects().length).filter((e) => e.getBoundingClientRect().height < 43.5 && !e.matches('[type=range]')).map((e) => e.outerHTML.slice(0, 60));
  return {floor: Math.round(floor), now: bot('.now'), next: bot('.tl .nx'), later: bot('.later'), end: bot('.day-end'), cards: bot('.today-cards'), cut, small, sw: document.documentElement.scrollWidth, W: innerWidth,
    nx: document.querySelectorAll('.nx .trow:not(.trow-empty)').length, count: q('.later-cnt').textContent};
})()"""


# Three made-up tasks for the first-screen measurement: Now, then two Next tiles, one of them with the given title.
TRIO = """(async (title) => {
  const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js'), s = await import('/js/lib/store.js');
  const t = log.todayYmd(); let todo = log.emptyLog();
  [['n', 'Pay water bill', 9], ['x', title, 3], ['y', 'Call the dentist', 2]].forEach(([id, text, back]) => { todo = log.append(todo, {op: 'add', id, item: {text, due: log.addDays(t, -back), time: '', done: false}}); });
  await p.handle('p-c-todo', 'todo', 'log').write(todo);
  s.set('todaySnooze', {});
  return true;
})"""
FIT = """(() => { const r = [...document.querySelectorAll('.nx .trow')].map((e) => e.getBoundingClientRect());
  return {n: r.length, side: r.length === 2 && Math.abs(r[0].top - r[1].top) < 1, second: r.length === 2 ? Math.round(r[1].bottom + scrollY) : null, both: Math.round(Math.max(...r.map((x) => x.bottom)) + scrollY),
    floor: Math.round(document.querySelector('.tabbar').getBoundingClientRect().top), weather: !!document.querySelector('.wx-svg'), sw: document.documentElement.scrollWidth, W: innerWidth,
    small: [...document.querySelectorAll('.nx button')].filter((e) => { const b = e.getBoundingClientRect(); return b.width < 43.5 || b.height < 43.5; }).length}; })()"""
TWO_LINE = "Renew the insurance form"


# Replaces the to-do list with made-up rows [id, title, days from today or null, time]; `eve` ids wait for the evening.
ROWS = """(async (rows, eve) => {
  const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js'), s = await import('/js/lib/store.js');
  const t = log.todayYmd(); let todo = log.emptyLog();
  rows.forEach(([id, text, off, time]) => { todo = log.append(todo, {op: 'add', id, item: {text, due: off === null ? '' : log.addDays(t, off), time, done: false}}); });
  await p.handle('p-c-todo', 'todo', 'log').write(todo);
  s.set('todaySnooze', Object.fromEntries(eve.map((id) => [id, t])));
  s.set('todayKept', {});
  return true;
})"""
MANY = [[f"f{i}", f"Task {i}", -9 + i, ""] for i in range(8)]
TIMED = [["n", "Pay water bill", -9, "08:00"], ["x", "Renew the insurance form", -1, "11:00"], ["y", "Call the dentist", -1, "12:30"]]
# Words of a Next date that lie under the circle or the answers button.
OVER = """(() => [...document.querySelectorAll('.nx .trow')].flatMap((row) => {
  const range = document.createRange(); range.selectNodeContents(row.querySelector('.trow-m'));
  return [...row.querySelectorAll('button')].filter((b) => [...range.getClientRects()].some((r) => { const o = b.getBoundingClientRect(); return r.right > o.left + 0.5 && r.left < o.right - 0.5 && r.bottom > o.top + 0.5 && r.top < o.bottom - 0.5; }))
    .map((b) => row.querySelector('.trow-m').textContent + ' under ' + b.dataset.act);
}))()"""


# Lines taken by the day and by the clock time of each Next date (1 each when unbroken), and words past the tile.
PARTS = """(() => [...document.querySelectorAll('.nx .trow')].map((row) => {
  const chars = []; const walk = document.createTreeWalker(row.querySelector('.trow-m'), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.length; i++) chars.push([n, i]);
  const text = chars.map(([n, i]) => n.data[i]).join('');
  const clock = /\\d{1,2}:\\d{2}(\\s?[AP]M)?/.exec(text);
  const box = row.getBoundingClientRect(); let out = false;
  const lines = (from, to) => { const r = document.createRange(); r.setStart(...chars[from]); r.setEnd(chars[to - 1][0], chars[to - 1][1] + 1);
    const rects = [...r.getClientRects()]; out = out || rects.some((x) => x.right > box.right - 1 || x.left < box.left + 1);
    return new Set(rects.map((x) => Math.round(x.top))).size; };
  const day = clock ? text.slice(0, clock.index).trimEnd() : text;
  return {text, day: day ? lines(0, day.length) : 1, time: clock ? lines(clock.index, clock.index + clock[0].length) : 1, out,
    size: parseFloat(getComputedStyle(row.querySelector('.trow-m')).fontSize)};
}))()"""
# A long day name and month (Wed, Sep 30), the widest the short date gets.
WIDE = (datetime.date(2026, 9, 30) - h.today()).days


def main():
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    tag = f"{width}{'-night' if dark else '-day'}"
    tmp = tempfile.mkdtemp(prefix="zp-mp3-")
    c = h.Checks("mp3-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    shots = os.environ.get("SHOTS")

    def shot(name, full=False):
        if shots:
            Path(shots, f"{name}-{tag}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=full)["data"]))

    def js(code):
        got = cdp.value(code, wait=True)
        if isinstance(got, dict) and "__exception" in got:
            raise RuntimeError(got["detail"])
        return got

    def settle():
        h.settle(cdp, 500, 8000)

    def click(sel):
        ok = js(f"(() => {{ const e = document.querySelector({sel!r}); if (!e) return false; e.click(); return true; }})()")
        settle()
        return ok

    def tasks():
        return js(TASKS)

    def undo():
        return click(".snack-undo")

    def open_fold(sel):
        js(f"(() => {{ document.querySelector({sel!r}).open = true; return true; }})()")

    loads = itertools.count()

    def load(tagq):
        cdp.call("Page.navigate", url=srv.url + f"?{tagq}{next(loads)}#/")   # a new address each time, so it really loads
        h.wait_for(cdp, "!!document.querySelector('.now [data-act=later]') && !!document.querySelector('.day-range')", timeout=25)
        settle()

    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        for source in (news.STUB, fx.STUB, CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        js(SEED)
        js(fx.LINE)  # the first-screen promise and "Add at" belong to the Line
        load("first")
        today = js("(async () => (await import('/js/lib/cal-log.js')).todayYmd())()")
        later_day = js("(async () => { const l = await import('/js/lib/cal-log.js'); return l.addDays(l.todayYmd(), 5); })()")
        tomorrow = js("(async () => { const l = await import('/js/lib/cal-log.js'); return l.addDays(l.todayYmd(), 1); })()")

        js("(() => { document.activeElement.blur(); window.scrollTo(0, 0); return true; })()")
        settle()
        m = js(SCREEN)
        if os.environ.get("LIST"):
            print("   first screen", json.dumps(m))
        shot("first")
        shot("page", True)
        c.ok(m["nx"] == 2, "at most two small things", str(m["nx"]))
        c.ok(js("!/tasks due:/.test(document.body.innerText)") is True, "no tasks-due bar lies over Today")
        c.ok(m["count"] == "40 more", "40 old tasks fold into one line with its count", m["count"])
        c.ok(m["end"] is not None and m["end"] > m["cards"], "the page has a visible end after the folds and the cards", str(m))
        c.ok(m["now"] <= m["floor"] or width >= 900, "Now and its answers are on the first screen", f"now {m['now']} of {m['floor']}")
        print(f"info {tag}: Next ends at {m['next']} px, the first screen ends at {m['floor']} px")
        c.ok(not m["cut"] and m["sw"] <= m["W"], "nothing is cut and no sideways scroll", str(m["cut"]))
        c.ok(not m["small"], "0 controls under 44 px in the day", str(m["small"]))
        c.ok(not js("[...document.querySelectorAll('.today-top *')].some((e) => /overdue|missed|late\\b/i.test(e.childNodes.length === 1 ? e.textContent : ''))"), "no overdue or missed words")

        now_title = js("document.querySelector('.now-title').textContent")
        c.ok(js("['done','keep','later','drop'].every((a) => document.querySelector('.now [data-act=' + a + ']'))") is True, "Now has Done, Today, Later and Drop")
        now_id = js("document.querySelector('.now [data-act=later]').dataset.id")
        before = tasks()["live"]

        # Today on an old task: it becomes today's; Undo gives the old day back.
        click(".now [data-act=keep]")
        c.ok(tasks()["live"][now_id][0] == today, "Today moves an old task to today", str(tasks()["live"][now_id]))
        undo()
        c.ok(tasks()["live"][now_id] == before[now_id], "Undo gives the old day back")

        # This evening: Later, then This evening.
        click(".now [data-act=later]")
        first = js("document.querySelector('.day-choose button').dataset.act")
        c.ok(first == "tomorrow", "Later offers tomorrow first", str(first))
        shot("later-open")
        click(".day-choose [data-act=tonight]")
        eve = js("(() => { const s = document.querySelector('.eve'); return [s.parentNode.hidden, s.open, s.querySelector('.later-cnt').textContent, s.querySelector('summary').textContent]; })()")
        c.ok(eve[0] is False and eve[1] is False and eve[2] == "1 waiting" and "This evening" in eve[3], "a task put off stays visible in a folded This evening line with a count", str(eve))
        c.ok(js("document.querySelector('.now-title').textContent") != now_title, "Now moves on")
        load("kept-evening")
        c.ok(js("document.querySelector('.eve .later-cnt').textContent") == "1 waiting", "it is still there after the app was opened again")
        open_fold(".eve")
        c.ok(js("document.querySelector('.eve .trow b').textContent") == now_title, "the fold names the task")
        shot("evening-open", True)
        click(".eve [data-act=keep]")
        c.ok(js("document.querySelector('.eve').parentNode.hidden") is True and tasks()["live"][now_id][0] == today, "Today in the evening fold brings it back, as today's")
        click(".now [data-act=later]")
        click(".day-choose [data-act=tonight]")
        js("(() => { window.__off += 9 * 3600000; return true; })()")
        c.ok(h.wait_for(cdp, "document.querySelector('.eve').parentNode.hidden", timeout=30), "at 18:00 it comes back on a page left open")
        load("morning")   # the set clock starts at 10:00 again

        # Later: tomorrow, then a picked day; a day that is not ahead is refused.
        js(f"(async () => {{ const s = await import('/js/lib/store.js'); s.set('todaySnooze', {{}}); return true; }})()")
        load("later")
        nid = js("document.querySelector('.now [data-act=later]').dataset.id")
        was = tasks()["live"][nid]
        click(".now [data-act=later]")
        click(".day-choose [data-act=tomorrow]")
        c.ok(tasks()["live"][nid][0] == tomorrow, "Later, Tomorrow moves it", str(tasks()["live"][nid]))
        undo()
        c.ok(tasks()["live"][nid] == was, "Undo of Later")
        click(".now [data-act=later]")
        js(f"(() => {{ const i = document.querySelector('.day-choose input'); i.value = {today!r}; i.dispatchEvent(new Event('input', {{bubbles: true}})); return true; }})()")
        click(".day-choose [data-act=move]")
        c.ok(tasks()["live"][nid] == was and h.wait_for(cdp, "/after today/.test(document.body.textContent)", timeout=5), "a day that is not ahead is refused in words")
        js(f"(() => {{ const i = document.querySelector('.day-choose input'); i.value = {later_day!r}; i.dispatchEvent(new Event('input', {{bubbles: true}})); return true; }})()")
        click(".day-choose [data-act=move]")
        c.ok(tasks()["live"][nid][0] == later_day, "Later moves it to the picked day", str(tasks()["live"][nid]))

        # Drop: the bin, Undo; then drop again, close the app, restore from the bin.
        did = js("document.querySelector('.now [data-act=drop]').dataset.id")
        kept = tasks()["live"][did]
        click(".now [data-act=drop]")
        c.ok(did in tasks()["bin"] and did not in tasks()["live"], "Drop puts it in the bin")
        undo()
        c.ok(tasks()["live"].get(did) == kept, "Undo of Drop")
        click(".now [data-act=drop]")
        load("closed")
        cdp.call("Page.navigate", url=srv.url + "?bin#/bin")
        h.wait_for(cdp, "!!document.querySelector('[data-act=restore]')", timeout=20)
        click("[data-act=restore]")
        c.ok(tasks()["live"].get(did) == kept, "a dropped task comes back from the bin after the app was closed")
        load("folds")

        # A Next row: one button shows its answers.
        c.ok(js("!document.querySelector('.nx [data-act=drop]')") is True, "Next rows keep their answers behind a button")
        click(".nx [data-act=ask]")
        c.ok(js("['keep','later','drop'].every((a) => document.querySelector('.nx [data-act=' + a + ']'))") is True, "a tap shows Today, Later and Drop on the Next row")
        nx_id = js("document.querySelector('.nx [data-act=drop]').dataset.id")
        click(".nx [data-act=drop]")
        c.ok(nx_id in tasks()["bin"], "Drop works on a Next row")
        hit = js("(() => { const b = document.querySelector('.snack-undo'); const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; })()")
        c.ok(hit is True, "nothing covers Undo")
        undo()

        # The fold: every task due today or earlier can be answered there too.
        open_fold(".later")
        rows = js("[...document.querySelectorAll('.later .later-list .trow')].map((r) => [r.querySelector('b').textContent, ['keep','later','drop'].every((x) => r.querySelector('[data-act=' + x + ']'))])")
        due = {v[2]: v[0] for v in tasks()["live"].values()}
        wrong = [t for t, has in rows if has != (due[t] <= today)]
        c.ok(len(rows) >= 38 and not wrong, "each folded task due today or earlier has Today, Later and Drop", str(wrong))
        fid = js("document.querySelector('.later .later-list [data-act=drop]').dataset.id")
        click(".later .later-list [data-act=drop]")
        c.ok(fid in tasks()["bin"] and js("document.querySelector('.later').open") is True, "Drop in the fold works and the fold stays open")
        undo()
        shot("more-open")

        # Storage full: nothing changes and it is said.
        full = tasks()
        js("(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; return true; })()")
        click(".now [data-act=drop]")
        said = h.wait_for(cdp, "/Could not save/.test(document.body.textContent)", timeout=8)
        js("(() => { IDBObjectStore.prototype.put = window.__put; return true; })()")
        c.ok(said and tasks()["live"].keys() == full["live"].keys(), "a failed write keeps the task and says so")

        # Tap a free time on the line, "Add at", type, save.
        js("(async () => { const s = await import('/js/lib/store.js'); s.set('draft.quick', ''); return true; })()")
        load("gap")
        box = js("(() => { const r = document.querySelector('.day-range'); r.scrollIntoView({block: 'center'}); const b = r.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()")
        x, y = box[0] + box[2] * 0.75, box[1] + box[3] / 2
        for kind in ("mousePressed", "mouseReleased"):
            cdp.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)
        settle()
        click(".day-add")
        seen = js("(() => { const i = document.querySelector('.qa-text'); const r = i.getBoundingClientRect(); return document.activeElement === i && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === i; })()")
        c.ok(seen is True, "Add at brings the add field into view, uncovered")
        js("(() => { const i = document.querySelector('.qa-text'); i.value = 'Fill the gap'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
        settle()
        hm = js("document.querySelector('.qa-time').value")
        js("(() => { document.querySelector('.qa').requestSubmit(); return true; })()")
        settle()
        hit = [v for v in tasks()["live"].values() if v[2] == "Fill the gap"]
        c.ok(bool(hm) and hm > "10:00" and hit and hit[0][0] == today, "a tap on a free time fills it and the typed task is saved", f"{hm} {hit}")

        cdp.call("Page.navigate", url=srv.url + "?due#/lists")
        c.ok(h.wait_for(cdp, "/tasks due:/.test(document.body.innerText)", timeout=15), "the tasks-due bar still shows on Lists")
        load("big")

        # A keyboard answer leaves focus on something sensible, also after the list repaints (not on the page body).
        def answer_from(sel, open_sel=None):
            js(ROWS + f"({json.dumps(MANY)}, [])")
            load("focus")
            if open_sel:
                open_fold(open_sel)
            if sel.startswith(".nx") and "done" not in sel:
                click(".nx [data-act=ask]")
            js(f"(() => {{ const b = document.querySelector({sel!r}); b.focus(); b.click(); return true; }})()")
            settle()
            cdp.sleep(600)
            return js("(() => { const a = document.activeElement; return a === document.body ? 'body' : a.matches('.now-title') ? 'now-title' : (a.closest('.later-list') ? 'fold ' : '') + a.dataset.act; })()")

        for sel, want in ((".now [data-act=done]", "now-title"), (".now [data-act=keep]", "now-title"), (".now [data-act=drop]", "now-title"),
                          (".nx [data-act=done]", "now-title"), (".nx [data-act=keep]", "now-title"), (".nx [data-act=drop]", "now-title")):
            got = answer_from(sel)
            c.ok(got == want, f"focus after {sel}", got)
        got = answer_from(".later .later-list [data-act=drop]", ".later")
        c.ok(got == "fold drop", "focus after Drop in a fold stays on the next Drop", got)

        # "Today" on a waiting task with no date (or a later one) must not claim the date changed.
        for name, off in (("undated", None), ("future", 4)):
            js(ROWS + f"({json.dumps([['n', 'Pay water bill', -2, ''], ['u', 'Water the plants', off, '']])}, ['u'])")
            load("eve-words")
            open_fold(".eve")
            click(".eve [data-act=keep]")
            said = js("document.querySelector('.snack').textContent")
            c.ok("Water the plants" in said and "today" not in said.lower(), f"{name} task: the words after Today are true", said)

        # Undo leaves the keyboard on the item that came back, never on the page.
        def undo_from(act, row, button=".snack-undo", open_sel=None):
            js(ROWS + f"({json.dumps(MANY)}, [])")
            load("undo")
            if open_sel:
                open_fold(open_sel)
            if row == ".nx" and act != "done":
                click(".nx [data-act=ask]")
            first = "tomorrow" if act == "tomorrow" else act
            if act == "tomorrow":
                click(f"{row} [data-act=later]")
            tid = js(f"document.querySelector('{row} [data-act={first}]').dataset.id")
            click(f"{row} [data-act={first}]")
            cdp.sleep(300)
            js(f"(() => {{ const b = document.querySelector('{button}'); b.focus(); b.click(); return true; }})()")
            settle()
            cdp.sleep(600)
            return tid, js("(() => { const a = document.activeElement; return a === document.body ? 'body' : a.dataset.id || a.className; })()")

        for act, row, button, fold in (("drop", ".now", ".snack-undo", None), ("keep", ".now", ".snack-undo", None), ("tomorrow", ".now", ".snack-undo", None),
                                       ("drop", ".nx", ".snack-undo", None), ("drop", ".later .later-list", ".snack-undo", ".later"), ("done", ".now", ".pm-btn", None)):
            tid, got = undo_from(act, row, button, fold)
            c.ok(got == tid, f"focus after Undo of {act} in {row} is on the item", f"{got}, wanted {tid}")

        # Next dates: the day and the time are each on one line, inside the tile and clear of the buttons.
        for w in ((375, 360, 320) if width < 900 else (width,)):
            cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=812, deviceScaleFactor=1, mobile=w < 500)
            js(ROWS + f"({json.dumps([['n', 'Pay water bill', WIDE - 9, '08:00'], ['x', TWO_LINE, WIDE, '12:30'], ['y', 'Call the dentist', WIDE, '22:30']])}, [])")
            load("dates")
            js("(() => { document.activeElement.blur(); window.scrollTo(0, 0); return true; })()")
            settle()
            parts = js(PARTS)
            over = js(OVER)
            c.ok(len(parts) == 2 and all(p["day"] == 1 and p["time"] == 1 and not p["out"] and p["size"] >= 13 for p in parts) and not over,
                 f"{w} px: Next day and time unbroken", f"{parts} {over}")
            if w == 375:
                f = js(FIT)
                print(f"info {tag}: timed two-line title, second Next item ends at {f['second']}, tab bar at {f['floor']}")
                c.ok(f["second"] <= f["floor"], "timed Next items end above the tab bar", f"{f['second']} of {f['floor']}")
                shot("dates")
            if w == 320:
                c.ok(js("[...document.querySelectorAll('.nx .trow')].every((r) => r.querySelector('.trow-m').getBoundingClientRect().left < r.getBoundingClientRect().left + 4)") is True,
                     "320 px: a narrow tile gives the date its own full row")
                shot("dates-320")
        cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812, deviceScaleFactor=1, mobile=width < 500)

        # A timed date in Next never lies under a button.
        for w in ((375, 360, 320) if width < 900 else ()):
            cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=812, deviceScaleFactor=1, mobile=True)
            for extra in (-1, -8):
                js(ROWS + f"({json.dumps([[i, x, (o if i == 'n' else extra), tm] for i, x, o, tm in TIMED])}, [])")
                load("over")
                over = js(OVER)
                c.ok(not over and js("document.documentElement.scrollWidth") <= w, f"{w} px, {-extra} days old: no date under a button", str(over))
        cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812, deviceScaleFactor=1, mobile=width < 500)

        # The first screen: the second Next item ends above the tab bar, with and without the weather picture.
        if width < 900:
            def fit(title, tag_):
                js(TRIO + f"({title!r})")
                load(tag_)
                js("(() => { document.activeElement.blur(); window.scrollTo(0, 0); return true; })()")
                settle()
                return js(FIT)

            for weather in (False, True):
                word = "with weather" if weather else "without weather"
                if weather:
                    js("(async () => { const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('k-test'); return true; })()")
                    load("wx-first")
                    h.wait_for(cdp, "!!document.querySelector('.wx-svg')", timeout=25)
                for name, title in (("two-line title", TWO_LINE), ("very long title", LONG)):
                    f = fit(title, "fit")
                    if weather:
                        h.wait_for(cdp, "!!document.querySelector('.wx-svg')", timeout=25)
                        settle()
                        f = js(FIT)
                    print(f"info {tag}: {word}, {name}: second Next item ends at {f['second']}, lowest {f['both']}, tab bar at {f['floor']}")
                    c.ok(f["weather"] == weather and f["side"] and not f["small"] and f["sw"] <= f["W"], f"{word}, {name}: two tiles side by side, 44 px targets", str(f))
                    if name == "two-line title":
                        c.ok(f["second"] <= f["floor"] and f["both"] <= f["floor"], f"{word}: both Next items are above the tab bar", f"{f['both']} of {f['floor']}")
                        shot("fit-weather" if weather else "fit")
                        cdp.call("Emulation.setDeviceMetricsOverride", width=320, height=812, deviceScaleFactor=1, mobile=True)
                        small = fit(title, "narrow")
                        if weather:
                            h.wait_for(cdp, "!!document.querySelector('.wx-svg')", timeout=25)
                            settle()
                            small = js(FIT)
                        print(f"info 320: {word}, {name}: second Next item ends at {small['second']}, tab bar at {small['floor']}, page width {small['sw']} of {small['W']}")
                        cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812, deviceScaleFactor=1, mobile=True)

        # Large text: the words wrap, nothing is cut and nothing runs off the side.
        js("(() => { document.documentElement.style.fontSize = '200%'; return true; })()")
        cdp.call("Page.setFontSizes", fontSizes={"standard": 32})
        settle()
        big = js(SCREEN)
        c.ok(big["sw"] <= big["W"] and not big["cut"], "large text: nothing cut, no sideways scroll", f"{big['sw']} {big['cut']}")
        shot("large-text", True)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
