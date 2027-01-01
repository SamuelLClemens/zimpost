#!/usr/bin/env python3
"""Headless Chrome: the News screen (ZP-N1, look D in ZP-UI5) at 375 px and 1280 px.

Run: python3 -I scripts/browser/test_news_screen.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
The server side is stood in by a fetch stub (feeds and one place photo, no network). Checks: the five sections,
stories with their labels, the end line, no sideways scroll, 44 px targets, text-only mode removes the picture and its
request, and three columns with a details pane on a wide screen.
ZP-UI5: a 22 px lead headline, a summary under each headline, a Refresh button (44 px, shows the time, no pull gesture),
the open tab at 4.5:1 or more, and the search box: it filters the stories already loaded, and no request is made, so the
typed words never leave the phone (every fetch and every resource the page loads is recorded and compared).
"""
import base64
import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
STUB = """(() => {
  const hosts = {bbc: 'www.bbc.co.uk', npr: 'www.npr.org', dw: 'www.dw.com', cbc: 'www.cbc.ca', abc: 'www.abc.net.au', noaa: 'www.noaa.gov'};
  window.__calls = [];
  window.__reqs = [];   // every fetch the page makes: [url, body]
  performance.setResourceTimingBufferSize(5000);   // the default 250 entries would fill up and hide a late request
  // ENG-4: headline times count from the start of the minute of the first request, one value per document: with the
  // running seconds, two feeds built across a second boundary sorted differently and the stored Today picture failed at random.
  let t0;
  const base = () => t0 || (t0 = Math.floor(Date.now() / 60000) * 60000);
  const rss = (id) => {
    const host = hosts[id.split('-')[0]];
    if (sessionStorage.getItem('zpEmpty') === '1') return '<?xml version="1.0"?><rss><channel></channel></rss>';
    if (sessionStorage.getItem('zpSlow') === '1') {   // many places, one story each, for the queue check
      return `<?xml version="1.0"?><rss><channel>${['France', 'Japan', 'Brazil', 'Kenya', 'Canada', 'Egypt', 'Norway', 'Peru'].map((n, i) => `<item><title>${['Harvest', 'Election', 'Railway', 'Museum', 'Glacier', 'Festival', 'Budget', 'Vaccine'][i]} news from ${n}</title><link>https://${host}/news/${id}-${i}</link><pubDate>${new Date(base() - i * 3600000).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;
    }
    // NOAA's description is a whole page (invented here): none of it may become a summary.
    if (id === 'noaa-news') return `<?xml version="1.0"?><rss><channel><item><title>Invented coast outlook for next season</title><link>https://${host}/news/noaa-1</link><description>&lt;h2&gt;A subtitle&lt;/h2&gt;&lt;p&gt;(Image credit: A. Example/Invented Agency)&lt;/p&gt;&lt;a&gt;Download Image&lt;/a&gt;&lt;time&gt;December 29, 2026&lt;/time&gt;</description><pubDate>${new Date(base() - 5400000).toUTCString()}</pubDate></item></channel></rss>`;
    if (id === 'bbc-asia') return `<?xml version="1.0"?><rss><channel><item><title>Trade envoys gather in Geneva</title><link>https://${host}/news/asia-1</link><description>Envoys are meeting this week.</description><pubDate>${new Date(base() - 7200000).toUTCString()}</pubDate></item></channel></rss>`;
    const item = (n, t, d, path) => `<item><title>${t}</title><link>https://${host}/${path || 'news'}/${id}-${n}</link><description>${d}</description><pubDate>${new Date(base() - n * 3600000).toUTCString()}</pubDate></item>`;
    return `<?xml version="1.0"?><rss><channel>${item(1, 'Geneva talks resume after a pause', 'Delegations met for a second day in Geneva.')}${item(2, 'Floods close the main road into ' + id, 'Heavy rain cut the road.')}${item(3, 'Live: storm update from ' + id, 'Updates as they come.', 'news/live')}</channel></rss>`;
  };
  const real = window.fetch.bind(window);
  // With zpSlow the fold styles arrive late; the first heading's height is recorded when it appears.
  const append = HTMLHeadElement.prototype.appendChild;
  HTMLHeadElement.prototype.appendChild = function (n) {
    if (n.dataset && n.dataset.folds && sessionStorage.getItem('zpSlow') === '1') { setTimeout(() => append.call(this, n), 1500); return n; }
    return append.call(this, n);
  };
  new MutationObserver(() => {
    const b = document.querySelector('.sec-fold');
    if (b && window.__firstFold === undefined) window.__firstFold = b.getBoundingClientRect().height;
  }).observe(document, {subtree: true, childList: true});
  window.fetch = async (url, init) => {
    const u = String(url);
    window.__reqs.push([u, init && init.body ? String(init.body) : '']);
    if (u.startsWith('/api/news')) {
      if (sessionStorage.getItem('zpOffline') === '1') throw new TypeError('offline');
      if (sessionStorage.getItem('zpNewsFail') === '1') return new Response(JSON.stringify({error: 'busy'}), {status: 503});
      const ids = JSON.parse(init.body).feeds;
      window.__calls.push('news');
      return new Response(JSON.stringify({feeds: ids.map((id) => ({id, status: 'ok', fetchedAt: Date.now(), xml: rss(id)}))}), {status: 200});
    }
    if (u.startsWith('/api/placepic')) {
      window.__calls.push('placepic');
      if (sessionStorage.getItem('zpSlow') === '1') await new Promise((r) => setTimeout(r, 2500));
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
  st.remove('foldN');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  return true;
})()"""


