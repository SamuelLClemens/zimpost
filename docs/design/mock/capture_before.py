#!/usr/bin/env python3
"""ZP-DESIGN1 step 2: capture today's screens and measure the look. Docs tool, not shipped.
Usage: python3 -I capture_today.py WORKTREE OUTDIR
Screens: Home (all card types), News, Settings, Quiz (first run), Checkup; widths 375 and 1440; light and dark.
"""
import base64
import json
import shutil
import sys
import tempfile
import time
from pathlib import Path

WT = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(WT / "scripts" / "browser"))
import harness as h  # noqa: E402

STUB = r"""(() => {
  const models = ["ecmwf_ifs025", "gfs_seamless", "icon_seamless", "ukmo_seamless"];
  const now = new Date(); now.setMinutes(0, 0, 0);
  const days = [...Array(7)].map((_, i) => new Date(Date.now() + i * 864e5).toISOString().slice(0, 10));
  const hours = [...Array(72)].map((_, i) => new Date(now.getTime() + i * 36e5).toISOString().slice(0, 13) + ":00");
  const daily = { time: days };
  const hourly = { time: hours };
  const put = (o, f, arr) => models.forEach((m) => { o[f + "_" + m] = arr; });
  put(daily, "weather_code", days.map((_, i) => [1, 2, 3, 61, 1, 0, 2][i]));
  put(daily, "temperature_2m_max", days.map((_, i) => 14 + i % 3));
  put(daily, "temperature_2m_min", days.map((_, i) => 6 + i % 2));
  put(daily, "precipitation_probability_max", days.map((_, i) => [10, 20, 40, 80, 10, 0, 20][i]));
  put(daily, "sunrise", days.map((d) => d + "T07:10")); put(daily, "sunset", days.map((d) => d + "T16:40"));
  put(daily, "uv_index_max", days.map(() => 2)); put(daily, "wind_speed_10m_max", days.map(() => 14));
  put(hourly, "weather_code", hours.map((_, i) => [1, 2, 3][i % 3]));
  put(hourly, "temperature_2m", hours.map((_, i) => 9 + Math.round(4 * Math.sin(i / 4))));
  put(hourly, "precipitation_probability", hours.map((_, i) => (i * 7) % 60));
  const forecast = { utc_offset_seconds: 0, current: { temperature_2m: 12, apparent_temperature: 10, weather_code: 2, relative_humidity_2m: 70,
    wind_speed_10m: 12, precipitation: 0, is_day: 1, wind_direction_10m: 230, cloud_cover: 40 }, daily, hourly };
  const rss = (id) => {
    const item = (n, t, d) => `<item><title>${t}</title><link>https://www.bbc.co.uk/news/${id}-${n}</link><description>${d}</description><pubDate>${new Date(Date.now() - n * 3600000).toUTCString()}</pubDate></item>`;
    return `<?xml version="1.0"?><rss><channel>${item(1, 'Sample headline: talks resume after a pause', 'Delegations met for a second day.')}${item(2, 'Sample headline: floods close a main road', 'Heavy rain cut the road.')}${item(3, 'Sample headline: city opens a new library', 'The library opens on Monday.')}</channel></rss>`;
  };
  const real = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/news')) {
      const ids = JSON.parse(init.body).feeds;
      return new Response(JSON.stringify({feeds: ids.map((id) => ({id, status: 'ok', fetchedAt: Date.now(), xml: rss(id)}))}), {status: 200});
    }
    if (u.startsWith('/api/weather')) {
      const b = JSON.parse(init.body);
      if (b.kind === 'forecast') return new Response(JSON.stringify(forecast), {status: 200});
      return new Response(JSON.stringify({}), {status: 200});
    }
    if (u.startsWith('/api/stocks')) {
      const b = JSON.parse(init.body);
      if (b.search) return new Response(JSON.stringify({matches: []}), {status: 200});
      const px = {SAMPLEA: [182.4, 1.32, 0.73], SAMPLEB: [61.05, -0.84, -1.36], SAMPLEC: [412.9, 3.1, 0.76]};
      return new Response(JSON.stringify({fetchedAt: Date.now(), items: (b.symbols || []).map((s) => ({symbol: s, price: (px[s] || [10, 0, 0])[0], change: (px[s] || [10, 0, 0])[1], pct: (px[s] || [10, 0, 0])[2]}))}), {status: 200});
    }
    if (u.startsWith('/api/')) return new Response(JSON.stringify({error: 'stub'}), {status: 503});
    return real(url, init);
  };
})()"""

