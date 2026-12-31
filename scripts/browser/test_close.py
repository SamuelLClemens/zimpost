#!/usr/bin/env python3
"""Headless Chrome: the evening close (CLOSE-1) at 375 x 812 (WIDTH=1440 x 900 for wide), on the harness clock.

Run: python3 -I scripts/browser/test_close.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Checks: at noon there is no offer; from 18:00 there is one "Close the day", with 0, 2 and 8 unfinished plans (two
to-do cards). The tap moves exactly the open tasks due today or earlier to tomorrow, in one tap: same ids, no task
added or dropped, done, later and undated tasks and every calendar event (also one of several days) unchanged. The
closed page shows the still picture and tomorrow's first plan, nothing to scroll, no counting or scolding words, no
motion under reduced motion, 44 px buttons and 4.5:1 words, light and dark, and stays closed after a reload. Undo
gives every task its own day back. A write that does not reach the device leaves every day as it was and says so.
The next morning Today is open again with the moved tasks due that day. Made-up words only.
"""
import base64
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import today_data as data
import today_fixture as fx

# Two to-do cards, N unfinished tasks (due today or earlier) split between them, and what must never move.
SEED = """(async (n, look) => {
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js'), st = await import('/js/lib/store.js');
  const cl = await import('/js/lib/cal-list.js'); cl.list().forEach((x) => cl.remove(x.id));
  const lay = st.get('layout');
  if (!lay.cards.some((c) => c.cid === 'c-todo2')) lay.cards.push({cid: 'c-todo2', pieceId: null, type: 'todo', collapsed: true, size: 'compact', span: 1, config: {}});
  st.set('layout', lay);
  st.set('look', look); st.set('device.dayClosed', {});
  const today = log.todayYmd();
  const add = (lg, id, item) => log.append(lg, {op: 'add', id, item});
  const names = ['Call the dentist', 'Pay water bill', 'Buy stamps', 'Book train tickets', 'Return library books', 'Plan the week', 'Renew form', 'Water the plants'];
  const a = [], b = [];
  let one = log.emptyLog(), two = log.emptyLog();
  for (let i = 0; i < n; i += 1) {
    const item = {text: names[i], due: log.addDays(today, -(i % 3)), time: i === 1 ? '09:30' : '', done: false};
    if (i % 4 === 1) two = add(two, 'two-' + i, item); else one = add(one, 'one-' + i, item);
  }
  one = add(one, 'x-done', {text: 'Already done', due: today, done: true});
  one = add(one, 'x-later', {text: 'Next week thing', due: log.addDays(today, 6), done: false});
  one = add(one, 'x-none', {text: 'Someday idea', due: '', done: false});
  await pieces.handle('p-c-todo', 'todo', 'log').write(one);
  await pieces.handle('p-c-todo2', 'todo', 'log').write(two);
  let cal = log.emptyLog();
  cal = add(cal, 'ev-a', {date: today, allDay: false, time: '08:00', end: '09:00', type: 'event', title: 'Morning walk', place: '', note: '', remind: -1});
  cal = add(cal, 'ev-b', {date: log.addDays(today, -1), endDate: log.addDays(today, 2), allDay: true, time: '', end: '', type: 'event', title: 'Festival week', place: '', note: '', remind: -1});
  cal = add(cal, 'ev-c', {date: log.addDays(today, 1), allDay: false, time: '17:00', end: '18:00', type: 'event', title: 'Piano lesson', place: '', note: '', remind: -1});
  await pieces.handle('p-c-calendar', 'calendar', 'log').write(cal);
  return true;
})"""
# What the phone holds: every task as "id due done", how many there are, and the calendar piece byte for byte.
HELD = """(async () => { const log = await import('/js/lib/cal-log.js'), p = await import('/js/lib/pieces.js');
  const tasks = [];
  for (const pid of ['p-c-todo', 'p-c-todo2']) for (const x of log.fold((await p.handle(pid, 'todo', 'log').read()) || log.emptyLog())) tasks.push(`${x.id} ${x.due || '-'} ${x.done} ${x.text} ${x.time || ''}`);
  return {tasks: tasks.sort(), cal: JSON.stringify(await p.handle('p-c-calendar', 'calendar', 'log').read()), today: log.todayYmd(), tomorrow: log.addDays(log.todayYmd(), 1)}; })()"""
