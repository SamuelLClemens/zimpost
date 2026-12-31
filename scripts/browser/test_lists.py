#!/usr/bin/env python3
"""Headless Chrome: Calendar and Lists in look D (ZP-UI4) at 375 x 812 with insets 47 and 34 (and 1440 px with WIDTH=1440).

Run: python3 -I scripts/browser/test_lists.py   (needs Chrome; CHROME=path to override; takes about 1 minute)
Env: LIST=1 prints the measured numbers; DARK=1 dark mode; LANG_HE=1 sets lang he, dir rtl (words stay English); SHOTS=dir saves screens.
Calendar (Week view): a strip of seven day buttons with dots, the agenda above the hour grid, a "Now" line between two
events, hour labels at the token size without wrapping or overlap, the Delete / Undo path by keyboard.
Lists (To-do, Shopping): round ticks and "..." buttons at least 44 x 44, Done and Delete by keyboard (no swipe), finished
items folded under "N done" (keyboard), a 10-second Undo bar after a remove (Remove, Undo; Remove, wait past 10 s: the
item is gone from the list and is in the Bin screen (ZP-UI4b); a reload in between loses nothing),
text typed in the add line survives a tab switch, Undo bar and ticks keep the contrast.
Bin (ZP-UI4b): a calendar event and list items deleted land in #/bin; Restore puts them back in their first position;
Delete for good and Empty the bin ask first (Keep leaves it) and erase the stored record; Undo keeps its position
(delete item 2 of 4, Undo, still 2nd) and the Undo bar survives a tab switch. All waits are conditions, no clock.
Synthetic data only.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SETUP = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const off = {usa: false, israel: false, jewish: false, christian: false, muslim: false, parsha: false, shabbat: false};
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('calendar', {config: {view: 'week', sets: off, il: false, hebrew: false, moon: false}}), mk('todo'), mk('shopping')]});
  return true;
})()"""

HELP = """window.__t = {
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  page: () => document.querySelector('.page:not([hidden])'),
  lum: (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); },
  ratio: (a, b) => { const x = __t.lum(a), y = __t.lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; },
  bg: (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; },
  box: (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; },
};
true"""

ADD_EVENT = """(async (title, time) => {
  // Condition waits, not fixed ones: a slow machine (CI, a throttled CPU) needs longer, never a different answer.
  const until = async (test, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = test(); if (v) return v; await __t.sleep(50); } return test(); };
  const p = await until(() => __t.page(), 8000);
  if (!p) return 'no page';
  const btn = await until(() => p.querySelector('[data-act=add][data-type=event]'), 8000);
  if (!btn) return 'no add button';
  btn.click();
  const f = await until(() => { const e = p.querySelector('.cal-form'); const z = p.querySelector('[data-zone=form]'); return e && z && !z.hidden && e.getClientRects().length ? e : null; }, 8000);
  if (!f) return 'form not shown';
  f.elements.title.value = title; f.elements.time.value = time; f.elements.end.value = '';
  f.requestSubmit();
  const gone = await until(() => p.querySelector('[data-zone=form]').hidden, 8000);
  await __t.sleep(100);
  return gone === true;
})"""

ADD_ITEM = """(async (cid, text) => {
  const f = __t.page().querySelector('[data-cid=' + cid + '] form');
  const i = f.querySelector('input[type=text]');
  i.value = text; i.dispatchEvent(new Event('input', {bubbles: true}));
  f.requestSubmit();
  await __t.sleep(350);
  return true;
})"""

CAL = """(() => {
  const p = __t.page();
  const strip = [...p.querySelectorAll('.cal-strip .cal-sd')];
  const panel = p.querySelector('.cal-day-panel'), grid = p.querySelector('.cw');
  const items = [...p.querySelectorAll('.cal-day-panel .cal-list > li')].map((l) => l.className.split(' ')[0]);
  const hrs = [...p.querySelectorAll('.cw-hr, .cw-nowt')].filter((e) => e.textContent.trim()).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  const gut = p.querySelector('.cw-hours').getBoundingClientRect();
  const lh = (e) => parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.2;
  const rects = hrs.map((e) => e.getBoundingClientRect());
  let hrOverlap = 0; for (let i = 1; i < rects.length; i++) if (rects[i].top < rects[i - 1].bottom - 1) hrOverlap++;
  const text = [...p.querySelectorAll('.cw *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const now = p.querySelector('.cal-now');
  const nowt = p.querySelector('.cw-nowt'), h12 = !!nowt && /[AP]M$/.test(nowt.textContent.trim());   // AM or PM does not fit on one line
  return {
    strip: strip.map(__t.box), pressed: strip.filter((b) => b.getAttribute('aria-pressed') === 'true').length,
    dots: strip.map((b) => b.querySelectorAll('.cal-dot').length),
    sheetAfter: !!(panel && grid && (grid.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING)),
    items, nowText: now ? now.textContent.trim() : null, nowColor: now ? __t.ratio(getComputedStyle(now).color, __t.bg(now)) : 0,
    hrCount: hrs.length, hrWrapped: hrs.filter((e) => e.getBoundingClientRect().height > lh(e) * (h12 && e === nowt ? 2.5 : 1.5)).length, nowTime: nowt ? nowt.dataset.time : null, h12, hrOutside: hrs.filter((e) => { const r = e.getBoundingClientRect(); return r.left < gut.left - 1 || r.right > gut.right + 1; }).length, hrOverlap,
    hrLabels: hrs.slice(0, 3).map((e) => e.textContent.trim()), hrSize: hrs.length ? getComputedStyle(hrs[0]).fontSize : null,
    gridSizes: [...new Set(text.map((e) => getComputedStyle(e).fontSize))],
    scrollW: document.documentElement.scrollWidth, W: innerWidth,
  };
})()"""

