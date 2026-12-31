#!/usr/bin/env python3
"""Headless Chrome: the first run in look D (ZP-UI6): four steps, "Add all", "Skip for now" on every step.

Run: python3 -I scripts/browser/test_first_run.py   (needs Chrome; CHROME=path to override)
  With no setting it runs four variants one after the other: 375 x 812 light (insets 47 and 34), 375 dark, 1440 light,
  and 375 with dir=rtl (Hebrew layout, English words). Set WIDTH=, DARK=1 or LANG_HE=1 to run one variant. LIST=1 prints
  the measured values; SHOTS=dir saves a screen of every step.
Variant 1 (also) proves the behaviour from clean storage:
  - the flow opens by itself, the heading takes the focus on every step, the bar has a text equivalent;
  - from clean storage, Today shows all six cards after four taps (Start, Add all, Done, Show me Today);
  - "Skip for now" is on every step and works on every step (four short runs);
  - a calendar link typed in the flow never appears in an address, a console line, a stored plain value or any request
    (every fetch is recorded; the page makes none that holds it; the only calls are POSTs to its own server);
  - typed text survives a tab switch; a second run adds nothing twice, restores a binned card and leaves an existing
    card's fold and size alone; Escape never throws typed text away; the keyboard reaches and works every control.
Every variant measures every step: no sideways scroll, every control 44 px or more, every text 4.5:1, the main button
visible without scrolling and clear of the bottom inset, and (rtl) the bar and the buttons mirror.
Stand-ins only: /api/weather is a fetch stub (an invented place), the calendar address is invented and on a reserved
example domain, no real name or value appears, nothing leaves the machine.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SECRET = "FRTESTTOKEN0000"
LINK = f"https://calendar.google.com/calendar/ical/sample.person%40example.com/private-{SECRET}/basic.ics"

STUB = """(() => {
  window.__reqs = [];   // every fetch the page makes: [url, method, body]
  window.__logs = [];   // every console line and page error
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { const o = console[k].bind(console); console[k] = (...a) => { try { window.__logs.push(a.map(String).join(' ')); } catch (e) {} o(...a); }; }
  window.addEventListener('error', (e) => window.__logs.push('error: ' + e.message));
  performance.setResourceTimingBufferSize(5000);
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    window.__reqs.push([u, (init && init.method) || 'GET', init && init.body ? String(init.body) : '']);
    if (u.startsWith('/api/weather')) {
      const body = JSON.parse(init.body);
      if (body.kind === 'geo') return new Response(JSON.stringify({place: {name: 'Sampleville', region: 'Testland', country: 'Nowhere', lat: 10.1234, lon: 20.4321}}), {status: 200});
      return new Response(JSON.stringify({}), {status: 200});
    }
    return real(url, init);
  };
})()"""

KEY = """(async () => { const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('k-test'); return true; })()"""

# One measure per step: sideways scroll, controls under 44 px, the lowest text contrast, where the main button is.
MEASURE = """(() => {
  const W = innerWidth, H = innerHeight;
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const parse = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const bg = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.99) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const ratio = (f, b) => { const hi = Math.max(L(f), L(b)), lo = Math.min(L(f), L(b)); return (hi + 0.05) / (lo + 0.05); };
  const qz = document.querySelector('.qz');
  const shown = (e) => e.getClientRects().length > 0;
  const ctl = [...qz.querySelectorAll('button, input:not([type=checkbox]), label.fr-tile')].filter(shown);
  const small = ctl.map((e) => { const r = e.getBoundingClientRect(); return [e.tagName + '.' + e.className, Math.round(r.width), Math.round(r.height)]; }).filter((x) => x[1] < 43.5 || x[2] < 43.5);
  let worst = { ratio: 99, who: '' };
  const seen = [...qz.querySelectorAll('*')].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  for (const e of seen) { const r = ratio(parse(getComputedStyle(e).color), bg(e)); if (r < worst.ratio) worst = { ratio: r, who: e.tagName + '.' + e.className + ':' + e.textContent.trim().slice(0, 20) }; }
  for (const i of qz.querySelectorAll('input[placeholder]')) { if (!shown(i)) continue; const r = ratio(parse(getComputedStyle(i, '::placeholder').color), bg(i)); if (r < worst.ratio) worst = { ratio: r, who: 'placeholder:' + i.placeholder }; }
  const m = document.querySelector('[data-main]').getBoundingClientRect();
  const segs = [...qz.querySelectorAll('.fr-seg')].map((s) => Math.round(s.getBoundingClientRect().left));
  const main = document.querySelector('[data-main]');
  return { W, H, sw: document.documentElement.scrollWidth, small, worst, mainTop: Math.round(m.top), mainBottom: Math.round(m.bottom), mainW: Math.round(m.width), mainL: Math.round(m.left),
    segs, dir: getComputedStyle(document.documentElement).direction, mainBg: getComputedStyle(main).backgroundColor, step: qz.dataset.step };
})()"""

LAYOUT_COUNTS = """(async () => { const s = await import('/js/lib/layout.js'); const c = s.cards(); const t = {}; for (const x of c) if (!x.removed) t[x.type] = (t[x.type] || 0) + 1; return {n: c.length, t, cards: c}; })()"""
STATE = """(async () => (await import('/js/lib/store.js')).get('quiz'))()"""
TOKEN_IN_STORAGE = """(() => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((localStorage.getItem(k) || '').includes(%r)) out.push(k); } return out; })()""" % SECRET


def click(cdp, sel):
    return cdp.value("(() => { const e = document.querySelector(%r); if (!e) return false; e.click(); return true; })()" % sel)


def step_of(cdp):
    return cdp.value("(document.querySelector('.fr') || {dataset: {}}).dataset.step || null")


def type_in(cdp, sel, text):
    cdp.value("""(() => { const i = document.querySelector(%r); i.focus(); i.value = %r; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""" % (sel, text))


def key(cdp, name, code=None, vk=0):
    ev = {"key": name, "code": code or name, "windowsVirtualKeyCode": vk}
    if name == "Enter":
        ev["text"] = "\r"
    cdp.call("Input.dispatchKeyEvent", type="keyDown", **ev)
    cdp.call("Input.dispatchKeyEvent", type="keyUp", **ev)


def fresh_start(cdp, url, tag):
    """A clean profile opens the first run by itself (quiz state 'pending')."""
    cdp.call("Page.navigate", url=url)
    h.wait_for(cdp, "!!document.querySelector('.fr')", timeout=20)
    cdp.value(KEY, wait=True)


def pending_again(cdp, url, tag):
    cdp.value("(async () => { (await import('/js/lib/store.js')).set('quiz', {state: 'pending'}); location.hash = '#/quiz'; location.reload(); return true; })()", wait=True)
    h.wait_for(cdp, "!!document.querySelector('.fr')", timeout=20)
    cdp.value(KEY, wait=True)


def measure(cdp, c, tag, what, insets):
    m = cdp.value(MEASURE)
    if os.environ.get("LIST"):
        print(f"  {tag} {what}: scroll {m['sw']}/{m['W']}, lowest text {round(m['worst']['ratio'], 2)} ({m['worst']['who']}), main top {m['mainTop']} bottom {m['mainBottom']} of {m['H']}, small {m['small']}")
    c.ok(m["sw"] <= m["W"], f"{what}: no sideways scroll", f"{m['sw']} of {m['W']}")
    c.ok(not m["small"], f"{what}: every control is at least 44 x 44", str(m["small"]))
    c.ok(m["worst"]["ratio"] >= 4.5, f"{what}: every text is at least 4.5:1", f"{round(m['worst']['ratio'], 2)} {m['worst']['who']}")
    c.ok(m["mainTop"] >= 0 and m["mainBottom"] <= m["H"] - (34 if insets else 0), f"{what}: the main button is in view without scrolling, clear of the bottom inset", f"top {m['mainTop']} bottom {m['mainBottom']} of {m['H']}")
    return m


def keyless(cdp, c, tag, url, insets, shoot):
    """No app key (MP-4): each refusal says why, and the last step lists what is ready and what needs the key."""
    pending_again(cdp, url, tag)
    cdp.value("(async () => { const s = await import('/js/lib/secrets.js'); await s.setAppKey(''); return true; })()", wait=True)
    click(cdp, "[data-main]")
    h.settle(cdp, 200, 8000)
    click(cdp, "[data-main]")
    h.settle(cdp, 300, 8000)
    type_in(cdp, "#fr-city", "Sampleville")
    click(cdp, "[data-main]")
    h.settle(cdp, 500, 8000)
    msg = cdp.value("document.querySelector('#fr-status').textContent")
    c.ok("City not added" in msg and "app key" in msg, "no key: the city failure is named with its reason", msg)
    click(cdp, "[data-main]")
    h.settle(cdp, 400, 8000)
    lists = cdp.value("[...document.querySelectorAll('.fr-list')].map(u => [...u.querySelectorAll('.fr-name')].map(n => n.textContent))")
    c.ok(lists == [["Calendar", "To-dos", "Shopping"], ["Weather", "Stocks", "News"]], "no key: ready now and needs a key are listed apart", str(lists))
    measure(cdp, c, tag, "step 4 with no key", insets)
    shoot("4-no-key")
    click(cdp, "[data-skip]")
    h.wait_for(cdp, "!document.querySelector('.qz')", timeout=10)
    cdp.value("location.hash = '#/settings'; true")
    h.wait_for(cdp, "!!document.querySelector('#city')", timeout=15)
    cdp.value("(() => { const i = document.querySelector('#city'); i.value = 'Sampleville'; i.dispatchEvent(new Event('input', {bubbles: true})); document.querySelector('#places button[type=submit]').click(); return true; })()")
    said = h.wait_for(cdp, "(() => { const t = document.querySelector('#status').textContent; return t.includes('app key') ? t : null; })()", timeout=10)
    c.ok(bool(said), "no key: Settings says why the place was not looked up", str(cdp.value("document.querySelector('#status').textContent")))
    cdp.value("(async () => { (await import('/js/lib/places.js')).add({name: 'Sampleville', region: '', country: '', lat: 10.12, lon: 20.43}); location.hash = '#/'; location.reload(); return true; })()", wait=True)
    card = h.wait_for(cdp, "(() => { const e = document.querySelector('.page:not([hidden]) .wcard[data-type=weather] .notice'); return e ? e.textContent : null; })()", timeout=20)
    c.ok(bool(card) and "app key" in card, "no key: the weather card says why there is no forecast", str(card))


def run(width, dark, he, full):
    tag = f"{width}{'-dark' if dark else ''}{'-he' if he else ''}"
    insets = width < 1024
    tmp = tempfile.mkdtemp(prefix="zp-first-run-")
    c = h.Checks("first-run-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    shots = os.environ.get("SHOTS")
    def shoot(name):
        if shots:
            Path(shots, f"first-run-{tag}-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if insets:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        fresh_start(cdp, srv.url, tag)
        if he:
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")
        c.ok(cdp.value("location.hash") == "#/quiz", "a clean profile opens the first run by itself", str(cdp.value("location.hash")))
        c.ok(cdp.value(STATE, wait=True) == {"state": "pending"}, "the stored record says pending before anything is done")
        taps = 0
        # ---- Step 1: Welcome
        c.ok(step_of(cdp) == "1", "step 1 shows")
        c.ok(cdp.value("document.activeElement && document.activeElement.classList.contains('qz-q')") is True, "step 1: the heading has the focus")
        bar = cdp.value("(() => { const b = document.querySelector('.fr-bar'); return [b.getAttribute('role'), b.getAttribute('aria-valuenow'), b.getAttribute('aria-valuemax'), b.getAttribute('aria-valuetext'), b.querySelectorAll('.fr-seg').length, b.querySelectorAll('.fr-seg[data-on]').length]; })()")
        c.ok(bar == ["progressbar", "1", "4", "Step 1 of 4", 4, 1], "step 1: the bar has four parts and a text equivalent", str(bar))
        c.ok("Step 1 of 4" in cdp.value("document.querySelector('.qz-step').textContent"), "step 1: the bar's words are on the screen too")
        c.ok(cdp.value("document.querySelector('[data-skip]').textContent") == "Skip for now", "step 1: Skip for now is there")
        m = measure(cdp, c, tag, "step 1", insets)
        c.ok(m["mainBg"] == cdp.value("getComputedStyle(document.documentElement).getPropertyValue('--accent-fill') && (() => { const p = document.createElement('i'); p.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent-fill'); document.body.appendChild(p); const v = getComputedStyle(p).color; p.remove(); return v; })()"), "step 1: the main button is the orange fill", m["mainBg"])
        if he:
            c.ok(m["segs"][0] > m["segs"][-1], "rtl: the bar's first part is on the right", str(m["segs"]))
        shoot("1")
        click(cdp, "[data-main]"); taps += 1
        # ---- Step 2: Pick
        c.ok(step_of(cdp) == "2", "Start opens step 2")
        c.ok(cdp.value("document.activeElement && document.activeElement.classList.contains('qz-q')") is True, "step 2: the heading has the focus")
        tiles = cdp.value("[...document.querySelectorAll('.fr-tile')].map(t => [t.querySelector('.fr-name').textContent, t.querySelector('input').checked, !!t.querySelector('.fr-chip svg')])")
        c.ok([t[0] for t in tiles] == ["Weather", "Calendar", "To-dos", "Shopping", "Stocks", "News"] and all(t[1] and t[2] for t in tiles), "step 2: six tiles, all picked, each with an icon chip", str(tiles))
        c.ok(cdp.value("document.querySelector('[data-main]').textContent") == "Add all 6", "step 2: the main button says Add all 6")
        c.ok(cdp.value("document.querySelector('[data-skip]').textContent") == "Skip for now", "step 2: Skip for now is there")
        measure(cdp, c, tag, "step 2", insets)
        shoot("2")
        cdp.value("document.querySelector('.fr-tile input').click(); true")
        c.ok(cdp.value("document.querySelector('[data-main]').textContent") == "Add the 5 picked", "step 2: with one switched off it says Add the 5 picked")
        cdp.value("document.querySelector('.fr-tile input').click(); true")
        c.ok(cdp.value("document.querySelector('[data-main]').textContent") == "Add all 6", "step 2: switched on again it says Add all 6")
        if full:
            before = cdp.value(LAYOUT_COUNTS, wait=True)
        click(cdp, "[data-main]"); taps += 1
        # ---- Step 3: details
        c.ok(step_of(cdp) == "3", "Add all opens step 3")
        c.ok(cdp.value("document.activeElement && document.activeElement.classList.contains('qz-q')") is True, "step 3: the heading has the focus")
        c.ok(cdp.value("[...document.querySelectorAll('input[data-f]')].map(i => i.dataset.f + ':' + i.type).join()") == "city:text,tickers:text,link:password", "step 3: city, tickers and the calendar link (hidden while typed)")
        c.ok(cdp.value("document.querySelector('.qz').tagName === 'SECTION' && document.querySelectorAll('form').length === 0") is True, "step 3: there is no form, so a key press cannot send a value in an address")
        c.ok(cdp.value("document.querySelector('[data-skip]').textContent") == "Skip for now", "step 3: Skip for now is there")
        measure(cdp, c, tag, "step 3", insets)
        shoot("3")
        if full:
            counts = cdp.value(LAYOUT_COUNTS, wait=True)
            six = ["weather", "calendar", "todo", "shopping", "stocks", "news"]
            c.ok(all(counts["t"].get(t, 0) >= 1 for t in six), "after Add all every one of the six cards is on the layout", str(counts["t"]))
            c.ok(all(counts["t"].get(t, 0) == before["t"].get(t, 0) for t in six) and counts["n"] == before["n"], "Add all on a layout that has them adds none and removes none", f"{before['n']} -> {counts['n']}")
            c.ok([x for x in counts["cards"] if x["type"] in six] == [x for x in before["cards"] if x["type"] in six], "every picked card is the same, field for field")
            c.ok(all(x.get("hidden") is True for x in counts["cards"] if x["type"] not in six), "on a fresh install every card that was not picked is switched off, not removed", str(counts["cards"]))
            # typed text survives a tab switch
            type_in(cdp, "#fr-city", "Sampleville")
            type_in(cdp, "#fr-tickers", "samplea, SAMPLEB")
            type_in(cdp, "#fr-link", LINK)
            c.ok(cdp.value("!!document.querySelector(\".qz[data-dirty='1']\")") is True, "typed text marks the page unsaved (an update will wait)")
            cdp.value("location.hash = '#/news'; true")
            h.settle(cdp, 600, 8000)
            c.ok(cdp.value("!!document.querySelector('.page[data-path=\"/quiz\"]') && document.querySelector('.page[data-path=\"/quiz\"]').hidden") is True, "switching tab keeps the first run, hidden")
            cdp.value("location.hash = '#/quiz'; true")
            h.settle(cdp, 600, 8000)
            vals = cdp.value("[...document.querySelectorAll('input[data-f]')].map(i => i.value)")
            c.ok(vals == ["Sampleville", "samplea, SAMPLEB", LINK] and step_of(cdp) == "3", "after a tab switch step 3 and every typed value are still there")
            # Escape never throws typed text away
            cdp.value("document.querySelector('#fr-city').focus(); true")
            key(cdp, "Escape", "Escape", 27)
            h.settle(cdp, 300, 8000)
            c.ok(step_of(cdp) == "3" and cdp.value("location.hash") == "#/quiz", "Escape with typed text leaves the step as it is")
        else:
            type_in(cdp, "#fr-city", "Sampleville")
        shoot("3-typed")
        click(cdp, "[data-main]"); taps += 1
        h.wait_for(cdp, "document.querySelector('.fr') && document.querySelector('.fr').dataset.step === '4'", timeout=15)
        # ---- Step 4: All set
        c.ok(step_of(cdp) == "4", "Done opens step 4", str(cdp.value("document.querySelector('#fr-status') && document.querySelector('#fr-status').textContent")))
        c.ok(cdp.value("document.activeElement && document.activeElement.classList.contains('qz-q')") is True, "step 4: the heading has the focus")
        c.ok(cdp.value("document.querySelector('[data-skip]').textContent") == "Skip for now", "step 4: Skip for now is there")
        c.ok(cdp.value("document.querySelectorAll('.fr-list li').length") == 6, "step 4: the six cards are listed")
        measure(cdp, c, tag, "step 4", insets)
        shoot("4")
        c.ok(cdp.value(STATE, wait=True)["state"] == "done", "the record says done once the flow is through")
        flow_reqs = cdp.value("window.__reqs")   # everything the page asked for up to now, the flow itself
        click(cdp, "[data-main]"); taps += 1
        h.wait_for(cdp, "!document.querySelector('.qz') && document.querySelectorAll('.page:not([hidden]) .wcard').length > 0", timeout=15)
        h.settle(cdp, 600, 8000)
        types = cdp.value("[...document.querySelectorAll('.page:not([hidden]) .wcard')].map(e => e.dataset.type)")
        six = ["weather", "calendar", "todo", "shopping", "stocks", "news"]
        c.ok(set(types) == set(six), "Today shows the six picked cards and no other", str(types))
        c.ok(taps <= 4, "from clean storage that took four taps or fewer", str(taps))
        if not full:
            return c
        # ---- what the flow stored
        counts = cdp.value(LAYOUT_COUNTS, wait=True)
        c.ok(all(counts["t"].get(t) == 1 for t in six if t != "weather") and counts["t"].get("weather") == 1, "one card of each type, no duplicates", str(counts["t"]))
        st = cdp.value("""(async () => { const p = await import('/js/lib/places.js'); const cl = await import('/js/lib/cal-list.js'); const s = await import('/js/lib/secrets.js'); const P = await import('/js/lib/pieces.js');
          const stock = await P.handle('p-c-stocks', 'stocks', 'doc').read();
          return {places: p.list().map(x => x.name), cals: cl.list().map(x => [x.name, x.kind, s.linkHost(x.id), s.link(x.id) === %r]), picks: stock && stock.picks}; })()""" % LINK, wait=True)
        c.ok(st["places"] == ["Sampleville"], "the typed city became a place", str(st["places"]))
        c.ok(st["picks"] == ["SAMPLEA", "SAMPLEB"], "the tickers became picks (upper case, in order)", str(st["picks"]))
        c.ok(st["cals"] == [["My calendar", "link", "calendar.google.com", True]], "the calendar was saved with its link in the secret store", str(st["cals"]))
        # ---- the calendar link never leaves the page
        reqs = cdp.value("window.__reqs")
        c.ok(all(m_ == "POST" for u, m_, b in reqs if "/api/" in u) and any("/api/" in u for u, m_, b in reqs), "every call to the API is a POST", str(reqs))
        c.ok(not any(SECRET in u or "sample.person" in u for u, m_, b in reqs), "no address of any request holds any part of the calendar link", str([r[0] for r in reqs]))
        c.ok(not any(SECRET in b or "sample.person" in b for u, m_, b in flow_reqs), "the flow itself sent the link nowhere (no request body up to the last step)", str([(r[0], r[1]) for r in flow_reqs]))
        c.ok(all(u == "/api/calendar" and m_ == "POST" for u, m_, b in reqs if SECRET in b), "later, only the existing Today calendar call carries it: a POST body to our own server", str([(r[0], r[1]) for r in reqs if SECRET in r[2]]))
        c.ok(not any("Sampleville" in u for u, m_, b in reqs), "the typed city is in no address (only in a POST body to our own server)")
        res = cdp.value("performance.getEntriesByType('resource').map(e => e.name)")
        c.ok(not any(SECRET in n or "sample.person" in n for n in res) and all(n.startswith("http://127.0.0.1") for n in res), "no loaded resource holds the link, and every one is from our own origin", str([n for n in res if not n.startswith("http://127.0.0.1")]))
        c.ok(not any(SECRET in l or "sample.person" in l or "Sampleville" in l for l in cdp.value("window.__logs")), "no console line or page error holds a typed value", str(cdp.value("window.__logs")))
        c.ok(SECRET not in cdp.value("location.href") and SECRET not in cdp.value("history.state ? JSON.stringify(history.state) : ''"), "the link is in no address and no history entry")
        c.ok(cdp.value(TOKEN_IN_STORAGE) == [], "the link is in no plain stored value", str(cdp.value(TOKEN_IN_STORAGE)))
        # ---- Skip for now works on every step (four short runs on the same clean profile)
        for s in (1, 2, 3, 4):
            pending_again(cdp, srv.url, tag)
            for _ in range(s - 1):
                click(cdp, "[data-main]")
                h.wait_for(cdp, "true", timeout=1)
                h.settle(cdp, 200, 8000)
            got = step_of(cdp)
            c.ok(got == str(s), f"skip run {s}: the flow is on step {s}", str(got))
            click(cdp, "[data-skip]")
            h.wait_for(cdp, "!document.querySelector('.qz')", timeout=10)
            rec = cdp.value(STATE, wait=True)
            c.ok(cdp.value("location.hash") in ("#/", "") and not cdp.value("!!document.querySelector('.qz')"), f"skip run {s}: Skip for now leaves for Today", str(cdp.value("location.hash")))
            c.ok(rec and rec["state"] in ("skipped", "done"), f"skip run {s}: the flow is closed, the first run will not come back", str(rec))
        # ---- the flow run a second time: additive, nothing twice
        before = cdp.value(LAYOUT_COUNTS, wait=True)
        mutated = cdp.value("""(async () => { const l = await import('/js/lib/layout.js'); const c = l.cards();
          const n = c.find(x => x.type === 'news'); n.removed = Date.now() - 1000; const w = c.find(x => x.type === 'weather'); w.collapsed = true; w.size = 'compact';
          const st = await import('/js/lib/store.js'); const lay = st.get('layout'); lay.cards = c; st.set('layout', lay); return true; })()""", wait=True)
        pending_again(cdp, srv.url, tag)
        click(cdp, "[data-main]")
        h.settle(cdp, 200, 8000)
        click(cdp, "[data-main]")
        h.settle(cdp, 300, 8000)
        after = cdp.value(LAYOUT_COUNTS, wait=True)
        c.ok(after["n"] == before["n"], "a second run adds no card", f"{before['n']} -> {after['n']}")
        c.ok(all(after["t"].get(t) == 1 for t in six), "a second run leaves exactly one of each", str(after["t"]))
        wx = [x for x in after["cards"] if x["type"] == "weather"][0]
        nw = [x for x in after["cards"] if x["type"] == "news"][0]
        c.ok(wx["collapsed"] is True and wx["size"] == "compact", "an existing card keeps its fold and size", str(wx))
        c.ok("removed" not in nw and nw["cid"] == "c-news", "the binned News card came back with its own id", str(nw))
        # ---- a problem in step 3: shown once, the text kept, nothing stored, nothing sent, the next press moves on
        pending_again(cdp, srv.url, tag)
        click(cdp, "[data-main]")
        h.settle(cdp, 200, 8000)
        click(cdp, "[data-main]")
        h.settle(cdp, 300, 8000)
        n_cals = cdp.value("(async () => (await import('/js/lib/cal-list.js')).list().length)()", wait=True)
        n_reqs = cdp.value("window.__reqs.length")
        bad_link = f"https://example.com/private-{SECRET}/basic.ics"
        type_in(cdp, "#fr-link", bad_link)
        click(cdp, "[data-main]")
        h.settle(cdp, 500, 8000)
        msg = cdp.value("document.querySelector('#fr-status').textContent")
        c.ok(step_of(cdp) == "3" and "not allowed" in msg, "a link on a host that is not allowed: the step stays and says why", msg)
        c.ok(SECRET not in msg and "example.com" not in msg, "the message holds no part of the link", msg)
        c.ok(cdp.value("document.querySelector('#fr-link').value") == bad_link, "the typed link is still in the field")
        c.ok(cdp.value("(async () => (await import('/js/lib/cal-list.js')).list().length)()", wait=True) == n_cals, "no calendar was saved")
        c.ok(cdp.value("window.__reqs.length") == n_reqs, "no request was made for it")
        c.ok(cdp.value("document.querySelector('[data-main]').textContent") == "Continue anyway", "the main button now says Continue anyway")
        measure(cdp, c, tag, "step 3 with a problem", insets)
        shoot("3-problem")
        c.ok(not any(SECRET in l for l in cdp.value("window.__logs")) and cdp.value(TOKEN_IN_STORAGE) == [], "no console line and no stored value holds it")
        click(cdp, "[data-main]")
        h.settle(cdp, 400, 8000)
        c.ok(step_of(cdp) == "4", "the next press moves on to step 4")
        c.ok(cdp.value(TOKEN_IN_STORAGE) == [] and cdp.value("(async () => (await import('/js/lib/cal-list.js')).list().length)()", wait=True) == n_cals, "the link that did not work was dropped, not stored")
        # ---- the keyboard
        pending_again(cdp, srv.url, tag)
        stops = []
        for _ in range(8):
            key(cdp, "Tab", "Tab", 9)
            stops.append(cdp.value("(() => { const e = document.activeElement; return e ? (e.dataset.main !== undefined ? 'main' : e.dataset.skip !== undefined ? 'skip' : e.tagName) : null; })()"))
        c.ok("main" in stops and "skip" in stops, "step 1: Tab reaches the main button and Skip for now", str(stops))
        cdp.value("document.querySelector('[data-main]').focus(); true")
        key(cdp, "Enter", "Enter", 13)
        h.settle(cdp, 300, 8000)
        c.ok(step_of(cdp) == "2" and cdp.value("document.activeElement.classList.contains('qz-q')"), "Enter on the main button opens step 2 and the heading takes the focus")
        stops = []
        for _ in range(10):
            key(cdp, "Tab", "Tab", 9)
            stops.append(cdp.value("(() => { const e = document.activeElement; return e ? (e.dataset.main !== undefined ? 'main' : e.dataset.skip !== undefined ? 'skip' : e.type || e.tagName) : null; })()"))
        c.ok(stops.count("checkbox") == 6 and "main" in stops and "skip" in stops, "step 2: Tab reaches the six tiles, the main button and Skip for now", str(stops))
        cdp.value("document.querySelector('.fr-tile input').focus(); true")
        key(cdp, " ", "Space", 32)
        h.settle(cdp, 150, 8000)
        c.ok(cdp.value("document.querySelector('.fr-tile input').checked") is False, "Space switches a tile off")
        key(cdp, "Escape", "Escape", 27)
        h.wait_for(cdp, "!document.querySelector('.qz')", timeout=8)
        c.ok(not cdp.value("!!document.querySelector('.qz')"), "Escape leaves the flow when nothing is typed")
        keyless(cdp, c, tag, srv.url, insets, shoot)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    if os.environ.get("WIDTH") or os.environ.get("DARK") or os.environ.get("LANG_HE"):
        variants = [(int(os.environ.get("WIDTH", "375")), bool(os.environ.get("DARK")), bool(os.environ.get("LANG_HE")), True)]
    else:
        variants = [(375, False, False, True), (375, True, False, False), (1440, False, False, False), (375, False, True, False)]
    bad = 0
    for width, dark, he, full in variants:
        c = run(width, dark, he, full)
        print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