CONTRAST = """(sel) => {
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const parse = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const bg = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.99) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const el = document.querySelector(sel);
  const f = parse(getComputedStyle(el).color), b = bg(el);
  const hi = Math.max(L(f), L(b)), lo = Math.min(L(f), L(b));
  return (hi + 0.05) / (lo + 0.05);
}"""


def look_d(cdp, c, width):
    """ZP-UI5 checks, run at the end of the screen test: the page is on Top with text-only on."""
    cdp.value("document.querySelector('[data-tab=top]').click(); true")
    c.ok(cdp.value("document.querySelector('.nws-story').classList.contains('nws-lead')") is True, "the first story is the lead")
    c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-lead .nws-title')).fontSize") == "22px", "lead headline is 22 px")
    c.ok(cdp.value("getComputedStyle(document.querySelectorAll('.nws-story')[1].querySelector('.nws-title')).fontSize") == "17px", "other headlines are 17 px")
    c.ok(cdp.value("[...document.querySelectorAll('.nws-story')].every(li => li.dataset.link.includes('noaa.gov') || li.querySelector('.nws-sum'))") is True, "every story but NOAA's has a summary line under the headline")
    c.ok(cdp.value("document.querySelector('.nws-title').nextElementSibling.classList.contains('nws-sum')") is True, "the summary sits right under the headline")
    r = cdp.value("(() => { const b = document.querySelector('.nws-refresh'); const r = b.getBoundingClientRect(); return [r.width, r.height, b.textContent, b.tagName]; })()")
    c.ok(r[3] == "BUTTON" and r[1] >= 43.5 and r[0] >= 43.5, "Refresh is a button of at least 44 px", str(r))
    c.ok(r[2] == "Refresh", "Refresh says Refresh", str(r))
    c.ok("Updated " in (cdp.value("document.querySelector('.nws-end').textContent") or ""), "the time of the last update is beside Refresh")
    c.ok(cdp.value("document.querySelector('.nws-refresh').closest('.nws-end') !== null") is True, "Refresh sits at the end of the list")
    c.ok(cdp.value("document.querySelectorAll('[ontouchmove], [data-pull]').length") == 0, "no pull gesture handler on the page")
    before = cdp.value("window.__calls.filter(x => x === 'news').length")
    cdp.value("document.querySelector('.nws-refresh').click(); true")
    c.ok(bool(h.wait_for(cdp, "window.__calls.filter(x => x === 'news').length > %d" % before, timeout=8)), "Refresh loads the news again")
    h.wait_for(cdp, "!document.querySelector('.nws-refresh').disabled", timeout=8)
    # The open tab: 4.5:1 or more (it was 3.54:1).
    ratio = cdp.value("(%s)('.nws-tab[aria-pressed=true]')" % CONTRAST)
    c.ok(ratio >= 4.5, "the open tab text is at least 4.5:1", str(round(ratio, 2)))
    ratio2 = cdp.value("(%s)('.nws-tab:not([aria-pressed=true])')" % CONTRAST)
    if os.environ.get("LIST"):
        print(f"  news-{width}: refresh {r}, open tab {round(ratio, 2)}, other tabs {round(ratio2, 2)}")
    c.ok(ratio2 >= 4.5, "the other tabs are at least 4.5:1", str(round(ratio2, 2)))
    if os.environ.get("SHOTS"):
        cdp.value("document.querySelector('.nws-text').getAttribute('aria-pressed') === 'true' && document.querySelector('.nws-text').click(); window.scrollTo(0, 0); true")
        Path(os.environ["SHOTS"], f"news-top-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    # Search: filters the loaded stories, makes no request, keeps its text, counts as unsaved input.
    total = cdp.value("document.querySelectorAll('.nws-story').length")
    reqs = cdp.value("window.__reqs.length")
    res = cdp.value("performance.getEntriesByType('resource').length")
    c.ok(cdp.value("document.querySelector('#nws-q').getBoundingClientRect().height") >= 43.5, "the search box is at least 44 px high")
    c.ok(cdp.value("getComputedStyle(document.querySelector('#nws-q')).fontSize") == "16px", "the search box is 16 px (no zoom on a phone)")
    cdp.value("(() => { const i = document.querySelector('#nws-q'); i.value = 'floods'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
    n = cdp.value("document.querySelectorAll('.nws-story').length")
    c.ok(0 < n < total, "search narrows the list to the stories that match", f"{n} of {total}")
    c.ok(cdp.value("[...document.querySelectorAll('.nws-story')].every(li => /floods/i.test(li.textContent))") is True, "every story shown holds the search word")
    c.ok("match" in (cdp.value("document.querySelector('.nws-main [role=status]').textContent") or ""), "a count line says how many match", str(cdp.value("document.querySelector('.nws-main').innerText.slice(0, 80)")))
    c.ok(cdp.value("document.querySelector('.nws').dataset.dirty") == "1", "typed search text marks the page unsaved")
    if os.environ.get("SHOTS"):
        Path(os.environ["SHOTS"], f"news-search-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    c.ok(cdp.value("document.querySelector('[data-tab=top]').getAttribute('aria-pressed')") == "false", "no tab is shown as open while a search is on")
    cdp.value("(() => { const i = document.querySelector('#nws-q'); i.value = 'qqqzzz'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
    c.ok(cdp.value("document.querySelectorAll('.nws-story').length") == 0 and "No story loaded today" in (cdp.value("document.querySelector('.nws-main').textContent") or ""), "a search with no match says so")
    c.ok(cdp.value("document.querySelector('.nws-refresh') !== null") is True, "Refresh stays on screen when nothing matches")
    c.ok(cdp.value("window.__reqs.length") == reqs, "search made no request", str(cdp.value("window.__reqs.slice(%d)" % reqs)))
    c.ok(cdp.value("performance.getEntriesByType('resource').length") == res, "search loaded no resource")
    c.ok(cdp.value("(() => { const all = (JSON.stringify(window.__reqs) + JSON.stringify(performance.getEntriesByType('resource').map(e => e.name))).toLowerCase(); return all.includes('floods') || all.includes('qqqzzz'); })()") is False, "the search words are in no fetch and no loaded resource")
    c.ok(cdp.value("performance.getEntriesByType('resource').length") < 4000, "the resource record is far from its limit (nothing was dropped)")
    c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll with a search on", str(cdp.value("[document.documentElement.scrollWidth, window.innerWidth]")))
    cdp.value("document.querySelector('[data-tab=world]').click(); true")
    c.ok(cdp.value("document.querySelector('#nws-q').value") == "" and cdp.value("document.querySelector('.nws').dataset.dirty") is None, "choosing a tab clears the search and the unsaved mark")
    # A first load that fails still offers Refresh (a retry is most needed there).
    cdp.value("sessionStorage.setItem('zpNewsFail', '1'); location.reload(); true")
    h.wait_for(cdp, "!!document.querySelector('.nws-note[role=alert]')", timeout=15)
    r = cdp.value("(() => { const b = document.querySelector('.nws-main .nws-refresh'); if (!b) return null; const x = b.getBoundingClientRect(); return [Math.round(x.width), Math.round(x.height)]; })()")
    c.ok(r is not None and r[1] >= 44, "a failed first load still shows a Refresh button of at least 44 px", str(r))
    cdp.value("sessionStorage.removeItem('zpNewsFail'); true")
    cdp.value("document.querySelector('.nws-main .nws-refresh').click(); true")
    c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=10)), "Refresh after a failed load brings the stories")


def folding(cdp, c, url, width):
    """News folding: each heading is a button, a folded section draws no story (so it asks for no picture), the
    choice survives a reload, and Fold all / Open all work. Runs last: it reloads with a clean foldN."""
    def fresh():
        cdp.call("Page.navigate", url="about:blank")
        cdp.call("Page.navigate", url=url + "?fold=1#/news")
        h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=15)
        h.settle(cdp, 800, 10000)

    def tab(name):
        cdp.value("document.querySelector('[data-tab=%s]').click(); true" % name)
        h.settle(cdp, 500, 8000)

    geneva = "window.__reqs.filter(r => r[0].startsWith('/api/placepic') && JSON.parse(r[1]).place === 'Geneva').length"   # the My places list's own request
    states = "[...document.querySelectorAll('.nws-sec')].map(s => [s.querySelector('[data-fold]').dataset.fold, s.querySelector('[data-fold]').getAttribute('aria-expanded'), s.querySelector('.nws-story') !== null, s.querySelector('h2 + div').hidden])"
    cdp.value("(async () => { const st = await import('/js/lib/store.js'); st.remove('newsTextOnly');"
              " st.set('foldN', {news: ['places:gone'], sports: ['9999']}); const l = st.get('layout'); st.set('layout', {...l, cards: l.cards.map((k) => k.type === 'news' ? {...k, config: {feeds: ['bbc-world', 'bbc-asia']}} : k)});"
              " st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}, {id: 'pl-2', name: 'Geneva', region: 'Elsewhere', lat: 41.9, lon: -88.3}]); return true; })()", wait=True)
    fresh()
    c.ok(cdp.value("document.querySelector('[data-fold], [data-foldall]')") is None, "Top has no heading, so no fold control")
    tab("world")
    before = cdp.value(states)
    c.ok(before and all(x[1:] == ["true", True, False] for x in before), "every World section starts open", str(before))
    c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-sec .nws-slot').length > 0", timeout=8)), "control: an open section has picture slots")
    first = before[0][0]
    c.ok([x[0] for x in before] == ["world:world", "world:asia"], "two World sections", str(before))
    owner = "(() => { const li = [...document.querySelectorAll('.nws-story')].find((x) => x.textContent.includes('envoys')); const s = li && li.querySelector('.nws-slot'); return s ? s.dataset.owner : null; })()"
    c.ok(cdp.value(owner) == "0", "control: with both open, the later Geneva story does not own the photo", str(cdp.value(owner)))
    cdp.value("(() => { const b = document.querySelector('[data-fold]'); b.focus(); b.click(); return true; })()")
    got = cdp.value(states)[0]
    c.ok(got == [first, "false", False, True], "a tap on a heading folds the section: no story, no slot", str(got))
    c.ok(cdp.value("document.activeElement.dataset.fold") == first, "the focus stays on the heading after the repaint")
    c.ok(cdp.value(owner) == "1", "a folded first story gives the photo to the next open one", str(cdp.value(owner)))
    tab("places")
    c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.nws-pic img')", timeout=8)), "control: the open place shows its photo")
    cdp.value("document.querySelector('[data-fold=\"places:pl-1\"]').click(); true")
    c.ok(cdp.value("document.querySelector('.nws-pic') === null && document.querySelector('.nws-slot') === null"), "a folded place shows no photo and no slot")
    fresh()
    c.ok(cdp.value(geneva) == 0, "after a reload the folded place asks for no photo", str(cdp.value("window.__reqs.filter(r => r[0].startsWith('/api/placepic'))")))
    tab("world")
    got = cdp.value(states)[0]
    c.ok(got == [first, "false", False, True], "the folded World section is still folded after a reload", str(got))
    tab("places")
    got = cdp.value(states)
    c.ok(got == [["places:pl-1", "false", False, True]], "the folded place is still folded after a reload", str(got))
    c.ok(cdp.value(geneva) == 0 and cdp.value("document.querySelector('.nws-pic, .nws-slot') === null"), "still no photo and no request for it")
    cdp.value("(() => { const b = document.querySelector('[data-foldall=open]'); b.focus(); b.click(); return true; })()")
    c.ok(bool(h.wait_for(cdp, geneva + " === 1", timeout=8)), "Open all asks for the place photo then")
    c.ok(bool(h.wait_for(cdp, "!!document.querySelector('.nws-pic img')", timeout=8)), "and shows it")
    c.ok(cdp.value("document.activeElement.dataset.foldall") == "open", "the focus stays on Open all, also after the late photo repaint")
    tab("world")
    got = cdp.value(states)[0]
    c.ok(got == [first, "false", False, True], "Open all on My places leaves the folded World section folded", str(got))
    cdp.value("document.querySelector('[data-foldall=fold]').click(); true")
    got = cdp.value(states)
    c.ok(all(x[1:] == ["false", False, True] for x in got), "Fold all folds every section", str(got))
    c.ok(cdp.value("document.querySelector('.nws-main [role=status]') === null && document.querySelector('[data-foldall=open]') !== null"), "all folded: no empty note, Open all stays")
    small = cdp.value("[...document.querySelectorAll('[data-fold], [data-foldall]')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length")
    c.ok(small == 0, "fold controls are at least 44 px", str(small))
    c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll with sections folded")
    if os.environ.get("SHOTS"):
        cdp.value("window.scrollTo(0, 0); true")
        Path(os.environ["SHOTS"], f"news-folded-{width}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))
    cdp.value("document.querySelector('[data-foldall=open]').click(); true")
    c.ok(all(x[1:] == ["true", True, False] for x in cdp.value(states)), "Open all opens every section")
    kept = cdp.value("(async () => (await import('/js/lib/store.js')).get('foldN'))()", wait=True)
    c.ok(kept == {"news": ["places:gone"], "sports": ["9999"]}, "ids that nothing shows are never pruned", str(kept))
    # Fold all while photos are still on their way: what waits in line is dropped, the places with no heading are asked again.
    cdp.value("(async () => { sessionStorage.setItem('zpSlow', '1'); const st = await import('/js/lib/store.js'); st.set('places', [{id: 'pl-z', name: 'Zurich', lat: 47.4, lon: 8.5}, {id: 'pl-b', name: 'Basel', lat: 47.6, lon: 7.6}]); return true; })()", wait=True)
    cdp.call("Page.navigate", url="about:blank")
    cdp.call("Page.navigate", url=url + "?slow=1#/news")
    h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=15)
    c.ok((cdp.value("window.__firstFold") or 0) == 0, "Top draws no heading")
    cdp.value("document.querySelector('[data-tab=world]').click(); true")
    first_fold = cdp.value("window.__firstFold")
    c.ok(first_fold is not None and first_fold >= 43.5, "headings are at their final height from the start, even with late styles", str(first_fold))
    asked = "window.__reqs.filter(r => r[0].startsWith('/api/placepic')).map(r => JSON.parse(r[1]).place)"
    countries = "%s.filter(p => p !== 'Zurich' && p !== 'Basel')" % asked
    h.wait_for(cdp, "%s.length > 0" % countries, timeout=8)
    cdp.value("document.querySelector('[data-foldall=fold]').click(); true")
    at_click = cdp.value(countries)
    c.ok(0 < len(at_click) < 8, "control: photos were still to come when Fold all was tapped", str(at_click))
    c.ok(bool(h.wait_for(cdp, "['Zurich', 'Basel'].every(n => %s.includes(n))" % asked, timeout=15)), "a place with no heading is still asked", str(cdp.value(asked)))
    time.sleep(6)
    c.ok(cdp.value(countries) == at_click, "nothing more is asked for the folded sections", str([at_click, cdp.value(countries)]))
    cdp.value("document.querySelector('[data-tab=places]').click(); true")
    c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-pic img').length === 2", timeout=10)), "both open places get their photo, none is lost to the drop")
    cdp.value("sessionStorage.removeItem('zpSlow'); true")


