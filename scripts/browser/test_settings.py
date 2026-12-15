#!/usr/bin/env python3
"""Headless Chrome: Settings, Tools and the Phone Checkup page in look D (ZP-UI7).

Run: python3 -I scripts/browser/test_settings.py   (needs Chrome; CHROME=path to override; takes about 2 minutes)
  With no setting it runs four variants one after the other: 375 x 812 light (insets 47 and 34), 375 dark, 1440 light,
  and 375 with dir=rtl (Hebrew layout, English words). Set WIDTH=, DARK=1 or LANG_HE=1 to run one variant.
  LIST=1 prints the measured values; SHOTS=dir saves a screen of Settings, Tools (More) and Checkup.
Every variant measures three pages (Settings, More with the Tools card open, Phone Checkup): no sideways scroll, no
  overlapping text, every control 44 x 44 or more, the lowest text contrast 4.5:1 or more, and every "More" link
  (the tab and the Settings and Phone Checkup links) at least 44 px wide.
The 375 light variant also proves the behaviour:
  - the search box filters the rows by label text, says so when nothing matches, and clears (button and Escape);
  - it matches label text only: a stored place name, a calendar host and the stored app key find nothing;
  - the app key row and the calendar link row show only "Set" or "Not set", never the value or a part of it;
  - the typed search text reaches no console line, no page error, no address, no stored value and no request.
Stand-ins only: invented place, key and calendar address on a reserved example domain; nothing leaves the machine.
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

KEY = "ZPTESTKEY7Q3W9X21"            # the invented app key
LINK_SECRET = "ZPLINKTOKEN4D8K2M"      # the invented calendar link token
LINK = f"https://calendar.google.com/calendar/ical/sample.person%40example.com/private-{LINK_SECRET}/basic.ics"
TYPED = "zptypedvalue8821"             # what is typed in the search box in the privacy checks

SETUP = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('weather'), mk('todo'), mk('tools')]});
  const pl = await import('/js/lib/places.js');
  pl.add({name: 'Sampleville', region: 'Testland', country: 'Nowhere', lat: 10.1234, lon: 20.4321});
  const cl = await import('/js/lib/cal-list.js');
  const c = cl.add({name: 'Sample calendar', colour: 'sun', kind: 'link'});
  const sc = await import('/js/lib/secrets.js');
  await sc.ready();
  await sc.setAppKey(%r);
  await sc.setLink(c.id, %r);
  return c.id;
})()""" % (KEY, LINK)

HOOK = """(() => {
  window.__logs = [];
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { const o = console[k].bind(console); console[k] = (...a) => { try { window.__logs.push(a.map(String).join(' ')); } catch (e) {} o(...a); }; }
  window.addEventListener('error', (e) => window.__logs.push('error: ' + e.message));
  window.__reqs = [];
  const real = window.fetch.bind(window);
  window.fetch = (url, init) => { window.__reqs.push([String(url), (init && init.method) || 'GET', init && init.body ? String(init.body) : '']); return real(url, init); };
  return true;
})()"""

# Measures the page now on screen. Returns sideways scroll, controls under 44, overlapping text, the lowest contrast.
MEASURE = """(() => {
  const W = innerWidth;
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const parse = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const bg = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.99) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const ratio = (f, b) => { const hi = Math.max(L(f), L(b)), lo = Math.min(L(f), L(b)); return (hi + 0.05) / (lo + 0.05); };
  const root = document.querySelector('.page:not([hidden])') || document.body;
  const shown = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
  // controls: the page and the bars around it
  const sel = 'a[href], button, select, textarea, summary, [role=tab], input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden])';
  const ctl = [...document.querySelectorAll(sel), ...[...document.querySelectorAll('label')].filter((l) => l.querySelector('input[type=checkbox], input[type=radio], input[type=file]'))].filter(shown);
  const small = ctl.map((e) => { const r = e.getBoundingClientRect(); return [e.tagName + '.' + (e.className || e.id || '') + ':' + (e.textContent || '').trim().slice(0, 16), Math.round(r.width), Math.round(r.height)]; }).filter((x) => x[1] < 43.5 || x[2] < 43.5);
  // text: lowest contrast, and text boxes that overlap
  let worst = { ratio: 99, who: '' };
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const e = n.parentElement;
    if (!e || !shown(e) || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName)) continue;
    if (e.closest('.sr-only, [hidden]')) continue;
    if (e.closest('button:disabled, input:disabled, select:disabled')) continue;
    const r = ratio(parse(getComputedStyle(e).color), bg(e));
    if (r < worst.ratio) worst = { ratio: r, who: e.tagName + '.' + e.className + ':' + n.textContent.trim().slice(0, 20) };
    let fixed = false;
    for (let a = e; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === 'fixed' || p === 'sticky') { fixed = true; break; } }
    if (fixed) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const q of range.getClientRects()) if (q.width > 1 && q.height > 1) texts.push({ e, x0: q.left, x1: q.right, y0: q.top, y1: q.bottom, s: n.textContent.trim().slice(0, 18) });
  }
  for (const i of document.querySelectorAll('input[placeholder]')) { if (!shown(i)) continue; const r = ratio(parse(getComputedStyle(i, '::placeholder').color), bg(i)); if (r < worst.ratio) worst = { ratio: r, who: 'placeholder:' + i.placeholder }; }
  let overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), hh = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w > 2 && hh > 2) overlaps.push([a.s, b.s, Math.round(w), Math.round(hh)]);
  }
  const more = [...document.querySelectorAll('.more-links a, nav a[href="#/more"]')].filter(shown).map((a) => { const r = a.getBoundingClientRect(); return [a.textContent.trim(), Math.round(r.width), Math.round(r.height)]; });
  return { W, sw: document.documentElement.scrollWidth, small, worst, overlaps: overlaps.slice(0, 5), nOverlap: overlaps.length, more, nctl: ctl.length, dir: getComputedStyle(document.documentElement).direction };
})()"""

