#!/usr/bin/env python3
"""Headless Chrome: the day's weather on Today (ZP-MP-1b) at 375 x 812 (WIDTH=1440 too), with a fixed clock and zone.

Run: python3 -I scripts/browser/test_daywx.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
A made-up forecast (cold morning, warm afternoon, rain from 14:00 to 17:00) for a made-up place. Checks: the sentence
and the picture on the real screen say the same; the dot moves a marker through the picture; a tap on the picture and
the arrow keys move the dot; the picture is hidden from a screen reader and the sentence is read; missing values are
said to be unknown; no town, no Weather card, an old reading and offline each say so; contrast in light and dark;
nothing animates; no sideways scroll.
"""
import base64
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_dayline as dl
import test_news_screen as news
import today_data as data
import today_fixture as fx

# The stub's flat forecast, reshaped: ?gaps=1 leaves hours without values, ?wfail=1 lets no new reading in.
SHAPE = """(() => { const real = window.fetch; const q = new URLSearchParams(location.search);
  window.fetch = async (url, init) => { if (!String(url).startsWith('/api/weather')) return real(url, init);
    if (q.get('wfail')) return new Response('{}', { status: 500 });
    const r = await real(url, init); const j = await r.clone().json(); if (!j || !j.hourly) return r;
    const hr = j.hourly; const gaps = q.get('gaps');
    hr.time.forEach((t, i) => { const at = Number(t.slice(11, 13));
      for (const k of Object.keys(hr)) { const v = hr[k]; if (k.startsWith('temperature_2m')) v[i] = gaps && at === 13 ? null : 4 + Math.max(0, 5 - Math.abs(14 - at));
        if (k.startsWith('precipitation') && !k.startsWith('precipitation_probability')) v[i] = gaps && at === 12 ? null : (at >= 15 && at <= 17 ? 1.4 : 0); } });
    return new Response(JSON.stringify(j), { status: 200 }); }; })()"""
WX = """(() => { const s = document.querySelector('.day'); if (!s) return null; const q = (x) => s.querySelector(x); const R = (e) => e.getBoundingClientRect();
  const pic = q('.day-wx-pic'), svg = q('.wx-svg'), say = q('.day-wx-say'), note = q('.day-wx-note');
  const box = pic.hidden ? null : R(pic); const lo = Number(q('.day-range').min);
  const min = (x) => Math.round(lo + parseFloat(x) / 100 * (1435 - lo));
  const bars = svg && !pic.hidden ? [...svg.querySelectorAll('.wx-rain, .wx-snow')].map((e) => [min(e.getAttribute('x')), min(parseFloat(e.getAttribute('x')) + parseFloat(e.getAttribute('width')) + '%')]) : [];
  const texts = svg && !pic.hidden ? [...svg.querySelectorAll('text')] : [];
  const rects = texts.map((e) => R(e));
  const clash = rects.some((a, i) => rects.some((b, k) => k > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
  const outside = box ? rects.some((a) => a.left < R(s).left - 1 || a.right > R(s).right + 1) : false;
  const nav = document.querySelector('nav.tabs, .tabbar, nav'); const barTop = nav ? R(nav).top : innerHeight;
  return {hidden: pic.hidden, say: say.textContent, note: note.hidden ? '' : note.textContent, link: say.querySelector('a') ? say.querySelector('a').getAttribute('href') : '',
    bars, texts: texts.map((e) => e.textContent), clash, outside, h: box ? Math.round(box.height) : 0, svgHidden: svg ? svg.getAttribute('aria-hidden') : '',
    mark: svg && !pic.hidden ? min(q('.wx-mark').getAttribute('x1')) : -1, value: Number(q('.day-range').value), when: q('.day-when').textContent, vtext: q('.day-range').getAttribute('aria-valuetext'),
    box: box ? [box.left, box.top, box.width, box.height] : null, bottom: Math.round(R(say).bottom + scrollY), barTop: Math.round(barTop), blockH: Math.round(R(s).height),
    moving: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.day')).length,
    sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth}; })()"""
