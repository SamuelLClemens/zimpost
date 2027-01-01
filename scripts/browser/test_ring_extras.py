#!/usr/bin/env python3
"""Headless Chrome: RING-3 on Today and in Settings at 375 x 812 (WIDTH=320), with a fixed clock and zone.

Run: python3 -I scripts/browser/test_ring_extras.py   (needs Chrome; SHOTS=dir saves screenshots)
Made-up plans and places, a stand-in weather answer and a stand-in for the phone's position; no network. Checks: nothing
asks for the position until the button is tapped; the tap saves a position rounded to about 1 km; a refusal and a time
limit are said in words; up to three other places stand with their own time, temperature and colour, also across the date
line, at a clock change, in a polar day and offline with their age; each switch takes its own thing off and all can be
off; the next plan stays on the first screen; no console errors, no sideways scroll.
"""
import base64
import http.server
import json
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_dayline as day
import test_news_screen as news
import test_ring as ring
import today_fixture as fx

# Each made-up place answers with its own zone. Calls are counted in sessionStorage.
ZONES = """(() => { const real = window.fetch;
  window.fetch = async (url, init) => { const r = await real(url, init); if (!String(url).startsWith('/api/weather')) return r;
    const body = JSON.parse(init.body); if (body.kind !== 'forecast') return r; const j = await r.clone().json();
    sessionStorage.setItem('calls', String(Number(sessionStorage.getItem('calls') || 0) + 1));
    j.timezone = body.lat < 0 ? 'Pacific/Auckland' : body.lon < -100 ? 'Pacific/Honolulu' : body.lat > 70 ? 'Arctic/Longyearbyen' : 'Europe/Zurich';
    return new Response(JSON.stringify(j), {status: 200}); }; })()"""
# The phone's position, made up. ?geo=denied or ?geo=slow answers with that error.
GEO = """(() => { const how = new URLSearchParams(location.search).get('geo'); window.__geo = [];
  Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {
    getCurrentPosition(yes, no, options) { window.__geo.push(options); setTimeout(() => how ? no({code: how === 'denied' ? 1 : 3}) : yes({coords: {latitude: 51.123456, longitude: -0.987654}}), 30); },
    watchPosition() { window.__geo.push('watch'); return 1; }, clearWatch() {} }}); })()"""
GENEVA = {"id": "pl-1", "name": "Geneva", "lat": 46.2, "lon": 6.14}
TOWNS = [{"id": "pl-2", "name": "Auckland", "lat": -36.85, "lon": 174.76}, {"id": "pl-3", "name": "Honolulu", "lat": 21.31, "lon": -157.86},
         {"id": "pl-4", "name": "A made-up town with a very long name <b>x</b>", "lat": 78.22, "lon": 15.65}, {"id": "pl-5", "name": "Fifth", "lat": 10.0, "lon": 10.0}]
SEE = """(() => { const r = document.querySelector('.rg'); const q = (s) => r.querySelector(s); const W = document.documentElement.clientWidth;
  const rows = [...r.querySelectorAll('.rg-place')]; const bar = document.querySelector('.tabbar').getBoundingClientRect().top;
  const seen = (s) => !!q(s) && q(s).getClientRects().length > 0;
  return {rows: rows.map((li) => [li.querySelector('.rg-pname').textContent, li.querySelector('time')?.textContent ?? '', li.querySelector('b')?.textContent ?? '', li.querySelector('small')?.textContent ?? '']),
    colours: [...new Set(rows.map((li) => getComputedStyle(li.querySelector('i')).backgroundColor))].length, markup: r.querySelectorAll('.rg-places b b, .rg-pname *').length,
    out: rows.filter((li) => [li, ...li.children].some((e) => e.getBoundingClientRect().right > W + 0.5 || e.getBoundingClientRect().left < -0.5)).length,
    sun: seen('.rg-c3 .rg-body'), moon: seen('.rg-c4 .rg-body'), temp: seen('.rg-unit'), sunline: r.querySelectorAll('.rg-under .rg-sunline').length, moonline: r.querySelectorAll('.rg-under .rg-moonline').length,
    temps: r.querySelectorAll('.rg-over .rg-temp, .rg-over [class*=temp]').length, sw: document.documentElement.scrollWidth, W,
    centreLow: Math.round(q('.rg-centre').getBoundingClientRect().bottom + scrollY), nextRow: q('.rg-row') ? Math.round(q('.rg-row').getBoundingClientRect().top + scrollY) : 0, bar: Math.round(bar)}; })()"""