ROWS = """(() => [...document.querySelectorAll('.set-li')].filter((l) => !l.hidden && l.getClientRects().length).map((l) => [l.querySelector('.set-label').textContent, l.querySelector('.set-value').textContent]))()"""
CARDS = """(() => [...document.querySelectorAll('[data-find]')].filter((c) => !c.hidden && c.getClientRects().length).map((c) => c.id))()"""


def type_in(cdp, sel, text):
    cdp.value("""(() => { const i = document.querySelector(%r); i.focus(); i.value = %r; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()""" % (sel, text))


def key(cdp, name, code=None, vk=0):
    ev = {"key": name, "code": code or name, "windowsVirtualKeyCode": vk}
    cdp.call("Input.dispatchKeyEvent", type="keyDown", **ev)
    cdp.call("Input.dispatchKeyEvent", type="keyUp", **ev)


def run(width, dark, he, full):
    tag = f"{width}{'-dark' if dark else ''}{'-he' if he else ''}"
    insets = width < 1024
    listing = bool(os.environ.get("LIST"))
    shots = os.environ.get("SHOTS")
    tmp = tempfile.mkdtemp(prefix="zp-settings-")
    c = h.Checks("settings-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)

    def shoot(name):
        if shots:
            Path(shots, f"settings-{tag}-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=False)["data"]))

    def rtl():
        if he:
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")

    def measure(what):
        if he:   # the app sets lang and dir again when its words finish loading; on a slow machine that is after rtl() ran
            rtl()
            h.settle(cdp, 200, 8000)
        m = cdp.value(MEASURE)
        if listing:
            print(f"  {tag} {what}: scroll {m['sw']}/{m['W']}, controls {m['nctl']}, lowest text {round(m['worst']['ratio'], 2)} ({m['worst']['who']}), small {m['small']}, overlaps {m['nOverlap']} {m['overlaps']}, more {m['more']}")
        c.ok(m["sw"] <= m["W"], f"{what}: no sideways scroll", f"{m['sw']} of {m['W']}")
        c.ok(m["nOverlap"] == 0, f"{what}: no overlapping text", str(m["overlaps"]))
        c.ok(not m["small"], f"{what}: every control is at least 44 x 44", str(m["small"]))
        c.ok(m["worst"]["ratio"] >= 4.5, f"{what}: the lowest text is at least 4.5:1", f"{round(m['worst']['ratio'], 2)} {m['worst']['who']}")
        c.ok(m["dir"] == ("rtl" if he else "ltr"), f"{what}: the page direction is {'rtl' if he else 'ltr'}", m["dir"])
        return m

    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Runtime.enable")
        if insets:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cal_id = cdp.value(SETUP, wait=True)
        c.ok(isinstance(cal_id, str) and cal_id.startswith("c-"), "fixture set (a place, a calendar with a link, an app key)")

        # ---- Settings
        cdp.call("Page.navigate", url=srv.url + "?s=1#/settings")
        h.wait_for(cdp, "document.getElementById('version').textContent.includes('Version ') && document.querySelector('.set-row')")
        cdp.value(HOOK)
        rtl()
        ok_rows = h.wait_for(cdp, "(() => { const v = Object.fromEntries([...document.querySelectorAll('.set-li')].map((l) => [l.querySelector('.set-label').textContent, l.querySelector('.set-value').textContent])); return v['App key'] === 'Set' && v['Calendar links'] === 'Set' && v['Weather places'] === '1 place' && v['Saved stories storage'] !== 'Checking'; })()", timeout=30)
        c.ok(bool(ok_rows), "the rows are filled in (secrets and storage answered, waited up to 30 s)")
        rows = cdp.value(ROWS)
        c.ok(len(rows) == 8, "Settings lists eight rows in four groups", str(rows))
        values = dict(rows)
        c.ok(values.get("Weather places") == "1 place", "the places row shows its value", str(values))
        c.ok(values.get("App key") == "Set" and values.get("Calendar links") == "Set", "the secret rows show only Set", str(values))
        c.ok(all(KEY not in v and LINK_SECRET not in v and "example.com" not in v for _, v in rows), "no row shows a key, a link or a host")
        c.ok(all(v for _, v in rows), "every row shows a value", str(rows))
        measure("settings")
        shoot("settings")
        # the whole page, scrolled: the sections under the rows
        cdp.value("window.scrollTo(0, document.documentElement.scrollHeight); true")
        h.settle(cdp, 200, 8000)
        shoot("settings-end")
        cdp.value("window.scrollTo(0, 0); true")

        if full:
            # ---- secrets show Not set when there is none
            cdp.value("document.querySelector('#appkey [data-remove]').click(); true")
            h.wait_for(cdp, "[...document.querySelectorAll('.set-li')].some((l) => l.querySelector('.set-label').textContent === 'App key' && l.querySelector('.set-value').textContent === 'Not set')", timeout=15)
            v2 = dict(cdp.value(ROWS))
            c.ok(v2.get("App key") == "Not set", "after Remove on the App key section the row reads Not set", str(v2))
            cdp.value("""(async () => { const sc = await import('/js/lib/secrets.js'); await sc.setAppKey(%r); return true; })()""" % KEY, wait=True)
            # ---- search
            r0 = len(cdp.value(ROWS))
            type_in(cdp, "#set-q", "back")
            h.settle(cdp, 150, 8000)
            f1 = cdp.value(ROWS)
            c.ok([x[0] for x in f1] == ["Back up everything"], "searching 'back' leaves only the Back up row", str(f1))
            cards = cdp.value(CARDS)
            c.ok(cards == ["backup"], "and only its section", str(cards))
            c.ok(cdp.value("!!document.querySelector('.set-find[data-dirty=\"1\"]')"), "typed search text marks the page as unsaved input")
            c.ok(cdp.value("document.querySelector('.set-clear').hidden") is False, "the Clear button shows while text is typed")
            m = cdp.value(MEASURE)
            c.ok(not m["small"] and m["sw"] <= m["W"], "a filtered page keeps 44 px controls and no sideways scroll", str(m["small"]))
            type_in(cdp, "#set-q", "ZZZ")
            h.settle(cdp, 150, 8000)
            c.ok(cdp.value(ROWS) == [] and cdp.value("!document.querySelector('.set-none').hidden"), "no match: no rows and a plain message")
            c.ok(cdp.value(CARDS) == [], "no match: the sections are hidden too")
            cdp.value("document.querySelector('.set-clear').click(); true")
            h.settle(cdp, 150, 8000)
            c.ok(len(cdp.value(ROWS)) == r0 and cdp.value("document.querySelector('#set-q').value") == "", "Clear brings every row back and empties the box")
            c.ok(not cdp.value("!!document.querySelector('.set-find[data-dirty]')"), "an empty box no longer holds back an update")
            type_in(cdp, "#set-q", "calend")
            h.settle(cdp, 150, 8000)
            c.ok(len(cdp.value(ROWS)) == 2, "'calend' finds the two calendar rows", str(cdp.value(ROWS)))
            cdp.value("document.querySelector('#set-q').focus(); true")
            key(cdp, "Escape", "Escape", 27)
            h.settle(cdp, 150, 8000)
            c.ok(len(cdp.value(ROWS)) == r0, "Escape in the box clears it")
            # label text only: values never match
            for probe, what in (("sampleville", "a stored place name"), ("example.com", "a calendar host"), (KEY.lower(), "the stored app key"), (LINK_SECRET.lower(), "the calendar link token"), ("testland", "a stored region")):
                type_in(cdp, "#set-q", probe)
                h.settle(cdp, 120, 8000)
                c.ok(cdp.value(ROWS) == [], f"the search does not match {what}", str(cdp.value(ROWS)))
            type_in(cdp, "#set-q", "")
            # a row opens its section and moves the focus there
            cdp.value("document.querySelector('.set-row[data-go=appkey]').click(); true")
            h.settle(cdp, 500, 8000)
            c.ok(cdp.value("document.activeElement && document.activeElement.closest('#appkey') !== null"), "a row takes the focus to its section")
            # keyboard: a row is a button reached by Tab
            cdp.value("window.scrollTo(0, 0); document.querySelector('#set-q').focus(); true")
            key(cdp, "Tab", "Tab", 9)
            key(cdp, "Tab", "Tab", 9)
            c.ok(cdp.value("document.activeElement.classList.contains('set-row')"), "Tab goes from the search box to the first row")
            # ---- privacy: the typed text goes nowhere
            type_in(cdp, "#set-q", TYPED)
            h.settle(cdp, 300, 8000)
            logs = cdp.value("window.__logs")
            events = json.dumps(cdp.events)
            c.ok(not any(TYPED in l for l in logs) and TYPED not in events, "no console line and no page error holds the typed text", str(logs)[:200])
            c.ok(TYPED not in cdp.value("location.href") and TYPED not in cdp.value("history.state ? JSON.stringify(history.state) : ''"), "the address and history do not hold it")
            c.ok(not cdp.value("""(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((localStorage.getItem(k) || '').includes(%r) || k.includes(%r)) return true; } for (let i = 0; i < sessionStorage.length; i++) { if ((sessionStorage.getItem(sessionStorage.key(i)) || '').includes(%r)) return true; } return false; })()""" % (TYPED, TYPED, TYPED)), "no stored value holds it")
            c.ok(not any(TYPED in " ".join(r) for r in cdp.value("window.__reqs")), "no request holds it")
            c.ok(KEY not in json.dumps(cdp.value("window.__logs")) and LINK_SECRET not in json.dumps(cdp.value("window.__logs")), "no console line holds the key or the link")
            type_in(cdp, "#set-q", "")

        # ---- Tools (the card on More)
        cdp.call("Page.navigate", url=srv.url + "?s=2#/more")
        h.wait_for(cdp, "document.getElementById('version').textContent.includes('Version ') && document.querySelector('.tl-tab')")
        rtl()
        h.settle(cdp, 500, 8000)
        c.ok(cdp.value("document.querySelectorAll('.tl-tab .tl-chip').length") == 5, "Tools shows five tabs, each with an icon chip")
        c.ok(cdp.value("document.querySelectorAll('.tl-tab .tl-chip svg').length") == 5, "each chip holds an icon")
        m = measure("more and tools")
        c.ok(len(m["more"]) >= 3, "the More tab and both More links are measured", str(m["more"]))
        c.ok(all(w >= 44 and hh >= 44 for _, w, hh in m["more"]), "every More link is at least 44 px wide and tall", str(m["more"]))
        shoot("tools")
        for tab in ("units", "timer", "dice", "pick"):
            cdp.value("document.querySelector('.tl-tab[data-tab=%s]').click(); true" % tab)
            h.settle(cdp, 150, 8000)
            mm = cdp.value(MEASURE)
            c.ok(mm["sw"] <= mm["W"] and not mm["small"] and mm["worst"]["ratio"] >= 4.5 and mm["nOverlap"] == 0, f"Tools {tab}: no sideways scroll, 44 px controls, 4.5:1, no overlap", f"{mm['sw']}/{mm['W']} {mm['small']} {round(mm['worst']['ratio'], 2)} {mm['overlaps']}")
            if listing:
                print(f"  {tag} tools {tab}: lowest text {round(mm['worst']['ratio'], 2)} ({mm['worst']['who']})")
        shoot("tools-pick")

        # ---- Phone Checkup
        cdp.call("Page.navigate", url=srv.url + "checkup/")
        h.wait_for(cdp, "!!document.querySelector('#ck-phone')")
        rtl()
        h.settle(cdp, 400, 8000)
        type_in(cdp, "#ck-total", "128")
        type_in(cdp, "#ck-used", "121")
        h.settle(cdp, 300, 8000)
        c.ok(cdp.value("document.querySelectorAll('.ck-item').length") >= 1, "the Checkup shows a plan for the typed numbers")
        mc = measure("checkup")
        csp = cdp.value("document.querySelector('meta[http-equiv=Content-Security-Policy]').content")
        c.ok(csp == "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'", "the Checkup policy line is unchanged (connect-src 'self')", csp)
        shoot("checkup")
        cdp.value("window.scrollTo(0, document.documentElement.scrollHeight); true")
        h.settle(cdp, 200, 8000)
        shoot("checkup-end")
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
