#!/usr/bin/env python3
"""Headless Chrome: the calendar colours on the ring (RING-1) at 375 x 812, light and dark, with a fixed clock and zone.

Run: python3 -I scripts/browser/test_ring_colour.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Made-up calendars and plans, a stand-in for the calendar and weather answers; no network. Checks: with no plan the band
is open; with 3, 12, overlapping and over-midnight plans each mark has the colour of its calendar, the same colour as the
chip of its row, and the row says the calendar's name; a calendar name with markup stays text; with no diary plan the
rows name no calendar; plans at the same time are joined by the bar; the moon is clear of the sun; a ring that cannot
load or does not come says why the Line stands there.
"""
import base64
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

DATE = ring.DATE
NAMES = {"c-aaaaaa": ("Work", "navy"), "c-bbbbbb": ("Family", "teal"), "c-cccccc": ('<b>Club</b>', "pink")}
# The diaries answer with what the test put in localStorage, by calendar: [start, end, title], local times with a date.
DIARIES = """(() => { const real = window.fetch; window.fetch = async (url, init) => { if (!String(url).startsWith('/api/calendar')) return real(url, init);
  const all = JSON.parse(localStorage.getItem('zpTestDiaries') || '{}'); const list = all[JSON.parse(init.body).source] || [];
  return new Response(JSON.stringify({events: list.map(([a, b, title], i) => ({id: 'e' + i, title, start: new Date(a).toISOString(), end: new Date(b).toISOString(), allDay: false}))}), {status: 200}); }; })()"""
SETUP = """(async (names) => { const st = await import('/js/lib/store.js'), secrets = await import('/js/lib/secrets.js'); await secrets.ready();
  st.set('calendars', Object.entries(names).map(([id, [name, colour]]) => ({id, name, colour, kind: 'link', enabled: true})));
  for (const id of Object.keys(names)) await secrets.setLink(id, 'https://calendar.google.com/made-up/' + id + '.ics');
  st.set('look', 'ring'); st.set('fmt', {clock: '24', date: 'dm', units: 'metric'}); return true; })"""
# Each mark and each row, with the colour it is drawn in and the colour its calendar has in this theme.
SEE = """(() => { const r = document.querySelector('.rg'); if (!r) return null; const root = getComputedStyle(document.documentElement);
  const rgb = (v) => { const e = document.createElement('i'); e.setAttribute('data-css', ''); e.style.color = v; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
  const token = (k) => rgb(root.getPropertyValue('--cal-' + k).trim());
  const marks = [...r.querySelectorAll('.rg-over .rg-ev')].map((g) => ({n: Number(g.dataset.n), c: g.dataset.c, fill: getComputedStyle(g.querySelector('.rg-bone')).fill, want: token(g.dataset.c)}));
  const rows = [...r.querySelectorAll('.rg-row')].map((b) => ({n: Number(b.dataset.n), title: b.querySelector('.rg-tt').textContent, cal: b.querySelector('.rg-cal')?.textContent ?? null, chip: getComputedStyle(b.querySelector('.rg-chip')).backgroundColor}));
  const bars = [...r.querySelectorAll('.rg-pair')].map((li) => { const s = getComputedStyle(li, '::before'); return [li.querySelector('.rg-tt').textContent, li.dataset.at || '', s.width, s.backgroundColor === rgb(root.getPropertyValue('--text').trim())]; });
  const sun = r.querySelector('.rg-under .rg-sun'), moon = r.querySelector('.rg-under g');
  let apart = null; if (sun && moon) { const m = moon.getAttribute('transform').match(/translate\\(([\\d.-]+) ([\\d.-]+)\\)/); apart = [Math.hypot(sun.getAttribute('cx') - m[1], sun.getAttribute('cy') - m[2]), 2 * sun.getAttribute('r')]; }
  return {marks, rows, bars, apart, injected: !!r.querySelector('.rg-rows b'), sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth}; })()"""


def at(date, time):
    return f"{date}T{time}:00+02:00"


def span(title, a, b, first=DATE, last=DATE):
    return [at(first, a), at(last, b), title]


