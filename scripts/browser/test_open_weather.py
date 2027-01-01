#!/usr/bin/env python3
"""Headless Chrome: weather on a phone with no app key (WX-OPEN), at 375 x 812 (WIDTH=1440 for the desktop).

Run: python3 -I scripts/browser/test_open_weather.py   (needs Chrome; SHOTS=dir saves screenshots)
A clean profile, a made-up town and key and a stand-in for /api/weather; no network. Checks: a town typed in Settings is
looked up with no app key header; switched off, each limit (minute, hour, next day), offline and a refused key each say so; with an answer Today and the
weather card show the weather from one model; the privacy page says what the server keeps; no sideways scroll.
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

# Installed after the Today fixture, so `real` answers a good forecast; without a key header only one model is left in it.
KEYLESS = """(() => { const real = window.fetch;
  window.__wx = [];   // every weather call: [kind, carried an app key header]
  window.fetch = async (url, init) => {
    if (!String(url).startsWith('/api/weather')) return real(url, init);
    const body = JSON.parse(init.body), keyed = Object.keys(init.headers).some((n) => n.toLowerCase() === 'x-app-key');
    window.__wx.push([body.kind, keyed]);
    const say = (status, data) => new Response(JSON.stringify(data), {status});
    const mode = sessionStorage.getItem('wxmode') || 'ok';
    if (keyed) return say(401, {error: 'unauthorized'});
    if (mode === 'offline') throw new TypeError('offline');
    const limit = {minute: [429, 'rate_limited'], hour: [429, 'rate_limited'], day: [503, 'weather_full']}[mode];
    if (limit) return say(limit[0], {error: limit[1], retry: mode});
    if (mode !== 'ok') return say(503, {error: 'weather_' + mode});
    if (body.kind === 'geo') return say(200, {place: {name: 'Sampleville', region: 'Testland', country: 'Nowhere', lat: 10.12, lon: 20.43}});
    if (body.kind !== 'forecast') return say(200, {});
    const data = await (await real(url, init)).json();
    for (const group of [data.hourly, data.daily]) for (const k of Object.keys(group)) if (k !== 'time' && !k.endsWith('_gfs_seamless')) delete group[k];
    return say(200, data);
  }; })()"""
SETUP = """(async () => {
  (await import('/js/lib/store.js')).set('lastExport', (await import('/js/lib/download.js')).stamp());
  const s = await import('/js/lib/secrets.js'); await s.ready(); await s.setAppKey('');
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'full', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('glance'), mk('weather')]});
  return true;
})()"""
CARD = "(document.querySelector('.page:not([hidden]) .wcard[data-type=weather]')?.textContent || '')"
GAP = "(document.querySelector('.rg-gap:not([hidden])')?.innerText || '')"


def main():
    width = int(os.environ.get("WIDTH", "375"))
    c = h.Checks(f"open-weather-{width}")
    tmp = tempfile.mkdtemp(prefix="zp-openwx-")
    h.build_release(Path(tmp) / "site")
    http.server.ThreadingHTTPServer.request_queue_size = 128
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 812)
    try:
        for src in (ring.ERRORS, news.STUB, fx.STUB, KEYLESS):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        turn = [0]

        def go(mode, route, ready):
            cdp.value(f"sessionStorage.setItem('wxmode', '{mode}')")
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?r={turn[0]}#{route}")
            h.wait_for(cdp, f"location.search.includes('r={turn[0]}') && !!({ready})", timeout=40)
            h.settle(cdp, 900, 10000)

        def seen(name):
            c.ok(cdp.value("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), f"{name}: no sideways scroll")
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"open-weather-{name}-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        # 1. A town typed in Settings is looked up without a key.
        go("ok", "/settings", "document.querySelector('#city')")
        cdp.value("(() => { const i = document.querySelector('#city'); i.value = 'Sampleville'; i.dispatchEvent(new Event('input', {bubbles: true})); document.querySelector('#places button[type=submit]').click(); return true; })()")
        added = h.wait_for(cdp, "JSON.stringify(localStorage).includes('Sampleville')", timeout=20)
        c.ok(bool(added), "the typed town is added with no app key")
        c.ok(cdp.value("window.__wx.some((x) => x[0] === 'geo') && window.__wx.every((x) => !x[1])"), "the lookup carries no app key header", str(cdp.value("window.__wx")))

        # 2. Faults first: an answer would store a reading.
        for mode, words, gap in (("off", "switched off", "switched off"), ("minute", "in a minute", "in a minute"), ("hour", "in an hour", "in an hour"), ("day", "tomorrow", "tomorrow"), ("offline", "offline", None)):
            go(mode, "/", f"{CARD}.toLowerCase().includes('{words}')")
            c.ok(words in cdp.value(CARD).lower(), f"{mode}: the weather card says why", cdp.value(CARD))
            if gap:
                c.ok(h.wait_for(cdp, f"{GAP}.includes('{gap}')", timeout=20), f"{mode}: Today says why", cdp.value(GAP))
            seen(mode)

        # 3. A key the server refuses is still said as such.
        cdp.value("(async () => { await (await import('/js/lib/secrets.js')).setAppKey('wrong-test'); return true; })()", wait=True)
        go("ok", "/", f"{GAP}.includes('did not accept')")
        c.ok("did not accept the app key" in cdp.value(GAP), "a refused key: Today says so", cdp.value(GAP))
        seen("wrong-key")
        cdp.value("(async () => { await (await import('/js/lib/secrets.js')).setAppKey(''); return true; })()", wait=True)

        # 4. With an answer the weather is there, from one model.
        go("ok", "/", "document.querySelector('.rg-unit')?.getClientRects().length")
        c.ok(cdp.value("!!document.querySelector('.rg-unit')?.getClientRects().length"), "Today shows the temperature")
        h.wait_for(cdp, "!!document.querySelector('.page:not([hidden]) .wcard[data-type=weather] [data-act=more]')", timeout=20)
        cdp.value("document.querySelector('.page:not([hidden]) .wcard[data-type=weather] [data-act=more]').click()")
        c.ok(h.wait_for(cdp, f"{CARD}.includes('Forecast from one model, NOAA GFS.')", timeout=20), "the weather card says one model", cdp.value(CARD))
        c.ok(cdp.value("!document.querySelector('.page:not([hidden]) .wcard[data-type=weather] [data-source]')"), "with one model there is no choice of model")
        c.ok(cdp.value("window.__wx.length > 0 && window.__wx.every((x) => !x[1])"), "no call carries an app key header", str(cdp.value("window.__wx")))
        seen("ok")

        # 5. The privacy page says what is kept.
        go("ok", "/privacy", "document.body.innerText.includes('Privacy')")
        text = cdp.value("document.body.innerText")
        c.ok("without an app key" in text and "scrambled code" in text and "No address and no place is stored there" in text, "privacy page: the daily use count is named")
        seen("privacy")
        errs = cdp.value("window.__err.filter((e) => !/weather|offline|401|503/i.test(e))")
        c.ok(not errs, "no page error", str(errs))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
