#!/usr/bin/env python3
"""Headless Chrome: the ring on Today at 375 x 812 (WIDTH=320 or 1440), with a fixed clock and zone.

Run: python3 -I scripts/browser/test_ring.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots;
FONT=wide draws with letters as wide as those of a Linux machine and without Didot, which a Mac and an iPhone have)
Made-up plans, a made-up place and a stand-in weather answer; no network. Checks: the ring is what a person sees who
never chose; every timed plan of the day is a piece of the ring and a line of words, also 31 plans and plans at the same
time; a plan name with markup in it stays text; the sheet's
groups, ticks, lengths, Undo and focus, and no event said twice; a tap and a moving finger name the plan; a finger that starts on the ring
still scrolls the page; the temperature is its own switch; words on each of the five pictures keep 4.5:1 (measured under
and around the letters, the words hidden); an empty day, only all-day plans, no town, a failed calendar, polar day and night;
offline with the pictures saved, in a store of their own; Ring or Line in Settings holds over a reload; the porcelain look in both themes, its rim,
its numbers at 4.5:1, each of its pictures blocked, more contrast and "Dark by the sun"; when the ring's
code or its styles cannot load the Line shows and the choice is untouched, and with the Line chosen no ring file is
asked for; all ring files are asked for at once; a ring that comes late takes the Line's place only on a page nobody has
touched, else it shows on the next visit, with typed words kept; nothing stored is changed by opening Today; no console errors; no sideways scroll; no timer left behind.
"""
import base64
import http.server
import datetime
import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import pixels
import test_dayline as day
import test_news_screen as news
import today_fixture as fx

# The calendar link answers with nothing (?fail=1: does not answer), and the hours get a warm afternoon and rain from 16 to 18 (an hour's sum is what fell before it).
ANSWERS = """(() => { const q = new URLSearchParams(location.search); const real = window.fetch;
  window.fetch = async (url, init) => { const u = String(url);
    if (u.startsWith('/api/calendar')) return new Response(q.get('fail') ? '{}' : '{"events":[]}', {status: q.get('fail') ? 500 : 200});
    const r = await real(url, init); if (!u.startsWith('/api/weather')) return r;
    const j = await r.clone().json(); if (!j || !j.hourly) return r;
    for (const k of Object.keys(j.hourly)) { if (k.startsWith('temperature')) j.hourly[k] = j.hourly.time.map((x, i) => 8 + Math.round(5 * Math.sin((i % 24 - 9) / 24 * 2 * Math.PI)));
      if (k.startsWith('precipitation_') && !k.includes('probability')) j.hourly[k] = j.hourly.time.map((x, i) => (i % 24 === 17 || i % 24 === 18 ? 1.2 : 0)); }
    for (const m of Object.keys(j.hourly).filter((k) => k.startsWith('temperature_2m_')).map((k) => k.slice(15))) for (const [f, v] of [['relative_humidity_2m', 70], ['uv_index', 3], ['visibility', 20000]]) j.hourly[f + '_' + m] = j.hourly.time.map(() => v);
    return new Response(JSON.stringify(j), {status: 200}); }; })()"""
# Write the plans of one day into the Calendar card: [start, end or "", title], or [title] for all day.
PLANS = """(async (date, list) => { const pieces = await import('/js/lib/pieces.js'), log = await import('/js/lib/cal-log.js'); let cal = log.emptyLog();
  for (const p of list) { const allDay = p.length === 1; cal = log.append(cal, {op: 'add', id: log.newId(), item: {date, allDay, time: allDay ? '' : p[0], end: allDay ? '' : p[1], type: 'event', title: allDay ? p[0] : p[2], place: '', note: '', remind: -1}}); }
  await pieces.handle('p-c-calendar', 'calendar', 'log').write(cal); return true; })"""
SEE = """(() => { const r = document.querySelector('.rg'); if (!r) return null; const R = (e) => e.getBoundingClientRect(); const q = (s) => r.querySelector(s); const W = document.documentElement.clientWidth;
  const over = q('.rg-over'), ring = R(q('.rg-ring')); const mid = [ring.left + ring.width / 2, ring.top + ring.height / 2];
  const words = [...r.querySelectorAll('.rg-c, .rg-c span, .rg-c b, .rg-word, .rg-line span, .rg-centre p, .rg-rows time, .rg-rows small, .rg-tt, .rg-note, .rg-rows h2')].filter((e) => R(e).width > 1 && !e.closest('.sr-only'));
  const corners = [...r.querySelectorAll('.rg-c')].filter((e) => !e.hidden).map((e) => R(e));
  const reach = Math.max(...[...over.querySelectorAll('.rg-ev, .rg-hand'), ...[...r.querySelectorAll('.rg-under circle, .rg-under path')].filter((e) => !e.closest('mask'))].map((e) => { const b = R(e); return Math.max(b.right - mid[0], mid[0] - b.left, b.bottom - mid[1], mid[1] - b.top); }));
  const bits = [...r.querySelectorAll('.rg-c > *, .rg-unit small, .rg-word, .rg-line')].filter((e) => R(e).width > 1 && !e.closest('.sr-only')).map((e) => { let b = R(e); if (!e.matches('svg')) { const g = document.createRange(); g.selectNodeContents(e); b = g.getBoundingClientRect(); } return Math.hypot(Math.max(b.left - mid[0], mid[0] - b.right, 0), Math.max(b.top - mid[1], mid[1] - b.bottom, 0)); });
  const touch = Math.round(Math.min(...bits) - reach);
  const disc = q('.rg-pic').hidden ? null : R(q('.rg-pic')); const spill = disc && !r.hasAttribute('data-flow') ? Math.round(Math.max(0, ...[...r.querySelectorAll('.rg-centre p')].flatMap((p) => { const g = document.createRange(); g.selectNodeContents(p); return [...g.getClientRects()].flatMap((b) => [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]].map(([x, y]) => Math.hypot(x - mid[0], y - mid[1]) - disc.width / 2)); }))) : 0;
  const meet = corners.some((a, i) => corners.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
  return {ev: [...over.querySelectorAll('.rg-ev')].map((g) => g.dataset.n), rows: [...r.querySelectorAll('.rg-row')].map((b) => b.querySelector('time').textContent + '|' + b.querySelector('.rg-tt').textContent + '|' + b.querySelector('small').textContent),
    centre: [...r.querySelectorAll('.rg-centre p')].map((p) => p.textContent), say: q('.rg-say').textContent, picked: q('.rg-picked').textContent, unit: q('.rg-c2').hidden ? '' : q('.rg-c2').innerText.replace(/\\s+/g, ' '), word: q('.rg-word')?.textContent ?? '',
    c1: q('.rg-c1').innerText, c3: q('.rg-c3').hidden ? '' : q('.rg-c3').innerText.replace(/\\s+/g, ' '), c4: q('.rg-c4').hidden ? '' : q('.rg-c4').innerText.replace(/\\s+/g, ' '), notes: [...r.querySelectorAll('.rg-note')].map((p) => p.textContent),
    plain: r.hasAttribute('data-plain'), flow: r.hasAttribute('data-flow'), light: q('.rg-pic').hidden ? '' : q('.rg-pic').dataset.light || 'none', pic: !!q('.rg-pic img[data-on]'),
    ring: [ring.left, ring.top, ring.width], mid, touch, spill, sw: document.documentElement.scrollWidth, W, out: words.filter((e) => R(e).left < -0.5 || R(e).right > W + 0.5).map((e) => e.className + ':' + e.textContent), meet,
    small: [...r.querySelectorAll('button, a')].filter((e) => R(e).width > 0 && (R(e).height < 44 || (e.matches('button') && R(e).width < 44)) && !e.closest('p')).map((e) => e.className + Math.round(R(e).width) + 'x' + Math.round(R(e).height)),
    clipped: [...r.querySelectorAll('.rg-centre p')].some((p) => p.scrollWidth > p.clientWidth + 1)}; })()"""
# Write the to-dos of one day into the To-do card: [time or "", title].
TODOS = """(async (date, list) => { const pieces = await import('/js/lib/pieces.js'), log = await import('/js/lib/cal-log.js'); let todo = log.emptyLog();
  for (const [time, text] of list) todo = log.append(todo, {op: 'add', id: log.newId(), item: {text, due: date, time, done: false}});
  await pieces.handle('p-c-todo', 'todo', 'log').write(todo); return true; })"""
# The sheet: each group's heading and names; what each row ends with; the keyboard; what Now, Next and the folds say.
SHEET = """(() => { const q = (s) => [...document.querySelectorAll(s)]; const a = document.activeElement;
  return {groups: q('.rg-rows h2').map((h) => [h.querySelector('.rg-pill').textContent, h.querySelector('.rg-count').textContent, [...h.nextElementSibling.querySelectorAll('.rg-tt')].map((e) => e.textContent)]),
    ends: q('.rg-item').map((li) => { const t = li.querySelector('.rg-tick'); return [li.querySelector('.rg-tt').textContent, li.dataset.kind, t ? t.dataset.act : li.querySelector('.rg-len')?.textContent ?? '']; }),
    ticks: q('.rg-tick').map((b) => b.getAttribute('aria-label')), struck: q('.rg-item[data-s=done] .rg-tt').filter((e) => getComputedStyle(e).textDecorationLine === 'line-through').map((e) => e.textContent),
    burst: q('.rg-tick[data-burst]').length, focus: a.getAttribute('aria-label') || a.dataset.key || a.className, postmark: !!document.querySelector('.pm'),
    top: q('.today-top .now-title, .today-top .trow-t b').filter((e) => !e.closest('[hidden]')).map((e) => e.textContent), now: !document.querySelector('.now').getClientRects().length}; })()"""
STORED = """(async () => { const st = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); st[k] = localStorage.getItem(k); }
  const log = await (await import('/js/lib/pieces.js')).handle('p-c-calendar', 'calendar', 'log').read(); return JSON.stringify([Object.keys(st).sort().map((k) => [k, st[k]]), log]); })()"""
ERRORS = """window.__err = []; addEventListener('error', (e) => __err.push(String(e.message || (e.target && (e.target.src || e.target.href))))); addEventListener('unhandledrejection', (e) => __err.push('rejected: ' + e.reason));
  for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { __err.push(a.map(String).join(' ')); was.apply(console, a); }; }
  document.addEventListener('securitypolicyviolation', (e) => __err.push('csp: ' + e.violatedDirective));"""
DATE = "2026-10-15"
USUAL = [["07:30", "08:15", "Morning swim"], ["09:00", "11:00", "Workshop with the design team"], ["10:00", "10:45", "Call with Lena"], ["12:30", "13:30", "Lunch at the market"],
         ["15:00", "", "Collect the parcel"], ["16:30", "17:30", "Piano lesson"], ["19:00", "21:30", "Dinner with Maya and Tom"], ["Library books due"]]