TYPES = ["glance", "weather", "calendar", "todo", "notes", "shopping", "budget", "mycal", "news", "calm", "stocks", "tools"]
SETUP = """(async () => {
  const s = await import('/js/lib/secrets.js');
  await s.ready();
  await s.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Sample City', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const lay = st.get('layout') || {cards: []};
  const have = new Set((lay.cards || []).map((c) => c.type));
  for (const type of %s) if (!have.has(type)) lay.cards.push({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}});
  lay.cards.forEach((c) => { c.collapsed = false; delete c.removed; });
  st.set('layout', lay);
  return true;
})()""" % json.dumps(TYPES)

MEASURE = (Path(__file__).resolve().parent / "measure.js").read_text(encoding="utf-8")


SEED = r"""(async () => {
  const add = async (sel, text) => { const f = document.querySelector(sel); if (!f) return 'no ' + sel; const i = f.querySelector("input[type='text']"); i.value = text; i.dispatchEvent(new Event('input', {bubbles: true})); f.requestSubmit(); await new Promise((r) => setTimeout(r, 500)); return 'ok'; };
  const out = [];
  for (const t of ['Call the dentist', 'Pay the water bill', 'Book train tickets']) out.push(await add('.td-add', t));
  for (const t of ['Milk', 'Bread', 'Apples']) out.push(await add('.shp-add', t));
  for (const t of ['SAMPLEA', 'SAMPLEB', 'SAMPLEC']) out.push(await add('.stk-add, form:has(input[placeholder="Company or symbol"])', t));
  return out.join(',');
})()"""

SCREENS = [("home", "#/"), ("news", "#/news"), ("settings", "#/settings"), ("quiz", "#/quiz"), ("checkup", "checkup/")]


def shot(cdp, path, width, max_h):
    hgt = min(int(cdp.value("document.documentElement.scrollHeight") or 900), max_h)
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=hgt, deviceScaleFactor=1, mobile=width < 500)
    cdp.sleep(400)
    data = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=False)["data"]
    Path(path).write_bytes(base64.b64decode(data))
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=(812 if width < 500 else 900), deviceScaleFactor=1, mobile=width < 500)


def run(width, scheme, srv, results):
    chrome, profile, cdp = h.start_chrome(width, 812 if width < 500 else 900)
    try:
        cdp.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && document.getElementById('version').textContent.includes('Version ')")
        cdp.value(SETUP, wait=True)
        cdp.sleep(2000)
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?seed=1#/")
        cdp.sleep(3500)
        print("seed", cdp.value(SEED, wait=True), flush=True)
        for name, frag in SCREENS:
            url = srv.url + ("?r=%d" % time.time_ns()) + (frag if frag.startswith("#") else "")
            if not frag.startswith("#"):
                url = srv.url + frag
            cdp.call("Page.navigate", url=url)
            cdp.sleep(3500)
            m = cdp.value(MEASURE)
            results[f"{name}-{width}-{scheme}"] = m
            if name == "home":
                rects = cdp.value("[...document.querySelectorAll('#screen .card, #screen [data-cid]')].filter((e) => !e.parentElement.closest('[data-cid]')).map((e) => { const r = e.getBoundingClientRect(); return {t: (e.dataset.cid || e.className).replace(/[^a-z0-9-]/gi, '_').slice(0, 30), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height}; })")
                results[f"cards-{width}-{scheme}"] = rects
                for r in (rects or [])[:16]:
                    if r["w"] < 50 or r["h"] < 30:
                        continue
                    data = cdp.call("Page.captureScreenshot", format="png", captureBeyondViewport=True,
                                    clip={"x": r["x"], "y": r["y"], "width": r["w"], "height": min(r["h"], 1600), "scale": 1})["data"]
                    Path(OUT / f"before-card-{r['t']}-{width}-{scheme}.png").write_bytes(base64.b64decode(data))
            shot(cdp, OUT / f"before-{name}-{width}-{scheme}.png", width, 4000 if width < 500 else 2400)
            print("captured", name, width, scheme, flush=True)
    finally:
        h.stop_chrome(chrome, profile)


def main():
    tmp = tempfile.mkdtemp(prefix="zp-design1-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    results = {}
    try:
        for width in (375, 1440):
            for scheme in ("light", "dark"):
                run(width, scheme, srv, results)
    finally:
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    (OUT / "measure-before.json").write_text(json.dumps(results, indent=1))
    print("done", len(results))


if __name__ == "__main__":
    main()
