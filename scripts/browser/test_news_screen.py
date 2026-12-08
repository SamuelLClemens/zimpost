#!/usr/bin/env python3
"""Headless Chrome: the News screen (ZP-N1) at 375 px and 1280 px.

Run: python3 -I scripts/browser/test_news_screen.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The server side is stood in by a fetch stub (feeds and one place photo, no network). Checks: the five sections,
stories with their labels, the end line, no sideways scroll, 44 px targets, text-only mode removes the picture and its
request, and three columns with a details pane on a wide screen.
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

PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
STUB = """(() => {
  const hosts = {bbc: 'www.bbc.co.uk', npr: 'www.npr.org', dw: 'www.dw.com', cbc: 'www.cbc.ca', abc: 'www.abc.net.au', alj: 'www.aljazeera.com'};
  window.__calls = [];
  const rss = (id) => {
    const host = hosts[id.split('-')[0]];
    const item = (n, t, d, path) => `<item><title>${t}</title><link>https://${host}/${path || 'news'}/${id}-${n}</link><description>${d}</description><pubDate>${new Date(Date.now() - n * 3600000).toUTCString()}</pubDate></item>`;
    return `<?xml version="1.0"?><rss><channel>${item(1, 'Geneva talks resume after a pause', 'Delegations met for a second day in Geneva.')}${item(2, 'Floods close the main road into ' + id, 'Heavy rain cut the road.')}${item(3, 'Live: storm update from ' + id, 'Updates as they come.', 'news/live')}</channel></rss>`;
  };
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/news')) {
      const ids = JSON.parse(init.body).feeds;
      window.__calls.push('news');
      return new Response(JSON.stringify({feeds: ids.map((id) => ({id, status: 'ok', fetchedAt: Date.now(), xml: rss(id)}))}), {status: 200});
    }
    if (u.startsWith('/api/placepic')) {
      window.__calls.push('placepic');
      return new Response(JSON.stringify({picture: {image: '%s', artist: 'Test Author', licence: 'CC BY-SA', page: 'https://commons.wikimedia.org/wiki/File:Test.png'}}), {status: 200});
    }
    return real(url, init);
  };
})()""" % PNG

SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js');
  await s.ready();
  await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.remove('newsTextOnly');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  return true;
})()"""


def run(width, shots):
    tmp = tempfile.mkdtemp(prefix="zp-news-")
    c = h.Checks(f"news-screen-{width}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        c.ok(cdp.value(SETUP, wait=True) is True, "test app key and one place are set")
        cdp.sleep(2000)   # the first page finishes its own start-up (and any quiz redirect) before the setup is read again
        c.ok(cdp.value(SETUP, wait=True) is True, "setup repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?again=1#/news")
        up = h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")
        c.ok(bool(up), "stories show on #/news", str(cdp.value("[location.hash, (document.getElementById('screen') || document.body).innerText.slice(0, 300), window.__calls]")) if not up else "")
        c.ok(cdp.value("document.querySelectorAll('.nws-tab').length") == 5, "five sections")
        c.ok(cdp.value("[...document.querySelectorAll('.nws-tab')].map(b => b.textContent).join(',')") == "Top,World,My places,Topics,Saved", "section names")
        c.ok("That is today's news." in (cdp.value("document.querySelector('.nws-end') ? document.querySelector('.nws-end').textContent : ''") or ""), "the end line shows")
        c.ok("Updated " in (cdp.value("document.querySelector('.nws-end').textContent") or ""), "the end line carries the update time")
        c.ok(cdp.value("[...document.querySelectorAll('.nws-type')].some(e => e.textContent === 'Live')") is True, "a Live type label shows")
        c.ok(cdp.value("document.querySelector('.nws-meta').textContent.includes('Reported by') || document.querySelector('.nws-meta').textContent.includes('Single source')") is True, "the coverage label shows")
        c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll", str(cdp.value("[document.documentElement.scrollWidth, window.innerWidth]")))
        small = cdp.value("[...document.querySelectorAll('.nws-tab, .nws-text, .nws-title a')].filter(e => e.getBoundingClientRect().height < 43.5).length")
        c.ok(small == 0, "every tab, toggle and headline link is at least 44 px high", str(small))
        # My places: the photo shows, then text-only removes it and asks for no more.
        cdp.value("document.querySelector('[data-tab=places]').click(); true")
        c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.nws-pic img')", timeout=8)), "My places shows the place photo", str(cdp.value("[window.__calls, document.querySelector('.nws-main').innerText.slice(0, 200)]")))
        c.ok("Geneva" in (cdp.value("document.querySelector('.nws-h') ? document.querySelector('.nws-h').textContent : ''") or ""), "the story naming Geneva sits under that place")
        c.ok("not of a news event" in (cdp.value("document.querySelector('.nws-pic figcaption').textContent") or ""), "the photo credit says it is not of the event")
        cdp.value("document.querySelector('.nws-text').click(); true")
        c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-pic') || document.body).display") in ("none", None) or cdp.value("document.querySelector('.nws-pic') === null"), "text-only hides the picture")
        c.ok(cdp.value("document.querySelector('.nws-text').getAttribute('aria-pressed')") == "true", "the toggle shows it is on")
        cdp.value("document.querySelector('[data-tab=top]').click(); true")
        c.ok(cdp.value("document.querySelectorAll('img').length") == 0, "text-only: no picture anywhere on the screen")
        c.ok(cdp.value("(async () => (await import('/js/lib/store.js')).get('newsTextOnly'))()", wait=True) is True, "the choice is kept on the device")
        cdp.value("document.querySelector('[data-tab=world]').click(); true")
        c.ok(cdp.value("document.querySelector('.nws-h') && document.querySelector('.nws-h').textContent") == "World", "World section opens with a World heading")
        cdp.value("document.querySelector('[data-tab=saved]').click(); true")
        c.ok("Nothing saved yet" in (cdp.value("document.querySelector('.nws-main').textContent") or ""), "Saved says so when empty")
        cdp.value("document.querySelector('[data-tab=top]').click(); true")
        if width >= 900:
            cols = cdp.value("getComputedStyle(document.querySelector('.nws')).gridTemplateColumns.split(' ').length")
            c.ok(cols == 3, "three columns on a wide screen", str(cols))
            c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-detail-btn')).display") != "none", "Details button shows on a wide screen")
            cdp.value("document.querySelector('.nws-detail-btn').click(); true")
            c.ok("Key points" in (cdp.value("document.querySelector('.nws-detail').textContent") or ""), "Details fills the right column")
        else:
            c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-detail')).display") == "none", "no right column on a phone")
            c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-detail-btn')).display") == "none", "no Details button on a phone")
        if shots:
            data = cdp.call("Page.captureScreenshot", format="png")["data"]
            Path(shots, f"news-{width}.png").write_bytes(base64.b64decode(data))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    shots = os.environ.get("SHOTS")
    bad = 0
    for width in (375, 1280):
        c = run(width, shots)
        print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