MANY = [[f"{7 + i // 2:02d}:{30 * (i % 2):02d}", f"{7 + (i + 1) // 2:02d}:{30 * ((i + 1) % 2):02d}", f"Made-up plan {i + 1}"] for i in range(28)] + [["09:00", "12:00", "Long one"], ["09:15", "11:30", "Longer one"], ["09:20", "", "Point one"]]
PICTURES = ["sky-day.jpg", "sky-sunrise.jpg", "sunset-denali.jpg", "sunset-lake.jpg", "night-tatra.jpg"]
HEBREW = "פגישה עם Dana בקומה 3!"
MARKUP = "<img src=x onerror=alert(1)><b>Bold</b>"
WIDE = {"zimpost.css": "\n:root { --font: Verdana, 'DejaVu Sans', sans-serif; }\n", "ring.css": "\n.rg { --rg-show: var(--font-display); }\n"}
TOUCHES = """window.__touch = []; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'scroll'])
  addEventListener(k, (e) => setTimeout(() => { const l = __touch.at(-1); if (l && l[0] === k && l[2] === e.defaultPrevented) l[1] += 1; else __touch.push([k, 1, e.defaultPrevented]); }), {capture: true, passive: true}); true"""


def widen(site):
    """The served copy with wide letters from its first drawing on, and a manifest that knows the changed files."""
    for name, css in WIDE.items():
        with open(site / "css" / name, "a", encoding="utf-8") as f:
            f.write(css)
    mod = h._manifest_module()
    mod.SITE = site
    (site / "asset-manifest.json").write_text(json.dumps(mod.compute(), indent=1) + "\n")


def finger_up(cdp, x, y, far=300, steps=15):
    """One finger that goes `far` px up in small steps, waits (so the page does not glide on) and lets go. Each step is
    sent when the one before was handled: a slow machine takes longer and does not get another gesture."""
    cdp.call("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x": x, "y": y}])
    for i in range(1, steps + 1):
        cdp.call("Input.dispatchTouchEvent", type="touchMove", touchPoints=[{"x": x, "y": y - far * i / steps}])
        cdp.sleep(16)
    cdp.sleep(150)
    cdp.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])


SKIN_FILES = ["body", "body-night", "light", "sun", "moon"]
# The porcelain look: whether it is on, which of its pictures and which of the two drawings are seen.
SKIN = """(() => { const r = document.querySelector('.rg'); const seen = (s) => [...r.querySelectorAll(s)].filter((e) => getComputedStyle(e).visibility === 'visible' && getComputedStyle(e).display !== 'none').length;
  const b = r.querySelector('.rg-ring').getBoundingClientRect(), mid = [b.left + b.width / 2, b.top + b.height / 2];
  const near = Math.min(...[...r.querySelectorAll('.rg-c > *, .rg-unit small, .rg-word')].filter((e) => e.getBoundingClientRect().width > 1 && !e.closest('.sr-only')).map((e) => { let x = e.getBoundingClientRect(); if (!e.matches('svg')) { const g = document.createRange(); g.selectNodeContents(e); x = g.getBoundingClientRect(); } return Math.hypot(Math.max(x.left - mid[0], mid[0] - x.right, 0), Math.max(x.top - mid[1], mid[1] - x.bottom, 0)); }));
  return {on: r.hasAttribute('data-skin'), day: seen('.rg-skin-day'), night: seen('.rg-skin-night'), light: seen('.rg-light'), faces: seen('.rg-face'), flat: seen('.rg-flat') + seen('.rg-sun'), lift: seen('.rg-lift'), clear: Math.round((near - parseFloat(r.querySelector('.rg-ring').style.getPropertyValue('--rg-rim')) / 2) * 10) / 10}; })()"""


def behind(dark, light, bare, near=2):
    """The brightest pixel of `bare` (the words hidden) under the letters and up to `near` px around them. The letters are
    where the same words in black and in white differ, on any ground. No letters found: white, so the check fails."""
    (w, bpp, a), (_, _, b), (_, _, ground) = dark, light, bare
    spots = set()
    for y, (p, q) in enumerate(zip(a, b)):
        for x in range(w):
            if any(abs(p[x * bpp + k] - q[x * bpp + k]) > 8 for k in range(3)):
                spots.update((i, j) for j in range(max(0, y - near), min(len(ground), y + near + 1)) for i in range(max(0, x - near), min(w, x + near + 1)))
    return max((pixels.luminance(*ground[j][i * bpp:i * bpp + 3]) for i, j in spots), default=1)