DATE = "2026-12-31"


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"ring-extras-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-ringx-")
    h.build_release(Path(tmp) / "site")
    http.server.ThreadingHTTPServer.request_queue_size = 128
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        cdp.call("Network.enable")
        cdp.call("Emulation.setTouchEmulationEnabled", enabled=True)
        for src in (ring.ERRORS, news.STUB, fx.STUB, ring.ANSWERS, ZONES, GEO, day.ZONE, day.CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        turn = [0]

        def store(expr):
            return cdp.value("(async () => { const st = await import('/js/lib/store.js'); return " + expr + "; })()", wait=True)

        def places(items):
            store(f"(st.set('places', {json.dumps(items)}), true)")

        def go(at, off=3600, extra="", hash_="#/", ready="document.querySelector('.rg-rows:not([hidden])')", rows=0):
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?at={at}&off={off}{extra}&r={turn[0]}{hash_}")
            c.ok(h.wait_for(cdp, f"location.search.includes('&r={turn[0]}') && !!{ready}", timeout=60), f"the page is drawn ({hash_} {at})")
            h.settle(cdp, 700, 8000)
            cdp.sleep(450)
            if rows:
                h.wait_for(cdp, f"document.querySelectorAll('.rg-place time').length === {rows}", timeout=20)

        def today(at, rows=0, **kw):
            go(at, **kw)
            if rows:
                h.wait_for(cdp, f"document.querySelectorAll('.rg-place time').length === {rows}", timeout=20)
            return cdp.value(SEE)

        def shot(name):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"ring3-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        store("(st.set('fmt', {clock: '24', date: 'dm', units: 'metric'}), true)")
        cdp.value(ring.PLANS + f"({json.dumps(DATE)}, {json.dumps(ring.USUAL)})", wait=True)

        # 1. One town only: no rows, and nobody asked for the position.
        v = today(f"{DATE}T11:40:00Z")
        c.ok(v["rows"] == [] and v["sun"] and v["moon"] and v["temp"], "one town: no rows, sun, moon and temperature are on", str(v))
        c.ok(cdp.value("__geo.length") == 0, "Today does not ask for the position")

        # 2. Four more towns: three rows, their own times, across the date line.
        places([GENEVA, *TOWNS])
        v = today(f"{DATE}T11:40:00Z", rows=3)
        names = [r[0] for r in v["rows"]]
        c.ok(names == [t["name"] for t in TOWNS[:3]], "three other places, in the order of the list", str(names))
        c.ok([r[1] for r in v["rows"]] == ["Fri 00:40", "01:40", "12:40"], "each in its own time; past midnight names the day", str(v["rows"]))
        c.ok(all("°" in r[2] and not r[3] for r in v["rows"]), "each with its temperature, fresh", str(v["rows"]))
        c.ok(v["colours"] == 3 and v["markup"] == 0 and v["out"] == 0 and v["sw"] <= v["W"], "three colours, a typed name stays text, nothing off the page", str(v))
        c.ok(v["centreLow"] < v["bar"], "the next plan is on the first screen", f"{v['centreLow']} {v['nextRow']} {v['bar']}")
        kept = cdp.value("[localStorage.getItem('myday.placewx') || '', localStorage.getItem('myday.store')]")
        c.ok("Pacific/Auckland" in kept[0] and "Pacific/Auckland" not in kept[1], "their readings are kept apart from the saved setup")
        shot("all-on")
        before = cdp.value("Number(sessionStorage.getItem('calls'))")
        v = today(f"{DATE}T11:45:00Z", rows=3)
        c.ok(cdp.value("Number(sessionStorage.getItem('calls'))") == before, "within 15 minutes nothing is asked again", f"{before}")

        # The rows of other places follow the plans: the first plan row stands where it stands without them.
        first = "(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(); const row = q('.rg-row'); const ring = q('.rg-ring'); const rows = q('.rg-rows');" \
                " return {top: Math.round(row.top + scrollY), bottom: Math.round(row.bottom), ring: Math.round(ring.width), left: Math.round(rows.left), ringRight: Math.round(ring.right), H: innerHeight}; })()"
        for w, tall in ((375, 812), (375, 667), (320, 568), (1440, 900)):
            cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=tall, deviceScaleFactor=1, mobile=w < 900)
            store("(st.set('ringPlaces', false), true)")
            today(f"{DATE}T11:40:00Z")
            without = cdp.value(first)
            store("(st.remove('ringPlaces'), true)")
            today(f"{DATE}T11:40:00Z", rows=3)
            got = cdp.value(first)
            c.ok(got["top"] == without["top"] and got["ring"] == without["ring"], f"{w}x{tall}: the places move neither the first plan row nor the ring", f"{without} {got}")
            if w >= 900:
                c.ok(got["left"] >= got["ringRight"] and got["bottom"] <= got["H"], "wide: plans beside the ring, the first row on screen", str(got))
            shot(f"layout-{w}x{tall}")
        cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=812, deviceScaleFactor=1, mobile=True)

        # 3. Offline: the kept readings, with their age.
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source="if (location.search.includes('off_line=1')) Object.defineProperty(navigator, 'onLine', {get: () => false});")
        v = today(f"{DATE}T14:40:00Z", rows=3, extra="&off_line=1")
        c.ok(len(v["rows"]) == 3 and all(r[2] and r[3].endswith("old") for r in v["rows"]), "offline: each reading says how old it is", str(v["rows"]))
        shot("offline")

        # 4. A clock change (2027-03-28 in Europe) and a polar day.
        places([GENEVA, TOWNS[2]])
        v = today("2027-03-28T00:59:00Z", rows=1)
        a = v["rows"][0][1] if v["rows"] else ""
        v = today("2027-03-28T01:01:00Z", rows=1, off=7200)
        c.ok([a, v["rows"][0][1] if v["rows"] else ""] == ["01:59", "03:01"], "the town's clock jumps with the clock change", f"{a} {v['rows']}")
        places([TOWNS[2], GENEVA])
        v = today("2027-06-21T10:00:00Z", rows=1, off=7200)
        c.ok(v["sun"] and v["sunline"] == 1, "a polar day draws the sun's path whole", str(v))
        shot("polar")

        # 5. Each switch, in Settings, then all off.
        places([GENEVA, *TOWNS])
        go(f"{DATE}T11:40:00Z", hash_="#/settings", ready="document.querySelector('[data-ring]')")
        c.ok(cdp.value("[...document.querySelectorAll('[data-ring]')].map((e) => e.checked)") == [True] * 4, "the four switches are on at first")
        cdp.value("document.querySelector('[data-ring=ringMoon]').click(); true")
        v = today(f"{DATE}T11:40:00Z", rows=3)
        c.ok(not v["moon"] and v["moonline"] == 0 and v["sun"] and v["temp"] and len(v["rows"]) == 3, "the moon off takes only the moon", str(v))
        go(f"{DATE}T11:40:00Z", hash_="#/settings", ready="document.querySelector('[data-ring]')")
        cdp.value("for (const e of document.querySelectorAll('[data-ring]')) if (e.checked) e.click(); true")
        v = today(f"{DATE}T11:40:00Z")
        c.ok(not v["sun"] and not v["moon"] and not v["temp"] and v["sunline"] == 0 and v["rows"] == [] and v["sw"] <= v["W"], "all off: no sun, moon, temperature or places", str(v))
        shot("all-off")
        store("(['ringSun', 'ringMoon', 'ringTemp', 'ringPlaces'].forEach((k) => st.remove(k)), true)")

        # 6. My location: only after the tap, rounded; a refusal and a time limit in words.
        places([GENEVA])
        tap = "document.querySelector('#pl-here').click(); true"
        said = "document.querySelector('#status').textContent"
        for how, word in (("denied", "not allowed"), ("slow", "did not answer")):
            go(f"{DATE}T11:40:00Z", extra=f"&geo={how}", hash_="#/settings", ready="document.querySelector('#pl-here')")
            c.ok(cdp.value("__geo.length") == 0, "Settings does not ask for the position")
            cdp.value(tap)
            c.ok(h.wait_for(cdp, f"{said}.includes({json.dumps(word)})", timeout=10), f"{how}: said in words", cdp.value(said))
        c.ok(store("st.get('places').length") == 1, "and nothing is saved")
        go(f"{DATE}T11:40:00Z", hash_="#/settings", ready="document.querySelector('#pl-here')")
        cdp.value(tap)
        h.wait_for(cdp, f"{said}.includes('Added')", timeout=10)
        got = store("st.get('places')")
        c.ok(len(got) == 2 and got[1]["name"] == "My location" and (got[1]["lat"], got[1]["lon"]) == (51.12, -0.99), "the tap saves My location, rounded", str(got))
        asked = cdp.value("__geo")
        c.ok(len(asked) == 1 and asked[0]["enableHighAccuracy"] is False, "asked once, without high accuracy", str(asked))
        c.ok(not cdp.value("Object.values(localStorage).some((x) => x.includes('51.123') || x.includes('0.9876'))"), "the exact position is stored nowhere")
        shot("settings")
        # News never looks up My location: neither the News screen nor the News card.
        for hash_, ready in (("#/news", "document.querySelector('[data-tab=places]')"), ("#/c/c-news", "document.querySelector('.wcard')")):
            go(f"{DATE}T11:40:00Z", hash_=hash_, ready=ready)
            if hash_ == "#/news":
                cdp.value("document.querySelector('[data-tab=places]').click(); true")
            asked_for = "window.__reqs.filter((r) => r[0].startsWith('/api/place')).map((r) => JSON.parse(r[1]).place)"
            c.ok(h.wait_for(cdp, f"{asked_for}.includes('Geneva')", timeout=20), f"control: {hash_} looks up a typed town", str(cdp.value(asked_for)))
            cdp.sleep(7000)
            c.ok("My location" not in cdp.value(asked_for), f"{hash_} never looks up My location", str(cdp.value(asked_for)))
        # Removing it takes its weather reading off the phone.
        keys = "(async () => JSON.stringify(await (await import('/js/lib/pieces.js')).allRecords()) + (localStorage.getItem('myday.placewx') || ''))()"
        go(f"{DATE}T11:40:00Z", rows=1)
        h.wait_for(cdp, "(localStorage.getItem('myday.placewx') || '').includes('51.12')", timeout=20)
        c.ok("51.12,-0.99" in cdp.value(keys, wait=True), "control: its reading is on the phone")
        cdp.value("(async () => { const p = await import('/js/lib/places.js'); await p.remove(p.list().find((x) => x.here).id); return true; })()", wait=True)
        c.ok("51.12,-0.99" not in cdp.value(keys, wait=True), "a removed place leaves no reading")
        go(f"{DATE}T11:40:00Z", hash_="#/privacy", ready="document.body.textContent.includes('Add my location')")
        errors = cdp.value("window.__err")
        c.ok(errors == [], "no console errors", str(errors))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    sys.exit(c.finish())


if __name__ == "__main__":
    main()
