#!/usr/bin/env python3
"""Headless Chrome: the Sky line on Today (ZP-SKYLINE) at 375 x 812 (WIDTH=1440 for wide), with a fixed clock.

Run: python3 -I scripts/browser/test_skyline.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The page clock is fixed by the ?at= address part (the test patches Date before the page starts); the saved place and its
weather zone are made-up test values on a local page. Checks: noon in Geneva shows the day band with sunrise, sunset and
"Now 12:00", the ring about halfway, one text alternative (role img); the ring moves right when the clock moves and the
app comes back to the front; evening and 00:30 show the night band with a moon in the ring and "Moon:" in the words;
polar night (Tromso, December) and polar day (June) say so; a place in another zone (Sydney, UTC+11) shows its own time;
no saved place draws nothing and takes no room; the band's box has the same height in every state; words fit without
overlap; contrast of words 4.5:1 and ring 3:1 in light and dark; nothing animates under reduced motion; no sideways scroll;
leaving Today leaves no band, timer or listener behind.
The sky header (ZP-RD2-1): the photo behind the weekday is the day, sunset, night or sunrise one for the same clock and
place; white words keep 4.5:1 on the brightest pixel behind them (measured on a screenshot with the words hidden);
with no saved place the phone's clock picks day or night; a photo that cannot load leaves dark ink and white words.
"""
import base64
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import pixels
import test_news_screen as news
import today_data as data
import today_fixture as fx

# Fix the clock from ?at=ISO before any page script runs; window.__skyShift(ms) moves it on.
CLOCK = """(() => { const q = new URLSearchParams(location.search); const at = q.get('at'); if (!at) return; const D = Date; let delta = D.parse(at) - D.now();
  class F extends D { constructor(...a) { if (a.length === 0) super(D.now() + delta); else super(...a); } static now() { return D.now() + delta; } }
  window.Date = F; window.__skyShift = (ms) => { delta += ms; }; })()"""
# The weather stub answers with the device zone; the test sets the place's zone with ?off=seconds.
ZONE = """(() => { const real = window.fetch; const off = new URLSearchParams(location.search).get('off'); if (off === null) return;
  window.fetch = async (url, init) => { const r = await real(url, init); if (!String(url).startsWith('/api/weather')) return r; const j = await r.clone().json(); if (j && j.daily) j.utc_offset_seconds = Number(off); return new Response(JSON.stringify(j), { status: 200 }); }; })()"""
PLACE = """(async (lat, lon) => { const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-sky-' + Math.round(lat), name: 'Test place', lat, lon}]); st.set('fmt', {clock: '24', date: 'dm', units: 'metric'});
  const l = st.get('layout'); l.cards = l.cards.filter((c) => c.type !== 'weather'); l.cards.splice(1, 0, {cid: 'c-wx-' + Math.round(lat), pieceId: null, type: 'weather', collapsed: false, size: 'compact', span: 1, config: {placeId: 'pl-sky-' + Math.round(lat)}});
  st.set('layout', l); return true; })"""
NOPLACE = """(async () => { const st = await import('/js/lib/store.js'); st.set('places', []); st.remove('place'); const l = st.get('layout'); l.cards = l.cards.filter((c) => c.type !== 'weather'); st.set('layout', l); return true; })()"""
BAND = """(() => { const s = document.querySelector('.sky'); if (!s) return null; const r = s.getBoundingClientRect(); const tr = s.querySelector('.sky-track').getBoundingClientRect(); const n = s.querySelector('.sky-now').getBoundingClientRect();
  const w = ['.sky-l', '.sky-c', '.sky-r'].map((q) => s.querySelector(q)); const txt = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }; const box = w.map(txt);
  const over = (a, b) => a.width > 0 && b.width > 0 && a.right > b.left + 0.5 && a.left < b.right - 0.5;
  return {kind: s.dataset.kind, hidden: s.hidden, role: s.getAttribute('role'), aria: s.getAttribute('aria-label') || '', h: Math.round(r.height * 10) / 10, w: Math.round(r.width),
    l: w[0].textContent, c: w[1].textContent, r: w[2].textContent, at: (n.left + n.width / 2 - tr.left) / tr.width, moon: !!s.querySelector('.sky-now svg.li-moon'),
    fit: w.every((e) => { const a = txt(e), b = e.getBoundingClientRect(); return a.width === 0 || (a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.bottom - a.top < 24); }), overlap: over(box[0], box[1]) || over(box[1], box[2]) || over(box[0], box[2]), inline: s.querySelectorAll('[style]').length,
    sw: document.documentElement.scrollWidth, W: innerWidth, widths: w.map((e) => [e.scrollWidth, e.clientWidth]), ringW: Math.round(n.width)}; })()"""