OFFER = """(() => { const o = document.querySelector('.close-day'); if (!o || o.hidden || !o.querySelector('button')) return null; const b = o.querySelector('button').getBoundingClientRect();
  return {btn: o.querySelector('button').textContent, words: o.querySelector('p').textContent, size: [Math.round(b.width), Math.round(b.height)], buttons: document.querySelectorAll('[data-close=day]').length, sw: document.documentElement.scrollWidth, W: innerWidth}; })()"""
CLOSED = """(() => { const s = document.querySelector('.day-closed'); if (!s || !s.getClientRects().length) return null;
  const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const g = lum(getComputedStyle(s).backgroundColor);
  const low = [...s.querySelectorAll('h2, p, b, span, button')].filter((e) => e.getClientRects().length && e.textContent.trim())
    .map((e) => (lum(getComputedStyle(e).color) + 0.05) / (g + 0.05)).reduce((a, b) => Math.min(a, b), 99);
  const others = [...s.parentNode.children].filter((e) => e !== s && e.getClientRects().length).map((e) => e.className);
  return {text: s.innerText, others, sh: document.documentElement.scrollHeight, H: innerHeight, sw: document.documentElement.scrollWidth, W: innerWidth, low: Math.round(low * 10) / 10,
    buttons: [...s.querySelectorAll('button')].filter((e) => e.getClientRects().length).map((e) => [e.textContent, Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]),
    anim: getComputedStyle(s).animationName, running: document.getAnimations().filter((a) => s.contains(a.effect && a.effect.target)).length,
    inline: s.querySelectorAll('[style]').length, focus: document.activeElement && document.activeElement.textContent, footer: !!document.querySelector('.foot') && document.querySelector('.foot').getBoundingClientRect().bottom <= innerHeight + 1}; })()"""
BREAK = """(() => { window.__zpIdbBroken = true; if (window.__zpPatched) return true; window.__zpPatched = true; const real = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) { if (window.__zpIdbBroken && a[1] === 'readwrite') throw new DOMException('test', 'QuotaExceededError'); return real.apply(this, a); }; return true; })()"""
SCOLD = ("streak", "missed", "overdue", "failed to", "in a row", "you did not", "unfinished")


def shot(cdp, name):
    if os.environ.get("SHOTS"):
        Path(os.environ["SHOTS"]).mkdir(parents=True, exist_ok=True)
        Path(os.environ["SHOTS"], f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def scheme(cdp, dark, motion="reduce"):
    cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}, {"name": "prefers-reduced-motion", "value": motion}])


def stubs(cdp):
    cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
    cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
    cdp.call("Page.addScriptToEvaluateOnNewDocument", source=fx.STUB)


def load(cdp, srv, tag):
    cdp.call("Page.navigate", url=srv.url + f"?t={tag}#/")
    h.wait_for(cdp, "!!document.querySelector('.now-title') && document.querySelector('.now-title').textContent.length > 0 || !!document.querySelector('.day-closed')", timeout=25)
    h.settle(cdp, 700, 10000)


def press(cdp, what):
    cdp.value(f"document.querySelector('[data-close={what}]').click(); true")