LISTS = """(() => {
  const p = __t.page();
  const sel = (c) => [...p.querySelectorAll('[data-cid=' + c + '] .lr-box')];
  const more = [...p.querySelectorAll('.lr-more')];
  const ring = sel('c-todo')[0] ? getComputedStyle(sel('c-todo')[0], '::before').borderRadius : '';
  const text = [...p.querySelectorAll('*')].filter((e) => !e.closest('svg') && e.getBoundingClientRect().width > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const sizes = [...new Set(text.map((e) => getComputedStyle(e).fontSize))].sort((a, b) => parseFloat(a) - parseFloat(b));
  const row = p.querySelector('[data-cid=c-todo] .lr-t');
  const done = p.querySelector('[data-cid=c-todo] .lr.is-done .lr-t');
  return {
    ticks: sel('c-todo').concat(sel('c-shopping')).map(__t.box), more: more.map(__t.box), ring,
    folds: [...p.querySelectorAll('.lr-fold')].map((d) => [d.open, d.querySelector('summary').textContent.trim(), __t.box(d.querySelector('summary'))[1]]),
    todo: [...p.querySelectorAll('[data-cid=c-todo] .lr-list > li')].filter((l) => !l.closest('.lr-fold')).map((l) => l.querySelector('.lr-t').textContent.trim().slice(0, 12)),
    shop: [...p.querySelectorAll('[data-cid=c-shopping] .lr-list > li')].filter((l) => !l.closest('.lr-fold')).map((l) => l.querySelector('.lr-t').textContent.trim().slice(0, 12)),
    sizes, rowContrast: row ? __t.ratio(getComputedStyle(row).color, __t.bg(row)) : 0, doneContrast: done ? __t.ratio(getComputedStyle(done).color, __t.bg(done)) : 0,
    scrollW: document.documentElement.scrollWidth, W: innerWidth,
  };
})()"""

SNACK = """(() => {
  const s = document.querySelector('.snack');
  if (!s) return null;
  const b = s.querySelector('.snack-undo'), t = s.querySelector('.snack-t');
  const bar = document.querySelector('.tabbar').getBoundingClientRect(), r = s.getBoundingClientRect();
  return { text: t.textContent, undo: __t.box(b), text_c: __t.ratio(getComputedStyle(t).color, getComputedStyle(s).backgroundColor), undo_c: __t.ratio(getComputedStyle(b).color, getComputedStyle(s).backgroundColor),
    bottom: Math.round(r.bottom), barTop: Math.round(bar.top), W: innerWidth, left: Math.round(r.left), right: Math.round(r.right), role: s.getAttribute('role') };
})()"""

# DS-2A: the rows, ticks and sheet of Today on the three lists.
DS = """(() => {
  const p = __t.page();
  const row = p.querySelector('[data-cid=c-todo] .lr:not(.is-done)');
  const sheet = p.querySelector('[data-cid=c-todo] .lr-sheet');
  const chip = row.querySelector('.lr-chip'), t = row.querySelector('.lr-t').getBoundingClientRect(), box = row.querySelector('.lr-box').getBoundingClientRect(), c = chip && chip.getBoundingClientRect();
  const probe = document.createElement('i'); probe.style.color = 'var(--up)'; document.body.append(probe); const up = getComputedStyle(probe).color; probe.remove();
  const done = p.querySelector('[data-cid=c-todo] .lr.is-done .lr-box');
  return { chip: chip ? __t.box(chip) : null, order: c ? (document.documentElement.dir === 'rtl' ? c.left >= t.right - 1 && t.left >= box.right - 1 : c.right <= t.left + 1 && t.right <= box.left + 1) : false,
    size: getComputedStyle(row.querySelector('.lr-t')).fontSize, radius: sheet ? getComputedStyle(sheet).borderTopLeftRadius : '', lift: sheet ? getComputedStyle(sheet).boxShadow : '',
    done: done ? getComputedStyle(done, '::before').backgroundColor === up : null };
})()"""

FILL = """(async (cid, words) => {
  const host = () => __t.page().querySelector('[data-cid=' + cid + ']');
  for (const w of words) {
    const n = host().querySelectorAll('.lr').length;
    const f = host().querySelector('form'), i = f.querySelector('input[type=text]');
    i.value = w; i.dispatchEvent(new Event('input', {bubbles: true}));
    f.requestSubmit();
    for (let k = 0; k < 200 && host().querySelectorAll('.lr').length === n; k++) await __t.sleep(20);
  }
  return host().querySelectorAll('.lr').length;
})"""