CONTRAST = """(() => { const s = document.querySelector('.sky'); const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, g) => { const x = lum(a), y = lum(g); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const bg = getComputedStyle(document.body).backgroundColor; const ring = getComputedStyle(s.querySelector('.sky-now'));
  return {words: Math.min(ratio(getComputedStyle(s.querySelector('.sky-l')).color, bg), ratio(getComputedStyle(s.querySelector('.sky-c')).color, bg)), ring: ratio(ring.borderTopColor, bg), line: ratio(getComputedStyle(s.querySelector('.sky-fill')).backgroundColor, bg)}; })()"""

GVA = (46.2, 6.14)
TRO = (69.65, 18.96)
SYD = (-33.87, 151.21)


# The sky header: which photo, whether it arrived, the colour of the words, and the box behind the words.
HEAD = """(() => { const e = document.querySelector('.skyhead'); if (!e) return null; const i = e.querySelector('.skyhead-pic img[data-on]'); const w = e.querySelector('.today-when'); const r = w.getBoundingClientRect(); const cs = getComputedStyle(w);
  const d = e.querySelector('.today-date'); const hr = e.getBoundingClientRect();
  return {state: e.dataset.skystate, src: i ? i.getAttribute('src') : '', loaded: !!i && i.complete && i.naturalWidth > 0, imgs: e.querySelectorAll('.skyhead-pic img').length, ink: getComputedStyle(e).backgroundColor,
    date: getComputedStyle(d).color, kick: getComputedStyle(e.querySelector('.today-kick')).color, oneLine: d.scrollWidth <= d.clientWidth + 1, inside: hr.left >= 0 && hr.right <= document.documentElement.clientWidth + 0.5,
    sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, hour: new Date().getHours(),
    box: [r.left + parseFloat(cs.paddingLeft), r.top + scrollY + parseFloat(cs.paddingTop), r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)]}; })()"""
HIDE = """(() => { for (const e of document.querySelectorAll('.skyhead .today-kick, .skyhead .today-date')) e.style.setProperty('color', 'transparent', 'important'); return true; })()"""
SHOWN = """(() => { for (const e of document.querySelectorAll('.skyhead .today-kick, .skyhead .today-date')) e.style.removeProperty('color'); return true; })()"""
# ?nopic=1: the sky photos cannot load (the address is changed to a file that does not exist).
NOPIC = """(() => { if (!new URLSearchParams(location.search).get('nopic')) return; const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { get() { return d.get.call(this); }, set(v) { d.set.call(this, /img\\/sky\\//.test(String(v)) ? '/img/sky/none.jpg' : v); } }); })()"""
WHITE = "rgb(255, 255, 255)"