def main():
    width = int(os.environ.get("WIDTH", "375"))
    height = 900 if width >= 1024 else 812
    c = h.Checks(f"close-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-close-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, height, clock="20:00")
    try:
        stubs(cdp)
        scheme(cdp, False)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)

        for n, look in ((0, "ring"), (2, "line"), (8, "ring")):
            for dark in (False, True):
                tag = f"{width}-{n}-{'dark' if dark else 'light'}"
                scheme(cdp, dark)
                cdp.value(f"{SEED}({n}, '{look}')", wait=True)
                load(cdp, srv, tag)
                before = cdp.value(HELD, wait=True)
                h.wait_for(cdp, "!!document.querySelector('.close-day button')", timeout=10)
                o = cdp.value(OFFER)
                want = "Nothing is left to move." if n == 0 else f"{n} unfinished plans move to tomorrow."
                c.ok(o and o["btn"] == "Close the day" and o["buttons"] == 1 and o["words"] == want, f"{tag}: one offer in the evening, and it says what will move", str(o))
                c.ok(o and o["size"][1] >= 44 and o["sw"] <= o["W"], f"{tag}: 44 px button, no sideways scroll", str(o))
                cdp.value("document.querySelector('.close-day').scrollIntoView({block: 'center'}); true")
                shot(cdp, f"offer-{tag}")

                press(cdp, "day")
                h.wait_for(cdp, "!!document.querySelector('.day-closed')", timeout=10)
                h.settle(cdp, 700, 8000)
                after = cdp.value(HELD, wait=True)
                moved = [t for t in before["tasks"] if not t.startswith("x-")]
                expect = sorted([" ".join([t.split(" ")[0], before["tomorrow"], *t.split(" ")[2:]]) for t in moved] + [t for t in before["tasks"] if t.startswith("x-")])
                c.ok(len(moved) == n and after["tasks"] == expect, f"{tag}: exactly the {n} unfinished plans stand on tomorrow; none added, dropped or changed", str(after["tasks"]))
                c.ok(after["cal"] == before["cal"], f"{tag}: the calendar is byte for byte as it was")
                m = cdp.value(CLOSED)
                first = "9:30" if n >= 2 else "17:00"
                name = "Pay water bill" if n >= 2 else "Piano lesson"
                c.ok(bool(m) and "Day closed" in m["text"] and name in m["text"] and first.split(":")[1] in m["text"], f"{tag}: the closed page shows tomorrow's first plan", str(m and m["text"]))
                c.ok(bool(m) and not m["others"] and m["sh"] <= m["H"] and m["sw"] <= m["W"] and m["footer"], f"{tag}: nothing else and nothing further to scroll", str(m and (m["others"], m["sh"], m["H"])))
                c.ok(bool(m) and not any(w in m["text"].lower() for w in SCOLD), f"{tag}: no counting of days, no scolding")
                c.ok(bool(m) and m["low"] >= 4.5 and m["inline"] == 0 and all(w >= 44 and ht >= 44 for _, w, ht in m["buttons"]), f"{tag}: words 4.5:1, buttons 44 px, no inline style", str(m and (m["low"], m["buttons"])))
                c.ok(bool(m) and m["anim"] == "none" and m["running"] == 0, f"{tag}: under less motion it stands still", str(m and (m["anim"], m["running"])))
                c.ok(bool(m) and [b[0] for b in m["buttons"]] == (["Undo", "Show today"] if n else ["Show today"]), f"{tag}: Undo stands on the closed page", str(m and m["buttons"]))
                c.ok(bool(m) and m["focus"] == "Day closed", f"{tag}: the keyboard is on the new heading", str(m and m["focus"]))
                shot(cdp, f"closed-{tag}")

                load(cdp, srv, tag + "-again")
                c.ok(bool(cdp.value(CLOSED)) and cdp.value(HELD, wait=True)["tasks"] == expect, f"{tag}: still closed after a reload, nothing moved twice")
                if n:
                    press(cdp, "undo")
                    h.wait_for(cdp, "!document.querySelector('.day-closed') && !!document.querySelector('.close-day button')", timeout=10)
                    h.settle(cdp, 700, 8000)
                    back = cdp.value(HELD, wait=True)
                    c.ok(back["tasks"] == before["tasks"] and back["cal"] == before["cal"], f"{tag}: Undo gives every task its own day back", str(back["tasks"]))
                    o = cdp.value(OFFER)
                    c.ok(o and o["words"] == "Your plans are back on their days.", f"{tag}: the page says they are back", str(o))
                    cdp.value("document.querySelector('.close-day').scrollIntoView({block: 'center'}); true")
                    shot(cdp, f"undone-{tag}")
                    load(cdp, srv, tag + "-undone")
                    c.ok(cdp.value("!document.querySelector('.day-closed')") and cdp.value(HELD, wait=True)["tasks"] == before["tasks"], f"{tag}: and after a reload too")
                else:
                    press(cdp, "show")
                    c.ok(bool(h.wait_for(cdp, "!document.querySelector('.day-closed') && document.querySelector('.today-cards').getClientRects().length > 0")), f"{tag}: Show today opens the page again")

        # Show today, close again, Undo: the first move is still undone. Motion allowed: the picture dims in.
        scheme(cdp, False, "no-preference")
        cdp.value(f"{SEED}(2, 'ring')", wait=True)
        load(cdp, srv, "twice")
        before = cdp.value(HELD, wait=True)
        h.wait_for(cdp, "!!document.querySelector('.close-day button')", timeout=10)
        press(cdp, "day")
        h.wait_for(cdp, "!!document.querySelector('.day-closed')", timeout=10)
        c.ok(cdp.value("getComputedStyle(document.querySelector('.day-closed')).animationName") == "dc-dim", "motion allowed: the closed page dims in")
        press(cdp, "show")
        h.wait_for(cdp, "!document.querySelector('.day-closed')", timeout=10)
        c.ok(bool(h.wait_for(cdp, "(document.querySelector('.rg-ring') || {}).clientWidth > 0 && !!document.querySelector('.rg-c1 b')", timeout=10)), "Show today draws the ring again")
        h.wait_for(cdp, "!!document.querySelector('.close-day button')", timeout=10)
        press(cdp, "day")
        h.wait_for(cdp, "!!document.querySelector('.day-closed')", timeout=10)
        h.settle(cdp, 600, 8000)
        press(cdp, "undo")
        h.wait_for(cdp, "!document.querySelector('.day-closed')", timeout=10)
        h.settle(cdp, 700, 8000)
        c.ok(cdp.value(HELD, wait=True)["tasks"] == before["tasks"], "after Show today and a second close, Undo still gives the first days back")

        # A write that does not reach the device: every day stays as it was.
        cdp.value(f"{SEED}(8, 'ring')", wait=True)
        load(cdp, srv, "fail")
        before = cdp.value(HELD, wait=True)
        h.wait_for(cdp, "!!document.querySelector('.close-day button')", timeout=10)
        cdp.value(BREAK)
        press(cdp, "day")
        h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=fail]')", timeout=10)
        c.ok(cdp.value("!document.querySelector('.day-closed')"), "a failed save does not close the day")
        cdp.value("window.__zpIdbBroken = false; true")
        cdp.value("(async () => { await (await import('/js/lib/save-state.js')).retryAll(); return true; })()", wait=True)
        h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=fail] .pm-t')", timeout=5)
        c.ok(cdp.value("document.querySelector('.pm[data-kind=fail] .pm-t').textContent") == "Could not save. Your plans are as they were. Try again.", "and says so in plain words")
        load(cdp, srv, "fail-again")
        c.ok(cdp.value(HELD, wait=True)["tasks"] == before["tasks"], "every task keeps its day, also after a reload")

        # Noon: no offer. Then close in the evening and look again the next morning, on the same phone.
        noon = h.open_tab(chrome, clock="12:00")
        stubs(noon)
        load(noon, srv, "noon")
        c.ok(noon.value("document.querySelector('.close-day').hidden && !document.querySelector('.close-day button')"), "at noon there is no offer")
        h.close_tab(chrome, noon)
        load(cdp, srv, "night")
        before = cdp.value(HELD, wait=True)
        h.wait_for(cdp, "!!document.querySelector('.close-day button')", timeout=10)
        press(cdp, "day")
        h.wait_for(cdp, "!!document.querySelector('.day-closed')", timeout=10)
        morning = h.open_tab(chrome, clock="2026-12-17T08:00:00Z")
        stubs(morning)
        scheme(morning, False)
        load(morning, srv, "morning")
        got = morning.value(HELD, wait=True)
        c.ok(morning.value("!document.querySelector('.day-closed') && document.querySelector('.close-day').hidden"), "the next morning Today is open again")
        c.ok(sum(f" {got['today']} false" in t for t in got["tasks"]) == 8 and len(got["tasks"]) == len(before["tasks"]), "the 8 moved tasks are due that day, none lost", str(got["tasks"]))
        shot(morning, f"morning-{width}")
        scheme(morning, True)
        shot(morning, f"morning-{width}-dark")
        h.close_tab(chrome, morning)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
