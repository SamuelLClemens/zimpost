#!/usr/bin/env python3
"""FRESH-1: what is fetched again on a return to Today, at 375 px. Returns after 5 minutes, 1 hour and 1 day,
a provider that fails, a phone that is offline and comes back, and typing held through a return.
No network: stand-ins answer /api/*; symbols, places and the key are made up.
Run: python3 -I scripts/browser/test_fresh.py   (needs Chrome; CHROME=path to override)
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import test_stocks_page as stocks
import today_data as data
import today_fixture as fx

# The outermost stand-in: records each /api/ call by name, can fail them all, and can move the page's clock on.
STUB = """(() => {
  window.__api = [];
  const inner = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/')) {
      const b = init && init.body ? JSON.parse(init.body) : {};
      // Only the readings are counted; the diary, holidays and place photos are fetched as before.
      const name = u.slice(5);
      if (['weather', 'stocks', 'news', 'places'].includes(name)) window.__api.push(name + (b.kind ? ':' + b.kind : ''));
      if (sessionStorage.getItem('zpOffline') === '1') throw new TypeError('offline');
      if (sessionStorage.getItem('zpDown') === '1') return new Response(JSON.stringify({error: 'rate_limited'}), {status: 429});
      if (b.kind === 'marine') return new Response(JSON.stringify({current: {}}), {status: 200});   // an inland place
      if (u.startsWith('/api/places')) return new Response(JSON.stringify({articles: []}), {status: 200});
    }
    return inner(url, init);
  };
})()"""

# Moves Date.now() and new Date() on by the given milliseconds, as time away from the app does.
LATER = """((ms) => { const D = Date, at = () => D.now() + ms; window.Date = new Proxy(D, {
  construct: (T, a) => (a.length ? new T(...a) : new T(at())), apply: () => new D(at()).toString(),
  get: (T, k) => (k === 'now' ? at : Reflect.get(T, k)) }); return true; })(%d)"""

BACK = "document.dispatchEvent(new Event('visibilitychange')); true"
MIN = 60000


def calls(cdp):
    return cdp.value("window.__api.splice(0)") or []


def tile(cdp):
    return cdp.value("(() => { const x = [...document.querySelectorAll('a, button')].find((e) => e.textContent.includes('SAMPLE')); return x ? x.textContent : ''; })()")


def back_after(cdp, minutes):
    calls(cdp)
    cdp.value(LATER % (minutes * MIN))
    cdp.value(BACK)
    h.settle(cdp, quiet=800)
    return sorted(set(calls(cdp)))


def main():
    c = h.Checks("fresh-375")
    with tempfile.TemporaryDirectory() as tmp:
        h.build_release(Path(tmp) / "site")
        srv = h.Server(Path(tmp) / "site")
        chrome, profile, cdp = h.start_chrome(375, 812)
        try:
            for source in (fx.STUB, news.STUB, stocks.STUB, STUB):
                cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)

            def load():
                cdp.call("Page.navigate", url=srv.url)
                h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
                h.settle(cdp, quiet=1200)

            load()
            # The stocks setup stores its own readings and layout; the Today layout (with weather) then replaces it.
            for js in (stocks.SETUP, fx.SETUP, data.SEED):
                c.ok(cdp.value(js, wait=True) is True, "seeded")
            cdp.value("(async () => { const st = await import('/js/lib/store.js'); const l = st.get('layout'); l.cards.splice(2, 0, {cid: 'c-stocks', pieceId: null, type: 'stocks', collapsed: false, size: 'full', span: 1, config: {}}); st.set('layout', l); return true; })()", wait=True)
            load()

            got = back_after(cdp, 5)
            c.ok(got == ["stocks"], "after 5 min only stocks fetch", str(got))
            text = cdp.value("document.body.innerText")
            c.ok("SAMPLEA" in text, "after 5 min the readings show")
            got = back_after(cdp, 60)
            c.ok({"stocks", "news", "weather:forecast"} <= set(got), "after 1 h stocks, news and weather fetch", str(got))
            got = back_after(cdp, 24 * 60)
            c.ok({"stocks", "news", "weather:forecast", "weather:air"} <= set(got), "after 1 day everything fetches", str(got))
            c.ok(cdp.value("document.documentElement.scrollWidth <= 375") is True, "no sideways scroll at 375")

            cdp.value("sessionStorage.setItem('zpDown', '1'); true")
            got = back_after(cdp, 24 * 60)
            text = cdp.value("document.body.innerText")
            c.ok("stocks" in got, "provider down: it was asked", str(got))
            c.ok("SAMPLEA" in text and "Geneva talks" in text, "provider down: old readings stay", text[:200])
            c.ok("ago" in text or "Updated" in text, "provider down: old readings keep their age", text[:200])
            got = back_after(cdp, 0)
            c.ok(got == [], "provider down: a second return at once asks nothing (back-off)", str(got))

            cdp.value("sessionStorage.removeItem('zpDown'); sessionStorage.setItem('zpOffline', '1'); true")
            back_after(cdp, 24 * 60)
            text = cdp.value("document.body.innerText")
            c.ok("SAMPLEA" in text and "Geneva talks" in text, "offline: old readings stay", text[:200])
            cdp.value("sessionStorage.removeItem('zpOffline'); true")
            calls(cdp)
            cdp.value("window.dispatchEvent(new Event('online')); true")
            h.settle(cdp, quiet=800)
            got = sorted(set(calls(cdp)))
            c.ok({"stocks", "news"} <= set(got), "reconnect asks again", str(got))

            # The News screen keeps its last answer: opening it again inside 15 minutes asks nothing.
            def open_news(q):
                cdp.call("Page.navigate", url=srv.url + q + "#/news")
                h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")
                h.settle(cdp, quiet=800)
                return [x for x in calls(cdp) if x == "news"]

            cdp.value("(async () => { (await import('/js/lib/store.js')).set('device.newsScreen', null); return true; })()", wait=True)
            c.ok(len(open_news("?a=1")) > 0, "News screen: the first open asks")
            got = open_news("?a=2")
            c.ok(got == [], "News screen: opened again inside 15 min, asks nothing", str(got))
            c.ok(cdp.value("document.querySelectorAll('.nws-story').length > 0") is True, "News screen: the kept stories show")
            cdp.value("(async () => { const st = await import('/js/lib/store.js'); const k = st.get('device.newsScreen'); k.at -= 16 * 60000; st.set('device.newsScreen', k); return true; })()", wait=True)
            c.ok(len(open_news("?a=3")) > 0, "News screen: past 15 min it asks again")
            load()

            typed = cdp.value("(() => { const i = [...document.querySelectorAll('input:not([type=checkbox], [type=radio]), textarea')].find((e) => e.offsetParent); if (!i) return false; i.focus(); i.value = 'half typed'; i.dispatchEvent(new Event('input', {bubbles: true})); window.__field = i; return true; })()")
            c.ok(typed is True, "a field to type in is on Today")
            back_after(cdp, 24 * 60)
            c.ok(cdp.value("window.__field.isConnected && window.__field.value === 'half typed' && document.activeElement === window.__field") is True, "typed text and focus survive a return")
        finally:
            h.stop_chrome(chrome, profile)
            srv.close()
    c.finish()


if __name__ == "__main__":
    main()
