#!/usr/bin/env python3
"""Headless Chrome: month grid semantics, keyboard, form error links, labels, hit areas (ZP2-2). Stdlib only.

Run: python3 -I scripts/browser/test_a11y_forms.py   (needs Chrome; CHROME=path overrides; WIDTH=1440 for desktop)
It stands in for an axe run (axe-core is not vendored in this repo) and checks, on the real rendered screens:
  grid       the month is one ARIA grid: seven column headers, rows, gridcells in rows, one aria-current="date" cell
  tabstops   Tab presses needed to cross the month grid (one), and the arrow, Home, End and PageUp/PageDown keys
  nolabel    visible form fields with no accessible name (Calendar with its form open, Lists, More, Settings)
  errlink    forms whose error is not tied to its field: an empty submit must leave aria-invalid on the field and an
             aria-describedby that points at the visible message (add event, add task, add item, expense, place, calendar)
  smalllabel checkbox and radio label rows under 44 px high
  tiny       visible text under 12 px that is not aria-hidden
"""
import json
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news   # the fetch stub: feeds and a place photo, no network

CARDS = ["calendar", "todo", "shopping", "budget", "notes"]
SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const cards = %s.map((t) => ({cid: 'c-' + t, pieceId: null, type: t, collapsed: false, size: 'full', span: 1, config: {}}));
  st.set('layout', {schema: 1, mode: 'stack', cards});
  return true;
})()""" % str(CARDS)

STUBS = """(() => {
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/calendar')) return new Response(JSON.stringify({events: []}), {status: 200});
    if (u.startsWith('/api/geocode') || u.startsWith('/api/place')) return new Response(JSON.stringify({}), {status: 404});
    return real(url, init);
  };
})()"""

KEYS = {"Tab": 9, "ArrowLeft": 37, "ArrowUp": 38, "ArrowRight": 39, "ArrowDown": 40, "Home": 36, "End": 35, "PageUp": 33, "PageDown": 34,
        "Enter": 13, " ": 32}


def press(cdp, key, count=1):
    code = {" ": "Space"}.get(key, key)
    for _ in range(count):
        cdp.call("Input.dispatchKeyEvent", type="keyDown", key=key, code=code, windowsVirtualKeyCode=KEYS[key], nativeVirtualKeyCode=KEYS[key],
                 text="\r" if key == "Enter" else (" " if key == " " else ""))
        cdp.call("Input.dispatchKeyEvent", type="keyUp", key=key, code=code, windowsVirtualKeyCode=KEYS[key], nativeVirtualKeyCode=KEYS[key])


VIS = """const vis = (el) => {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || n.hidden) return false; }
  return true;
};"""

GRID = VIS + r"""
const g = document.querySelector('.page:not([hidden]) .cal-grid');
if (!g) return {found: false};
const q = (s) => [...g.querySelectorAll(s)];
return {
  found: true, role: g.getAttribute('role'),
  heads: q('[role=columnheader]').length, rows: q('[role=row]').length,
  cells: q('[role=gridcell]').length,
  cellsInRows: q('[role=gridcell]').filter((c) => c.closest('[role=row]') && c.closest('[role=row]').parentElement === g).length,
  rowsInGrid: q('[role=row]').filter((r) => r.parentElement === g).length,
  current: q('[aria-current=date]').length,
  stops: q('button').filter((b) => b.tabIndex >= 0).length, days: q('button[data-day]').length,
};"""

LABELS = VIS + r"""
const name = (el) => {
  const a = el.getAttribute('aria-label'); if (a && a.trim()) return true;
  const lb = el.getAttribute('aria-labelledby');
  if (lb && lb.split(/\s+/).some((i) => { const x = document.getElementById(i); return x && x.textContent.trim(); })) return true;
  if (el.labels && [...el.labels].some((l) => l.textContent.trim())) return true;
  const ti = el.getAttribute('title'); return Boolean(ti && ti.trim());
};
const bad = [], small = [], tiny = [];
for (const el of document.querySelectorAll('.page:not([hidden]) input:not([type=hidden]):not([type=submit]):not([type=button]), .page:not([hidden]) select, .page:not([hidden]) textarea')) {
  if (!vis(el)) continue;
  if (!name(el)) bad.push(el.tagName.toLowerCase() + '[' + (el.name || el.id || el.type) + ']');
  if (el.type === 'checkbox' || el.type === 'radio') {
    const l = el.labels && el.labels[0];
    const r = (l || el).getBoundingClientRect();
    let h = r.height;
    const own = el.getBoundingClientRect(); if (!l) h = own.height;
    if (h < 43.5) small.push((el.name || el.id || el.type) + ' ' + Math.round(h * 10) / 10);
  }
}
const walker = document.createTreeWalker(document.querySelector('.page:not([hidden])') || document.body, NodeFilter.SHOW_TEXT);
const seen = new Set();
for (let n; (n = walker.nextNode());) {
  if (!n.textContent.trim()) continue;
  const e = n.parentElement;
  if (!e || seen.has(e) || !vis(e) || e.closest('[aria-hidden=true], script, style')) continue;
  seen.add(e);
  const fs = parseFloat(getComputedStyle(e).fontSize);
  if (fs < 11.99) tiny.push((e.className && typeof e.className === 'string' ? '.' + e.className.split(/\s+/)[0] : e.tagName.toLowerCase()) + ' ' + fs);
}
return {bad, small, tiny: [...new Set(tiny)]};"""

# Is some visible field flagged invalid with a description that is visible text? (after an empty submit)
LINKED = VIS + r"""
const f = [...document.querySelectorAll('.page:not([hidden]) [aria-invalid=true]')].filter(vis);
if (!f.length) return {ok: false, why: 'no field has aria-invalid'};
for (const el of f) {
  const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
  const hit = ids.map((i) => document.getElementById(i)).filter((x) => x && vis(x) && x.textContent.trim());
  if (hit.length) return {ok: true, text: hit[0].textContent.trim().slice(0, 40), focused: document.activeElement === el};
}
return {ok: false, why: 'aria-describedby does not reach visible text'};"""


def js(cdp, body):
    return cdp.value("(() => {" + body + "})()")


def go(cdp, srv, route, ready):
    cdp.call("Page.navigate", url=srv.url + route)
    h.wait_for(cdp, ready)
    h.settle(cdp, 400)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    tmp = tempfile.mkdtemp(prefix="zp-a11yf-")
    c = h.Checks(f"a11y-forms-{width}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)
    out = {}
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUBS)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.body")
        cdp.value(SETUP, wait=True)
        # ---- the month grid
        go(cdp, srv, "#/calendar", "!!document.querySelector('.page:not([hidden]) .cal-grid')")
        g = js(cdp, GRID)
        out["grid"] = g
        c.ok(g.get("role") == "grid", "month is role=grid", str(g))
        c.ok(g.get("heads") == 7, "seven column headers", str(g.get("heads")))
        c.ok(g.get("rowsInGrid", 0) >= 5 and g.get("rows") == g.get("rowsInGrid"), "rows sit directly in the grid", str(g))
        c.ok(g.get("cells", 0) >= 28 and g.get("cells") == g.get("cellsInRows"), "every gridcell sits in a row", str(g))
        c.ok(g.get("current") == 1, "exactly one aria-current=date", str(g.get("current")))
        c.ok(g.get("stops") == 1, "one tab stop in the month grid", f"{g.get('stops')} stops for {g.get('days')} days")
        # Tab walk: from the Today button, Tab enters the grid on one cell, the next Tab leaves it
        cdp.value("document.querySelector('.page:not([hidden]) [data-act=today]').focus(); true")
        presses = 0
        inside = False
        for _ in range(60):
            press(cdp, "Tab")
            presses += 1
            now = cdp.value("!!(document.activeElement && document.activeElement.closest('.cal-grid'))")
            if now:
                inside = True
            elif inside:
                break
        in_grid = presses - 1 if inside else presses
        out["tab_presses_inside_grid"] = in_grid
        c.ok(inside and in_grid == 1, "Tab crosses the month grid in one stop", f"{in_grid} presses inside the grid")
        # Keys
        cdp.value("document.querySelector('.page:not([hidden]) .cal-grid [aria-current=date] button, .page:not([hidden]) .cal-grid button[aria-current=date]').focus(); true")
        day = lambda: cdp.value("(document.activeElement && document.activeElement.dataset.day) || ''")
        month = lambda: cdp.value("document.querySelector('.page:not([hidden]) .cal-month').textContent")
        start = day()
        if start:
            press(cdp, "ArrowRight"); h.settle(cdp, 200)
            right = day()
            press(cdp, "ArrowLeft"); h.settle(cdp, 200)
            c.ok(right > start and day() == start, "ArrowRight and ArrowLeft move one day", f"{start} {right} {day()}")
            press(cdp, "ArrowDown"); h.settle(cdp, 200)
            c.ok(cdp.value("(+document.activeElement.dataset.day.slice(8)) - %s" % int(start[8:])) == 7 or day()[:7] != start[:7], "ArrowDown moves one week", day())
            press(cdp, "ArrowUp"); h.settle(cdp, 200)
            press(cdp, "Home"); h.settle(cdp, 200)
            home = day()
            press(cdp, "End"); h.settle(cdp, 200)
            end = day()
            c.ok(home <= start <= end and cdp.value("new Date(%s + 'T12:00').getDay()" % json.dumps(home)) == 1 and cdp.value("new Date(%s + 'T12:00').getDay()" % json.dumps(end)) in (0,), "Home and End go to the week start and end", f"{home} {end}")
            before = month()
            press(cdp, "PageDown"); h.settle(cdp, 400)
            after = month()
            c.ok(after != before and bool(day()), "PageDown shows the next month and keeps focus in the grid", f"{before} -> {after} {day()}")
            press(cdp, "PageUp"); h.settle(cdp, 400)
            c.ok(month() == before, "PageUp goes back a month", month())
        else:
            c.ok(False, "today cell can take focus")
        # ---- labels, label rows, small text
        cdp.value("document.querySelectorAll('.page:not([hidden]) details').forEach((d) => { d.open = true; }); true")
        cdp.value("(document.querySelector('.page:not([hidden]) [data-act=add]') || {click(){}}).click(); true"); h.settle(cdp, 300)
        total = {"bad": [], "small": [], "tiny": []}
        for name, route, ready in (("calendar", None, None), ("lists", "#/lists", "!!document.querySelector('.page:not([hidden]) .wcard')"),
                                   ("more", "#/more", "!!document.querySelector('.page:not([hidden]) .wcard')"),
                                   ("settings", "#/settings", "!!document.querySelector('.page:not([hidden]) h1, .page:not([hidden]) h2')")):
            if route:
                go(cdp, srv, route, ready)
                cdp.value("document.querySelectorAll('.page:not([hidden]) details').forEach((d) => { d.open = true; }); true")
                h.settle(cdp, 300)
            r = js(cdp, LABELS)
            for k in total:
                total[k] += [f"{name}: {x}" for x in r[k]]
        out["labels"] = total
        c.ok(not total["bad"], "every visible field has a name", str(total["bad"]))
        c.ok(not total["small"], "every checkbox label row is 44 px high", str(total["small"]))
        c.ok(not total["tiny"], "no visible text under 12 px", str(total["tiny"]))
        # ---- error links: an empty submit ties the message to the field
        scenarios = [
            ("add event", "#/calendar", "!!document.querySelector('.page:not([hidden]) .cal-grid')",
             "(document.querySelector('.page:not([hidden]) [data-act=add]') || document.querySelector('.page:not([hidden]) [data-act=pick]')).click()",
             ".page:not([hidden]) .cal-form [type=submit]"),
            ("add task", "#/lists", "!!document.querySelector('.page:not([hidden]) .td-add')", "", ".page:not([hidden]) .td-add [type=submit]"),
            ("add item", "#/lists", "!!document.querySelector('.page:not([hidden]) .shp-add')", "", ".page:not([hidden]) .shp-add [type=submit]"),
            ("expense", "#/more", "!!document.querySelector('.page:not([hidden]) .bud-form')", "", ".page:not([hidden]) .bud-form [type=submit]"),
            ("place", "#/settings", "!!document.querySelector('.page:not([hidden]) #status')", "", ".page:not([hidden]) #places [type=submit]"),
        ]
        broken = []
        for name, route, ready, prep, submit in scenarios:
            go(cdp, srv, route, ready)
            if prep:
                cdp.value("(() => {" + prep + "; return true})()"); h.settle(cdp, 300)
            hit = cdp.value("(() => { const b = document.querySelector(%s); if (!b) return false; b.click(); return true; })()" % json.dumps(submit))
            h.settle(cdp, 400)
            r = js(cdp, LINKED) if hit else {"ok": False, "why": "no submit button found"}
            if not r.get("ok"):
                broken.append(f"{name}: {r.get('why')}")
        out["errlink_broken"] = broken
        c.ok(not broken, "every empty submit links its error to the field", str(broken))
        print("MEASURE", json.dumps(out))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