def head(cdp, c, state, label):
    """The sky header shows `state`, its photo arrived, and white words keep 4.5:1 on the brightest pixel behind them."""
    h.wait_for(cdp, f"(() => {{ const e = document.querySelector('.skyhead'); return !!e && e.dataset.skystate === '{state}' && !!e.querySelector('.skyhead-pic img[data-on]'); }})()", timeout=10)
    cdp.sleep(900)
    v = cdp.value(HEAD)
    c.ok(v["state"] == state and v["loaded"] and v["src"] == f"img/sky/sky-{state}.jpg" and v["imgs"] == 1, f"{label}: the {state} photo is behind the weekday, and only that one", str(v))
    c.ok(v["date"] == WHITE and v["kick"] == WHITE and v["oneLine"] and v["inside"] and v["sw"] <= v["W"], f"{label}: white words, the date on one line, no sideways scroll", str(v))
    cdp.value(HIDE)
    cdp.sleep(150)
    ratio = pixels.ratio_white(pixels.brightest(cdp, v["box"]))
    cdp.value(SHOWN)
    c.ok(ratio >= 4.5, f"{label}: white words keep 4.5:1 on the brightest pixel of the photo behind them", f"{ratio:.2f}")
    return ratio


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"skyline-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-sky-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        for src in (news.STUB, fx.STUB, ZONE, CLOCK, NOPIC):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)

        def show(place, at, off):
            cdp.value(PLACE + f"({place[0]}, {place[1]})", wait=True)
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off={off}&r={abs(hash((place, at, off))) % 99999}#/")
            h.wait_for(cdp, "document.querySelector('.sky') && document.querySelector('.sky').dataset.kind !== 'wait' && !document.querySelector('.sky').hidden", timeout=25)
            h.settle(cdp, 500, 8000)
            return cdp.value(BAND)

        # 1. Day: noon in Geneva (UTC+1).
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "no-preference"}])
        d = show(GVA, "2026-12-17T11:00:00Z", 3600)
        c.ok(d and d["kind"] == "day" and d["role"] == "img", "noon in Geneva: the day band, one image with a text alternative", str(d))
        c.ok(d["l"].startswith("Sunrise 08:") and d["r"].startswith("Sunset 16:") and d["c"] == "Now 12:00", "sunrise and sunset are written, and the time of now", f"{d['l']} | {d['c']} | {d['r']}")
        c.ok(0.40 < d["at"] < 0.60, "the ring sits about halfway along the band", str(d["at"]))
        c.ok("Sunrise 08:" in d["aria"] and "sunset 16:" in d["aria"] and "Now 12:00" in d["aria"] and "percent" in d["aria"], "the one text alternative holds both times, now and the share", d["aria"])
        c.ok(d["sw"] <= d["W"] and d["inline"] == 0 and d["fit"] and not d["overlap"], "no sideways scroll, no inline style, words fit and do not overlap", str(d))
        c.ok(d["h"] >= 56, "the band has its reserved height", str(d["h"]))
        height = d["h"]
        head(cdp, c, "day", "noon, light")
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["ring"] >= 3 and k["line"] >= 3, "light theme contrast: words 4.5:1, ring and line 3:1", str(k))
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"skyline-day-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark"}])
        h.settle(cdp, 300, 4000)
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["ring"] >= 3 and k["line"] >= 3, "dark theme contrast: words 4.5:1, ring and line 3:1", str(k))
        head(cdp, c, "day", "noon, dark")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"skyline-day-dark-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])

        # 2. Now moves: three hours on, the app comes back to the front.
        cdp.value("window.__skyShift(3 * 3600 * 1000); document.dispatchEvent(new Event('visibilitychange')); true")
        h.wait_for(cdp, "document.querySelector('.sky-c').textContent === 'Now 15:00'", timeout=8)
        m = cdp.value(BAND)
        c.ok(m["c"] == "Now 15:00" and m["at"] > d["at"] + 0.2, "three hours later the time and the ring have moved right", f"{m['c']} {d['at']} -> {m['at']}")
        # Past sunset the same open page turns to night by itself.
        cdp.value("window.__skyShift(2 * 3600 * 1000); document.dispatchEvent(new Event('visibilitychange')); true")
        h.wait_for(cdp, "document.querySelector('.sky').dataset.kind === 'night'", timeout=8)
        m = cdp.value(BAND)
        c.ok(m["kind"] == "night" and m["moon"] and m["h"] == height, "past sunset the open page turns to the night band with a moon, same height", str(m))
        head(cdp, c, "sunset", "ten minutes past sunset, the page left open")

        # 2b. Still under reduced motion: nothing transitions or animates.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        still = cdp.value("""(() => [...document.querySelectorAll('.sky, .sky *')].every((e) => { const s = getComputedStyle(e); return (s.animationName === 'none' || s.animationDuration === '0s') && (s.transitionDuration === '0s' || s.transitionProperty === 'none'); }))()""")
        c.ok(still is True, "reduced motion: nothing in the band animates or transitions")

        # 3. Night: evening, then half past midnight, in Geneva.
        n1 = show(GVA, "2026-12-17T19:00:00Z", 3600)
        c.ok(n1["kind"] == "night" and n1["moon"] and n1["l"].startswith("Sunset 16:") and n1["r"].startswith("Sunrise 08:") and "Moon: " in n1["aria"], "20:00: the night band, sunset left, sunrise right, a moon in the ring, the phase in words", f"{n1['l']} {n1['r']} {n1['aria']}")
        c.ok(n1["h"] == height and n1["fit"] and not n1["overlap"], "the night band has the same height and its words fit", str(n1["h"]))
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["ring"] >= 3, "night contrast holds", str(k))
        head(cdp, c, "night", "20:00")
        if os.environ.get("SHOTS"):
            Path(os.environ["SHOTS"], f"skyline-night-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
        n2 = show(GVA, "2026-12-17T23:30:00Z", 3600)
        c.ok(n2["kind"] == "night" and n2["at"] > n1["at"] and n2["l"] == n1["l"] and n2["r"] == n1["r"], "00:30 is the same night, further along, with the same two times (the change over midnight)", f"{n1['at']} -> {n2['at']} {n2['l']} {n2['r']}")

        show(GVA, "2026-12-17T07:30:00Z", 3600)
        head(cdp, c, "sunrise", "08:30, just after sunrise")

        # 4. Another zone: Sydney is UTC+11; the phone is elsewhere. 01:00 UTC is noon there.
        s = show(SYD, "2026-12-17T01:00:00Z", 39600)
        c.ok(s["kind"] == "day" and s["c"] == "Now 12:00" and s["l"].startswith("Sunrise 05:") and s["r"].startswith("Sunset 20:"), "the place's own zone is used: Now 12:00 in Sydney, sunrise 05:xx, sunset 20:xx", f"{s['l']} | {s['c']} | {s['r']}")

        # 5. Polar night and polar day.
        p1 = show(TRO, "2026-12-17T11:00:00Z", 3600)
        c.ok(p1["kind"] == "polar-night" and p1["l"].startswith("Polar night") and p1["moon"] and "does not rise" in p1["aria"] and p1["h"] == height, "Tromso in December: polar night, in words, a moon, same height", str(p1["aria"]))
        head(cdp, c, "night", "polar night")
        p2 = show(TRO, "2026-06-21T10:00:00Z", 7200)
        c.ok(p2["kind"] == "polar-day" and p2["l"].startswith("Polar day") and "does not set" in p2["aria"] and p2["h"] == height and not p2["moon"], "Tromso in June: polar day, in words, same height", str(p2["aria"]))

        head(cdp, c, "day", "polar day")

        # 6. Leaving Today leaves nothing behind.
        cdp.call("Page.navigate", url=srv.url + "?at=2026-12-17T11:00:00Z&off=3600&r=leave#/")
        h.wait_for(cdp, "document.querySelector('.sky') && document.querySelector('.sky').dataset.kind === 'night' || document.querySelector('.sky') && document.querySelector('.sky').dataset.kind === 'polar-night'", timeout=25)
        cdp.value("location.hash = '#/calendar'; true")
        h.wait_for(cdp, "document.querySelector('.sky') === null", timeout=10)
        cdp.value("document.dispatchEvent(new Event('visibilitychange')); true")
        left = cdp.value("""(async () => { const s = await import('/js/lib/skyline.js'); return s.active(); })()""", wait=True)
        c.ok(left == 0, "after leaving Today and one return to the app no band, timer or listener is left", str(left))

        # 7. No saved place: nothing is drawn and no room is taken.
        cdp.value(NOPLACE, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?at=2026-12-17T11:00:00Z&r=none#/")
        h.wait_for(cdp, "document.querySelector('.today-date') && document.querySelector('.today-date').textContent.length > 0", timeout=25)
        h.settle(cdp, 600, 8000)
        z = cdp.value("""(() => { const s = document.querySelector('.sky'); return s ? {hidden: s.hidden, h: s.getBoundingClientRect().height, kids: s.children.length, text: s.textContent} : 'absent'; })()""")
        c.ok(z == "absent" or (z["hidden"] and z["h"] == 0 and z["kids"] == 0), "no saved place: no band, no height, no words", str(z))
        hour = cdp.value("new Date().getHours()")
        head(cdp, c, "day" if 6 <= hour < 18 else "night", f"no saved place, the phone's clock says {hour}")

        # 8. A photo that cannot load: dark ink and white words, nothing broken.
        cdp.call("Page.navigate", url=srv.url + "?at=2026-12-17T11:00:00Z&nopic=1&r=nopic#/")
        h.wait_for(cdp, "document.querySelector('.skyhead') && document.querySelector('.skyhead').dataset.skystate !== 'wait'", timeout=25)
        h.settle(cdp, 600, 8000)
        v = cdp.value(HEAD)
        cdp.value(HIDE)
        cdp.sleep(150)
        ratio = pixels.ratio_white(pixels.brightest(cdp, v["box"]))
        c.ok(v["imgs"] == 0 and v["date"] == WHITE and ratio >= 4.5 and v["sw"] <= v["W"], "the photo cannot load: no broken picture, white words on dark ink", f"{v} {ratio:.2f}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close() if hasattr(srv, "close") else None
    c.finish()


if __name__ == "__main__":
    main()