def main():
    c = h.Checks("ring-colour")
    tmp = tempfile.mkdtemp(prefix="zp-ring-colour-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Network.enable")
        for src in (ring.ERRORS, news.STUB, fx.STUB, ring.ANSWERS, DIARIES, day.ZONE, day.CLOCK):
            cdp.call("Page.addScriptToEvaluateOnNewDocument", source=src)
        cdp.call("Emulation.setTimezoneOverride", timezoneId="Europe/Zurich")
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(fx.SETUP, wait=True)
        h.settle(cdp, 600, 8000)
        cdp.value(fx.SETUP, wait=True)
        cdp.value(SETUP + f"({json.dumps(NAMES)})", wait=True)
        turn = [0]

        def open_at(hhmm="11:40"):
            turn[0] += 1
            cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T{hhmm}:00Z&off=7200&r={turn[0]}#/")
            h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!document.querySelector('.rg-rows:not([hidden])')", timeout=25)
            h.wait_for(cdp, "document.querySelector('.rg-pic').hidden || !!document.querySelector('.rg-pic img[data-on]')", timeout=10)
            h.settle(cdp, 800, 8000)
            cdp.sleep(450)

        def shot(name):
            if os.environ.get("SHOTS"):
                Path(os.environ["SHOTS"], f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

        def case(name, own, diaries, tasks=()):
            cdp.value(ring.PLANS + f"({json.dumps(DATE)}, {json.dumps(own)})", wait=True)
            cdp.value(ring.TODOS + f"({json.dumps(DATE)}, {json.dumps(list(tasks))})", wait=True)
            cdp.value(f"localStorage.setItem('zpTestDiaries', {json.dumps(json.dumps(diaries))}); (async () => (await import('/js/lib/store.js')).remove('calcache'))()", wait=True)
            total = len(own) + len(tasks) + sum(len(v) for v in diaries.values())
            open_at()
            h.wait_for(cdp, f"document.querySelectorAll('.rg-over .rg-ev').length === {total}", timeout=10)
            want = {title: NAMES[cid] for cid, v in diaries.items() for _, _, title in v}
            want.update({p[2]: ("Mine", "sun") for p in own})
            want.update({text: ("Tasks", "sun") for _, text in tasks})
            for theme in ("light", "dark"):
                cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": theme}])
                h.settle(cdp, 400, 4000)
                v = cdp.value(SEE)
                label = f"{name}, {theme}"
                c.ok(len(v["marks"]) == total and len(v["rows"]) == total, f"{label}: {total} marks and rows", f"{len(v['marks'])} {len(v['rows'])}")
                rows = {r["n"]: r for r in v["rows"]}
                wrong = [(m, rows.get(m["n"])) for m in v["marks"] if m["fill"] != m["want"] or m["n"] not in rows or rows[m["n"]]["chip"] != m["fill"] or m["c"] != want.get(rows[m["n"]]["title"], ("", ""))[1]]
                c.ok(not wrong, f"{label}: each mark has its calendar's colour, and so has its row", str(wrong[:3]))
                said = [r for r in v["rows"] if r["cal"] != (want[r["title"]][0] if diaries else None)]
                c.ok(not said and not v["injected"], f"{label}: each row says its calendar, as text" if diaries else f"{label}: no diary, no calendar names", str(said[:3]))
                c.ok(v["apart"] is None or v["apart"][0] >= v["apart"][1] + 2, f"{label}: the moon is clear of the sun", str(v["apart"]))
                c.ok(v["sw"] <= v["W"], f"{label}: no sideways scroll", f"{v['sw']}/{v['W']}")
                shot(f"{name}-{theme}")
            return v

        v = case("none", [], {})
        c.ok(v["marks"] == [] and v["bars"] == [], "no plans: the band is open", str(v["marks"]))
        case("own-only", [["15:00", "16:00", "Own walk"]], {}, [["17:00", "Pay the rent"]])
        case("three", [["15:00", "16:00", "Own walk"]], {"c-aaaaaa": [span("Standup", "14:00", "14:30")], "c-bbbbbb": [span("Dinner", "19:00", "21:00")]})
        ids = list(NAMES)
        twelve = {cid: [span(f"Plan {i}", f"{8 + i:02d}:00", f"{8 + i:02d}:45") for i in range(12) if ids[i % 3] == cid] for cid in ids}
        case("twelve", [], twelve)
        v = case("overlap", [["15:00", "17:00", "Own walk"]], {"c-aaaaaa": [span("Review", "15:00", "16:30")], "c-bbbbbb": [span("School run", "15:30", "16:00")],
                 "c-cccccc": [span("Practice", "15:45", "18:00")]}, [["15:15", "Call the bank"]])
        c.ok(len(v["bars"]) >= 4 and all(b[2] == "3px" and b[3] for b in v["bars"]) and [b[1] for b in v["bars"]].count("first") >= 1,
             "overlapping: the rows are joined by the 3 px ink bar", str(v["bars"]))
        case("over-midnight", [], {"c-aaaaaa": [span("Night shift", "23:00", "07:00", "2026-10-14", DATE)], "c-bbbbbb": [span("Late film", "22:30", "00:30", DATE, "2026-10-16")]})

        # The ring that cannot load, and the ring that does not come: the Line says why it stands there.
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
        cdp.call("Network.setBypassServiceWorker", bypass=True)
        cdp.call("Network.setCacheDisabled", cacheDisabled=True)
        why = "document.querySelector('.today-hello .rg-why')?.textContent || ''"
        cdp.call("Network.setBlockedURLs", urls=["*/js/lib/ring.js*"])
        turn[0] += 1
        cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T11:40:00Z&off=7200&r={turn[0]}#/")
        h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!({why})", timeout=20)
        c.ok("could not load" in cdp.value(why), "a ring that cannot load: the Line says so", cdp.value(why))
        shot("failed-light")
        cdp.call("Network.setBlockedURLs", urls=[])
        cdp.call("Fetch.enable", patterns=[{"urlPattern": "*/js/lib/ring.js*"}])
        turn[0] += 1
        cdp.call("Page.navigate", url=srv.url + f"?at={DATE}T11:40:00Z&off=7200&r={turn[0]}#/")
        h.wait_for(cdp, f"location.search.endsWith('&r={turn[0]}') && !!({why})", timeout=20)
        c.ok("taking a while" in cdp.value(why), "a ring that does not come: the Line says why", cdp.value(why))
        shot("slow-light")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
    c.finish()


if __name__ == "__main__":
    main()