# Parts of a row that stick out of their card (long words, many rows).
OUT = """(() => [...__t.page().querySelectorAll('.lr *, .nts-item *')].filter((e) => { const r = e.getBoundingClientRect(), c = e.closest('.wcard').getBoundingClientRect(); return r.width && (r.left < c.left - 1 || r.right > c.right + 1); }).map((e) => e.className).slice(0, 5))()"""


def key(cdp, name, code, vk, text=""):
    cdp.call("Input.dispatchKeyEvent", type="keyDown", key=name, code=code, windowsVirtualKeyCode=vk, nativeVirtualKeyCode=vk, text=text)
    cdp.call("Input.dispatchKeyEvent", type="keyUp", key=name, code=code, windowsVirtualKeyCode=vk, nativeVirtualKeyCode=vk)


def enter(cdp):
    key(cdp, "Enter", "Enter", 13, "\r")


def space(cdp):
    key(cdp, " ", "Space", 32, " ")


def stored(cdp, word):
    """True when the word is still somewhere in the stored pieces (the log keeps removed items)."""
    return cdp.value("(async () => JSON.stringify(await (await import('/js/lib/pieces.js')).allRecords()).includes(%r))()" % word, wait=True)


def more_of(word):
    """JS for the ... button of the shopping row that holds the word (Undo puts an item back at the end, so no position is assumed)."""
    return "[...__t.page().querySelectorAll('[data-cid=c-shopping] .lr')].find((l) => l.textContent.includes(%r)).querySelector('.lr-more')" % word


def tab_to(cdp, selector, limit=25):
    """Press Tab until the focus is on an element that matches the selector; returns how many Tabs it took, or -1."""
    for n in range(limit + 1):
        if cdp.value("document.activeElement.matches(%r)" % selector):
            return n
        key(cdp, "Tab", "Tab", 9)
    return -1


def go(cdp, route, ms=900):
    cdp.value(f"location.hash = '#{route}'; true")
    cdp.sleep(ms)


def focus(cdp, js):
    return cdp.value("(() => { const e = %s; if (!e) return false; e.focus(); return document.activeElement === e; })()" % js)


def shoot(cdp, shots, name):
    if shots:
        Path(shots, f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))


def route(cdp, path, ready, timeout=30):
    """Go to a hash route and wait until it is drawn (a condition, not a fixed sleep)."""
    cdp.value(f"location.hash = '#{path}'; true")
    r = h.wait_for(cdp, f"document.body.dataset.route === {path!r} && !!({ready})", timeout=timeout)
    cdp.value(HELP)
    return r


def until(cdp, expr, timeout=15):
    return bool(h.wait_for(cdp, expr, timeout=timeout))


def names(cdp, cid):
    return cdp.value("[...__t.page().querySelectorAll('[data-cid=%s] .lr-list > li .lr-t')].map((e) => e.textContent.trim())" % cid)


def menu_delete(cdp, cid, word):
    """Open the ... menu of the row holding the word and press Delete (keyboard path)."""
    focus(cdp, "[...__t.page().querySelectorAll('[data-cid=%s] .lr')].find((l) => l.textContent.includes(%r)).querySelector('.lr-more')" % (cid, word))
    enter(cdp)
    until(cdp, "!!__t.page().querySelector('.lr-menu .lr-del')")
    focus(cdp, "__t.page().querySelector('.lr-menu .lr-del')")
    enter(cdp)
    # The bar of THIS remove (an older bar for another item may still be up until it is replaced).
    until(cdp, "(document.querySelector('.snack-t') || {}).textContent === 'Removed \"%s\"'" % word)
    until(cdp, "![...__t.page().querySelectorAll('[data-cid=%s] .lr-t')].some((e) => e.textContent.includes(%r))" % (cid, word))


BIN = """(() => {
  const p = __t.page();
  const rows = [...p.querySelectorAll('.bin-row')];
  const btns = [...p.querySelectorAll('.bin button, .bin a')];
  const text = [...p.querySelectorAll('.bin *')].filter((e) => e.getBoundingClientRect().width > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const n = p.querySelector('.bin-name');
  return { names: rows.map((r) => r.querySelector('.bin-name').textContent.trim()), subs: rows.map((r) => r.querySelector('.bin-sub').textContent.trim()),
    small: btns.map(__t.box).filter(([w, hh]) => w < 44 || hh < 44), all: btns.length, scrollW: document.documentElement.scrollWidth, W: innerWidth,
    contrast: Math.min(...text.map((e) => __t.ratio(getComputedStyle(e).color, __t.bg(e))), 21),
    empty: !!p.querySelector('[data-bin-empty]'), say: (p.querySelector('[data-bin-say]') || {}).textContent || '' };
})()"""


def bin_row(word, act):
    return "[...__t.page().querySelectorAll('.bin-row')].find((r) => r.querySelector('.bin-name').textContent.includes(%r)).querySelector('[data-act=%s]')" % (word, act)


def click(cdp, js):
    return cdp.value("(() => { const e = %s; if (!e) return false; e.click(); return true; })()" % js)


