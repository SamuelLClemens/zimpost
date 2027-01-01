#!/usr/bin/env python3
"""Headless Chrome: a credited photo or our own map for every News story that names a place (ZP-NEWS-IMG).

Run: python3 -I scripts/browser/test_news_img.py   (needs Chrome; CHROME=path to override; WIDTHS=375,1440; SHOTS=dir saves proof pictures)
The server side is stood in by a fetch stub (feeds and /api/placepic, no network). The pictures are small real
multi-colour PNGs made here with zlib; the map files are the real ones in site/data/maps.
NASA feed (PHOTOS-1): /api/pic stubbed. A credited photo, no picture, a broken picture, a 429 and text-only.
Fixture: 14 stories name 13 different places (Kenya twice, Ukraine with a disputed area) and one names none.
Checks (each width, light): every story with a place shows a photo (author, licence, Commons link, "not of the event")
or a map; the story with no place shows our own drawing; newest first; a null picture falls back to the map; a place asked once, at
most 10 requests (My places counts); one slot per story of its final size and a caption of a fixed height; the lead
is 16:9 and the others are thumbnails with the caption under the row; the second story of a place shows the map;
focus survives a picture arriving; search and tab changes make no request and keep the pictures; no sideways scroll,
no request to another origin, no console or CSP error.
Other page loads: delayed answers with scrolling (layout shift 0.001 or less; an unsized slot measures 0.003), a 429 (the queue stops and every story
still shows its map), text-only (no slot, no placepic, no country map file; turning it off brings pictures back), and
no place index (the stories show with our drawings). Dark mode runs the main load again for the proof picture.
"""
import base64
import json
import os
import shutil
import struct
import sys
import tempfile
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h


def png(w, h_, pixel):
    rows = b"".join(b"\x00" + b"".join(bytes(pixel(x, y)) for x in range(w)) for y in range(h_))

    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    raw = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h_, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    return "data:image/png;base64," + base64.b64encode(raw).decode()


