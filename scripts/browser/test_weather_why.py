#!/usr/bin/env python3
"""Headless Chrome: Today says why there is no weather, at 375 x 812 (WIDTH=320), in the ring and the line looks.

Run: python3 -I scripts/browser/test_weather_why.py   (needs Chrome; SHOTS=dir saves screenshots)
A made-up place and key and a stand-in weather answer; no network. Checks: without an app key, weather switched off or
busy (503), a refused key (401) and a provider fault (502) each look shows its own plain line with a link to the right Settings section, whole, uncovered and
44 px high; the tap lands on that section; temperature off brings no temperature back; a weather card hidden from Home
says nothing; a working answer shows no line.
"""
import base64
import http.server
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import test_ring as ring
import today_fixture as fx

# sessionStorage.wxfail holds the fault every weather call is answered with; empty: the fixture answers.
FAULT = """(() => { const real = window.fetch;
  const FAULTS = {off: [503, 'weather_off'], full: [503, 'weather_full', 'day'], badkey: [401, 'unauthorized'], down: [502, 'fetch_failed']};
  window.fetch = async (url, init) => { const f = FAULTS[sessionStorage.getItem('wxfail')];
    if (f && String(url).startsWith('/api/weather')) return new Response(JSON.stringify({error: f[1], retry: f[2]}), {status: f[0]});
    return real(url, init); }; })()"""
SEE = """((sel) => { const el = document.querySelector(sel); const seen = !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  const all = document.querySelector('.today-hello').innerText + ' ' + [...document.querySelectorAll('.day-wx')].map((e) => e.innerText).join(' ');
  const a = seen ? el.querySelector('a') : null;
  if (!a) return {seen: false, all};
  a.scrollIntoView({block: 'nearest'});
  const W = document.documentElement.clientWidth; const b = a.getBoundingClientRect(), p = el.getBoundingClientRect();
  const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  return {seen: true, all, text: el.innerText.replace(/\\s+/g, ' ').trim(), link: a.innerText, tall: Math.round(b.height), covered: !(hit && a.contains(hit)),
    out: p.left < -0.5 || p.right > W + 0.5 || b.left < -0.5 || b.right > W + 0.5, cut: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
    sw: document.documentElement.scrollWidth, W}; })"""
LANDED = """((id) => { const c = document.getElementById(id); if (!c || !c.getClientRects().length) return false; const b = c.getBoundingClientRect();
  return location.hash === '#/settings' && b.top > -2 && b.top < innerHeight / 2 && !c.querySelector('.fold-h[aria-expanded=false]'); })"""
WANT = {"off": ("without an app key is switched off", "appkey"), "full": ("Try again tomorrow", "appkey"), "badkey": ("did not accept the app key", "appkey"), "down": ("weather service is not answering", "places")}


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"weather-why-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-wxwhy-")
    h.build_release(Path(tmp) / "site")
    http.server.ThreadingHTTPServer.request_queue_size = 128
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        for src in (ring.ERRORS, news.STUB, fx.STUB, FAULT):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value("sessionStorage.setItem('wxfail', 'down')")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        turn = [0]

        def run(body):
            return cdp.value("(async () => { " + body + "; return true; })()", wait=True)

        def today(look, state):
            run(f"(await import('/js/lib/store.js')).set('look', '{look}')")
            key = "" if state in ("off", "full") else "k-test"
            run(f"const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('{key}')")
            cdp.value("sessionStorage.setItem('wxfail', '%s')" % state)
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?r={turn[0]}#/")
            drawn = ".rg-rows:not([hidden])" if look == "ring" else ".today-hello .day"
            c.ok(h.wait_for(cdp, f"location.search.includes('r={turn[0]}') && !!document.querySelector('{drawn}')", timeout=40), f"Today is drawn ({look}, {state})")
            h.settle(cdp, 900, 10000)

        sel = {"ring": ".rg-gap", "line": ".day-wx-say"}
        texts = {}
        # Faults first: a working answer would store a reading.
        for look in ("ring", "line"):
            for state, (words, section) in WANT.items():
                today(look, state)
                h.wait_for(cdp, f"(document.querySelector('{sel[look]}')?.innerText || '').includes('{words}')", timeout=20)
                h.settle(cdp, 600, 8000)
                v = cdp.value(f"{SEE}('{sel[look]}')")
                if os.environ.get("SHOTS"):
                    Path(os.environ["SHOTS"], f"why-{look}-{state}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
                c.ok(v.get("seen") and words in v.get("text", ""), f"{look}, {state}: the reason is on screen", str(v))
                if not v.get("seen"):
                    continue
                texts[state] = v["text"]
                c.ok(not v["out"] and not v["cut"] and not v["covered"] and v["sw"] <= v["W"], f"{look}, {state}: whole and uncovered", str(v))
                c.ok(v["tall"] >= 44, f"{look}, {state}: the link is 44 px high", str(v))
                c.ok("No weather reading yet" not in v["all"], f"{look}, {state}: no second, vaguer note", v["all"])
                cdp.value(f"document.querySelector('{sel[look]} a').click()")
                c.ok(h.wait_for(cdp, f"{LANDED}('{section}')", timeout=20), f"{look}, {state}: the link lands on Settings, {section}")
        c.ok(len(set(texts.values())) == 4, "four different reasons", str(texts))

        # The switches. Temperature off: the reason stays, no temperature comes back. Card hidden: nothing is said.
        run("(await import('/js/lib/store.js')).set('ringTemp', false)")
        today("ring", "down")
        c.ok(h.wait_for(cdp, "!!document.querySelector('.rg-gap:not([hidden])')", timeout=20), "temperature off: the reason stays")
        c.ok(cdp.value("!document.querySelector('.rg-unit').getClientRects().length"), "temperature off: no temperature is shown")
        run("(await import('/js/lib/store.js')).remove('ringTemp')")
        run("const l = await import('/js/lib/layout.js'); l.update('c-weather', {hidden: true})")
        for look in ("ring", "line"):
            today(look, "off")
            v = cdp.value(f"{SEE}('{sel[look]}')")
            c.ok("switched off" not in v["all"], f"{look}: a hidden weather card says nothing", str(v))
        run("const l = await import('/js/lib/layout.js'); l.update('c-weather', {hidden: false})")

        # A working answer: no reason, the weather is there.
        today("ring", "ok")
        c.ok(h.wait_for(cdp, "!!document.querySelector('.rg-unit')?.getClientRects().length && !document.querySelector('.rg-c2[data-wait]')", timeout=20), "with an answer the temperature is shown")
        c.ok(cdp.value("!document.querySelector('.rg-gap').getClientRects().length"), "with an answer no reason is shown")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