def upgraded(cdp, c, url):
    """A saved copy of the old default list (it holds a retired feed) becomes the new one, NOAA shows its headline
    only, and an outlet hidden on the card stays hidden on the screen."""
    def fresh(q):
        cdp.call("Page.navigate", url="about:blank")
        cdp.call("Page.navigate", url=url + q + "#/news")
        h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=15)
        h.settle(cdp, 800, 10000)

    old = ["bbc-world", "npr-1004", "dw-top", "cbc-world", "abc-top", "alj-all"]
    cdp.value("(async () => { const st = await import('/js/lib/store.js'); st.remove('device.newsScreen'); st.remove('foldN'); const l = st.get('layout');"
              " st.set('layout', {...l, cards: l.cards.map((k) => k.type === 'news' ? {...k, config: {feeds: %s}} : k)}); return true; })()" % json.dumps(old), wait=True)
    fresh("?upgraded=1")
    asked = cdp.value("window.__reqs.filter(r => r[0].startsWith('/api/news')).flatMap(r => JSON.parse(r[1]).feeds)")
    c.ok(asked == old[:-1] + ["noaa-news"], "an old default list asks for the new one, no retired feed", str(asked))
    saved = cdp.value("(async () => (await import('/js/lib/store.js')).get('layout').cards.find((k) => k.type === 'news').config.feeds)()", wait=True)
    c.ok(saved == old, "the saved list is not rewritten", str(saved))
    text = cdp.value("document.querySelector('.nws-main').textContent") or ""
    c.ok("Invented coast outlook" in text, "the NOAA headline shows")
    c.ok(not any(x in text for x in ("Image credit", "Download Image", "December 29", "A subtitle")), "NOAA shows no summary from its page")
    cdp.value("(async () => { const p = await import('/js/lib/pieces.js'); const k = (await import('/js/lib/layout.js')).cards().find((x) => x.type === 'news');"
              " await p.handle(k.pieceId || `p-${k.cid}`, 'news', 'doc').update((d) => ({...(d || {}), prefs: {v: 1, w: {src: {}, topic: {}, place: {}, kw: {}}, hidden: ['noaa']}})); return true; })()", wait=True)
    fresh("?hidden=1")
    c.ok("Invented coast outlook" not in (cdp.value("document.querySelector('.nws-main').textContent") or ""), "a hidden outlet stays off the News screen")