def scene(sky, sun, hill, water):
    """A banded landscape: sky, a sun, two hills and water, in four to six colours."""
    def pixel(x, y):
        if (x - 230) ** 2 + (y - 52) ** 2 < 26 ** 2:
            return sun
        if y > 135:
            return water[(y // 9) % 2]
        ridge = 95 + int(24 * ((x // 40) % 3 == 0)) - int(18 * ((x // 64) % 2 == 0))
        if y > ridge:
            return hill[(x // 80) % 2]
        return (min(255, sky[0] + y // 3), min(255, sky[1] + y // 4), sky[2])
    return png(320, 180, pixel)


PICS = [
    scene((120, 170, 225), (255, 214, 90), ((61, 110, 66), (46, 89, 52)), ((60, 120, 170), (52, 104, 152))),
    scene((235, 150, 110), (255, 240, 200), ((120, 80, 60), (98, 64, 50)), ((90, 110, 150), (76, 96, 136))),
    scene((150, 190, 190), (250, 250, 235), ((90, 120, 100), (72, 100, 84)), ((50, 100, 120), (44, 88, 108))),
]
SHOT_PLACES = ["Kenya", "Japan", "Brazil", "Canada", "France", "Germany", "Italy", "Spain", "India", "Australia", "Mexico", "Egypt", "Norway", "Ukraine"]

STUB = """(() => {
  window.__reqs = [];   // every fetch the page makes: [url, body]
  window.__pp = [];     // the places asked of /api/placepic, in order
  window.__errs = [];
  performance.setResourceTimingBufferSize(5000);
  const PICS = %s;
  const items = %s;
  const rss = () => `<?xml version="1.0"?><rss><channel>${items.map((it, n) => `<item><title>${it[0]}</title><link>https://www.bbc.co.uk/news/world/a${n}</link><description>${it[1]}</description><pubDate>${new Date(Date.now() - (n + 1) * 3600000).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;
  // layout shift since the stories first showed
  window.__cls = 0;
  window.__po = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; });
  window.__po.observe({type: 'layout-shift', buffered: true});
  window.__clsNow = () => { for (const e of window.__po.takeRecords()) if (!e.hadRecentInput) window.__cls += e.value; return window.__cls; };
  const origErr = console.error.bind(console);
  console.error = (...a) => { window.__errs.push(a.map(String).join(' ').slice(0, 200)); origErr(...a); };
  window.addEventListener('error', (e) => window.__errs.push('error: ' + e.message));
  document.addEventListener('securitypolicyviolation', (e) => window.__errs.push('csp: ' + e.violatedDirective));
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    const mode = sessionStorage.getItem('zpMode') || '';
    window.__reqs.push([u, init && init.body ? String(init.body) : '']);
    if (u.startsWith('/api/news') && mode.includes('nasa')) {
      const titles = %s;
      const xml = `<?xml version="1.0"?><rss><channel>${titles.map((title, n) => `<item><title>${title}</title><link>https://www.nasa.gov/news-release/s${n}/</link><pubDate>${new Date(Date.now() - (n + 1) * 3600000).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;
      return new Response(JSON.stringify({feeds: [{id: 'nasa-releases', status: 'ok', fetchedAt: Date.now(), xml}]}), {status: 200});
    }
    if (u === '/api/pic') {
      const link = JSON.parse(init.body).link;
      if (mode.includes('nasa429')) return new Response(JSON.stringify({error: 'rate_limited'}), {status: 429});
      const head = {'content-type': 'image/jpeg', 'x-pic-credit': encodeURIComponent('NASA/John Kraus')};
      if (link.endsWith('/s0/')) {
        const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180;
        const g = cv.getContext('2d'); g.fillStyle = '#1b2a4a'; g.fillRect(0, 0, 320, 180); g.fillStyle = '#e8e0d0'; g.fillRect(140, 30, 40, 130); g.fillStyle = '#c8502a'; g.fillRect(150, 160, 20, 20);
        const bytes = Uint8Array.from(atob(cv.toDataURL('image/jpeg').split(',')[1]), (ch) => ch.charCodeAt(0));
        await new Promise((r) => setTimeout(r, 300));
        return new Response(bytes, {status: 200, headers: head});
      }
      if (link.endsWith('/s2/')) return new Response(new Uint8Array([255, 216, 255, 0, 1, 2]), {status: 200, headers: head});
      return new Response(JSON.stringify({picture: null}), {status: 200, headers: {'content-type': 'application/json'}});
    }
    if (u.startsWith('/api/news')) {
      const ids = JSON.parse(init.body).feeds.filter((id) => id === 'bbc-world');
      return new Response(JSON.stringify({feeds: ids.map((id) => ({id, status: 'ok', fetchedAt: Date.now(), xml: rss()}))}), {status: 200});
    }
    if (u.startsWith('/api/placepic')) {
      const place = JSON.parse(init.body).place;
      window.__pp.push(place);
      if (mode.includes('delay')) await new Promise((r) => setTimeout(r, 350));
      if (mode.includes('429') && window.__pp.length >= 3) return new Response(JSON.stringify({error: 'rate_limited'}), {status: 429});
      if (place === 'Brazil' || place === 'Ukraine') return new Response(JSON.stringify({picture: null}), {status: 200});
      const pic = PICS[window.__pp.length %% PICS.length];
      return new Response(JSON.stringify({picture: {image: pic, artist: mode.includes('long') ? 'A very long photographer name '.repeat(3).slice(0, 80) : 'Test Author', licence: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Test.png'}}), {status: 200});
    }
    if (mode.includes('noindex') && u.endsWith('/data/maps/index.json')) return new Response('', {status: 404});
    return real(url, init);
  };
})()"""

ITEMS = [[f"Floods and recovery in {p} this week", f"Officials in {p} gave an update."] for p in SHOT_PLACES]
ITEMS.insert(5, ["A second report from Kenya on the harvest", "Farmers in Kenya spoke."])
ITEMS.append(["Central bank holds rates", "No change this month."])

SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js');
  await s.ready();
  await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('newsTextOnly', %s);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  return true;
})()"""

NASA_ITEMS = ["The Artemis rocket rolls out to the pad", "Engineers test a new parachute", "A picture that arrives broken", "Satellites watch floods in Kenya"]

NASA_CARD = """(async () => {
  const layout = await import('/js/lib/layout.js');
  const card = layout.cards().find((c) => c.type === 'news') || layout.add('news');
  return !!layout.update(card.cid, {config: {feeds: ['nasa-releases']}});
})()"""

STATES = "[...document.querySelectorAll('.nws-slot')].map((s) => s.dataset.state)"


def go(cdp, srv, mode, text_only=False, tag="x"):
    """Fresh page load of #/news with the stub in a given mode; returns once the stories show."""
    cdp.call("Page.navigate", url=srv.url + "?" + tag + "#/news")
    h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
    cdp.value("sessionStorage.setItem('zpMode', %s); true" % json.dumps(mode))
    cdp.value(SETUP % ("true" if text_only else "false"), wait=True)
    h.settle(cdp, 500, 8000)
    cdp.value(SETUP % ("true" if text_only else "false"), wait=True)
    cdp.value("window.__reqs.length = 0; true")
    cdp.call("Page.navigate", url=srv.url + "?" + tag + "2#/news")
    return h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=20)


def scroll_through(cdp, pause=450):
    """Scroll to the bottom in steps, as a reader does, so every slot comes near the screen."""
    cdp.value("window.scrollTo(0, 0); true")
    for _ in range(40):
        done = cdp.value("(() => { window.scrollBy(0, Math.round(innerHeight * 0.6)); return innerHeight + scrollY >= document.documentElement.scrollHeight - 4; })()")
        cdp.sleep(pause)
        if done:
            break


def filled(cdp, timeout=25):
    return h.wait_for(cdp, "document.querySelectorAll('.nws-slot').length > 0 && !document.querySelector('.nws-slot[data-state=wait]')", timeout=timeout)


def shot(cdp, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="jpeg", quality=70)["data"]))


def main_checks(cdp, srv, c, width, dark, shots):
    ok = go(cdp, srv, "", tag="a")
    c.ok(bool(ok), "stories show on #/news")
    n_story = cdp.value("document.querySelectorAll('.nws-story').length")
    c.ok(n_story == len(ITEMS), "every story of the fixture shows", str(n_story))
    c.ok(cdp.value("document.querySelectorAll('.nws-slot').length") == len(ITEMS), "every story has a picture slot")
    c.ok(cdp.value("document.querySelectorAll('.nws-slot[data-state=drawn] svg.nws-draw').length") == 1, "only the story with no place shows our own drawing")
    # Pictures arrive as the screen is scrolled.
    h.wait_for(cdp, "window.__pp.length > 0", timeout=10)
    first_focus = cdp.value("(() => { const b = document.querySelector('.nws-outlet'); window.__f = b; b.focus(); return document.activeElement === b; })()")
    c.ok(first_focus is True, "a story button can be focused")
    scroll_through(cdp)
    c.ok(bool(filled(cdp)), "every slot ends as a photo or a map (none stays blank)", str(cdp.value(STATES)))
    states = cdp.value(STATES)
    c.ok(set(states) <= {"photo", "map", "drawn"} and states.count("drawn") == 1, "slot states are photo, map or our own drawing", str(states))
    c.ok(states.count("photo") >= 5 and states.count("map") >= 3, "a mix of photos and maps", f"{states.count('photo')} photos, {states.count('map')} maps")
    c.ok(cdp.value("document.activeElement === window.__f && window.__f.isConnected") is True, "focus on a story button survived the pictures arriving")
    # Requests: one per place, ten at most, My places counted.
    pp = cdp.value("window.__pp")
    low = [p.lower() for p in pp]
    c.ok(len(pp) <= 10, "at most 10 placepic requests (My places included)", f"{len(pp)}: {pp}")
    c.ok(len(set(low)) == len(low), "one request per place", str(pp))
    c.ok("Geneva" in pp, "the My places photo is asked for and counted", str(pp))
    c.ok(pp.count("Kenya") <= 1, "Kenya (two stories) is asked once", str(pp))
    # Photos: credit, licence, source link, alt text, "not of the event".
    photos = cdp.value("""[...document.querySelectorAll('.nws-story')].filter((li) => li.querySelector('.nws-slot[data-state=photo]')).map((li) => ({
      cap: li.querySelector('.nws-cap').textContent, alt: li.querySelector('.nws-slot img').alt, src: li.querySelector('.nws-slot img').src.slice(0, 22),
      href: (li.querySelector('.nws-cap a') || {}).href || '', rel: (li.querySelector('.nws-cap a') || {}).rel || ''}))""")
    c.ok(len(photos) > 0 and all("not of the event" in p["cap"] and "Test Author" in p["cap"] and "CC BY-SA 4.0" in p["cap"] for p in photos), "every photo says it is not of the event and names author and licence", str(photos[:1]))
    c.ok(all(p["href"].startswith("https://commons.wikimedia.org/wiki/") and "noopener" in p["rel"] for p in photos), "every photo links to its Commons page", str([p["href"] for p in photos][:2]))
    c.ok(all(p["alt"].startswith("Photo of ") and p["src"] == "data:image/png;base64," for p in photos), "photo alt text names the place; the picture is a data URL", str(photos[:1]))
    c.ok(any(p["alt"] == "Photo of Japan" for p in photos) or any(p["alt"] == "Photo of Kenya" for p in photos), "the label names the place", str([p["alt"] for p in photos]))
    # Maps: caption, aria-label, own origin, null falls back to the map.
    maps = cdp.value("""[...document.querySelectorAll('.nws-story')].filter((li) => li.querySelector('.nws-slot[data-state=map]')).map((li) => ({
      cap: li.querySelector('.nws-cap').textContent, aria: li.querySelector('.nws-slot svg').getAttribute('aria-label'), title: li.querySelector('.nws-title').textContent}))""")
    c.ok(len(maps) > 0 and all(m["cap"].startswith("Map of ") and "Natural Earth, public domain" in m["cap"] for m in maps), "every map names its country and credits Natural Earth", str(maps[:1]))
    c.ok(all((m["aria"] or "").startswith("Map of ") for m in maps), "every map keeps its aria-label", str(maps[:1]))
    brazil = cdp.value("(() => { const li = [...document.querySelectorAll('.nws-story')].find((l) => l.textContent.includes('in Brazil')); const s = li && li.querySelector('.nws-slot'); return s ? s.dataset.state : null; })()")
    c.ok(brazil == "map", "a null picture falls back to the map", str(brazil))
    ukr = cdp.value("(() => { const li = [...document.querySelectorAll('.nws-story')].find((l) => l.textContent.includes('in Ukraine')); return li ? [li.querySelector('.nws-slot').dataset.state, li.querySelector('.nws-cap').textContent, !!li.querySelector('.nws-map-btn')] : null; })()")
    c.ok(ukr and ukr[0] == "map" and "disputed" in ukr[1], "a map with disputed borders says so in its caption", str(ukr))
    c.ok(ukr and ukr[2] is True, "the Map button is kept beside the picture", str(ukr))
    kenya = cdp.value("[...document.querySelectorAll('.nws-story')].filter((l) => l.textContent.includes('Kenya')).map((l) => l.querySelector('.nws-slot').dataset.state)")
    c.ok(len(kenya) == 2 and kenya.count("map") >= 1 and kenya.count("photo") <= 1, "the second story of a place shows the map, not a second photo", str(kenya))
    # No place: our own drawing, and the caption says what it is.
    own = cdp.value("(() => { const li = [...document.querySelectorAll('.nws-story')].find((l) => l.textContent.includes('Central bank')); return [li.querySelector('.nws-slot').dataset.state, li.querySelector('.nws-cap').textContent]; })()")
    c.ok(own == ["drawn", "Drawing by Zimpost, not a photo.No place named in this story."], "the story with no place shows our drawing and says so", str(own))
    # Newest first: the fixture's dates run down the list, one hour apart.
    order = cdp.value("[...document.querySelectorAll('.nws-title a')].map((a) => +a.href.split('/a').pop())")
    c.ok(order == sorted(order), "stories are newest first", str(order))
    c.ok(cdp.value("document.querySelector('.nws-end-t').textContent").startswith("That is today's news."), "the list ends with its end line")
    # Layout: the lead is 16:9 and full width, thumbnails are 112 px (160 on a wide screen), captions never overlap.
    lay = cdp.value("""(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return {l: b.left, t: b.top + scrollY, w: b.width, h: b.height, b: b.bottom + scrollY}; };
      const lead = document.querySelector('.nws-lead'); const out = {lead: null, thumbs: [], overlap: 0, caps: new Set(), shift: 0};
      const ls = lead.querySelector(':scope > .nws-slot');
      if (ls) { const a = r(ls), c = r(lead.querySelector(':scope > .nws-cap')), li = r(lead); out.lead = {ratio: a.w / a.h, w: a.w, full: li.w, capBelow: c.t >= a.b - 0.5, txtBelow: r(lead.querySelector('.nws-txt')).t >= c.b - 0.5}; }
      for (const li of document.querySelectorAll('.nws-story:not(.nws-lead)')) {
        const s = li.querySelector('.nws-slot'); const cap = li.querySelector('.nws-cap'); if (!s) continue;
        const a = r(s), row = r(li.querySelector('.nws-row')), c = r(cap), txt = r(li.querySelector('.nws-txt'));
        out.thumbs.push({w: Math.round(a.w), ratio: a.w / a.h, right: a.l > txt.l + txt.w - 1, capBelow: c.t >= row.b - 0.5, capFull: c.w >= row.w - 1});
      }
      document.querySelectorAll('.nws-cap').forEach((e) => out.caps.add(Math.round(e.getBoundingClientRect().height)));
      out.caps = [...out.caps];
      return out; })()""")
    want_w = 160 if width >= 1200 else 112
    c.ok(lay["lead"] is not None and abs(lay["lead"]["ratio"] - 16 / 9) < 0.02 and abs(lay["lead"]["w"] - lay["lead"]["full"]) < 1, "the lead story's picture is full width and 16:9", str(lay["lead"]))
    c.ok(lay["lead"] is not None and lay["lead"]["capBelow"] and lay["lead"]["txtBelow"], "the lead's caption runs under the picture, its text under the caption", str(lay["lead"]))
    c.ok(len(lay["thumbs"]) > 5 and all(abs(t["w"] - want_w) <= 1 and abs(t["ratio"] - 4 / 3) < 0.02 and t["right"] for t in lay["thumbs"]), f"the other pictures are {want_w} px, 4:3, right of the text", str(lay["thumbs"][:2]))
    c.ok(all(t["capBelow"] and t["capFull"] for t in lay["thumbs"]), "each caption runs full width under the whole row, never beside the picture", str(lay["thumbs"][:2]))
    c.ok(len(lay["caps"]) == 1, "every caption has the same fixed height (photo, map, any author)", str(lay["caps"]))
    c.ok(cdp.value("getComputedStyle(document.querySelector('.nws-cap a'), '::after').height") == "44px", "the Commons link has a 44 px tap area")
    # Search and tabs make no request and keep the pictures.
    before = cdp.value("[window.__pp.length, window.__reqs.filter((r) => r[0].includes('/data/maps/') || r[0].startsWith('/api/')).length]")
    cdp.value("(() => { const i = document.querySelector('#nws-q'); i.value = 'recovery'; i.dispatchEvent(new Event('input', {bubbles: true})); return true; })()")
    h.settle(cdp, 400, 8000)
    c.ok(cdp.value("document.querySelectorAll('.nws-story').length") > 0 and "photo" in cdp.value(STATES), "search keeps the photos (refilled from memory)", str(cdp.value(STATES)))
    cdp.value("document.querySelector('[data-tab=world]').click(); document.querySelector('[data-tab=top]').click(); true")
    h.settle(cdp, 400, 8000)
    filled(cdp, 8)
    after = cdp.value("[window.__pp.length, window.__reqs.filter((r) => r[0].includes('/data/maps/') || r[0].startsWith('/api/')).length]")
    c.ok(before == after, "search and tab changes made no new picture or map request", f"{before} -> {after}")
    c.ok("photo" in cdp.value(STATES), "after a tab change the photos are back from memory")
    # Whole-page checks.
    c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "no sideways scroll", str(cdp.value("[document.documentElement.scrollWidth, window.innerWidth]")))
    foreign = cdp.value("performance.getEntriesByType('resource').map((e) => new URL(e.name).origin).filter((o) => o !== location.origin)")
    c.ok(foreign == [], "0 requests to another origin", str(foreign))
    own = cdp.value("window.__reqs.map((r) => r[0]).filter((u) => new URL(u, location.href).origin !== location.origin)")
    c.ok(own == [], "every fetch the page made went to Zimpost's own origin", str(own))
    errs = cdp.value("window.__errs")
    logged = [e for e in cdp.events if e.get("method") == "Log.entryAdded" and e["params"]["entry"].get("level") == "error"]
    c.ok(not errs and not logged, "no console or CSP error", str(errs) + str([x["params"]["entry"].get("text") for x in logged][:3]))
    # Proof picture: the top of the list, with photos in place.
    if shots:
        cdp.value("window.scrollTo(0, %d); true" % (300 if width < 900 else 0))
        h.settle(cdp, 300, 8000)
        shot(cdp, Path(shots) / f"news-img-{width}-{'dark' if dark else 'light'}.jpg")


def nasa_checks(cdp, srv, c, width, dark, shots):
    """PHOTOS-1: NASA's own photo with its credit; every failure shows the drawing, photo or map as before."""
    go(cdp, srv, "nasa", tag="m")
    c.ok(cdp.value(NASA_CARD, wait=True) is True, "NASA: the news card follows the NASA feed")
    c.ok(bool(go(cdp, srv, "nasa", tag="p")), "NASA: stories show")
    cdp.value("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
    base = cdp.value("window.__clsNow()")
    size = "[...document.querySelectorAll('.nws-slot')].map((s) => [Math.round(s.getBoundingClientRect().width), Math.round(s.getBoundingClientRect().height)])"
    before = cdp.value(size)
    scroll_through(cdp, 300)
    c.ok(bool(filled(cdp)), "NASA: every slot is filled", str(cdp.value(STATES)))
    cdp.sleep(500)
    shift = cdp.value("window.__clsNow()") - base
    c.ok(shift <= 0.001 and cdp.value(size) == before, "NASA: no layout shift and every box keeps its size", f"{shift:.4f} {before}")
    states = cdp.value(STATES)
    c.ok(states[:3] == ["photo", "drawn", "drawn"] and len(states) == 4 and states[3] in ("photo", "map"), "NASA: photo, no picture, broken picture, place fallback", str(states))
    got = cdp.value("""(() => { const li = document.querySelector('.nws-story'); const a = li.querySelector('.nws-cap a'); return [li.querySelector('.nws-cap').textContent, a && a.href, a && a.rel, li.querySelector('.nws-slot img').src.slice(0, 23), li.querySelector('.nws-slot img').naturalWidth, a && getComputedStyle(a, '::after').height]; })()""")
    c.ok(got == ["Photo: NASA/John Kraus", "https://www.nasa.gov/news-release/s0/", "noopener noreferrer", "data:image/jpeg;base64,", 320, "44px"], "NASA: the credit is shown, linked to the story, 44 px tap area", str(got))
    sent = cdp.value("window.__reqs.filter((r) => r[0] === '/api/pic').map((r) => r[1])")
    c.ok(len(sent) == 4 and all(list(json.loads(b)) == ["link"] and json.loads(b)["link"].startswith("https://www.nasa.gov/news-release/") for b in sent), "NASA: only the story link is sent, once per story", str(sent))
    foreign = cdp.value("performance.getEntriesByType('resource').map((e) => new URL(e.name).origin).filter((o) => o !== location.origin && o !== 'null')")
    c.ok(foreign == [] and cdp.value("window.__reqs.every((r) => new URL(r[0], location.href).origin === location.origin || r[0].startsWith('data:'))") is True, "NASA: 0 requests to another origin", str(foreign))
    c.ok(cdp.value("document.documentElement.scrollWidth <= window.innerWidth") is True, "NASA: no sideways scroll")
    errs = cdp.value("window.__errs")
    c.ok(not errs, "NASA: no console or CSP error", str(errs))
    if shots:
        cdp.value("window.scrollTo(0, 0); true")
        h.settle(cdp, 300, 8000)
        shot(cdp, Path(shots) / f"news-nasa-{width}-{'dark' if dark else 'light'}.jpg")
    go(cdp, srv, "nasa429", tag="q")
    scroll_through(cdp, 300)
    c.ok(bool(filled(cdp)) and "photo" not in cdp.value(STATES)[:3], "NASA 429: every story still shows a drawing or map", str(cdp.value(STATES)))
    n = cdp.value("window.__reqs.filter((r) => r[0] === '/api/pic').length")
    c.ok(n <= 2, "NASA 429: the queue stops", str(n))
    go(cdp, srv, "nasa", text_only=True, tag="u")
    scroll_through(cdp, 200)
    c.ok(cdp.value("window.__reqs.filter((r) => r[0] === '/api/pic').length + document.querySelectorAll('.nws-slot, img').length") == 0, "NASA text-only: nothing asked, no picture")


def run(width, dark, shots, full):
    tmp = tempfile.mkdtemp(prefix="zp-newsimg-")
    c = h.Checks(f"news-img-{width}{'-dark' if dark else ''}")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(width, 900)
    try:
        if width < 1024:
            cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        cdp.call("Log.enable")
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB % (json.dumps(PICS), json.dumps(ITEMS), json.dumps(NASA_ITEMS)))
        cdp.call("Page.navigate", url=srv.url)
        main_checks(cdp, srv, c, width, dark, shots)
        if full:
            # Delayed answers while the reader scrolls: nothing moves.
            ok = go(cdp, srv, "delay", tag="d")
            cdp.value("document.querySelector('.nws-outlet').focus(); window.__f = document.activeElement; true")
            cdp.value("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
            base = cdp.value("window.__clsNow()")
            scroll_through(cdp, 300)
            c.ok(bool(filled(cdp, 40)), "delayed answers: every slot is filled in the end", str(cdp.value(STATES)))
            cdp.sleep(300)
            shift = cdp.value("window.__clsNow()") - base
            c.ok(bool(ok) and shift <= 0.001, "layout shift is 0.001 or less while delayed pictures arrive and the page scrolls", f"{shift:.4f}")
            c.ok(cdp.value("document.activeElement === window.__f") is True, "focus stayed on the story button while the slow pictures arrived")
            c.ok(len(cdp.value("window.__pp")) <= 10, "delayed run: at most 10 requests", str(cdp.value("window.__pp")))
            print(f"measured layout shift ({width} px, delayed pictures): {shift:.4f}")
            # An 80-character author: only the author is shortened, the licence and the link stay whole, also at 320 px.
            for w in ([320, width] if width < 600 else [width]):
                cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=900, deviceScaleFactor=1, mobile=w < 500)
                go(cdp, srv, "long", tag=f"l{w}")
                scroll_through(cdp, 200)
                filled(cdp, 30)
                cut = cdp.value("""[...document.querySelectorAll('.nws-cap-k')].map((k) => { const cap = k.closest('.nws-cap').getBoundingClientRect(), a = k.parentElement.querySelector('a').getBoundingClientRect(), b = k.getBoundingClientRect(); const who = k.previousElementSibling; return {whole: k.scrollWidth <= k.clientWidth + 1 || getComputedStyle(k).overflow === 'visible', inside: b.right <= a.left + 0.5 && a.right <= cap.right + 0.5, who: Math.round(who.getBoundingClientRect().width), full: who.title.length}; })""")
                c.ok(len(cut) > 0 and all(x["whole"] and x["inside"] and x["who"] >= 24 and x["full"] >= 79 for x in cut), f"{w} px, 80-character author: the licence and the link stay whole", str(cut[:2]))
            # A 429 stops the queue; every story still shows a picture or a map.
            go(cdp, srv, "429", tag="r")
            scroll_through(cdp, 300)
            c.ok(bool(filled(cdp, 30)), "after a 429 every slot still ends as a photo or a map", str(cdp.value(STATES)))
            n = len(cdp.value("window.__pp"))
            cdp.value("window.scrollTo(0, 0); true")
            scroll_through(cdp, 200)
            c.ok(n <= 4 and len(cdp.value("window.__pp")) == n, "after the 429 no more placepic requests are made", f"{n} -> {len(cdp.value('window.__pp'))}")
            c.ok("map" in cdp.value(STATES) and cdp.value("document.querySelectorAll('.nws-story').length") == len(ITEMS), "the stories stay and show their maps", str(cdp.value(STATES)))
            # No place index: stories show, no pictures, no request.
            go(cdp, srv, "noindex", tag="n")
            h.settle(cdp, 600, 8000)
            c.ok(cdp.value("document.querySelectorAll('.nws-story').length") == len(ITEMS) and cdp.value("document.querySelectorAll('.nws-slot[data-state=drawn]').length") == len(ITEMS), "no place index: every story shows our own drawing")
            c.ok(cdp.value("window.__pp.filter((p) => p !== 'Geneva').length") == 0, "no place index: no story photo is asked for", str(cdp.value("window.__pp")))
            # Text-only: nothing asked for; turning it off brings the pictures back.
            go(cdp, srv, "", text_only=True, tag="t")
            scroll_through(cdp, 200)
            c.ok(cdp.value("document.querySelectorAll('.nws-slot, .nws-cap, img').length") == 0, "text-only: no slot, no tile, no picture")
            bad = cdp.value("window.__reqs.filter((r) => r[0].startsWith('/api/placepic') || /\\/data\\/maps\\/[a-z]{2}\\.json/.test(r[0])).length + performance.getEntriesByType('resource').filter((e) => /\\/data\\/maps\\/[a-z]{2}\\.json/.test(e.name)).length")
            c.ok(bad == 0, "text-only: no placepic request and no country map file", str(bad))
            cdp.value("document.querySelector('.nws-text').click(); true")
            c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-slot').length > 0", timeout=8)), "turning text-only off brings the picture slots back")
            scroll_through(cdp, 300)
            c.ok(bool(filled(cdp, 25)) and "photo" in cdp.value(STATES), "...and the photos arrive")
            cdp.value("document.querySelector('.nws-text').click(); true")
            h.settle(cdp, 300, 5000)
            pp = len(cdp.value("window.__pp"))
            cdp.sleep(500)
            c.ok(cdp.value("document.querySelectorAll('.nws-slot, img').length") == 0 and len(cdp.value("window.__pp")) == pp, "turning text-only on again removes the pictures and asks for no more")
        nasa_checks(cdp, srv, c, width, dark, shots)
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    return c


def main():
    shots = os.environ.get("SHOTS")
    bad = 0
    for width in [int(x) for x in os.environ.get("WIDTHS", "375,1440").split(",")]:
        for dark in (False, True):
            c = run(width, dark, shots, full=not dark)
            print(f"{c.name}: {c.n - c.bad} of {c.n} checks passed")
            bad += c.bad
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
