"""Shared fixture for the Today tests (ZP-UI3): a stand-in for /api/weather and /api/calendar, and a setup that
gives the page a place, a diary link, a layout in the old stored order and a to-do you type through the real form.
No network and no real values: the place, the link and the key are made-up test values on a local page.
"""
STUB = """(() => {
  const real = window.fetch.bind(window);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  const MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
  const fan = (o, f, arr) => { MODELS.forEach((m) => { o[f + '_' + m] = arr; }); };
  function forecast() {
    const now = new Date(); now.setMinutes(0, 0, 0);
    const days = [...Array(7)].map((_, i) => { const d = new Date(now.getTime() + i * 86400000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; });
    const hours = [...Array(7 * 24)].map((_, i) => new Date(new Date(days[0] + 'T00:00').getTime() + i * 3600000));
    const daily = { time: days }; const hourly = { time: hours.map(iso) };
    fan(daily, 'weather_code', days.map(() => 3)); fan(daily, 'temperature_2m_max', days.map(() => 14)); fan(daily, 'temperature_2m_min', days.map(() => 7));
    fan(daily, 'apparent_temperature_max', days.map(() => 13)); fan(daily, 'apparent_temperature_min', days.map(() => 6));
    fan(daily, 'precipitation_probability_max', days.map(() => 30)); fan(daily, 'precipitation_sum', days.map(() => 0.4));
    fan(hourly, 'weather_code', hours.map(() => 3)); fan(hourly, 'temperature_2m', hours.map(() => 12)); fan(hourly, 'precipitation_probability', hours.map(() => 20));
    fan(hourly, 'precipitation', hours.map(() => 0)); fan(hourly, 'wind_speed_10m', hours.map(() => 9));
    return { utc_offset_seconds: -new Date().getTimezoneOffset() * 60, current: { temperature_2m: 12, apparent_temperature: 11, weather_code: 3, relative_humidity_2m: 70, wind_speed_10m: 9, is_day: 1, cloud_cover: 80, pressure_msl: 1015 }, daily, hourly };
  }
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('/api/weather')) {
      const body = JSON.parse(init.body);
      if (body.kind === 'forecast') return new Response(JSON.stringify(forecast()), { status: 200 });
      return new Response(JSON.stringify({}), { status: 200 });
    }
    if (u.startsWith('/api/calendar')) {
      const s = new Date(Date.now() + 25 * 60000); const e = new Date(s.getTime() + 3600000);
      const sameDay = s.getDate() === new Date().getDate();
      const ev = sameDay ? { id: 'e1', title: 'Team call with the Geneva office', start: s.toISOString(), end: e.toISOString(), allDay: false }
        : { id: 'e1', title: 'Team call with the Geneva office', start: `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}`, end: '9999-01-01', allDay: true };
      if (!sameDay) { const t = new Date(); t.setDate(t.getDate() + 1); ev.end = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; }
      return new Response(JSON.stringify({ events: [ev] }), { status: 200 });
    }
    return real(url, init);
  };
})()"""

# Layout as the "My day" preset stores it: glance first, then weather, calendar, to-do, news, calm.
SETUP = """(async () => {
  (await import('/js/lib/store.js')).set('lastExport', (await import('/js/lib/download.js')).stamp());   // no backup reminder here (test_safety.py covers it)
  const secrets = await import('/js/lib/secrets.js');
  await secrets.ready();
  await secrets.setAppKey('k-test');
  const st = await import('/js/lib/store.js');
  st.set('places', [{id: 'pl-1', name: 'Geneva', lat: 46.2, lon: 6.14}]);
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const cl = await import('/js/lib/cal-list.js');
  if (!cl.list().length) { const c = cl.add({name: 'Test diary', colour: 'slate', kind: 'link'}); await secrets.setLink(c.id, 'https://calendar.google.com/calendar/ical/test/basic.ics'); }
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('glance'), mk('weather', {size: 'compact', config: {placeId: 'pl-1'}}), mk('calendar'), mk('todo'), mk('news', {size: 'full'}), mk('calm', {collapsed: true}), mk('tools', {collapsed: true})]});
  return true;
})()"""

# The top of Today as the Line (Settings, How Today looks): for the tests of the Line. Unset, a page shows the ring.
LINE = "(async () => { (await import('/js/lib/store.js')).set('look', 'line'); return true; })()"