CONTRAST = """(() => { const s = document.querySelector('.day'); const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, g) => { const x = lum(a), y = lum(g); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const bg = getComputedStyle(document.body).backgroundColor;
  const night = getComputedStyle(s.querySelector('.wx-night') || document.body).fill;
  const c = (q, p) => { const col = getComputedStyle(s.querySelector(q))[p]; return Math.min(ratio(col, bg), night.startsWith('rgb') ? ratio(col, night) : 99); };
  return {words: Math.min(c('.day-wx-say', 'color'), c('.wx-num', 'fill'), c('.wx-sun', 'fill')), chart: Math.min(c('.wx-temp', 'stroke'), c('.wx-rain', 'fill'))}; })()"""


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"daywx-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-wx-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        for src in (news.STUB, fx.STUB, dl.ZONE, SHAPE, dl.CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(data.SEED, wait=True)
        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])

        def open_at(at, extra=""):
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off=3600{extra}&r={abs(hash((at, extra))) % 99999}#/")
            h.wait_for(cdp, "(() => { const p = document.querySelector('.day-wx-say'); return !!p && p.textContent !== ''; })()", timeout=25)
            h.settle(cdp, 900, 8000)
            return cdp.value(WX)

        def shot(name):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"daywx-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        def scheme(name):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": name}])
            h.settle(cdp, 300, 4000)

        cdp.value(dl.PLACE + f"({dl.GVA[0]}, {dl.GVA[1]})", wait=True)
        d = open_at("2026-12-17T08:30:00Z")
        print("     ", d["say"], "|", d["texts"], "|", d["bars"], f"block {d['blockH']}px, sentence ends at {d['bottom']}, bar at {d['barTop']}")
        c.ok(d["say"].startswith("Between 4°C and 9°C. Rain from 14:00 to 17:00. Sunset 16:"), "the sentence: heat, rain, sunset", d["say"])
        c.ok(d["bars"] and abs(d["bars"][0][0] - 840) <= 1 and abs(d["bars"][-1][1] - 1020) <= 1, "the bars on screen run from 14:00 to 17:00, as said", str(d["bars"]))
        sunset = d["say"].split("Sunset ")[1].rstrip(".")
        c.ok("9°C" in d["texts"] and "4°C" in d["texts"] and f"↓ {sunset}" in d["texts"], "the numbers and the sunset on the picture are the ones in the sentence", str(d["texts"]))
        c.ok(not d["clash"] and not d["outside"] and d["sw"] <= d["W"], "labels do not overlap or stick out; no sideways scroll", str(d))
        c.ok(d["svgHidden"] == "true" and d["moving"] == 0 and abs(d["mark"] - 570) <= 1, "the picture is silent to a screen reader, still, and marked at now", str(d))
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["chart"] >= 3, "light contrast: words 4.5:1, curve and bars 3:1", str(k))
        shot("day")
        scheme("dark")
        k = cdp.value(CONTRAST)
        c.ok(k["words"] >= 4.5 and k["chart"] >= 3, "dark contrast: words 4.5:1, curve and bars 3:1", str(k))
        shot("day-dark")
        scheme("light")

        cdp.value(dl.DRAG + "(900)")
        h.settle(cdp, 300, 4000)
        g = cdp.value(WX)
        c.ok(g["when"] == "At 15:00: 9°C, rain." or g["when"] == "At 15:00: 8°C, rain.", "dragged to 15:00: the weather at that hour is said", g["when"])
        c.ok(abs(g["mark"] - 900) <= 1 and "rain" in g["vtext"], "the marker follows the dot and the slider speaks it", f"{g['mark']} {g['vtext']}")
        cdp.value("document.querySelector('.day-wx-pic').scrollIntoView({block: 'center'}); true")
        b = cdp.value(WX)["box"]
        x, y = b[0] + b[2] * 0.25, b[1] + b[3] / 2
        for kind in ("mousePressed", "mouseReleased"):
            cdp.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)
        h.settle(cdp, 300, 4000)
        g = cdp.value(WX)
        want = 360 + 0.25 * (1435 - 360)
        c.ok(abs(g["value"] - want) <= 8 and abs(g["mark"] - g["value"]) <= 1, "a tap on the picture moves the dot there", f"{g['value']} want {want:.0f}")
        before = g["value"]
        cdp.value("document.querySelector('.day-range').focus(); true")
        for kind in ("keyDown", "keyUp"):
            cdp.call("Input.dispatchKeyEvent", type=kind, key="ArrowRight", code="ArrowRight", windowsVirtualKeyCode=39)
        h.settle(cdp, 300, 4000)
        g = cdp.value(WX)
        c.ok(g["value"] == before + 5 and abs(g["mark"] - g["value"]) <= 1 and "°C" in g["vtext"], "an arrow key moves the dot, the marker and the spoken words", f"{before} {g['value']} {g['vtext']}")
        cdp.value("document.querySelector('.day-back').click(); scrollTo(0, 0); true")

        # Night, after sunset and after the rain.
        d = open_at("2026-12-17T19:30:00Z")
        c.ok("No rain for the rest of today." in d["say"] and "The sun set at 16:" in d["say"], "in the evening it speaks from now on", d["say"])
        shot("night")
        scheme("dark")
        shot("night-dark")
        scheme("light")

        # Old reading, then offline.
        d = open_at("2026-12-17T22:00:00Z", "&wfail=1")
        c.ok(d["note"].startswith("Weather read ") and d["note"].endswith(" ago."), "an old reading says its age", d["note"] or d["say"])
        shot("old")
        cdp.call("Network.enable")
        cdp.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        h.wait_for(cdp, "document.querySelector('.day-wx-note').textContent.startsWith('Offline.')", timeout=10)
        d = cdp.value(WX)
        c.ok(d["note"].startswith("Offline. Weather read ") and not d["hidden"], "offline says so and keeps the last picture", d["note"])
        shot("offline")
        cdp.call("Network.emulateNetworkConditions", offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)

        # Missing hours.
        d = open_at("2026-12-18T08:30:00Z", "&gaps=1")
        c.ok("Some temperatures are unknown." in d["say"] and "Rain is unknown for some hours." in d["say"] and "0°C" not in d["say"], "missing values are called unknown", d["say"])
        shot("gaps")

        # No Weather card, then no town.
        cdp.value("(async () => { const st = await import('/js/lib/store.js'); const l = st.get('layout'); l.cards = l.cards.filter((c) => c.type !== 'weather'); st.set('layout', l); return true; })()", wait=True)
        d = open_at("2026-12-18T09:30:00Z")
        c.ok(d["hidden"] and d["say"] == "Add a Weather card to see the day's weather.", "no Weather card says so", d["say"])
        cdp.value(dl.NOPLACE, wait=True)
        d = open_at("2026-12-18T10:30:00Z")
        c.ok(d["hidden"] and d["say"].startswith("No town chosen") and d["link"] == "#/settings", "no town says so, with a way to choose one", d["say"])
        shot("noplace")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
