#!/usr/bin/env python3
"""Headless Chrome: the sky pictures a person can choose in Settings (HR-2), at 375 x 812 (WIDTH=320 or 1440).

Run: python3 -I scripts/browser/test_sky_choice.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
A made-up place and a stand-in weather answer; no network. Checks: with nothing chosen the ring and the Line show the
pictures they showed before; Settings offers the usual one and four pictures for sunset and for night, 44 px targets,
all pictures load, no sideways scroll; a choice shows in the ring and in the Line, stays after a reload, and is the one
saved for offline; with the lake at sunset, dawn takes the valley; a Today kept for typed words is drawn with the new
picture and keeps the words; "Usual" brings the old pictures back; white words keep 4.5:1 on every choice.
"""
import base64
import json
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import pixels
import test_dayline as day
import test_news_screen as news
import test_ring as ring
import today_fixture as fx

DATE = "2026-10-15"
DAWN, SUNSET, NIGHT = f"{DATE}T05:35:00Z", f"{DATE}T16:40:00Z", f"{DATE}T20:30:00Z"   # Geneva, made-up place
CHOICES = {"sunset": ["sunset-denali", "sky-sunset", "sunset-lake", "sunset-valley"], "night": ["night-tatra", "sky-night", "night-joshua"]}
KEPT = "caches.open('zimpost-sky').then((s) => s.keys()).then((k) => k.map((r) => new URL(r.url).pathname.split('/').pop()).sort().join(' '))"
CARD = """(() => { const card = document.querySelector('#skypic'); const b = [...card.querySelectorAll('.sky-opt')];
  return {pressed: b.filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => e.dataset.skyLight + ':' + (e.dataset.skyPick || 'usual')), n: b.length,
    small: b.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).length, unnamed: b.filter((e) => !e.textContent.trim()).length,
    broken: [...card.querySelectorAll('img')].filter((i) => !(i.complete && i.naturalWidth > 0)).length,
    status: card.querySelector('#sky-status').textContent, row: document.querySelector('.set-row[data-go=skypic] .set-value').textContent,
    sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth}; })()"""


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"sky-choice-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-sky-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900 if width >= 900 else 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        for src in (ring.ERRORS, news.STUB, fx.STUB, ring.ANSWERS, day.ZONE, day.CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        # One plan late in the day: with nothing planned the ring writes no words in its middle, and these are measured.
        cdp.value(ring.PLANS + f"({json.dumps(DATE)}, {json.dumps([['23:00', '23:30', 'Made-up call']])})", wait=True)
        turn = [0]

        def store(expr):
            return cdp.value("(async () => { const st = await import('/js/lib/store.js'); return " + expr + "; })()", wait=True)

        def shot(name):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"sky-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        def shown(selector, want):
            """The file of the one picture in place, once `want` is there (else what is there after the wait)."""
            read = f"(() => {{ const i = document.querySelector('{selector} img[data-on]'); return i && i.naturalWidth ? i.getAttribute('src').split('/').pop() : ''; }})()"
            h.wait_for(cdp, f"{read} === '{want}.jpg'", timeout=15)
            return cdp.value(read)

        def today(at, look, want):
            store(f"(st.set('look', '{look}'), true)")
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off=7200&r={turn[0]}#/")
            h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!document.querySelector('.rg-pic, .skyhead')", timeout=25)
            got = shown(".rg-pic" if look == "ring" else ".skyhead-pic", want)
            h.settle(cdp, 700, 8000)
            cdp.sleep(750)  # the picture fades in
            return got

        def both(label, at, ring_want, line_want):
            for look, want in (("ring", ring_want), ("line", line_want)):
                got = today(at, look, want)
                c.ok(got == f"{want}.jpg", f"{label}, {look}: {want}", got)

        def go(hash_):
            cdp.value(f"location.hash = '{hash_}'; true")
            h.settle(cdp, 500, 8000)

        def card():
            h.wait_for(cdp, "!!document.querySelector('#skypic')", timeout=15)
            cdp.value("document.querySelectorAll('#skypic img').forEach((i) => { i.loading = 'eager'; }); true")
            h.wait_for(cdp, "[...document.querySelectorAll('#skypic img')].every((i) => i.complete && i.naturalWidth > 0)", timeout=20)
            return cdp.value(CARD)

        def pick(light, name):
            cdp.value(f"document.querySelector('.sky-opt[data-sky-light=\"{light}\"][data-sky-pick=\"{name}\"]').click(); true")
            h.settle(cdp, 300, 5000)

        def contrast(look, label):
            cdp.value("window.scrollTo(0, 0); true")
            words = ".rg-centre p, .rg-centre small" if look == "ring" else ".skyhead .today-kick, .skyhead .today-date"
            boxes = cdp.value(f"[...document.querySelectorAll('{words}')].map((p) => {{ const g = document.createRange(); g.selectNodeContents(p); const b = g.getBoundingClientRect(); return {{x: b.left, y: b.top + scrollY, width: b.width, height: b.height, scale: 1}}; }})")
            seen = []
            for colour in ("black", "white", "transparent"):
                cdp.value(f"for (const e of document.querySelectorAll('{words}')) e.style.setProperty('color', '{colour}', 'important'); true")
                cdp.sleep(120)
                seen.append([pixels.decode(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", clip=b)["data"])) for b in boxes])
            cdp.value(f"for (const e of document.querySelectorAll('{words}')) e.style.removeProperty('color'); true")
            worst = min((pixels.ratio_white(ring.behind(*w)) for w in zip(*seen)), default=0)
            c.ok(worst >= 4.5, f"{label}, {look}: white words keep 4.5:1", f"{worst:.2f}")

        # 1. Nobody chose: each look has the picture it had before.
        both("nothing chosen, sunset", SUNSET, "sunset-denali", "sky-sunset")
        both("nothing chosen, night", NIGHT, "night-tatra", "sky-night")

        # 2. Settings.
        go("#/settings")
        v = card()
        c.ok(v["n"] == 9 and v["pressed"] == ["sunset:usual", "night:usual"] and v["row"] == "Usual", "Settings: the usual one and the pictures for each, the usual one chosen", str(v))
        c.ok(v["small"] == 0 and v["unnamed"] == 0 and v["broken"] == 0 and v["sw"] <= v["W"], "every choice has a name, its picture and 44 px; no sideways scroll", str(v))
        cdp.value("document.querySelector('#skypic').scrollIntoView(); true")
        cdp.sleep(300)
        shot("settings")
        pick("night", "night-joshua")
        pick("sunset", "sunset-lake")
        v = card()
        c.ok(v["pressed"] == ["sunset:sunset-lake", "night:night-joshua"] and v["row"] == "Your choice" and v["status"] == "Saved. Sunset: Pink lake.", "the choice is marked, named and said", str(v))
        shot("settings-chosen")

        # 3. The choice in both looks, after a reload, and saved for offline.
        both("chosen, night", NIGHT, "night-joshua", "night-joshua")
        both("chosen, sunset", SUNSET, "sunset-lake", "sunset-lake")
        got = today(DAWN, "ring", "sunset-valley")
        c.ok(got == "sunset-valley.jpg", "the lake at sunset: dawn takes the valley", got)
        today(NIGHT, "ring", "night-joshua")
        want = " ".join(sorted(["sky-day.jpg", "sky-sunrise.jpg", "sunset-lake.jpg", "sunset-valley.jpg", "night-joshua.jpg"]))
        h.wait_for(cdp, f"(async () => (await {KEPT}) === '{want}')()", timeout=25)
        kept = cdp.value(KEPT, wait=True)
        c.ok(kept == want, "the chosen pictures are saved on the phone, the replaced ones are not", str(kept))

        # 4. Every choice keeps the words readable.
        for light, names in CHOICES.items():
            for name in names:
                for look in ("ring", "line"):
                    store(f"(st.set('skyPick', {{{light}: '{name}'}}), true)")
                    got = today(SUNSET if light == "sunset" else NIGHT, look, name)
                    c.ok(got == f"{name}.jpg", f"{name}, {look}: shown", got)
                    contrast(look, name)
                    if name in ("night-joshua", "sunset-valley"):
                        shot(f"{look}-{name}")

        # 5. A Today kept for typed words is drawn again with the new picture.
        for look, was, new in (("ring", "night-tatra", "night-joshua"), ("line", "sky-night", "night-tatra")):
            store("(st.set('skyPick', {}), true)")
            today(NIGHT, look, was)
            h.wait_for(cdp, "!!document.querySelector('.qa-text')", timeout=15)
            cdp.value("(() => { const q = document.querySelector('.qa-text'); q.value = 'Half typed idea'; q.dispatchEvent(new Event('input', {bubbles: true})); })(); true")
            go("#/settings")
            card()
            pick("night", new)
            go("#/")
            got = shown(".rg-pic" if look == "ring" else ".skyhead-pic", new)
            words = cdp.value("document.querySelector('.qa-text').value")
            c.ok(got == f"{new}.jpg" and words == "Half typed idea", f"{look}: a kept Today takes the new picture and keeps the words", f"{got} {words}")
            cdp.value("(() => { const q = document.querySelector('.qa-text'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); })(); true")

        # 6. Back to the usual ones.
        go("#/settings")
        card()
        pick("night", "")
        pick("sunset", "")
        v = card()
        c.ok(v["pressed"] == ["sunset:usual", "night:usual"] and v["row"] == "Usual", "Usual chosen again", str(v))
        both("usual again, sunset", SUNSET, "sunset-denali", "sky-sunset")
        both("usual again, night", NIGHT, "night-tatra", "sky-night")
        errors = cdp.value("window.__err")
        c.ok(errors == [], "no console errors on the last page", json.dumps(errors))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