def main():
    width = int(os.environ.get("WIDTH", "375"))
    height = 900 if width >= 900 else 812
    c = h.Checks(f"ring-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-ring-")
    h.build_release(Path(tmp) / "site")
    if os.environ.get("FONT") == "wide":
        widen(Path(tmp) / "site")
    sizes = {n: (h.ROOT / "site/img/sky" / n).stat().st_size for n in PICTURES}
    c.ok(max(sizes.values()) <= 160 * 1024, "each of the five pictures is at most 160 KB", str(sizes))
    # Without the worker and the cache a page asks for its files all at once: with Python's queue of 5 the test server
    # now and then resets one of them, and the app itself does not start.
    http.server.ThreadingHTTPServer.request_queue_size = 128
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, height)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Network.enable")
        if width < 900:
            cdp.call("Emulation.setTouchEmulationEnabled", enabled=True)
        for src in (ERRORS, news.STUB, fx.STUB, ANSWERS, day.ZONE, day.CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        turn = [0]

        def store(expr):
            return cdp.value("(async () => { const st = await import('/js/lib/store.js'); return " + expr + "; })()", wait=True)

        def open_at(at, off=7200, extra="", ready="document.querySelector('.rg-rows:not([hidden])')", seen=True):
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off={off}{extra}&r={turn[0]}#/")
            came = h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!{ready}", timeout=60)
            if not came:
                print(f"     not ready after 60 s: {at} {ready}", cdp.value("[location.href, document.readyState, scrollY, document.querySelector('.today-hello')?.innerHTML.slice(0, 400) ?? document.body?.innerText.slice(0, 300), window.__err, navigator.serviceWorker.controller?.state ?? null]"))
                urls = {e["params"]["requestId"]: e["params"]["request"]["url"] for e in cdp.events if e.get("method") == "Network.requestWillBeSent"}
                print("     failed loads:", [(urls.get(e["params"]["requestId"], "?"), e["params"].get("errorText")) for e in cdp.events if e.get("method") == "Network.loadingFailed"][-8:])
            if seen:
                h.wait_for(cdp, "document.querySelector('.rg-pic').hidden || !!document.querySelector('.rg-pic img[data-on]')", timeout=10)
            h.settle(cdp, 700, 8000)
            cdp.sleep(450)  # the picture fades in over 0.4 s
            return cdp.value(SEE)

        def plans(items, date=DATE):
            cdp.value(PLANS + f"({json.dumps(date)}, {json.dumps(items)})", wait=True)

        def shot(name, full=False):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"ring-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=full)["data"]))

        def scheme(name):
            cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": name}])
            h.settle(cdp, 300, 4000)

        def fits(v, label):
            c.ok(v["sw"] <= v["W"] and not v["out"] and v["touch"] >= -1 and v["spill"] <= 0 and not v["clipped"] and not v["meet"] and not v["small"], f"{label}: no sideways scroll, no words outside or on each other, targets 44 px", f"{v['sw']}/{v['W']} {v['out']} {v['touch']} {v['spill']} {v['clipped']} {v['meet']} {v['small']}")

        def all_shown(v, items, label):
            timed = [p for p in items if len(p) == 3]
            c.ok(sorted(map(int, v["ev"])) == list(range(len(timed))) and len(v["rows"]) == len(timed), f"{label}: {len(timed)} plans, {len(timed)} pieces of the ring, {len(timed)} lines of words", f"{len(v['ev'])} {len(v['rows'])}")
            missing = [p for p in timed if not any(x.startswith(f"{p[0]}|{p[2]}|") for x in v["rows"])]
            c.ok(not missing, f"{label}: each plan stands in words with its time", str(missing))

        def contrast(label):
            """The middle words over the picture: the brightest pixel behind the letters. Not of the word's box: a wide font's
            box is taller than its digits, and its empty corners reach past the round picture."""
            cdp.value("window.scrollTo(0, 0); true")
            boxes = cdp.value("[...document.querySelectorAll('.rg-centre p')].map((p) => { const g = document.createRange(); g.selectNodeContents(p); const b = g.getBoundingClientRect(); return {x: b.left, y: b.top + scrollY, width: b.width, height: b.height, scale: 1}; })")
            ink = cdp.value("[...document.querySelectorAll('.rg-centre p')].map((p) => getComputedStyle(p).color)")
            seen = []
            for colour in ("black", "white", "transparent"):
                cdp.value(f"for (const e of document.querySelectorAll('.rg-centre p, .rg-centre small')) e.style.setProperty('color', '{colour}', 'important'); true")
                cdp.sleep(120)
                seen.append([pixels.decode(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", clip=b)["data"])) for b in boxes])
            worst = min(pixels.ratio_white(behind(*word)) for word in zip(*seen))
            cdp.value("for (const e of document.querySelectorAll('.rg-centre p, .rg-centre small')) e.style.removeProperty('color'); true")
            c.ok(worst >= 4.5 and set(ink) == {"rgb(255, 255, 255)"}, f"{label}: white words keep 4.5:1 on the brightest pixel behind the letters", f"{worst:.2f} {ink}")

        def dressed(label, night):
            h.wait_for(cdp, "!!document.querySelector('.rg[data-skin]')", timeout=10)
            s = cdp.value(SKIN)
            c.ok(s["on"] and (s["day"], s["night"]) == ((0, 1) if night else (1, 0)) and s["light"] == 1 and s["faces"] >= 2 and s["flat"] == 0 and s["lift"] > 0, f"{label}: porcelain, the {'night' if night else 'day'} body, pictured sun and moon", str(s))
            c.ok(s["clear"] >= 0, f"{label}: the corner words clear the rim", str(s["clear"]))

        def numbers(label):
            """The numbers on the porcelain: every pixel behind the letters, in both directions of contrast."""
            cdp.value("window.scrollTo(0, 0); true")
            found = cdp.value("[...document.querySelectorAll('.rg-num')].map((p) => { const b = p.getBoundingClientRect(); return [{x: b.left, y: b.top + scrollY, width: b.width, height: b.height, scale: 1}, getComputedStyle(p).fill.match(/[\\d.]+/g).slice(0, 3).map(Number)]; })")
            seen = []
            for colour in ("black", "white", "transparent"):
                cdp.value(f"for (const e of document.querySelectorAll('.rg-num')) e.style.setProperty('fill', '{colour}', 'important'); true")
                cdp.sleep(120)
                seen.append([pixels.decode(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", clip=b)["data"])) for b, _ in found])
            cdp.value("for (const e of document.querySelectorAll('.rg-num')) e.style.removeProperty('fill'); true")
            worst = 99
            for (_, rgb), (w, bpp, a), (_, _, b), (_, _, ground) in zip(found, *seen):
                ink = pixels.luminance(*rgb)
                for y in range(len(a)):
                    for x in range(w):
                        if any(abs(a[y][x * bpp + k] - b[y][x * bpp + k]) > 60 for k in range(3)):
                            under = pixels.luminance(*ground[y][x * bpp:x * bpp + 3])
                            worst = min(worst, (max(ink, under) + 0.05) / (min(ink, under) + 0.05))
            c.ok(len(found) >= 4 and 4.5 <= worst < 99, f"{label}: the numbers on the ring keep 4.5:1 on every pixel behind them", f"{worst:.2f} of {len(found)}")

        weight = {n: (h.ROOT / "site/img/ring" / f"{n}.webp").stat().st_size for n in SKIN_FILES}
        c.ok(sum(weight.values()) < 153600, "the ring's pictures weigh under 153,600 bytes together", str(weight))
        c.ok(not [n for n in SKIN_FILES if any(t in (h.ROOT / "site/img/ring" / f"{n}.webp").read_bytes() for t in (b"EXIF", b"XMP ", b"ICCP"))], "and carry no metadata")

        store("(st.set('fmt', {clock: '24', date: 'dm', units: 'metric'}), true)")

        # 1. A usual day, half past one in October. Nobody chose a look: the ring.
        plans(USUAL)
        before = cdp.value(STORED, wait=True)
        v = open_at(f"{DATE}T11:40:00Z")
        c.ok(store("st.get('look', 'unset')") == "unset" and v is not None and not cdp.value("!!document.querySelector('.skyhead, .day')"), "no choice made: the ring shows, not the Line")
        all_shown(v, USUAL, "a usual day")
        c.ok(v["centre"] == ["Next, in 1 h 20 min", "15:00", "Collect the parcel"], "the middle says what is next", str(v["centre"]))
        c.ok("°C" in v["unit"] and v["word"] == "Rain at 16:00", "the temperature and the rain in words", f"{v['unit']} {v['word']}")
        rain = cdp.value("""(() => { const c = document.querySelector('.rg-c2'), rows = [...document.querySelectorAll('.rg-rows .rg-item')];
          return { cloud: c.hasAttribute('data-rain'), drops: getComputedStyle(c.querySelector('.wxs-drop')).display,
            marked: rows.filter((r) => r.querySelector('.rg-drop')).length, rows: rows.length,
            said: document.querySelector('.rg-drop')?.getAttribute('aria-label') || '' }; })()""")
        c.ok(rain["cloud"] and rain["drops"] == "inline" and 0 < rain["marked"] < rain["rows"] and rain["said"] == "rain expected", "rain is seen: cloud, drops, and a mark on the plans in rainy hours only", str(rain))
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        still = cdp.value("getComputedStyle(document.querySelector('.wxs-drop')).animationName")
        cdp.call("Emulation.setEmulatedMedia", features=[])
        c.ok(still == "none", "the drops stand still under less motion", still)
        c.ok("07:5" in v["c3"] and "18:4" in v["c3"] and ":" in v["c4"], "sunrise, sunset and the moon in words", f"{v['c3']} | {v['c4']}")
        c.ok(any("Library books due" in n for n in v["notes"]) and v["light"] == "day" and v["pic"], "the all-day plan is written; the day picture is in", f"{v['notes']} {v['light']}")
        c.ok("13:40" in v["say"] and "7 plans" in v["say"], "one sentence for a screen reader", v["say"])
        fits(v, "a usual day")
        # TEMP-1: the figure stands inside the sky shape, also below zero and past a hundred, and stays its own switch.
        inside = cdp.value("""(() => { const u = document.querySelector('.rg-unit'), s = document.querySelector('.rg-wx svg').getBoundingClientRect(), was = u.innerHTML;
          const out = ['-12<small>°C</small>', '104<small>°F</small>', was].map((w) => { u.innerHTML = w; const g = document.createRange(); g.selectNodeContents(u); const b = g.getBoundingClientRect(); return [b.left >= s.left, b.right <= s.right, b.top >= s.top - 4, b.bottom <= s.bottom]; });
          const b = u.getBoundingClientRect(); return [out.every((x) => x.every(Boolean)), b.width >= 44 && b.height >= 44, document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('.rg-unit') === u, JSON.stringify(out)]; })()""")
        c.ok(inside[:3] == [True, True, True], "the temperature stands inside the sky shape and is still the unit switch", str(inside))
        scheme("light")
        dressed("day", False)
        shot("light")
        shot("light-full", True)
        contrast("day")
        numbers("day")
        scheme("dark")
        dressed("day, dark", True)
        shot("dark")
        shot("dark-full", True)
        contrast("day, dark")
        numbers("day, dark")
        scheme("light")
        # The minute's redraw writes the drawing anew and leaves the pictures where they are.
        cdp.value("window.__skin = [...document.querySelectorAll('img.rg-skin')]; window.dispatchEvent(new CustomEvent('zim:units')); true")
        c.ok(cdp.value("__skin.length === 3 && __skin.every((e) => e.isConnected) && document.querySelector('.rg').hasAttribute('data-skin')"), "a redraw keeps the pictures")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}, {"name": "prefers-contrast", "value": "more"}])
        h.settle(cdp, 300, 4000)
        s = cdp.value(SKIN)
        c.ok(not s["on"] and s["day"] + s["night"] + s["light"] + s["faces"] == 0 and s["flat"] >= 2, "more contrast asked for: the flat ring and moon", str(s))
        scheme("light")
        after = cdp.value(STORED, wait=True)
        gone = {k for k, _ in json.loads(before)[0]} ^ {k for k, _ in json.loads(after)[0]}
        c.ok(json.loads(before)[1] == json.loads(after)[1] and not any("look" in k for k in gone), "opening Today changes no plan and writes no look", str(gone))

        # 2. Touch: a tap names the plan, again puts it back; a moving finger names each it meets; a row does the same.
        def at_min(minute, share=0.86):
            return cdp.value(f"(() => {{ const b = document.querySelector('.rg-ring').getBoundingClientRect(); const a = ({minute} - 720) / 1440 * 2 * Math.PI; const r = b.width / 2 * {share}; return [b.left + b.width / 2 + r * Math.sin(a), b.top + b.height / 2 - r * Math.cos(a)]; }})()")

        def mouse(kind, p):
            cdp.call("Input.dispatchMouseEvent", type=kind, x=p[0], y=p[1], button="left", buttons=0 if kind == "mouseReleased" else 1, clickCount=1)

        cdp.value("window.scrollTo(0, 0); true")
        p = at_min(20 * 60)
        mouse("mousePressed", p)
        mouse("mouseReleased", p)
        v = cdp.value(SEE)
        c.ok(v["centre"][-1] == "Dinner with Maya and Tom" and v["picked"].startswith("19:00, "), "a tap on a piece names that plan, also to a screen reader", f"{v['centre']} {v['picked']}")
        shot("picked")
        # A tap on the circle shows everything about that time, in a sheet that leaves the ring where it is.
        INFO = "(() => { const e = document.querySelector('.rg-info'); if (e.hidden) return null; return {head: e.querySelector('h2').textContent, facts: [...e.querySelectorAll('dl > div')].map((d) => d.querySelector('dt').textContent + ':' + d.querySelector('dd').textContent), plans: [...e.querySelectorAll('li')].map((x) => x.textContent), sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, focus: document.activeElement === e.querySelector('h2'), small: [...e.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width < 44 || b.getBoundingClientRect().height < 44).length, over: getComputedStyle(e).position, low: Math.round(e.getBoundingClientRect().bottom - document.querySelector('.tabbar').getBoundingClientRect().top)}; })()"
        RING = "(() => { const b = document.querySelector('.rg-ring').getBoundingClientRect(); return [b.left, b.top + scrollY, b.width]; })()"
        i = cdp.value(INFO)
        c.ok(bool(i) and i["head"] == "20:00 to 21:00" and i["plans"] == ["19:00 to 21:30 Dinner with Maya and Tom", "All day Library books due"] and i["focus"], "the tap opens that hour, with its plan", str(i))
        kinds = [x.split(":")[0] for x in i["facts"]]
        c.ok(kinds[:2] == ["Sky", "Temperature"] and {"Rain or snow", "Rain", "Wind"} <= set(kinds) and any("km/h" in x for x in i["facts"]), "sky, temperature, chance, amount and wind", str(i["facts"]))
        c.ok({"Humidity", "UV index", "Visibility"} <= set(kinds), "and everything else the source gives for that hour", str(i["facts"]))
        c.ok(i["over"] == "fixed" and i["sw"] <= i["W"] and not i["small"] and (width >= 900 or i["low"] <= 1), "it lies over the page above the tab bar, with 44 px buttons", str(i))
        shot("info")
        if width >= 900:
            c.ok(cdp.value("document.querySelector('.rg-info').getBoundingClientRect().left >= document.querySelector('.rg-ring').getBoundingClientRect().right"), "on a wide screen it stands beside the ring, not on it")
        mouse("mousePressed", p)
        mouse("mouseReleased", p)
        c.ok(cdp.value(SEE)["centre"][-1] == "Collect the parcel" and cdp.value(INFO) is None, "a second tap puts what is next back and closes the sheet")
        was = cdp.value(RING)
        middle = cdp.value("(() => { const b = document.querySelector('.rg-ring').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()")
        mouse("mousePressed", middle)
        mouse("mouseReleased", middle)
        i = cdp.value(INFO)
        c.ok(bool(i) and i["head"] == "15:00 to 16:00" and any("Collect the parcel" in x for x in i["plans"]) and cdp.value(RING) == was, "a tap in the middle shows the time of the words there; the ring does not move", f"{i} {was} {cdp.value(RING)}")
        mouse("mousePressed", middle)
        mouse("mouseReleased", middle)
        c.ok(cdp.value(INFO) is None, "and again closes it")
        # An hour with nothing planned, the numbers, and the sunrise in its hour.
        q = at_min(7 * 60 + 50, 0.7)
        mouse("mousePressed", q)
        mouse("mouseReleased", q)
        i = cdp.value(INFO)
        c.ok(bool(i) and i["head"] == "07:00 to 08:00" and any(x.startswith("Sunrise:07:5") for x in i["facts"]), "a tap on the numbers opens that hour, with its sunrise", str(i))
        cdp.value("document.querySelector('.rg-info [data-step=\"1\"]').focus(); document.querySelector('.rg-info [data-step=\"1\"]').click(); true")
        c.ok(cdp.value(INFO)["head"] == "08:00 to 09:00" and cdp.value("document.activeElement.dataset.step") == "1", "the arrows step an hour and keep the focus", str(cdp.value(INFO)))
        cdp.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape", windowsVirtualKeyCode=27)
        c.ok(cdp.value(INFO) is None, "Escape closes it")
        cdp.value("document.querySelector('.rg-open').focus(); document.querySelector('.rg-open').click(); true")
        c.ok(cdp.value(INFO)["head"] == "13:00 to 14:00", "a button for the keyboard and a screen reader opens the hour of now", str(cdp.value(INFO)))
        cdp.value("document.querySelector('.rg-info [data-close]').focus(); document.querySelector('.rg-info [data-close]').click(); true")
        c.ok(cdp.value(INFO) is None and cdp.value("document.activeElement.className") == "rg-open", "Close closes it and gives the focus back")
        met = []
        mouse("mousePressed", at_min(12 * 60 + 40))
        for m in range(12 * 60 + 40, 20 * 60 + 1, 20):
            mouse("mouseMoved", at_min(m))
            if m > 12 * 60 + 40:
                met.append(cdp.value(SEE)["centre"][-1])
        mouse("mouseReleased", at_min(20 * 60))
        c.ok((cdp.value(INFO) or {}).get("head") == "20:00 to 21:00", "where the finger lets go, that hour is shown", str(cdp.value(INFO)))
        cdp.value("document.querySelector('.rg-info [data-close]').click(); true")
        c.ok(list(dict.fromkeys(met)) == ["Lunch at the market", "Collect the parcel", "Piano lesson", "Dinner with Maya and Tom"], "a finger along the ring names each plan it meets", str(list(dict.fromkeys(met))))
        cdp.value("[...document.querySelectorAll('.rg-row')].find((b) => b.textContent.includes('Call with Lena')).click(); true")
        v = cdp.value(SEE)
        c.ok(v["centre"][-1] == "Call with Lena" and v["centre"][0] == "Done at 10:45" and cdp.value("document.querySelectorAll('.rg-row[aria-pressed=true]').length") == 1, "a line of words names its plan in the ring", str(v["centre"]))
        cdp.value("document.querySelector('.rg-row[aria-pressed=true]').click(); true")

        # A finger that starts on the ring and moves up scrolls the page, and picks nothing.
        if width < 900:
            r = cdp.value(SEE)["ring"]
            cdp.value(TOUCHES)
            finger_up(cdp, r[0] + r[2] / 2, r[1] + r[2] * 0.93)
            h.wait_for(cdp, "window.scrollY > 150", timeout=3)
            c.ok(cdp.value("window.scrollY") > 150 and cdp.value(SEE)["centre"][-1] == "Collect the parcel", "a finger that starts on the ring scrolls the page and picks nothing", f"{cdp.value('window.scrollY')} {r} {cdp.value(SEE)['centre']} {cdp.value('JSON.stringify(__touch)')}")
            cdp.value("window.scrollTo(0, 0); true")

        # 3. The unit is its own switch.
        cdp.value("document.querySelector('.rg-unit').focus(); document.querySelector('.rg-unit').click(); true")
        v = cdp.value(SEE)
        c.ok("°F" in v["unit"] and cdp.value("document.activeElement.className") == "rg-unit" and "switch to °C" in cdp.value("document.activeElement.getAttribute('aria-label')"), "a tap on the temperature switches to °F and keeps the focus", v["unit"])
        cdp.value("document.querySelector('.rg-unit').click(); true")
        c.ok("°C" in cdp.value(SEE)["unit"], "and back to °C")

        # RING-LAYOUT: the temperature on the weekday's line; under the date the sky and the amount on one line; the ring as
        # large as the screen, right under them; the wind between the sun and the moon, which are buttons that show their times.
        lay = cdp.value("""(() => { const R = (e) => e.getBoundingClientRect(); const q = (s) => document.querySelector(s); const line = (s) => { const g = document.createRange(); g.selectNodeContents(q(s)); const b = g.getClientRects()[0]; return b.top + b.height / 2; };
          const ring = R(q('.rg-ring')), sun = R(q('.rg-c3 .rg-body')), moon = R(q('.rg-c4 .rg-body')), wind = R(q('.rg-wind'));
          const tops = ['.rg-c1 b', '.rg-c1 span', '.rg-word'].map((s) => R(q(s)).top);
          const band = ring.top + ring.height / 2 - (ring.width / 2 - 5 - 27 * Math.min(1.7, ring.width / 375));
          const edge = parseFloat(q('.rg-ring').style.getPropertyValue('--rg-rim')) / 2 - (ring.width / 2 - 5 - 27 * Math.min(1.7, ring.width / 375));
          return {edge, day: line('.rg-c1 b'), temp: line('.rg-unit'), shape: R(q('.rg-wx svg')).width, down: tops.every((t, i) => !i || t > tops[i - 1]),
            dx: ring.left + ring.width / 2 - document.documentElement.clientWidth / 2, gap: band - line('.rg-word'),
            circle: (ring.width / 2 - 5 - 27 * Math.min(1.7, ring.width / 375)) * 2, pic: R(q('.rg-pic')).width,
            one: Math.abs(line('.rg-word') - line('.rg-amount')), ink: [getComputedStyle(q('.rg-fall')).color, getComputedStyle(q('.rg-c1 span')).color, getComputedStyle(q('.rg-fall')).fontSize, getComputedStyle(q('.rg-c1 span')).fontSize],
            inside: wind.bottom <= R(q('.rg-stage')).bottom + 1, between: wind.left >= sun.right && wind.right <= moon.left, mid: wind.left + wind.width / 2 - (ring.left + ring.width / 2), under: wind.top + wind.height / 2 - (ring.top + ring.height / 2 + ring.width / 2),
            fall: q('.rg-fall').textContent.replace(/\\u00a0/g, ' '), wind: q('.rg-wind').textContent}; })()""")
        c.ok(abs(lay["day"] - lay["temp"]) <= 3, "the temperature stands on the line of the weekday", str(lay))
        c.ok(lay["shape"] == (112 if width >= 900 else 80), "the sky shape around it is small", str(lay["shape"]))
        # OWNER-FIX-1230: on a tall screen the sky word and the amount stand in the middle of the page.
        if h_tall := cdp.value("innerWidth >= 360 && (innerHeight > 700 || innerWidth >= 900)"):
            off = cdp.value("(() => { const b = document.querySelector('.rg-fall').getBoundingClientRect(), r = document.querySelector('.rg-stage').getBoundingClientRect(); return b.left + b.width / 2 - r.left - r.width / 2; })()")
            c.ok(h_tall and abs(off) <= 1, "the sky word and the amount are centred", f"{off:.1f}")
        c.ok(lay["down"] and lay["one"] <= 1, "date, then the sky word and the amount on one line", str(lay))
        c.ok(lay["ink"][0] == lay["ink"][1] and lay["ink"][2] == lay["ink"][3], "that line has the font and colour of the date", str(lay["ink"]))
        c.ok(lay["fall"] == "Rain at 16:00 · 2.4 mm" and lay["wind"].startswith("Wind ") and "km/h" in lay["wind"], "today's amount and the wind", f"{lay['fall']} | {lay['wind']}")
        c.ok(lay["inside"] and lay["between"] and abs(lay["mid"]) <= 1 and lay["under"] > 0, "the wind stands under the ring, between the sun and the moon", str(lay))
        if width < 600:
            c.ok(abs(lay["dx"]) <= 0.5 and lay["circle"] >= width * 0.8 and lay["pic"] >= width * 0.5, "the circle is wide and leaves the arc its room, the picture half the phone", f"{lay['dx']:.1f} {lay['circle']:.0f} {lay['pic']:.0f}")
            c.ok(lay["gap"] - lay["edge"] <= 40, "the ring and its rim start right under the words", f"{lay['gap']:.0f} - {lay['edge']:.0f}")
        if width >= 900:
            apart = cdp.value("document.querySelector('.rg-wx svg path, .rg-wx svg circle').getBoundingClientRect().top - document.querySelector('.rg-step').getBoundingClientRect().bottom")
            c.ok(apart >= 0, "the sky shape stands clear of the button above it", f"{apart:.1f}")
        # OWNER-FIX-1230: a long sky line breaks inside its words, never leaving the dot and the amount on their own.
        long = cdp.value("""(() => { const w = document.querySelector('.rg-word'), a = document.querySelector('.rg-amount'), was = [w.textContent, a.innerHTML];
          w.textContent = 'Rain until midnight'; a.innerHTML = '<span class="rg-qty">28.8 <em>mm</em></span>';
          const at = (node, i) => { const g = document.createRange(); g.setStart(node, i); g.setEnd(node, i + 1); return Math.round(g.getBoundingClientRect().top); };
          const dot = [...a.parentElement.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes('\\u00b7'));
          const out = [at(w.firstChild, w.textContent.length - 1), at(dot, 1), ...[...a.getClientRects()].map((r) => Math.round(r.top))];
          w.textContent = was[0]; a.innerHTML = was[1]; return out; })()""")
        c.ok(max(long) - min(long) <= 3, "a long sky line keeps the last word, the dot and the amount together", str(long))
        print(f"    circle {lay['circle']:.0f} px, picture {lay['pic']:.0f} px, gap {lay['gap']:.0f} px")
        if width < 600:
            gap = "parseFloat(document.querySelector('.rg-stage').style.getPropertyValue('--rg-top')) || 0"
            near = cdp.value(gap)
            cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=1600, deviceScaleFactor=1, mobile=True)
            cdp.sleep(400)
            tall = cdp.value(gap)
            cdp.call("Emulation.clearDeviceMetricsOverride")
            cdp.sleep(400)
            c.ok(tall == near, "a tall window gets no other gap above the ring", f"{near} then {tall}")
        # A reading stamped later than the page clock is stale by design (FRESH-1), so it is stamped with the opening time.
        opened = int(datetime.datetime.fromisoformat(f"{DATE}T11:40:00+00:00").timestamp() * 1000)
        # The chance lines: one for each hour with a chance, its length the figure, dashed for snow, and said in words.
        CH = "(() => { const g = [...document.querySelectorAll('.rg-ch')]; const len = (e) => e.querySelector('path').getTotalLength(); return {n: g.length, len: g.map((e) => Math.round(len(e) * 10) / 10), h: g.map((e) => +e.dataset.h), dash: g.map((e) => getComputedStyle(e.querySelector('path')).strokeDasharray), said: document.querySelector('.rg-chances').textContent, old: document.querySelectorAll('.rg-rain, .rg-track').length}; })()"
        hours = "(async () => { const p = await import('/js/lib/pieces.js'); const x = p.handle('p-c-weather', 'weather', 'doc'); const r = await x.read(); const was = JSON.stringify(r); r.rec.hourly.forEach((q) => { const h = Number(q.t.slice(11, 13)); q.pp = %s; q.snow = %s; }); r.rec.fetchedAt = %d; await x.update(() => r); return was; })()"
        was = cdp.value(hours % ("h === 16 ? 100 : h === 18 ? 70 : h === 20 ? 0 : h === 21 ? null : h === 22 ? 30 : 0", "h === 22 ? 1 : 0", opened), wait=True)  # a sum stands on the stamp after its hour
        open_at(f"{DATE}T11:40:00Z")
        ch = cdp.value(CH)
        c.ok(ch["n"] == 3 and ch["h"] == [15, 17, 21] and abs(ch["len"][1] / ch["len"][0] - 0.7) < 0.02 and abs(ch["len"][2] / ch["len"][0] - 0.3) < 0.02 and not ch["old"], "a line for each hour with a chance, as long as the chance, none at 0 or unknown, no track", str(ch))
        c.ok(ch["dash"][0] == "none" and ch["dash"][2] != "none", "a snow hour is dashed", str(ch["dash"]))
        c.ok(ch["said"] == "Chance of rain or snow by hour: 15:00 rain 100%, 17:00 rain 70%, 21:00 snow 30%", "and a screen reader has them by hour", ch["said"])
        shot("chances")
        cdp.value(f"(async () => {{ const p = await import('/js/lib/pieces.js'); await p.handle('p-c-weather', 'weather', 'doc').update(() => JSON.parse({json.dumps(was)})); return true; }})()", wait=True)
        open_at(f"{DATE}T11:40:00Z")
        for sel, was, now in ((".rg-fall", "mm", "in"), (".rg-wind", "km/h", "mph")):
            read = f"[document.querySelector('{sel}').textContent, document.querySelector('{sel}').getAttribute('aria-label')]"
            cdp.value(f"document.querySelector('{sel}').click(); true")
            got = cdp.value(read)
            c.ok(now in got[0] and got[1].endswith(f"switch to {was}") and "°C" in cdp.value(SEE)["unit"], f"a tap switches {was} to {now}, only that", str(got))
            cdp.value(f"document.querySelector('{sel}').click(); true")
            c.ok(was in cdp.value(read)[0], f"and back to {was}", str(cdp.value(read)))
        for n, word, name in ((3, "Sunrise", "Sun, rise"), (4, "Moonrise", "Moon ")):
            read = f"""(() => {{ const b = document.querySelector('.rg-c{n} .rg-body'), p = b.nextElementSibling, r = b.getBoundingClientRect();
              return {{open: b.getAttribute('aria-expanded'), seen: p.getBoundingClientRect().height > 2, said: p.textContent, label: b.getAttribute('aria-label'), size: [r.width, r.height], icon: b.querySelector('svg').getBoundingClientRect().width,
                top: Math.round(r.top), lit: !!b.querySelector('.rg-lit'), hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') === b}}; }})()"""
            # The line above the ring (DS-1B) can put this row under the tab bar of a phone until the page is scrolled.
            cdp.value(f"document.querySelector('.rg-c{n} .rg-body').scrollIntoView({{block: 'center', behavior: 'instant'}}); true")
            a = cdp.value(read)
            c.ok(a["open"] == "false" and not a["seen"] and word in a["said"] and a["label"].startswith(name) and min(a["size"]) >= 44 and a["icon"] >= 34 and a["hit"], f"the {name.split()[0]} is a big button, its times unseen but there for a screen reader", str(a))
            cdp.value(f"document.querySelector('.rg-c{n} .rg-body').click(); true")
            b = cdp.value(read)
            c.ok(b["open"] == "true" and b["seen"] and b["top"] == a["top"], f"a tap shows the {name.split()[0]}'s times and the button stays put", str(b))
            fits(cdp.value(SEE), f"{name.split()[0]} times open")
            cdp.value(f"document.querySelector('.rg-c{n} .rg-body').click(); true")
            c.ok(cdp.value(read)["seen"] is False, "a second tap hides them")
        c.ok(cdp.value("!!document.querySelector('.rg-c4 .rg-body .rg-lit')"), "the moon shows its phase")
        # LAYER-1: the Calendar's Moon chip also takes the moon off the ring.
        had = store("st.get('layout')")
        store("(st.set('layout', {...st.get('layout'), cards: [...st.get('layout').cards.filter((x) => x.type !== 'calendar'), {cid: 'c-moonoff', pieceId: null, type: 'calendar', collapsed: false, size: 'compact', span: 1, config: {moon: false}}]}), true)")
        open_at(f"{DATE}T11:40:00Z")
        moon = cdp.value("[document.querySelector('.rg-c4').hidden, document.querySelectorAll('.rg-moonline, .rg-under .rg-lit').length, !!document.querySelector('.rg-sunline')]")
        c.ok(moon == [True, 0, True], "Moon chip off: no moon on the ring, the sun stays", str(moon))
        store(f"(st.set('layout', {json.dumps(had)}), true)")

        # 4. 31 plans with overlaps, and a name that looks like markup.
        plans(MANY)
        v = open_at(f"{DATE}T07:10:00Z")
        all_shown(v, MANY, "a crowded day")
        fits(v, "a crowded day")
        shot("31")
        shot("31-full", True)
        hit = cdp.value("""(() => { const b = document.querySelector('.rg-ring').getBoundingClientRect(); return [...document.querySelectorAll('.rg-over .rg-ev')].filter((g) => { const r = g.getBoundingClientRect(); return !(r.width > 0 && r.height > 0 && r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1); }).length; })()""")
        c.ok(hit == 0, "every piece has a size and lies inside the ring", str(hit))
        names = set()
        cdp.value("window.scrollTo(0, 0); true")
        p = at_min(9 * 60 + 25)
        for _ in range(6):
            mouse("mousePressed", p)
            mouse("mouseReleased", p)
            names.add(cdp.value(SEE)["centre"][-1])
        c.ok({"Long one", "Longer one", "Made-up plan 5"} <= names, "taps at one place go through all the plans there", str(names))
        plans([["14:00", "15:00", MARKUP], ["14:00", "15:00", MARKUP]])
        v = open_at(f"{DATE}T11:40:00Z")
        all_shown(v, [["14:00", "15:00", MARKUP]] * 2, "two plans with the same words and time")
        c.ok(v["centre"][-1] == MARKUP and not cdp.value("!!document.querySelector('.rg-centre b, .rg-tt b, .rg-tt img, .rg-centre img')"), "a name with markup in it is text")
        fits(v, "a long name")

        # 5. The five pictures, each at its hour.
        plans(USUAL)
        for at, light in (("05:25", "dawn"), ("06:05", "sunrise"), ("16:30", "sunset"), ("20:30", "night")):
            v = open_at(f"{DATE}T{at}:00Z")
            c.ok(v["light"] == light and v["pic"], f"{at} UTC: the {light} picture", v["light"])
            contrast(light)
            shot(light)
        c.ok(v["centre"] == ["Nothing more planned"], "after the last plan the ring says so", str(v["centre"]))

        # 6. Other days: empty, only all day, past midnight, a 12 hour clock, polar day and night.
        plans([])
        v = open_at(f"{DATE}T11:40:00Z")
        c.ok(not v["centre"] and not v["ev"] and "nothing planned" in v["say"] and not v["notes"] and cdp.value("!document.querySelector('.now').getClientRects().length"), "an empty day shows the picture and no sentence", f"{v['centre']} {v['notes']}")
        fits(v, "an empty day")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.rg-rows')).visibility") == "hidden", "no bare sheet under an empty day")
        shot("empty")
        # A dry day says so; a reading without the amounts says nothing about them.
        read = "(() => { const e = document.querySelector('.rg-fall'); return [e.hidden, e.textContent]; })()"
        rewrite = "(async () => { const p = await import('/js/lib/pieces.js'); const x = p.handle('p-c-weather', 'weather', 'doc'); const r = await x.read(); const was = JSON.stringify(r); r.rec.hourly.forEach((q) => { q.precip = %s; q.snow = %s; }); r.rec.fetchedAt = %d; await x.update(() => r); return was; })()"
        was = cdp.value(rewrite % (0, 0, opened), wait=True)
        open_at(f"{DATE}T11:40:00Z")
        read = "(() => { const e = document.querySelector('.rg-fall'); return [e.querySelector('.rg-word').textContent, e.querySelectorAll('.rg-amount').length, e.disabled]; })()"
        got = cdp.value(read)
        c.ok(bool(got[0]) and "rain" not in got[0].lower() and got[1:] == [0, True], "a dry day: the sky word alone", str(got))
        cdp.value(rewrite % ("null", "null", opened), wait=True)
        open_at(f"{DATE}T11:40:00Z")
        got = cdp.value(read)
        c.ok("rain" not in got[0].lower() and got[1:] == [0, True], "unknown rain: no amount, never 0", str(got))
        cdp.value(f"(async () => {{ const p = await import('/js/lib/pieces.js'); await p.handle('p-c-weather', 'weather', 'doc').update(() => JSON.parse({json.dumps(was)})); return true; }})()", wait=True)

        plans([["Public holiday"]])
        v = open_at(f"{DATE}T11:40:00Z")
        c.ok(v["centre"][0] == "Nothing at a set time" and any("Public holiday" in n for n in v["notes"]), "a day with only an all-day plan", f"{v['centre']} {v['notes']}")
        plans([["22:00", "02:00", "Night shift"]])
        v = open_at(f"{DATE}T20:30:00Z")
        c.ok(v["centre"] == ["Until 02:00", "22:00", "Night shift"] and v["rows"] == ["22:00|Night shift|now, to 02:00"], "a plan past midnight", f"{v['centre']} {v['rows']}")
        v = open_at(f"{DATE}T23:00:00Z")
        c.ok(v["centre"] == ["Until 02:00", "22:00", "Night shift"] and v["rows"] == ["22:00|Night shift|now, to 02:00"], "the same plan after midnight keeps its real start", f"{v['centre']} {v['rows']}")
        cdp.value("document.querySelector('.rg-row').click(); true")
        c.ok(cdp.value(SEE)["centre"][1] == "22:00", "also when it is picked", str(cdp.value(SEE)["centre"]))
        part = cdp.value("[...document.querySelectorAll('.rg-rows h2 .rg-pill')].map((e) => e.textContent)")
        c.ok(part == ["Morning"], "after midnight the overnight plan stands under the part of the day it is now", str(part))
        shot("overnight")

        # A plan shorter than its piece of the ring: the middle, the words and the piece all say it is over.
        plans([["14:00", "14:05", "Short call"]])
        v = open_at(f"{DATE}T12:03:00Z")
        c.ok(v["centre"][0] == "Until 14:05" and v["rows"] == ["14:00|Short call|now, to 14:05"], "a five minute plan while it is on", f"{v['centre']} {v['rows']}")
        v = open_at(f"{DATE}T12:08:00Z")
        head = cdp.value("document.querySelector('.rg-rows h2 .rg-pill')?.textContent ?? ''")
        c.ok(v["centre"] == ["Nothing more planned"] and v["rows"] == ["14:00|Short call|to 14:05"] and head == "Earlier" and cdp.value("document.querySelector('.rg-over .rg-ev').dataset.s") == "gone", "and three minutes after it", f"{v['centre']} {v['rows']} {head}")
        cdp.value("document.querySelector('.rg-row').click(); true")
        v = cdp.value(SEE)
        c.ok(v["centre"][0] == "Done at 14:05" and v["rows"] == ["14:00|Short call|to 14:05"], "picked, both say it is done", f"{v['centre']} {v['rows']}")

        # A Hebrew name with a Latin word in it reads from the right: its "!" stands left of its first letter.
        plans([["14:00", "15:00", HEBREW]])
        v = open_at(f"{DATE}T11:40:00Z")
        ends = cdp.value("(() => { const p = document.querySelector('.rg-what'); const n = p.firstChild; const at = (i) => { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top)]; }; return [getComputedStyle(p).direction, at(n.length - 1), at(n.length - 2)]; })()")
        c.ok(v["centre"][-1] == HEBREW and ends[0] == "rtl" and ends[1][1] == ends[2][1] and ends[1][0] < ends[2][0], "a Hebrew name in the middle reads from the right, its last mark at its end", str(ends))
        fits(v, "a Hebrew name")
        shot("hebrew")
        plans(USUAL)
        store("(st.set('fmt', {clock: '12', date: 'dm', units: 'metric'}), true)")
        v = open_at(f"{DATE}T11:40:00Z")
        c.ok(v["centre"][1] == "3:00 PM" and any(x.startswith("12:30 PM|") for x in v["rows"]), "a 12 hour clock", f"{v['centre']} {v['rows'][:4]}")
        fits(v, "a 12 hour clock")
        shot("12h")
        store("(st.set('fmt', {clock: '24', date: 'dm', units: 'metric'}), true)")
        cdp.value(day.PLACE + "(69.65, 18.96)", wait=True)
        v = open_at("2026-12-17T11:00:00Z", 3600)
        c.ok("Not up today" in v["c3"] and v["light"] in ("dawn", "night"), "polar night in words", f"{v['c3']} {v['light']}")
        v = open_at("2026-06-21T10:00:00Z")
        c.ok("Up all day" in v["c3"] and v["light"] == "day", "polar day in words", f"{v['c3']} {v['light']}")
        cdp.value(day.PLACE + "(46.2, 6.14)", wait=True)

        # 7. A calendar that does not answer: said, and the plans that are known still stand.
        plans(USUAL)
        v = open_at(f"{DATE}T11:40:00Z", extra="&fail=1")
        h.wait_for(cdp, "[...document.querySelectorAll('.rg-note')].some((p) => /calendar/i.test(p.textContent))", timeout=15)
        v = cdp.value(SEE)
        c.ok(len(v["ev"]) == 7 and any("alendar" in n for n in v["notes"]), "a failed calendar is said and hides nothing", str(v["notes"]))

        # 7b. The sheet: a group for each part of the day, a tick for a task, a length for an event; nothing said twice.
        def todos(items):
            cdp.value(TODOS + f"({json.dumps(DATE)}, {json.dumps(items)})", wait=True)

        def sheet():
            return cdp.value(SHEET)

        def tap(label):
            cdp.value(f"(() => {{ const b = [...document.querySelectorAll('.rg-tick')].find((x) => x.getAttribute('aria-label') === {json.dumps(label)}); b.focus(); b.click(); }})(); true")

        def until(expr):
            ok = h.wait_for(cdp, expr, timeout=8)
            h.settle(cdp, 400, 6000)
            return ok

        events = {p[2] for p in USUAL if len(p) == 3}  # an all-day plan is not in the sheet's rows and stays
        open_at(f"{DATE}T11:40:00Z")
        v = sheet()
        c.ok(not v["now"] and not events & set(v["top"]) and "Library books due" in v["top"], "an all-day plan stays in Now; today's timed events are not said twice", f"{v['now']} {v['top']}")
        plans(USUAL[:-1])
        open_at(f"{DATE}T11:40:00Z")
        v = sheet()
        c.ok(v["now"] and not v["top"], "only timed events today: no Now card", f"{v['now']} {v['top']}")
        plans(USUAL)
        todos([["08:00", "Feed the cat"], ["15:30", "Post the form"], ["18:00", "Water the plants"], ["", "Buy stamps"]])
        open_at(f"{DATE}T11:40:00Z")
        v = sheet()
        c.ok([g[:2] for g in v["groups"]] == [["Afternoon", "3 plans"], ["Evening", "2 plans"], ["Earlier", "5 plans"]], "the groups and their counts", str([g[:2] for g in v["groups"]]))
        ends = {e[0]: e[1:] for e in v["ends"]}
        c.ok(ends["Post the form"] == ["task", "done"] and ends["Piano lesson"] == ["event", "1 h"] and ends["Collect the parcel"] == ["event", ""] and ends["Feed the cat"] == ["task", "done"], "a tick for a task, also one that is past; a length for an event with an end", str(ends))
        c.ok("Buy stamps" in v["top"] and "Post the form" in v["top"] and not events & set(v["top"]) and not v["now"], "a task with no time is still there; events are not said twice", str(v["top"]))
        fits(cdp.value(SEE), "tasks on the sheet")
        shot("sheet")
        shot("sheet-full", True)
        scheme("dark")
        shot("sheet-dark-full", True)
        scheme("light")

        tap("Done: Post the form")
        until("!!document.querySelector('.rg-item[data-s=done]')")
        v = sheet()
        c.ok(v["struck"] == ["Post the form"] and "Not done: Post the form" in v["ticks"] and v["burst"] == 1 and v["postmark"], "a tick: the row is struck through under Earlier, one burst, the postmark with Undo", f"{v['struck']} {v['burst']} {v['postmark']}")
        c.ok([g[:2] for g in v["groups"]][-1] == ["Earlier", "6 plans"] and v["focus"] == "Done: Water the plants", "the keyboard goes to the next tick of the sheet", f"{v['focus']} {v['groups']}")
        shot("ticked")
        shot("ticked-full", True)
        cdp.value("document.querySelector('.pm button').focus(); document.querySelector('.pm button').click(); true")
        until("!document.querySelector('.rg-item[data-s=done]')")
        v = sheet()
        c.ok(not v["struck"] and v["focus"] == "Done: Post the form", "Undo: open again, the keyboard on its tick in the sheet", f"{v['struck']} {v['focus']}")
        tap("Done: Feed the cat")
        until("!!document.querySelector('.rg-item[data-s=done]')")
        v = sheet()
        c.ok(v["focus"] == "h:earlier", "after the last tick of the sheet the keyboard is on its group's heading", v["focus"])
        tap("Not done: Feed the cat")
        until("!document.querySelector('.rg-item[data-s=done]')")
        v = sheet()
        c.ok(not v["struck"] and v["focus"] == "Done: Feed the cat" and not v["postmark"], "the struck tick opens the task again and no old Undo stays", f"{v['focus']} {v['postmark']}")
        # A double tap: the sheet is drawn anew and another tick can come under the finger. It completes one task.
        struck = "[...document.querySelectorAll('.rg-item[data-s=done] .rg-tt')].map((e) => e.textContent)"

        later = iter(range(45, 60, 4))  # minutes apart: the page that wrote the tasks may have been open for minutes on a slow machine

        def fresh(items):
            todos(items)
            open_at(f"{DATE}T11:{next(later)}:00Z")  # a later time each time: a tick is never older than the task it ticks
            return cdp.value(f"(() => {{ const e = document.querySelector('[aria-label=\\'Done: {items[0][1]}\\']'); e.scrollIntoView({{block: 'center', behavior: 'instant'}}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }})()")

        # The two taps carry their own input times, so the gap the app sees is exact on a slow machine too; the second is
        # sent when the rows are drawn anew, so another tick can be under the finger. What is struck is read when the
        # expected rows are there, not after a guess at how long the write takes.
        def twice(at, gap, done):
            t0 = time.time()
            for when, rows in ((t0, 1), (t0 + gap / 1000, done)):
                cdp.sleep(max(0, (when - time.time()) * 1000))
                for kind in ("mousePressed", "mouseReleased"):
                    cdp.call("Input.dispatchMouseEvent", type=kind, x=at[0], y=at[1], button="left", buttons=int(kind == "mousePressed"), clickCount=1, timestamp=when)
                h.wait_for(cdp, f"{struck}.length >= {rows}", timeout=15)
            h.settle(cdp, 600, 6000)
            return cdp.value(struck)

        plans([])
        three = [["15:00", "Task one"], ["15:30", "Task two"], ["16:00", "Task three"]]
        for gap in (60, 150):
            got = twice(fresh(three), gap, 1)
            c.ok(got == ["Task one"], f"a double tap {gap} ms apart completes exactly one task", str(got))
        got = twice(fresh(three[:1]), 100, 1)
        c.ok(got == ["Task one"], "a double tap on the only task of its group does not open it again", str(got))
        got = twice(fresh(three), 700, 2)
        c.ok(got == ["Task one", "Task two"], "two ticks a moment apart complete two tasks", str(got))
        chips = cdp.value("(() => { const d = (s) => document.querySelector(s + ' .rg-chip path')?.getAttribute('d'); return [d('.rg-item[data-s=done]'), d('.rg-item:not([data-s=done])')]; })()")
        c.ok(chips[0] != chips[1], "an open task does not wear the check of a done one", str(chips))

        # A reopen that cannot be written says that the task is still done.
        cdp.value("window.__real = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (...a) { if (a[1] === 'readwrite') throw new DOMException('test', 'QuotaExceededError'); return window.__real.apply(this, a); }; true")
        tap("Not done: Task one")
        h.wait_for(cdp, "!!document.querySelector('.pm[data-kind=fail] .pm-t')?.textContent", timeout=8)
        got = [cdp.value("document.querySelector('.pm[data-kind=fail] .pm-t')?.textContent"), cdp.value(struck)]
        c.ok("Task one is still marked done" in (got[0] or "") and "Task one" in got[1], "a failed reopen says the task is still done", str(got))
        cdp.value("IDBDatabase.prototype.transaction = window.__real; true")
        plans(USUAL)
        todos([])
        open_at(f"{DATE}T11:40:00Z")

        # 7c. Above the ring: what is on and next in one sentence, and one next step.
        LINE = """(() => { const l = document.querySelector('.rg-now'), b = [...document.querySelectorAll('.rg-step')];
          return [l.querySelector('p').textContent, b.map((x) => x.tagName + ':' + x.textContent + ':' + (x.getAttribute('aria-label') || x.getAttribute('href')))]; })()"""
        v = cdp.value(LINE)
        c.ok(v == ["Free until 15:00. Next: Collect the parcel.", ["A:Open calendar:#/calendar"]], "between plans: free until the next one, its time said once", str(v))
        open_at(f"{DATE}T14:40:00Z")
        v = cdp.value(LINE)
        c.ok(isinstance(v, list) and v[0] == "Now: Piano lesson to 17:30. Next: Dinner with Maya and Tom 19:00.", "during a plan: what is on and what is next", str(v))
        plans([])
        todos([["17:00", "Post the form"]])
        open_at(f"{DATE}T14:42:00Z")  # a tick is never older than the task it ticks
        v = cdp.value(LINE)
        c.ok(v == ["Free until 17:00. Next: Post the form.", ["BUTTON:Done:Mark done: Post the form"]], "a task next: the step ticks it", str(v))
        big = cdp.value("(() => { const b = document.querySelector('.rg-step').getBoundingClientRect(); return [b.width, b.height]; })()")
        c.ok(big[0] >= 44 and big[1] >= 44, "the step is a 44 px target", str(big))
        cdp.value("document.querySelector('.rg-step').click(); true")
        until("!!document.querySelector('.rg-item[data-s=done]')")
        v = cdp.value(LINE)
        c.ok(sheet()["struck"] == ["Post the form"] and v == ["Nothing more today.", []], "the step marks the task done; nothing more, no step", str(v))
        todos([])
        open_at(f"{DATE}T11:42:00Z")
        v = cdp.value(LINE)
        c.ok(v == ["", []], "an empty day writes nothing", str(v))
        # A plan with no end runs now; an unticked task whose time passed stays the thing to do; a task with no time counts.
        plans([["15:00", "", "Doctor"]])
        open_at(f"{DATE}T13:05:00Z")
        v = cdp.value(LINE)
        c.ok(isinstance(v, list) and v[0] == "Now: Doctor.", "a plan with no end is on now", str(v))
        plans([])
        todos([["09:00", "Water the plants"]])
        open_at(f"{DATE}T14:44:00Z")
        v = cdp.value(LINE)
        c.ok(v == ["Still open: Water the plants.", ["BUTTON:Done:Mark done: Water the plants"]], "a passed task is not 'nothing more'", str(v))
        title = cdp.value("document.querySelector('.rg-step').dataset.title")
        c.ok(title == "Water the plants", "the step carries its title for the Done message", str(title))
        todos([["", "Call home"]])
        open_at(f"{DATE}T11:44:00Z")
        v = cdp.value(LINE)
        c.ok(v == ["Nothing at a set time today.", []], "a task with no time is not 'nothing planned'", str(v))

        # The hand sweeps to the hour once, and stands still under less motion.
        plans(USUAL)
        SWEEP = "(() => { const g = document.querySelector('.rg-handg'); return [getComputedStyle(g).animationName, parseFloat(getComputedStyle(g).animationDuration)]; })()"
        cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T11:40:00Z&off=7200&r=sweep#/")
        h.wait_for(cdp, "location.search.endsWith('&r=sweep') && !!document.querySelector('.rg-over[data-sweep] .rg-handg')", timeout=25)
        v = cdp.value(SWEEP)
        c.ok(v[0] == "rg-sweep" and v[1] <= 0.5, "the hand sweeps to now in under half a second", str(v))
        c.ok(bool(h.wait_for(cdp, "!document.querySelector('.rg-over[data-sweep]')", timeout=5)), "and only once")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T11:40:00Z&off=7200&r=still#/")
        h.wait_for(cdp, "location.search.endsWith('&r=still') && !!document.querySelector('.rg-over[data-sweep] .rg-handg')", timeout=25)
        v = cdp.value(SWEEP)
        c.ok(v[0] == "none", "under less motion the hand stands still", str(v))
        cdp.call("Emulation.setEmulatedMedia", features=[])

        if width == 375:
            # The smallest phone in use: the sentence and the first plan are seen without scrolling.
            cdp.call("Emulation.setDeviceMetricsOverride", width=375, height=667, deviceScaleFactor=2, mobile=True)
            open_at(f"{DATE}T11:40:00Z")
            v = cdp.value("(() => { const R = (s) => document.querySelector(s).getBoundingClientRect(); const nav = R('.tabbar, nav.tabs, nav'); return [R('.rg-now').bottom, R('.rg-item').top, R('.rg-item').bottom, Math.min(nav.top, innerHeight)]; })()")
            c.ok(v[0] < v[3] and v[2] <= v[3], "375 x 667: the line and the first plan row without scrolling", str(v))
            # OWNER-FIX-1230: the ring is as large as each short screen holds, with the sun, moon and wind above the tab bar.
            for wide, tall, least in ((375, 667, 285), (320, 568, 256)):
                cdp.call("Emulation.setDeviceMetricsOverride", width=wide, height=tall, deviceScaleFactor=2, mobile=True)
                open_at(f"{DATE}T11:40:00Z")
                v = cdp.value("(() => { const R = (s) => document.querySelector(s).getBoundingClientRect(); return [R('.rg-ring').width, Math.max(...['.rg-c3 .rg-body', '.rg-c4 .rg-body', '.rg-wind'].map((s) => R(s).bottom)), R('.tabbar').top]; })()")
                c.ok(v[0] >= least and v[1] <= v[2], f"{wide} x {tall}: a ring of at least {least} px, the sun, the moon and the wind above the tab bar", str(v))
            shot("short")
            # Nothing planned: the smallest phone has no sheet to hold room for, so the ring takes it, with a few px to spare.
            plans([])
            for tasks, least, label in (([], 300, "nothing planned"), ([["", "Call home"]], 280, "only a task with no time")):
                todos(tasks)
                open_at(f"{DATE}T11:40:00Z")
                v = cdp.value("(() => { const R = (s) => document.querySelector(s).getBoundingClientRect(); return [R('.rg-ring').width, Math.max(...['.rg-c3 .rg-body', '.rg-c4 .rg-body', '.rg-wind'].map((s) => R(s).bottom)), R('.tabbar').top]; })()")
                c.ok(v[0] >= least and v[1] <= v[2] - 4, f"320 x 568, {label}: a ring of at least {least} px, the sun, the moon and the wind clear of the tab bar", str(v))
                shot(f"short-{least}")
            todos([])
            plans(USUAL)
            # One thing on the first screen is in the largest type.
            v = cdp.value("""(() => { const all = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.top < innerHeight && b.bottom > 0 && !e.closest('.sr-only, svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); });
              const sizes = all.map((e) => parseFloat(getComputedStyle(e).fontSize)), top = Math.max(...sizes); return [top, all.filter((e, i) => sizes[i] === top).map((e) => e.className)]; })()""")
            c.ok(len(v[1]) == 1, "one item on the first screen uses the largest type size", str(v))
            cdp.call("Emulation.clearDeviceMetricsOverride")
        plans(USUAL)
        todos([])
        open_at(f"{DATE}T11:40:00Z")

        # 8. No errors so far on any page (the last one is asked; each page had the same listener).
        errors = cdp.value("window.__err")
        errors = [e for e in errors if "500" not in e]
        c.ok(errors == [], "no console error, no refused style or script", str(errors))

        # 9. Leaving Today leaves nothing behind; coming back draws one ring.
        cdp.value("location.hash = '#/calendar'; true")
        h.wait_for(cdp, "document.querySelector('.rg') === null", timeout=10)
        cdp.value("document.dispatchEvent(new Event('visibilitychange')); true")
        left = cdp.value("(async () => (await import('/js/lib/ring.js')).active())()", wait=True)
        c.ok(left == 0, "after leaving Today no ring, timer or listener is left", str(left))

        # 10. Settings: Line, then Ring; each holds over a reload.
        def sheet_top():
            return cdp.value(SHEET.replace("q('.rg-rows h2')", "[]"))["top"]

        def choose(kind):
            cdp.call("Page.navigate", url=srv.url + f"?set={kind}{turn[0]}#/settings")
            h.wait_for(cdp, f"location.search.includes('set={kind}') && !!document.querySelector('#look [data-look-pick]')", timeout=20)
            h.settle(cdp, 400, 6000)
            if cdp.value("document.querySelector('#look').dataset.collapsed") == "1":
                cdp.value("document.querySelector('#look .fold-h').click(); true")
            cdp.value(f"document.querySelector('#look [data-look-pick={kind}]').click(); true")
            return cdp.value("(() => { const b = [...document.querySelectorAll('#look [data-look-pick]')]; return [b.map((x) => x.textContent + ':' + x.getAttribute('aria-pressed')).join(' '), b.every((x) => x.getBoundingClientRect().height >= 44), document.querySelector('#look-status').textContent, document.documentElement.scrollWidth <= document.documentElement.clientWidth]; })()")

        s = choose("line")
        c.ok(s == ["Ring:false Line:true", True, "Saved. Today shows: Line.", True], "Settings, How Today looks: Line", str(s))
        cdp.value("document.querySelector('#look').scrollIntoView({block: 'center'}); true")
        shot("settings")
        cdp.call("Network.clearBrowserCache")
        cdp.events.clear()
        line = "document.querySelector('.day-title') && document.querySelector('.day-title').textContent"
        for n in (1, 2):
            open_at(f"{DATE}T11:40:00Z", ready=line, seen=False)
            got = [cdp.value("[!!document.querySelector('.skyhead'), !!document.querySelector('.day-range'), !!document.querySelector('.rg')]"), store("st.get('look')")]
            c.ok(got == [[True, True, False], "line"], f"Line stays after a reload ({n})", str(got))
        asked = cdp.value("performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\\/ring[^/]*$/.test(n))")
        c.ok(asked == [], "with the Line no ring file is asked for", str(asked))
        s = choose("ring")
        c.ok(s[0] == "Ring:true Line:false", "Settings: Ring again", str(s))
        c.ok(open_at(f"{DATE}T11:40:00Z") is not None and store("st.get('look')") == "ring", "Ring stays after a reload")
        # With words typed in Add, Today is kept while Settings is open: the new look is there on return, and so are the words.
        cdp.value("document.querySelector('.qa-text').focus(); true")
        cdp.call("Input.insertText", text="Half typed idea")
        for kind, sel, other in (("line", ".day-range", ".rg"), ("ring", ".rg-rows:not([hidden])", ".skyhead"), ("line", ".day-range", ".rg"), ("ring", ".rg-rows:not([hidden])", ".skyhead")):
            cdp.value("location.hash = '#/settings'; true")
            h.wait_for(cdp, "!!document.querySelector('#look [data-look-pick]')", timeout=20)
            cdp.value(f"document.querySelector('#look [data-look-pick={kind}]').click(); true")
            cdp.value("location.hash = '#/'; true")
            came = h.wait_for(cdp, f"!!document.querySelector('.today-hello {sel}')", timeout=8)
            h.settle(cdp, 500, 6000)
            got = cdp.value(f"[document.querySelectorAll('{other}').length, document.querySelector('.qa-text').value, document.querySelectorAll('.today-hello').length, document.querySelectorAll('.today-hello {sel}').length, document.querySelectorAll('.day-under > *').length, document.activeElement.id]")
            under = 1 if kind == "line" and width < 900 else 0
            c.ok(bool(came) and got[:5] == [0, "Half typed idea", 1, 1, under], f"typed words, then {kind} chosen: it shows on return and the words are kept", str(got))
            said = "Dinner with Maya and Tom" in sheet_top()
            c.ok(said == (kind == "line"), f"{kind}: today's events are in Now and Next only with the Line", str(sheet_top()))
            c.ok(got[5] == "page-title", "the focus is on the page's unseen title, as on a fresh visit", got[5])
            shot(f"typed-{kind}")
        # The same way out and back without a new look: no box round a heading, and Today is where it was.
        cdp.value("window.scrollTo(0, 0); location.hash = '#/news'; true")
        h.wait_for(cdp, "document.body.dataset.route === '/news'", timeout=8)
        h.settle(cdp, 400, 6000)
        cdp.value("location.hash = '#/'; true")
        h.wait_for(cdp, "document.body.dataset.route === '/' && document.querySelector('.rg-ring').clientWidth > 0", timeout=8)
        h.settle(cdp, 500, 6000)
        got = cdp.value("(() => { const a = document.activeElement; const b = a.getBoundingClientRect(); return [a.id, a.classList.contains('sr-only') && b.width <= 1, Math.round(window.scrollY), document.querySelector('.qa-text').value]; })()")
        c.ok(got == ["rg-h", True, 0, "Half typed idea"], "typed words, away and back: no box round Earlier, the ring in view, the words kept", str(got))
        shot("typed-back")
        v = cdp.value(SEE)
        c.ok(len(v["ev"]) == 7 and v["centre"][-1] == "Collect the parcel", "the ring that came back has the plans", str(v["centre"]))
        h.wait_for(cdp, "(async () => (await import('/js/lib/ring.js')).active() === 1)()", timeout=5)
        left = cdp.value("(async () => (await import('/js/lib/ring.js')).active())()", wait=True)
        c.ok(left == 1, "one ring is alive after the changes, not three", str(left))
        cdp.value("(() => { const q = document.querySelector('.qa-text'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); })(); true")
        store("(st.set('look', 'cube'), true)")
        open_at(f"{DATE}T11:40:00Z", ready=line, seen=False)
        c.ok(cdp.value("!!document.querySelector('.day-range') && !document.querySelector('.rg')") and store("st.get('look')") == "cube", "a look this release does not know shows the Line and is not overwritten")
        store("(st.set('look', 'ring'), true)")

        # 11. Offline: the pictures are in a store of their own and Today opens with the server gone.
        v = open_at(f"{DATE}T11:40:00Z")
        kept = h.wait_for(cdp, "caches.open('zimpost-sky').then((s) => s.keys()).then((k) => k.length === 5 && k.map((r) => new URL(r.url).pathname).join(' '))", timeout=25)
        c.ok(bool(kept), "the five pictures are saved on the phone", str(kept))
        names = cdp.value("(async () => { const out = []; for (const n of await caches.keys()) if (n !== 'zimpost-sky') for (const r of await (await caches.open(n)).keys()) if (r.url.includes('/img/sky/')) out.push(n); return out; })()", wait=True)
        c.ok(names == [], "and in no store that an update clears", str(names))
        h.wait_for(cdp, "navigator.serviceWorker.controller !== null", timeout=15)
        srv.close()
        cdp.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        v = open_at(f"{DATE}T20:30:00Z")  # a picture this page did not show yet
        c.ok(v is not None and v["light"] == "night" and v["pic"] and len(v["ev"]) == 7, "offline: the ring, its plans and the night picture", str([v["light"], v["pic"], len(v["ev"])] if v else cdp.value("[location.href, document.readyState, document.body ? document.body.innerText.slice(0, 300) : '']")))
        fits(v, "offline")
        scheme("light")
        dressed("offline", False)
        shot("offline")
        cdp.call("Network.emulateNetworkConditions", offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        srv = h.Server(Path(tmp) / "site")

        # 12. The ring's code, then its styles, cannot load: the Line, and the choice stays. (A new address: a new phone.)
        cdp.call("Network.setBypassServiceWorker", bypass=True)
        cdp.call("Network.setCacheDisabled", cacheDisabled=True)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        store("(st.set('look', 'ring'), true)")
        plans(USUAL)
        for path, what in (("*/js/lib/ring.js*", "code"), ("*/css/ring.css*", "styles")):
            cdp.call("Network.setBlockedURLs", urls=[path])
            open_at(f"{DATE}T11:40:00Z", ready=line, seen=False)
            got = cdp.value("(() => { const q = (s) => document.querySelectorAll(s).length; return [q('.rg'), q('.skyhead'), q('.day-range'), document.querySelector('.today-hello')?.dataset.look ?? '', document.querySelector('.today-hello')?.style.minHeight ?? 'no slot', document.querySelector('.day-title')?.textContent ?? '', location.href, document.readyState, document.querySelectorAll('.wcard').length, document.querySelector('.today-hello')?.innerHTML.slice(0, 200) ?? '']; })()")
            c.ok(got[:5] == [0, 1, 1, "", ""] and got[5] != "" and store("st.get('look')") == "ring", f"the ring's {what} cannot load: the Line shows, the choice stays", str(got))
        cdp.call("Network.setBlockedURLs", urls=[])
        # All the ring's files are asked for at once: with ring.js held, its styles and its modules are asked for too.
        # The list in today.js is the whole of what ring.js imports and the app does not load by itself.
        def graph(start):
            seen, todo = set(), [(h.ROOT / "site/js" / start).resolve()]
            while todo:
                f = todo.pop()
                if f in seen:
                    continue
                seen.add(f)
                for m in re.finditer(r"""(?:^|\n)\s*(?:import|export)\b[^'"`;]*?\bfrom\s*["'](\.[^"']+)["']""", f.read_text(encoding="utf-8")):
                    todo.append((f.parent / m.group(1)).resolve())
            return seen

        need = sorted(f.name for f in graph("lib/ring.js") - graph("app.js"))
        listed = re.search(r"const RING_FILES = \[([^\]]*)\]", (h.ROOT / "site/js/screens/today.js").read_text())
        listed = sorted(re.findall(r'"([^"]+)"', listed.group(1))) if listed else []
        c.ok(listed == [n for n in need if n != "ring.js"], "today.js lists every file of the ring", f"{need} {listed}")

        def held(path):
            """A new page with the files of `path` asked for and not answered."""
            cdp.call("Fetch.enable", patterns=[{"urlPattern": path}])
            turn[0] += 1
            cdp.events.clear()
            cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T11:40:00Z&off=7200&r={turn[0]}#/")

        def release():
            cdp.sleep(50)  # the held requests are among the events
            ids = [e["params"]["requestId"] for e in cdp.events if e.get("method") == "Fetch.requestPaused"]
            for i in ids:
                cdp.call("Fetch.continueRequest", requestId=i)
            cdp.call("Fetch.disable")
            return len(ids)

        stood_in = lambda: h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!document.querySelector('.day-range') && !!({line})", timeout=20)

        held("*/js/lib/ring.js*")
        more = ("/css/ring.css", "/js/lib/ring-calc.js", "/js/lib/ring-draw.js", "/js/lib/sky-photo.js")
        until = time.time() + 20
        while True:
            cdp.sleep(200)
            urls = [e["params"]["request"]["url"] for e in cdp.events if e.get("method") == "Network.requestWillBeSent"]
            missing = [n for n in more if not any(u.endswith(n) for u in urls)]
            if not missing or time.time() > until:
                break
        c.ok(not missing, "the ring's styles and modules are asked for while ring.js is still on the way", str(missing))
        release()

        # The same two files are asked for and never answer: the Line after a few seconds, and it stays. When they come
        # late to a page nobody touched, the ring takes its place.
        for path, what in (("*/js/lib/ring.js*", "code"), ("*/css/ring.css*", "styles")):
            t0 = time.time()
            held(path)
            came = stood_in()
            took = time.time() - t0
            c.ok(bool(came) and cdp.value("!document.querySelector('.rg') && !document.querySelector('.today-hello').dataset.look"), f"the ring's {what} never answer: the Line shows", f"{took:.1f} s")
            shot(f"stall-{what}")
            cdp.sleep(2000)
            c.ok("Dinner with Maya and Tom" in sheet_top(), f"the ring's {what} never answer: Now and Next have the events back", str(sheet_top()))
            c.ok(cdp.value("!document.querySelector('.rg') && !!document.querySelector('.day-range')") and store("st.get('look')") == "ring", f"{what} that never answer: the Line stays, the choice too")
            n = release()
            ring = h.wait_for(cdp, "!!document.querySelector('.rg-rows:not([hidden])') && !document.querySelector('.day-range')", timeout=15)
            c.ok("Dinner with Maya and Tom" not in sheet_top(), f"{what} that come late: no plan said twice", str(sheet_top()))
            c.ok(n > 0 and bool(ring) and cdp.value("document.querySelectorAll('.rg').length") == 1, f"{what} that come late to an untouched page: the ring shows", str(n))

        # Late to a page where words were typed: nothing moves and nothing is lost; the ring is there on the next visit.
        held("*/css/ring.css*")
        stood_in()
        cdp.value("document.querySelector('.qa-text').focus(); true")
        cdp.call("Input.insertText", text="Half typed idea")
        h.settle(cdp, 700, 8000)
        where = "(() => { const q = document.querySelector('.qa-text'); return [Math.round(q.getBoundingClientRect().top), Math.round(window.scrollY), q.value, document.activeElement === q]; })()"
        was = cdp.value(where)
        release()
        h.wait_for(cdp, "[...document.styleSheets].some((s) => (s.href || '').endsWith('/css/ring.css'))", timeout=10)
        cdp.sleep(1000)
        now = cdp.value(where)
        c.ok(was == now and was[2:] == ["Half typed idea", True] and cdp.value("!document.querySelector('.rg') && !!document.querySelector('.day-range')"), "a late ring moves nothing under typed words", f"{was} {now}")
        cdp.value("location.hash = '#/settings'; true")
        h.wait_for(cdp, "!!document.querySelector('#look [data-look-pick]')", timeout=20)
        cdp.value("location.hash = '#/'; true")
        ring = h.wait_for(cdp, "!!document.querySelector('.rg-rows:not([hidden])')", timeout=8)
        c.ok(bool(ring) and cdp.value("document.querySelector('.qa-text').value") == "Half typed idea", "and on the next visit the ring shows, the words kept")
        cdp.value("(() => { const q = document.querySelector('.qa-text'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); })(); true")
        cdp.call("Network.setBlockedURLs", urls=["*/img/sky/*"])
        v = open_at(f"{DATE}T11:40:00Z", seen=False)
        c.ok(v is not None and not v["pic"] and not cdp.value("!!document.querySelector('.rg-pic img')"), "a picture that cannot load: the colour of the sky, no broken picture")
        contrast("no picture")
        cdp.call("Network.setBlockedURLs", urls=[])
        # Each of the porcelain pictures in turn cannot load: the flat ring and the flat moon, whole.
        for name in SKIN_FILES:
            cdp.call("Network.setBlockedURLs", urls=[f"*/img/ring/{name}.webp*"])
            open_at(f"{DATE}T11:40:00Z")
            cdp.sleep(500)
            s = cdp.value(SKIN)
            c.ok(not s["on"] and s["day"] + s["night"] + s["light"] + s["faces"] + s["lift"] == 0 and s["flat"] >= 2, f"{name}.webp cannot load: the flat ring and moon", str(s))
        cdp.call("Network.setBlockedURLs", urls=[])
        # "Dark by the sun" switches the media rules before ring.css is in: the night body all the same, on a light phone.
        scheme("light")
        store("(st.set('sunDark', true), true)")
        open_at(f"{DATE}T18:40:00Z")
        dressed("dark by the sun, on a light phone", True)
        numbers("dark by the sun")
        store("(st.set('sunDark', false), true)")

        # 13. No town: a plain ring, the plans still on it, and the way to add one.
        cdp.value(day.NOPLACE, wait=True)
        v = open_at(f"{DATE}T11:40:00Z")
        c.ok(v["plain"] and v["light"] == "" and v["c3"] == "" and v["unit"] == "" and len(v["ev"]) == 7 and any("Add your town" in n for n in v["notes"]), "no town: a plain ring with every plan", f"{v['plain']} {v['notes']}")
        fits(v, "no town")
        shot("no-town")
        if width == 375:
            # Text at twice the size: the words may leave the ring, never the screen.
            cdp.call("Emulation.setDeviceMetricsOverride", width=188, height=406, deviceScaleFactor=2, mobile=True)
            v = open_at(f"{DATE}T11:40:00Z")
            c.ok(v["flow"] and not v["out"] and cdp.value("document.querySelector('.rg').getBoundingClientRect().right <= document.documentElement.clientWidth") and len(v["ev"]) == 7, "zoomed to 200 percent the words stand above the ring", f"{v['flow']} {v['sw']}/{v['W']} {v['out']}")
            shot("zoom")
        if width < 900:
            # A small phone (320) with text at twice the size, on both clocks: the time is no wider than the words' own column.
            cdp.call("Emulation.setDeviceMetricsOverride", width=160, height=350, deviceScaleFactor=2, mobile=True)
            cdp.value(day.PLACE + "(46.2, 6.14)", wait=True)
            for clock in ("24", "12"):
                store(f"(st.set('fmt', {{clock: '{clock}', date: 'dm', units: 'metric'}}), true)")
                v = open_at(f"{DATE}T09:40:00Z")
                size = cdp.value("(() => { const R = (e) => e.getBoundingClientRect(); const p = document.querySelector('.rg-clock'); const g = document.createRange(); g.selectNodeContents(p); return [R(g).width, R(p.parentElement).width, R(document.querySelector('.rg-ring')).width, parseFloat(getComputedStyle(p).fontSize)]; })()")
                c.ok(v["flow"] and not v["clipped"] and not v["out"] and size[0] <= size[1] + 0.5 and size[0] <= size[2] and size[3] >= 24, f"320 px at 200 percent, {clock} hour clock: the time fits", f"{size} {v['out']} {v['clipped']}")
                shot(f"zoom160-{clock}")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