def run(width, shots):
    tmp = tempfile.mkdtemp(prefix="zp-news-")
    c = h.Checks(f"news-screen-{width}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)
    try:
        # DARK=1 dark mode, LANG_HE=1 sets lang he and dir rtl after the page loads (words stay English); a phone gets the iPhone insets.
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if os.environ.get("DARK") else "light"}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        c.ok(cdp.value(SETUP, wait=True) is True, "test app key and one place are set")
        h.settle(cdp, 600, 8000)   # the first page finishes its own start-up (and any quiz redirect) before the setup is read again
        c.ok(cdp.value(SETUP, wait=True) is True, "setup repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?again=1#/news")
        up = h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0")
        if os.environ.get("LANG_HE"):
            cdp.value("document.documentElement.lang = 'he'; document.documentElement.dir = 'rtl'; true")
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
        look_d(cdp, c, width)
        if shots:
            data = cdp.call("Page.captureScreenshot", format="png")["data"]
            Path(shots, f"news-{width}.png").write_bytes(base64.b64decode(data))
        upgraded(cdp, c, srv.url)
        folding(cdp, c, srv.url, width)
        # ENG-4: headline times must not carry the second they were asked at, or the order (and the stored picture) changes at random.
        same = cdp.value("(async () => { const ask = async () => (await (await fetch('/api/news', {method: 'POST', body: JSON.stringify({feeds: ['bbc-world', 'bbc-asia']})})).json()).feeds.map((f) => f.xml).join();"
                         " const a = await ask(); await new Promise((r) => setTimeout(r, 1100)); return a === await ask(); })()", wait=True)
        c.ok(same is True, "the stand-in gives the same headline times a second later")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    shots = os.environ.get("SHOTS")
    bad = 0
    for width in [int(x) for x in os.environ.get("WIDTHS", "375,1280").split(",")]:
        c = run(width, shots)
        print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
        bad += c.bad
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
