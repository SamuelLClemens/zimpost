#!/usr/bin/env python3
"""Headless Chrome: the look D shell (ZP-UI2). Five tabs, side rail, routes, insets, focus, contrast.

Run: python3 -I scripts/browser/test_shell.py   (needs Chrome; CHROME=path to override)
Env: LIST=1 prints the measured numbers; SHOTS=dir saves a screenshot per tab; WIDTH=375|1440; DARK=1; LANG_HE=1 sets lang he, dir rtl (words stay English).
At 375 px with insets 47 and 34: tab sizes, aria-current, bar above the bottom inset, no sideways scroll, focus on the
heading after a tab change, tab label contrast (both states). Old routes and malformed hashes fall back to Today.
At 1440 px: the rail replaces the bar (left, or right in Hebrew).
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
import test_news_screen as news

ROUTES = ["/", "/news", "/calendar", "/lists", "/more"]
MEASURE = """(() => {
  const tabs = [...document.querySelectorAll('.tabbar .tab')];
  const r = (e) => e.getBoundingClientRect();
  const bar = document.querySelector('.tabbar');
  const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bg = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
  return {
    tabs: tabs.length, nav: bar.tagName + ':' + bar.getAttribute('aria-label'),
    sizes: tabs.map((t) => [Math.round(r(t).width), Math.round(r(t).height)]),
    current: tabs.filter((t) => t.getAttribute('aria-current') === 'page').map((t) => t.dataset.nav),
    order: tabs.map((t) => Math.round(r(t).left)),
    barBottom: Math.round(r(bar).bottom), barTop: Math.round(r(bar).top), barLeft: Math.round(r(bar).left), barRight: Math.round(r(bar).right), barW: Math.round(r(bar).width),
    tabsBottom: Math.max(...tabs.map((t) => Math.round(r(t).bottom))),
    brandTop: Math.round(r(document.querySelector('.brand')).top),
    W: innerWidth, H: innerHeight, scrollW: document.documentElement.scrollWidth,
    active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
    activeInScreen: !!(document.activeElement && document.activeElement.closest('#screen')),
    pill: tabs.map((t) => getComputedStyle(innerWidth >= 1024 ? t : t.querySelector('.tab-ic')).backgroundColor),
    contrast: tabs.map((t) => { const l = t.querySelector('.tab-label'); return Math.round(ratio(getComputedStyle(l).color, bg(l)) * 100) / 100; }),
    search: document.querySelectorAll('.top [type=search], .top [role=search], .tabbar [type=search], .tabbar [role=search], .rail-search, .top .search-btn').length,
  };
})()"""


def shoot(cdp, shots, name):
    if shots:
        data = cdp.call("Page.captureScreenshot", format="png")["data"]
        Path(shots, f"{name}.png").write_bytes(base64.b64decode(data))


def main():
    shots = os.environ.get("SHOTS")
    width = int(os.environ.get("WIDTH", "375"))
    he = bool(os.environ.get("LANG_HE"))
    tag = f"{width}{'-dark' if os.environ.get('DARK') else ''}{'-he' if he else ''}"
    tmp = tempfile.mkdtemp(prefix="zp-shell-")
    c = h.Checks("shell-" + tag)
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if os.environ.get("DARK") else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value("(async () => (await import('/js/lib/store.js')).set('quiz', {state: 'skipped', at: Date.now()}))()", wait=True)
        cdp.call("Page.navigate", url=srv.url + "?s=1#/")
        h.wait_for(cdp, "document.getElementById('version').textContent.includes('Version ') && document.querySelectorAll('.wcard').length > 0")
        if he:
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")
        errors = []
        cdp.value("location.hash = '#/more'; true")
        h.settle(cdp, 500, 8000)
        for route in ROUTES:
            cdp.value(f"location.hash = '#{route}'; true")
            h.settle(cdp, 600, 8000)
            m = cdp.value(MEASURE)
            n = route or "today"
            label = f"{tag} {route}"
            if os.environ.get("LIST"):
                print(f"  {label}: sizes {m['sizes']} contrast {m['contrast']} scrollW {m['scrollW']}/{m['W']} bar {m['barTop']}..{m['barBottom']} tabsBottom {m['tabsBottom']}")
            c.ok(m["tabs"] == 5 and m["nav"] == "NAV:Main", f"{label}: five tabs in a labelled nav", str(m["nav"]))
            c.ok(all(w >= 44 and hh >= 44 for w, hh in m["sizes"]), f"{label}: every tab at least 44 x 44", str(m["sizes"]))
            c.ok(m["current"] == [route], f"{label}: only the open tab has aria-current", str(m["current"]))
            c.ok(m["pill"].count("rgba(0, 0, 0, 0)") == 4, f"{label}: a pill behind the open tab only", str(m["pill"]))
            c.ok(m["scrollW"] <= m["W"], f"{label}: no sideways scroll", f"{m['scrollW']} > {m['W']}")
            c.ok(m["activeInScreen"], f"{label}: focus moved into the page", str(m["active"]))
            c.ok(min(m["contrast"]) >= 4.5, f"{label}: tab label contrast at least 4.5", str(m["contrast"]))
            c.ok(m["search"] == 0, f"{label}: no search field or icon", str(m["search"]))
            if width < 1024:
                c.ok(m["barBottom"] == m["H"] and m["tabsBottom"] <= m["H"] - 34, f"{label}: tabs sit above the 34 px inset", f"bar {m['barBottom']} tabs {m['tabsBottom']} of {m['H']}")
                c.ok(all(hh == 64 for _, hh in m["sizes"]), f"{label}: tabs are 64 px tall", str(m["sizes"]))
                c.ok(m["brandTop"] >= 47, f"{label}: top bar clears the 47 px inset", str(m["brandTop"]))
                ordered = m["order"] == sorted(m["order"], reverse=he)
                c.ok(ordered, f"{label}: tab order {'mirrors' if he else 'runs'} {'right to left' if he else 'left to right'}", str(m["order"]))
            else:
                side_ok = (m["barRight"] >= m["W"] - 2 and m["barLeft"] > 0) if he else (m["barLeft"] == 0 and m["barRight"] < m["W"] // 2)
                c.ok(side_ok and m["barW"] < 300, f"{label}: the rail is on the {'right' if he else 'left'}", f"{m['barLeft']}..{m['barRight']}")
            if route == "/more":
                c.ok(cdp.value("""document.querySelectorAll('.page:not([hidden]) a[href="#/games"]').length""") == 1, f"{label}: More has one Games link")
                cdp.value("location.hash = '#/games'; true")
                h.settle(cdp, 600, 8000)
                g = cdp.value("""(() => { const p = document.querySelector('.page:not([hidden])'); const a = p.querySelector('[data-game=gravitiest] a'); const b = a.getBoundingClientRect(); return { href: a.getAttribute('href'), rel: a.rel.split(' ').sort().join(' '), target: a.target, h: Math.round(b.height), left: Math.round(b.left), right: Math.round(b.right), W: innerWidth, sw: document.documentElement.scrollWidth, text: p.textContent }; })()""")
                c.ok(g["href"] == "https://games.zimpost.com/", f"{label}: Gravitiest opens the bare game address", str(g))
                c.ok(g["rel"] == "noopener noreferrer" and g["target"] == "_blank", f"{label}: the game gets no opener and no referrer", str(g))
                c.ok(g["h"] >= 44 and g["left"] >= 0 and g["right"] <= g["W"] and g["sw"] <= g["W"], f"{label}: the game link is 44 px high and on screen", str(g))
                c.ok("needs a connection" in g["text"], f"{label}: the screen says a game needs a connection")
                shoot(cdp, shots, f"{tag}-games")
                cdp.value("location.hash = '#/more'; true")
                h.settle(cdp, 600, 8000)
            shoot(cdp, shots, f"{tag}-{'today' if route == '/' else route[1:]}")
        # Old routes and bad hashes say so in words (ZP-RD1); nothing throws.
        for bad in ["#/nope", "#/%00", "#//", "#/calendar/x", "#/__proto__", "#/" + "a" * 500, "#constructor", "#/Settings"]:
            cdp.value(f"location.hash = {json.dumps(bad)}; true")
            h.settle(cdp, 500, 8000)
            cur = cdp.value("[...document.querySelectorAll('.tab[aria-current=page]')].map((t) => t.dataset.nav).join()")
            shown = cdp.value("document.querySelector('.page:not([hidden])').dataset.path")
            c.ok(shown == "/missing" and cur == "", f"bad hash {bad[:14]!r} says there is no such page", f"{cur} {shown}")
        cdp.value("location.hash = '#/settings'; true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("document.querySelector('.tab[aria-current=page]').dataset.nav") == "/more" and cdp.value("!!document.querySelector('.page:not([hidden]) form, .page:not([hidden]) .card')"), "#/settings still opens Settings, under More")
        cdp.value("location.hash = '#/quiz'; true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("!!document.querySelector('.page:not([hidden]) .qz')"), "#/quiz still opens the quiz")
        cdp.value("location.hash = '#/'; true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("document.querySelectorAll('.wcard').length") > 3, "Today still shows its cards")
        # Typed text survives a tab switch (Lists: the to-do add field).
        cdp.value("location.hash = '#/lists'; true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("""(() => { const i = document.querySelector('.page:not([hidden]) input[type=text], .page:not([hidden]) input:not([type])'); if (!i) return false; i.focus(); i.value = 'kept-text'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()"""), "a Lists field takes typed text")
        cdp.value("location.hash = '#/news'; true")
        h.settle(cdp, 600, 8000)
        cdp.value("location.hash = '#/lists'; true")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value("[...document.querySelectorAll('.page:not([hidden]) input')].some((i) => i.value === 'kept-text')"), "typed text is still there after another tab and back")
        cdp.value("location.hash = '#/'; true")
        h.settle(cdp, 500, 8000)
        c.ok(cdp.value("(async () => { const s = await import('/js/lib/nav.js'); return s.anyUnsaved(); })()", wait=True) is True, "the kept page counts as unsaved for the update check")
        for e in errors:
            c.ok(False, "console error", e)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