def main():
    shots = os.environ.get("SHOTS")
    width = int(os.environ.get("WIDTH", "375"))
    dark = bool(os.environ.get("DARK"))
    he = bool(os.environ.get("LANG_HE"))
    tag = f"{width}{'-dark' if dark else ''}{'-he' if he else ''}"
    listing = bool(os.environ.get("LIST"))
    tmp = tempfile.mkdtemp(prefix="zp-lists-")
    c = h.Checks("lists-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        c.ok(cdp.value(SETUP, wait=True) is True, "fixture set")
        cdp.call("Page.navigate", url=srv.url + "?s=1#/calendar")
        ready = h.wait_for(cdp, "document.getElementById('version').textContent.includes('Version ') && !!document.querySelector('.page:not([hidden]) .cal-day-panel')", timeout=60)
        c.ok(bool(ready), "the Calendar page is drawn (waited up to 60 s)", str(ready))
        cdp.value(HELP)
        if he:
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")

        # ---- Calendar ----
        add = lambda title, time: cdp.value(f"({ADD_EVENT})({title!r}, {time!r})", wait=True)
        r1 = add("Early test call", "00:01")
        c.ok(r1 is True, "first event saved", str(r1))
        r2 = add("Late test call", "23:59")
        c.ok(r2 is True, "second event saved", str(r2))
        m = cdp.value(CAL)
        c.ok(isinstance(m, dict) and "strip" in m, "the calendar data was read (strip, agenda, grid)", str(m)[:200])
        if not (isinstance(m, dict) and "strip" in m):
            c.finish()
        if listing:
            print(f"  {tag} calendar: {m}")
        # The strip shows wherever the Week card is narrow (a phone, and a card in a column on a wide screen); a card of 440 px or more hides it, its grid heads are the days.
        if m["strip"][0][0] > 0:
            c.ok(len(m["strip"]) == 7 and m["pressed"] == 1, "the week strip has seven days, one picked", str(m["strip"]))
            c.ok(all(w >= 44 and hh >= 44 for w, hh in m["strip"]), "every strip day is at least 44 x 44", str(m["strip"]))
            c.ok(sum(1 for d in m["dots"] if d) >= 1, "a day with an event shows a dot", str(m["dots"]))
        else:
            c.ok(width >= 1024, "the strip is hidden only on a wide card", str(m["strip"]))
        c.ok(m["sheetAfter"], "the day sheet comes under the hour grid (CAL-G)")
        c.ok(m["items"] == ["cal-item", "cal-now", "cal-item"], "the Now line sits between the two events", str(m["items"]))
        c.ok(bool(m["nowText"]) and m["nowText"].startswith("Now ") and m["nowColor"] >= 4.5, "the Now line reads Now and keeps 4.5:1", f"{m['nowText']} {m['nowColor']}")
        # 23 hour labels (1 to 23) and the time now, less the hours it covers: one, or two at half past on the 12-hour clock.
        at = sum(int(x) * u for x, u in zip((m["nowTime"] or "0:0").split(":"), (60, 1)))
        want = 24 - sum(abs(hr * 60 - at) < (31 if m["h12"] else 20) for hr in range(1, 24))
        c.ok(m["nowTime"] and m["hrCount"] == want and m["hrWrapped"] == 0 and m["hrOutside"] == 0 and m["hrOverlap"] == 0, f"hour column: {want} labels counting the time now (it stands in for the hours it covers), none wrapped (12-hour time now: two lines at most), none outside the hour column, none overlapping", str(m))
        c.ok(set(m["gridSizes"]) <= {"13px", "15px"} and m["hrSize"] == "13px", "all text in the week grid uses token sizes (13 px; 15 px only for the day numbers)", str(m["gridSizes"]))
        c.ok(m["scrollW"] <= m["W"], "no sideways scroll on Calendar", f"{m['scrollW']} > {m['W']}")
        shoot(cdp, shots, f"{tag}-calendar")
        # Delete and Undo by keyboard.
        c.ok(focus(cdp, "__t.page().querySelector('.cal-day-panel .cal-item [data-act=del]')"), "Delete takes focus")
        enter(cdp)
        h.settle(cdp, 500, 8000)
        s = cdp.value(SNACK)
        c.ok(s is not None and s["text"].startswith('Deleted "Early test call'), "an Undo bar says what was deleted", str(s))
        c.ok(cdp.value("__t.page().querySelectorAll('.cal-day-panel .cal-item').length") == 1, "the event left the agenda")
        tabs = tab_to(cdp, ".snack-undo")
        c.ok(0 <= tabs <= 25, "Tab reaches Undo from where the focus was left (a few Tabs, no mouse)", f"{tabs} Tabs; active {cdp.value('document.activeElement.className')}")
        enter(cdp)
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("__t.page().querySelectorAll('.cal-day-panel .cal-item').length") == 2 and cdp.value("!document.querySelector('.snack')"), "Undo by keyboard brings the event back and closes the bar")

        # ---- Lists ----
        go(cdp, "/lists", 1100)
        shoot(cdp, shots, f"{tag}-lists-empty")
        for word in ("Alpha task", "Beta task", "Gamma task"):
            cdp.value(f"({ADD_ITEM})('c-todo', {word!r})", wait=True)
        for word in ("Milk", "Bread"):
            cdp.value(f"({ADD_ITEM})('c-shopping', {word!r})", wait=True)
        m = cdp.value(LISTS)
        if listing:
            print(f"  {tag} lists: {m}")
        c.ok(len(m["ticks"]) == 5 and all(w >= 44 and hh >= 44 for w, hh in m["ticks"]), "every tick is at least 44 x 44", str(m["ticks"]))
        c.ok(m["ring"] == "50%", "the tick is round", m["ring"])
        c.ok(len(m["more"]) == 5 and all(w >= 44 and hh >= 44 for w, hh in m["more"]), "every ... button is at least 44 x 44", str(m["more"]))
        c.ok(m["scrollW"] <= m["W"], "no sideways scroll on Lists", f"{m['scrollW']} > {m['W']}")
        c.ok(m["rowContrast"] >= 4.5, "row text keeps 4.5:1", str(m["rowContrast"]))
        # "..." by keyboard: Done, then fold.
        c.ok(focus(cdp, "__t.page().querySelector('[data-cid=c-todo] .lr-more')"), "the ... button takes focus")
        enter(cdp)
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("document.activeElement.textContent.trim()") == "Done" and cdp.value("document.querySelector('[data-cid=c-todo] .lr-more').getAttribute('aria-expanded')") == "true", "Enter opens Done and Delete and moves focus to Done")
        c.ok(cdp.value("[...__t.page().querySelectorAll('.lr-menu button')].map((b) => b.textContent.trim()).join()") == "Done,Delete", "the menu holds Done and Delete")
        ind = cdp.value("(() => { const b = __t.page().querySelector('.lr-menu button').getBoundingClientRect(), r = __t.page().querySelector('.lr-menu').closest('.lr').getBoundingClientRect(); return [Math.round(b.left - r.left), Math.round(r.right - b.right)]; })()")
        c.ok((ind[1] >= 40 and ind[1] < ind[0]) if he else (ind[0] >= 40 and ind[1] > 0), "the menu is indented on the start side (under the text, not under the tick)", f"left {ind[0]} right {ind[1]}")
        key(cdp, "Escape", "Escape", 27)
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("!__t.page().querySelector('.lr-menu')") and cdp.value("document.activeElement.className") == "lr-more", "Escape closes the menu and returns focus to ...")
        enter(cdp)
        h.settle(cdp, 300, 8000)
        enter(cdp)   # Done is focused
        h.settle(cdp, 500, 8000)
        m = cdp.value(LISTS)
        c.ok(m["folds"] and m["folds"][0][1] == "1 done" and m["folds"][0][0] is False and m["folds"][0][2] >= 44, "the finished item folds under '1 done' (closed, 44 px high)", str(m["folds"]))
        c.ok(len(m["todo"]) == 2, "two open tasks remain above the fold", str(m["todo"]))
        c.ok(focus(cdp, "__t.page().querySelector('.lr-fold summary')"), "the fold takes focus")
        space(cdp)
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("__t.page().querySelector('.lr-fold').open") is True, "Space opens the fold by keyboard")
        cdp.value("__t.page().querySelector('[data-cid=c-todo] .lr-box').click(); true")   # a tick on an open item repaints
        h.settle(cdp, 500, 8000)
        c.ok(cdp.value("__t.page().querySelector('.lr-fold').open") is True, "the fold stays open across a repaint")
        m = cdp.value(LISTS)
        c.ok(m["doneContrast"] >= 4.5, "a finished item keeps 4.5:1", str(m["doneContrast"]))
        d = cdp.value(DS)
        c.ok(d["chip"] == [40, 40] and d["order"], "a row is a 40 px round chip, then the words, then the tick", str(d))
        c.ok(d["size"] == "17px" and d["radius"] == "24px" and d["lift"] != "none", "title 17 px on one lifted sheet with 24 px top corners", str(d))
        c.ok(d["done"] is True, "a done tick is filled with the done colour", str(d))
        shoot(cdp, shots, f"{tag}-lists-5")

        # Remove, then Undo (Delete by keyboard, Undo by tap).
        n0 = cdp.value("__t.page().querySelectorAll('[data-cid=c-shopping] .lr').length")
        focus(cdp, more_of("Milk"))
        enter(cdp)
        h.settle(cdp, 300, 8000)
        c.ok(focus(cdp, "__t.page().querySelector('.lr-menu .lr-del')"), "Delete takes focus")
        enter(cdp)
        h.settle(cdp, 500, 8000)
        s = cdp.value(SNACK)
        if listing:
            print(f"  {tag} snack: {s}")
        c.ok(s is not None and s["undo"][0] >= 44 and s["undo"][1] >= 44, "the Undo bar shows with a 44 px Undo", str(s))
        c.ok(s is not None and s["text_c"] >= 4.5 and s["undo_c"] >= 4.5, "Undo bar text and the Undo word keep 4.5:1", str(s))
        c.ok(s is not None and s["role"] == "status" and s["bottom"] <= s["barTop"] if width < 1024 else s is not None and s["bottom"] <= 812, "the bar is a status line above the tabs", str(s))
        shoot(cdp, shots, f"{tag}-undo-bar")
        c.ok(cdp.value("__t.page().querySelectorAll('[data-cid=c-shopping] .lr').length") == n0 - 1, "the item left the list")
        tabs = tab_to(cdp, ".snack-undo")
        c.ok(0 <= tabs <= 12, "after Delete the focus stays in the card and Tab reaches Undo", f"{tabs} Tabs; active {cdp.value('document.activeElement.className')}")
        enter(cdp)
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("__t.page().querySelectorAll('[data-cid=c-shopping] .lr').length") == n0 and not cdp.value("!!document.querySelector('.snack')"), "Undo restores the item and closes the bar")
        c.ok(cdp.value("__t.page().querySelector('[data-cid=c-shopping]').textContent.includes('Milk')"), "the restored item is the same one")

        # Remove, wait past 10 seconds: gone from the list, still in the stored log; a reload in between loses nothing.
        focus(cdp, more_of("Milk"))
        enter(cdp)
        h.settle(cdp, 300, 8000)
        focus(cdp, "__t.page().querySelector('.lr-menu .lr-del')")
        enter(cdp)
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("!!document.querySelector('.snack')"), "the bar is up after the remove")
        cdp.sleep(5000)
        c.ok(cdp.value("!!document.querySelector('.snack')"), "the bar is still up after 5 seconds")
        cdp.value("document.querySelector('.snack').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); true")   # a finger on the bar holds it
        cdp.sleep(7000)
        c.ok(cdp.value("!!document.querySelector('.snack')"), "a finger on the bar holds it past 10 seconds")
        cdp.value("document.querySelector('.snack').dispatchEvent(new PointerEvent('pointerup', {bubbles: true})); true")
        cdp.sleep(10600)
        c.ok(cdp.value("!document.querySelector('.snack')"), "the bar closes 10 seconds after the finger lifts")
        gone = cdp.value("__t.page().querySelector('[data-cid=c-shopping]').textContent")
        c.ok("Milk" not in gone and "Bread" in gone, "the removed item is not on the list")
        c.ok(stored(cdp, "Milk") is True, "the removed item is still in the stored log (the Bin screen lists it)")
        cdp.call("Page.navigate", url=srv.url + "?s=2#/lists")
        h.wait_for(cdp, "document.querySelectorAll('.lr').length > 0")
        cdp.value(HELP)
        c.ok(cdp.value("!__t.page().querySelector('[data-cid=c-shopping]').textContent.includes('Milk')") and cdp.value("__t.page().querySelector('[data-cid=c-shopping]').textContent.includes('Bread')"), "after a reload the list is the same (nothing lost or brought back)")
        c.ok(cdp.value("__t.page().querySelectorAll('[data-cid=c-todo] .lr').length") == 3, "the to-do list is intact after the reload")
        # Remove, reload before the time is up: the item stays removed and stays in the log.
        focus(cdp, more_of("Bread"))
        enter(cdp)
        h.settle(cdp, 300, 8000)
        focus(cdp, "__t.page().querySelector('.lr-menu .lr-del')")
        enter(cdp)
        h.settle(cdp, 500, 8000)
        cdp.call("Page.navigate", url=srv.url + "?s=3#/lists")
        h.wait_for(cdp, "document.querySelectorAll('.lr').length > 0")
        cdp.value(HELP)
        c.ok(cdp.value("__t.page().querySelectorAll('[data-cid=c-shopping] .lr').length") == 0 and stored(cdp, "Bread") is True, "a reload during the 10 seconds keeps the remove and the log record")


        # ---- Bin and Undo position (ZP-UI4b) ----
        # Shopping is empty here (Milk and Bread were removed above). The More page links to the Bin.
        c.ok(route(cdp, "/more", "document.querySelector('.more-links a[href=\\'#/bin\\']')"), "More has a Bin link")
        c.ok(route(cdp, "/bin", "document.querySelector('.bin')"), "the Bin screen is drawn")
        b = cdp.value(BIN)
        if listing:
            print(f"  {tag} bin: {b}")
        c.ok(sorted(b["names"]) == ["Bread", "Milk"], "the Bin lists the two removed shopping items", str(b))
        c.ok(all(x.startswith("Shopping") for x in b["subs"]), "each row says where it came from", str(b["subs"]))
        c.ok(b["all"] >= 5 and not b["small"], "every Bin button is at least 44 x 44 (Restore, Delete for good, Empty)", str(b))
        c.ok(b["scrollW"] <= b["W"], "no sideways scroll on the Bin", f"{b['scrollW']} > {b['W']}")
        c.ok(b["contrast"] >= 4.5, "Bin text keeps 4.5:1", str(b["contrast"]))
        shoot(cdp, shots, f"{tag}-bin")
        # Restore by keyboard.
        c.ok(focus(cdp, bin_row("Bread", "restore")), "Restore takes focus")
        enter(cdp)
        c.ok(until(cdp, "[...__t.page().querySelectorAll('.bin-name')].map((e) => e.textContent.trim()).join() === 'Milk'"), "Restore takes the item out of the Bin")
        c.ok("Restored" in cdp.value(BIN)["say"], "the screen says what was restored")
        # A calendar event goes to the Bin and comes back.
        c.ok(route(cdp, "/calendar", "document.querySelector('.cal-day-panel .cal-item [data-act=del]')"), "Calendar again")
        n_ev = cdp.value("__t.page().querySelectorAll('.cal-day-panel .cal-item').length")
        focus(cdp, "[...__t.page().querySelectorAll('.cal-day-panel .cal-item')].find((l) => l.textContent.includes('Late test call')).querySelector('[data-act=del]')")
        enter(cdp)
        c.ok(until(cdp, "!!document.querySelector('.snack')"), "an event delete shows the Undo bar")
        c.ok(route(cdp, "/bin", "document.querySelector('.bin')"), "Bin after an event delete")
        b = cdp.value(BIN)
        c.ok("Late test call" in b["names"] and any(x.startswith("Calendar") for x in b["subs"]), "the deleted event is in the Bin", str(b))
        c.ok(click(cdp, bin_row("Late test call", "restore")) and until(cdp, "![...__t.page().querySelectorAll('.bin-name')].some((e) => e.textContent.includes('Late test call'))"), "Restore on the event")
        c.ok(route(cdp, "/calendar", "document.querySelector('.cal-day-panel .cal-item')") and until(cdp, "__t.page().querySelectorAll('.cal-day-panel .cal-item').length === %d" % n_ev), "the event is back on the calendar")

        # (b) Undo keeps the position: shopping holds Bread, then three more; delete the 2nd, Undo, still 2nd.
        c.ok(route(cdp, "/lists", "document.querySelector('[data-cid=c-shopping] form')"), "Lists again")
        for word in ("Cheese", "Eggs", "Rice"):
            cdp.value(f"({ADD_ITEM})('c-shopping', {word!r})", wait=True)
        before = names(cdp, "c-shopping")
        c.ok(before == ["Bread", "Cheese", "Eggs", "Rice"], "four shopping items in order", str(before))
        menu_delete(cdp, "c-shopping", "Cheese")
        c.ok(names(cdp, "c-shopping") == ["Bread", "Eggs", "Rice"], "Cheese left the list", str(names(cdp, "c-shopping")))
        c.ok(click(cdp, "document.querySelector('.snack-undo')") and until(cdp, "!document.querySelector('.snack')"), "Undo pressed")
        after = names(cdp, "c-shopping")
        if listing:
            print(f"  {tag} undo position: before {before}, after Undo {after}")
        c.ok(after == before, "Undo puts the item back in its place (2nd of 4, not last)", str(after))

        # (c) The Undo bar survives a tab switch.
        menu_delete(cdp, "c-shopping", "Eggs")
        cdp.value("location.hash = '#/'; true")
        until(cdp, "document.body.dataset.route === '/'")
        s = cdp.value(SNACK)
        if listing:
            print(f"  {tag} bar after tab switch: {s}")
        c.ok(s is not None and s["text"].startswith('Removed "Eggs'), "the Undo bar is still shown after a tab switch", str(s))
        c.ok(s is not None and s["undo"][0] >= 44 and s["undo"][1] >= 44 and s["bottom"] <= (s["barTop"] if width < 1024 else 812), "and it is still above the tabs with a 44 px Undo", str(s))
        c.ok(click(cdp, "document.querySelector('.snack-undo')") and until(cdp, "!document.querySelector('.snack')"), "Undo from another tab works")
        c.ok(route(cdp, "/lists", "document.querySelector('[data-cid=c-shopping] .lr')") and names(cdp, "c-shopping") == before, "after Undo from another tab the order is unchanged", str(names(cdp, "c-shopping")))

        # A missed Undo is in the Bin; Delete for good asks first, Keep leaves it; Empty the bin asks too.
        menu_delete(cdp, "c-shopping", "Rice")
        c.ok(route(cdp, "/bin", "document.querySelector('.bin-row')"), "Bin after a remove")
        c.ok(until(cdp, "document.querySelector('.bin-name') && [...__t.page().querySelectorAll('.bin-name')].some((e) => e.textContent.includes('Rice'))"), "Rice is in the Bin")
        c.ok(click(cdp, bin_row("Rice", "ask-one")) and until(cdp, "!!__t.page().querySelector('.bin-ask [data-act=yes-one]')"), "Delete for good asks first")
        c.ok(cdp.value("document.activeElement.dataset.act") == "keep" and "cannot be undone" in cdp.value("__t.page().querySelector('.bin-ask').textContent"), "the question says it cannot be undone and focus is on Keep")
        c.ok(stored(cdp, "Rice") is True, "nothing is erased before the confirm")
        enter(cdp)
        c.ok(until(cdp, "!__t.page().querySelector('.bin-ask')") and stored(cdp, "Rice") is True, "Keep leaves the item in the Bin")
        c.ok(click(cdp, bin_row("Rice", "ask-one")) and until(cdp, "!!__t.page().querySelector('[data-act=yes-one]')") and click(cdp, "__t.page().querySelector('[data-act=yes-one]')"), "confirm Delete for good")
        c.ok(until(cdp, "![...__t.page().querySelectorAll('.bin-name')].some((e) => e.textContent.includes('Rice'))") and stored(cdp, "Rice") is False, "Rice is erased from the Bin and from the stored log")
        c.ok(stored(cdp, "Bread") is True, "other items are untouched")
        n_bin = cdp.value("__t.page().querySelectorAll('.bin-row').length")
        c.ok(click(cdp, "__t.page().querySelector('[data-act=ask-all]')") and until(cdp, "!!__t.page().querySelector('[data-act=yes-all]')") and "%d" % n_bin in cdp.value("__t.page().querySelector('.bin-ask').textContent"), "Empty the bin asks and names the count", str(n_bin))
        c.ok(click(cdp, "__t.page().querySelector('[data-act=yes-all]')") and until(cdp, "!!__t.page().querySelector('[data-bin-empty]')"), "confirmed: the Bin is empty")
        c.ok(stored(cdp, "Milk") is False, "emptying erased the stored records")
        c.ok(cdp.value("document.documentElement.scrollWidth") <= cdp.value("innerWidth"), "no sideways scroll on the empty Bin")
        c.ok(route(cdp, "/lists", "document.querySelector('[data-cid=c-todo] .lr')") and names(cdp, "c-shopping") == ["Bread", "Cheese", "Eggs"], "the lists keep what is still in them", str(names(cdp, "c-shopping")))

        # Typed text in the add line survives a tab switch.
        cdp.value("""(() => { const i = __t.page().querySelector('[data-cid=c-todo] input[type=text]'); i.focus(); i.value = 'half-typed-task'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""")
        go(cdp, "/news", 700)
        go(cdp, "/lists", 700)
        c.ok(cdp.value("[...__t.page().querySelectorAll('input')].some((i) => i.value === 'half-typed-task')"), "text typed in the add line is still there after a tab switch")
        c.ok(cdp.value("!!__t.page().querySelector('[data-cid=c-todo] [data-dirty]')"), "the add line counts as unsaved for the update check")
        shoot(cdp, shots, f"{tag}-lists")

        # ---- DS-2A: all done says what to do; 100 rows, long words, Hebrew; notes rows and Undo ----
        for n in range(8):
            if not cdp.value("(() => { const b = __t.page().querySelector('[data-cid=c-todo] .lr:not(.is-done) .lr-box'); if (b) b.click(); return !!b; })()"):
                break
            cdp.sleep(350)
        c.ok("Type a new task" in cdp.value("__t.page().querySelector('[data-cid=c-todo]').textContent"), "with every task done the card says what to do")
        words = ["W" * 90, "\u05dc\u05e7\u05e0\u05d5\u05ea \u05d7\u05dc\u05d1 \u05d5\u05dc\u05d7\u05dd"] + [f"Item {i}" for i in range(95)]
        n = cdp.value(f"({FILL})('c-shopping', {words!r})", wait=True)
        c.ok(n == 100, "100 shopping rows", str(n))
        c.ok(cdp.value("document.documentElement.scrollWidth") <= cdp.value("innerWidth") and cdp.value(OUT) == [], "100 rows, long words and Hebrew stay inside the card", str(cdp.value(OUT)))
        cdp.value("__t.page().querySelector('[data-cid=c-shopping]').scrollIntoView(); true")
        shoot(cdp, shots, f"{tag}-lists-100")
        cdp.value("""(async () => { const st = await import('/js/lib/store.js'); const l = st.get('layout'); l.cards.unshift({cid: 'c-notes', pieceId: null, type: 'notes', collapsed: false, size: 'compact', span: 1, config: {}}); st.set('layout', l); return true; })()""", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?s=4#/lists")
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) [data-cid=c-notes] [data-act=new]')")
        cdp.value(HELP)
        notes = "__t.page().querySelector('[data-cid=c-notes] %s')"
        c.ok("Tap New note" in cdp.value("__t.page().querySelector('[data-cid=c-notes]').textContent"), "an empty notes card says what to do")
        c.ok(cdp.value("__t.page().querySelector('[data-cid=c-notes] .nts [data-act]').dataset.act") == "new", "New note leads the card")
        click(cdp, notes % "[data-act=new]")
        until(cdp, "!!" + notes % "textarea")
        cdp.value("(() => { const a = %s; a.value = 'Plumber\\n' + 'x'.repeat(120); a.dispatchEvent(new Event('input', {bubbles: true})); return true; })()" % (notes % "textarea"))
        click(cdp, notes % "[data-act=done]")
        c.ok(until(cdp, "!!" + notes % ".nts-item .lr-chip") and cdp.value("getComputedStyle(%s).fontSize" % (notes % ".nts-t")) == "17px" and bool(cdp.value("!!" + notes % ".lr-sheet")), "a note is a plan row on the sheet")
        c.ok(cdp.value(OUT) == [] and cdp.value("document.documentElement.scrollWidth") <= cdp.value("innerWidth"), "a long note line stays inside the card", str(cdp.value(OUT)))
        cdp.value("__t.page().querySelector('[data-cid=c-notes]').scrollIntoView(); true")
        shoot(cdp, shots, f"{tag}-notes")
        click(cdp, notes % ".nts-item")
        until(cdp, "!!" + notes % "[data-act=del]")
        click(cdp, notes % "[data-act=del]")
        click(cdp, notes % "[data-act=del]")
        c.ok(until(cdp, "!!" + notes % "[data-act=undo]"), "a deleted note offers Undo")
        click(cdp, notes % "[data-act=undo]")
        c.ok(until(cdp, "!!" + notes % ".nts-item") and "Plumber" in cdp.value("__t.page().querySelector('[data-cid=c-notes]').textContent"), "Undo brings the note back")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
