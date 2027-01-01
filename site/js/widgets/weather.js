// Weather widget: Mekonging's weather screen, ported. "Right now" with sun, moon, air and UV;
// sea and tides for a coastal place; the next 24 hours as a ring with an hour detail and a
// forecast calendar; then the 10-day list with the multi-model source switch. Every printed unit
// switches on a tap. Open-Meteo, no key. Touches only host and ctx.
// The last reading is kept in its piece, so a reopen (or a failed fetch) paints at once.
import { esc } from "../lib/dom.js";
import { phoneIso } from "../lib/weather.js";
import { sunTimes } from "../lib/sun.js";
import { isFresh, ageText } from "../lib/fresh.js";
import { t } from "../lib/i18n.js";
import {
  loadWeather, weatherWhy, weatherKey, asOfNow, sourceDay, sourceHour, wmo, describe,
  WX_MODELS, WX_MODEL_LABELS,
} from "../lib/weather.js";
import { rainSection, hourAhead } from "../lib/wx-rain.js";
import { makeFmt, compass, metricSeg, sourceSeg, next24h, ringSvg, hourDetail, calendar } from "../lib/wx-ui.js";
import { wxDayDate, sunClock, fmtDaylight, sunMoon, airBlock, uvBlock } from "../lib/wx-sky.js";
import { fetchMarine, seaSection, SEA_FRESH_MS } from "../lib/wx-sea.js";

export const manifest = {
  id: "weather",
  title: "Weather",
  icon: "sun",
  group: "today",
  sizes: ["full"],
  defaults: { size: "full", collapsed: false, config: {} },
  configFields: [], // place and units come from Settings until the edit sheet (slice 4)
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "shareable",
};

const SEGMENTS = [
  { label: "Morning", from: 6, to: 12 },
  { label: "Afternoon", from: 12, to: 18 },
  { label: "Evening", from: 18, to: 24 },
  { label: "Night", from: 0, to: 6 },
];
const SOURCES = ["average", ...WX_MODELS];
const ATTRIBUTION = 'Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0).';
const SHOW_DAYS = 10;
const HINT = "Tap any unit, like °C, km/h, mm or m, to switch it. " +
  "Tap a day in the 10-day forecast for its morning, afternoon, evening and night.";

// Listeners per card body, so a Retry (same body, new render) never doubles them.
const live = new WeakMap();

const online = () => typeof navigator === "undefined" || navigator.onLine !== false;

function statGrid(pairs, cls) {
  const cells = pairs
    .filter((p) => p && p[1] != null && p[1] !== "")
    .map(([lbl, val]) => `<div class="wx-stat"><span class="wx-stat-lbl">${esc(lbl)}</span><span class="wx-stat-val">${esc(val)}</span></div>`)
    .join("");
  return `<div class="wx-stats${cls ? ` ${cls}` : ""}">${cells}</div>`;
}

function daySegments(hourly, date) {
  const hrs = hourly.filter((x) => x.t.slice(0, 10) === date);
  return SEGMENTS.map((seg) => {
    const inSeg = hrs.filter((x) => {
      const hr = Number(x.t.slice(11, 13));
      return hr >= seg.from && hr < seg.to;
    });
    if (!inSeg.length) return null;
    const hums = inSeg.map((x) => x.hum).filter((v) => v != null);
    const temps = inSeg.map((x) => x.temp).filter((v) => v != null);
    return {
      label: seg.label,
      code: Math.max(...inSeg.map((x) => x.code || 0)),
      pp: Math.max(...inSeg.map((x) => (x.pp == null ? 0 : x.pp))),
      precip: inSeg.reduce((a, x) => a + (x.precip || 0), 0),
      snow: inSeg.reduce((a, x) => a + (x.snow || 0), 0),
      tmin: temps.length ? Math.min(...temps) : null,
      tmax: temps.length ? Math.max(...temps) : null,
      hum: hums.length ? Math.round(hums.reduce((a, b) => a + b, 0) / hums.length) : null,
    };
  }).filter(Boolean);
}

// Rain reads as probability and amount together; snow only when there is some.
function rainLine(fmt, prob, mm, snow) {
  const parts = [];
  if (prob != null) parts.push(`💧${Math.round(prob)}%${mm > 0 ? ` (${fmt.precip(mm)})` : ""}`);
  if (snow > 0) parts.push(`❄️${fmt.snow(snow)}`);
  return parts.length ? ` · ${parts.join(" · ")}` : "";
}

function sourceNote(source) {
  if (!source || source === "average") {
    return `Forecast averaged across up to ${WX_MODELS.length} independent models ` +
      `(${WX_MODELS.map((m) => WX_MODEL_LABELS[m]).join(", ")}) for stronger accuracy. ` +
      "Current conditions are Open-Meteo's own live reading.";
  }
  return `Showing ${WX_MODEL_LABELS[source]} only, not the average. Current conditions above are still ` +
    "Open-Meteo's own live reading: it is never split by model.";
}

// ---- Sections -------------------------------------------------------------------

function nowSection(view, today, place, fmt, air, fetchedAt) {
  const c = view.current || {};
  const [clabel, cemoji] = wmo(c.code);
  const cdir = compass(c.windDir);
  const stats = statGrid([
    ["Feels like", fmt.temp(c.apparent)],
    ["Humidity", c.humidity != null ? `${c.humidity}%` : null],
    ["Dew point", c.dew != null ? fmt.temp(c.dew) : null],
    ["Wind", `${fmt.wind(c.wind)}${cdir ? ` from ${cdir}` : ""}`],
    ["Gusts", c.gust != null ? fmt.wind(c.gust) : null],
    ["Rain today", today && today.rainProb != null
      ? `${Math.round(today.rainProb)}%${today.precip > 0 ? ` · ${fmt.precip(today.precip)}` : ""}` : null],
    ["Cloud cover", c.cloud != null ? `${c.cloud}%` : null],
    ["Visibility", c.vis != null ? fmt.dist(c.vis) : null],
    ["Pressure", c.pressure != null ? fmt.pressure(c.pressure) : null],
    ["Rain now", c.precip > 0 ? fmt.precip(c.precip) : null],
    ["Snow now", c.snow > 0 ? fmt.snow(c.snow) : null],
  ]);
  const age = c.fromForecast
    ? `<p class="wx-age">📦 Forecast from ${esc(ageText(fetchedAt))}${online() ? "" : " · offline"}</p>` : "";
  const uv = today ? uvBlock(today.uv) : "";
  return `<section class="wx-sec wx-now" aria-label="Right now">
    <div class="wx-now-row">
      <span class="wx-now-emo" aria-hidden="true">${cemoji}</span>
      <div class="wx-now-main">
        <div class="wx-now-temp">${esc(fmt.temp(c.temp))}</div>
        <div class="wx-muted">${esc(c.fromForecast ? `${clabel} · forecast` : clabel)}</div>
      </div>
    </div>
    <div class="wx-muted wx-now-place">${esc(place.name)}${today ? ` · ${esc(wxDayDate(today.date))}` : ""}</div>
    ${age}${stats}
    <div class="wx-now-div"></div>${sunMoon(today, place)}
    <div class="wx-now-div"></div>${airBlock(air, online())}
    ${uv ? `<div class="wx-now-div"></div>${uv}` : ""}
  </section>`;
}

function vizSection(view, state, fmt, place) {
  const hours = next24h(view);
  if (!hours.length) return "";
  const sel = state.sel != null && state.sel < hours.length ? state.sel : null;
  return `${rainSection(view, fmt)}<h3 class="wx-h">Next 24 hours</h3>
    ${metricSeg(state.metric)}
    <div class="wx-ring-slot">${ringSvg(hours, state.metric, sel, fmt, place.name)}</div>
    ${sel != null ? hourDetail(hours[sel], fmt) : '<p class="wx-muted wx-small wx-center">Tap an hour on the ring for its detail.</p>'}
    <details class="wx-cal-fold"${state.calOpen ? " open" : ""}>
      <summary>Upcoming forecast</summary>
      ${calendar(view, state.metric, fmt)}
    </details>`;
}

// Home view (owner request 2026-12-03): the ring with its six measurement buttons, as in
// Mekonging; "More weather" opens everything else.
function wheelSection(view, state, fmt, place) {
  const hours = next24h(view);
  if (!hours.length) return '<p class="wx-muted wx-center">No hourly forecast yet.</p>';
  const sel = state.sel != null && state.sel < hours.length ? state.sel : null;
  return `${rainSection(view, fmt)}${metricSeg(state.metric)}
    <div class="wx-ring-slot">${ringSvg(hours, state.metric, sel, fmt, place.name)}</div>
    ${sel != null ? hourDetail(hours[sel], fmt) : '<p class="wx-muted wx-small wx-center">Tap an hour on the ring for its detail.</p>'}`;
}

function dayRow(d, hourly, state, fmt, utcOffset, place) {
  // A town in another zone keeps its own days: the row then reads on the town's clock and says so (SUN-2).
  const away = phoneIso(`${d.date}T12:00`, utcOffset) !== `${d.date}T12:00`;
  const st = sunTimes(d.date, place.lat, place.lon);
  const sunAt = (ms) => (ms === null ? null : sunClock(ms, away ? utcOffset : undefined));
  const [dl, de] = wmo(d.code);
  const open = state.open.has(d.date);
  const segs = daySegments(hourly, d.date);
  const hums = segs.map((s) => s.hum).filter((v) => v != null);
  const dayHum = hums.length ? Math.round(hums.reduce((a, b) => a + b, 0) / hums.length) : null;
  const ddir = compass(d.windDir);
  let detail = "";
  if (state.source !== "average" && d.fallback) {
    detail += `<p class="wx-muted wx-small">${esc(WX_MODEL_LABELS[state.source])} has no forecast this far out - showing the multi-model average for this day.</p>`;
  }
  if (away) detail += `<p class="wx-muted wx-small">${esc(place.name)} local time</p>`;
  detail += statGrid([
    ["Feels like", `${fmt.temp(d.appMin)} – ${fmt.temp(d.appMax)}`],
    ["Rain", d.precip != null ? fmt.precip(d.precip) : null],
    ["Snow", d.snow > 0 ? fmt.snow(d.snow) : null],
    ["Humidity", dayHum != null ? `${dayHum}%` : null],
    ["UV", d.uv != null ? String(Math.round(d.uv)) : null],
    ["Wind", d.windMax != null ? `up to ${fmt.wind(d.windMax)}${ddir ? ` from ${ddir}` : ""}` : null],
    ["Gusts", d.gustMax != null ? `up to ${fmt.wind(d.gustMax)}` : null],
    ["Sunrise", sunAt(st.sunrise)],
    ["Sunset", st.sunset === null ? null : `${sunAt(st.sunset)}${d.daylight ? ` · ${fmtDaylight(d.daylight)}` : ""}`],
  ], "wx-day-stats");
  if (segs.length) {
    detail += segs.map((s) => {
      const [sl, se] = wmo(s.code);
      return `<div class="wx-part"><span class="wx-part-lbl">${s.label}</span><span class="wx-part-emo" aria-hidden="true">${se}</span>` +
        `<span class="wx-muted wx-grow">${esc(sl)}${esc(rainLine(fmt, s.pp, s.precip, s.snow))}${s.hum != null ? ` · Humidity ${s.hum}%` : ""}</span>` +
        `<span class="wx-part-t">${esc(fmt.temp(s.tmin))}/${esc(fmt.temp(s.tmax))}</span></div>`;
    }).join("");
  } else {
    detail += '<p class="wx-muted">Hourly breakdown unavailable - tap Refresh while online.</p>';
  }
  return `<button type="button" class="wx-day-head" data-day="${d.date}" aria-expanded="${open}">
      <span class="wx-day-date">${esc(wxDayDate(d.date))}</span>
      <span class="wx-day-emo" aria-hidden="true">${de}</span>
      <span class="wx-muted wx-grow">${esc(dl)}${esc(rainLine(fmt, d.rainProb, d.precip, d.snow))}${dayHum != null ? ` · Hum ${dayHum}%` : ""}</span>
      <span class="wx-day-t">${esc(fmt.temp(d.tmin))} / ${esc(fmt.temp(d.tmax))}</span>
      <span class="wx-muted wx-chev" aria-hidden="true">⌄</span>
    </button>
    <div class="wx-day-detail"${open ? "" : " hidden"}>${detail}</div>`;
}

// The models a reading holds. Without an app key there is only one (WX-OPEN): then there is nothing to switch.
const modelsIn = (daily) => WX_MODELS.filter((m) => daily.some((d) => d.bySource && d.bySource[m]));

export function daysSection(daily, hourly, state, fmt, utcOffset, place) {
  const held = modelsIn(daily);
  const note = held.length === 1 ? `Forecast from one model, ${WX_MODEL_LABELS[held[0]]}.` : sourceNote(state.source);
  const noon = daily.length ? `${daily[0].date}T12:00` : "";
  const whose = noon && phoneIso(noon, utcOffset) !== noon ? `Days are ${place.name}'s. ` : "";
  return `<h3 class="wx-h">${SHOW_DAYS}-day forecast</h3>
    ${held.length === 1 ? "" : sourceSeg(state.source)}
    <p class="wx-muted wx-small wx-note">${esc(whose + note)}</p>
    <div class="wx-days">${daily.slice(0, SHOW_DAYS).map((d) => dayRow(d, hourly, state, fmt, utcOffset, place)).join("")}</div>`;
}

function hintSection(open) {
  return `<details class="wx-hint"${open ? " open" : ""}>
    <summary><span aria-hidden="true">ⓘ</span> About this screen</summary>
    <p class="wx-muted wx-small">${esc(HINT)}</p>
  </details>`;
}

const hasSea = (sea) => !!(sea && !sea.none && sea.waveHeight != null);

// ---- Render -----------------------------------------------------------------

export async function render(host, ctx) {
  const { place, units } = ctx.config;
  if (!place) {
    if (ctx.title) ctx.title("");
    host.innerHTML = `<p>${esc(t("wxwhy.noPlace"))}</p>
      <a class="btn" href="#/settings">Open Settings</a>`;
    ctx.summary("No place yet", false, true);
    return;
  }
  // Each weather card carries its place's name, so several cards read apart when folded.
  if (ctx.title) ctx.title(place.name);
  const prev = live.get(host);
  if (prev) prev.abort();
  const ac = new AbortController();
  live.set(host, ac);

  // Units per family (lib/units.js); "zim:units" below repaints when any card switches one.
  const unitsNow = () => (ctx.units ? ctx.units.get() : units);
  let fmt = makeFmt(unitsNow());
  const key = weatherKey(place);
  const state = {
    metric: "temp", sel: null, open: new Set(), calOpen: false, hintOpen: false, ringOpen: false,
    source: "average", busy: false, full: false,
  };
  const viz = (v) => (state.full ? vizSection : wheelSection)(v.src, state, fmt, place);
  let data = null; // { key, rec, air, source, sea }
  let notice = "";

  const stored = await ctx.piece.read();
  if (stored && stored.key === key && stored.rec && asOfNow(stored.rec)) {
    data = stored;
    if (SOURCES.includes(stored.source)) state.source = stored.source;
  }

  const save = () => ctx.piece.write(data).catch(() => {});

  function views() {
    const view = asOfNow(data.rec);
    if (!view) return null;
    const source = modelsIn(view.daily).length === 1 ? "average" : state.source; // the choice is kept for later
    const daily = view.daily.map((d) => sourceDay(d, source));
    const hourly = hourAhead(view.hourly.map((x) => sourceHour(x, source)));
    return { view, daily, hourly, src: { ...view, daily, hourly } };
  }

  function slot(name, html) {
    const el = host.querySelector(`[data-slot="${name}"]`);
    if (el) el.innerHTML = html;
    return el;
  }

  function paint() {
    const v = data && views();
    if (!v) {
      host.innerHTML = notice
        ? `<p class="notice">${esc(notice)}</p>
           <button type="button" class="btn-quiet" data-act="refresh">Try again</button>`
        : '<div class="skel" role="status" aria-label="Loading weather"><span class="skel-line skel-head"></span><span class="skel-line"></span><span class="skel-line skel-short"></span></div>';
      ctx.summary(notice ? "No weather yet" : "Loading...", false, false, notice ? null : { as: "wait", parts: [] });
      return;
    }
    const c = v.view.current || {};
    const updated = `Last updated ${ageText(data.rec.fetchedAt)}${online() ? "" : " · offline"}`;
    const stale = data.rec.fetchedAt && Date.now() - data.rec.fetchedAt > 3600000 ? `, ${ageText(data.rec.fetchedAt)}` : "";
    const sky = `${describe(c.code, c.isDay !== false).label}${stale}`;
    const today0 = v.daily[0];
    const range = today0 && today0.tmax != null && today0.tmin != null ? `High ${fmt.temp(today0.tmax)}, low ${fmt.temp(today0.tmin)}` : "";
    ctx.summary(`${fmt.temp(c.temp)}, ${sky}`, true, false, { as: "sky", parts: [["b", fmt.temp(c.temp)], ["span", sky], ...(range ? [["em", range]] : [])] });
    if (!state.full) {
      // Look D (ZP-UI3): the temperature, the sky and today's high and low first; the ring opens under "Next 24 hours".
      const [skyLabel, skyEmoji] = wmo(c.code);
      const day0 = v.daily[0];
      const hl = day0 && day0.tmax != null && day0.tmin != null ? `High ${fmt.temp(day0.tmax)}, low ${fmt.temp(day0.tmin)}` : "";
      host.innerHTML = `<div class="wx-top"><span class="wx-top-emo" aria-hidden="true">${skyEmoji}</span>
        <div class="wx-top-main"><div class="wx-now-temp">${esc(fmt.temp(c.temp))}</div><div class="wx-muted">${esc(skyLabel)}${hl ? ` · ${esc(hl)}` : ""}</div></div></div>
        <details class="wx-ringbox"${state.ringOpen ? " open" : ""}><summary>Next 24 hours</summary><section class="wx-sec wx-wheel" data-slot="viz">${viz(v)}</section></details>
        <div class="wx-foot">
          ${notice ? `<p class="notice">${esc(notice)}</p>` : ""}
          <button type="button" class="wx-more" data-act="more" aria-expanded="false">More weather: now, air, ${hasSea(data.sea) ? "sea, " : ""}${SHOW_DAYS} days</button>
          <p class="wx-muted wx-small wx-center">${ATTRIBUTION}</p>
        </div>`;
      return;
    }
    const sea = hasSea(data.sea) ? seaSection(data.sea, place, fmt) : "";
    host.innerHTML = `${hintSection(state.hintOpen)}
      ${nowSection(v.view, v.daily[0], place, fmt, data.air, data.rec.fetchedAt)}
      ${sea ? `<section class="wx-sec wx-sea" aria-label="Sea and tides">${sea}</section>` : ""}
      <section class="wx-sec" data-slot="viz">${vizSection(v.src, state, fmt, place)}</section>
      <section class="wx-sec" data-slot="days">${daysSection(v.daily, v.hourly, state, fmt, v.view.utcOffset, place)}</section>
      <div class="wx-foot">
        ${notice ? `<p class="notice">${esc(notice)}</p>` : ""}
        <p class="wx-muted wx-center">${esc(updated)}</p>
        <button type="button" class="btn-quiet wx-refresh" data-act="refresh"${state.busy ? " disabled" : ""}>${state.busy ? "Refreshing..." : "Refresh (needs internet)"}</button>
        <button type="button" class="wx-more" data-act="more" aria-expanded="true">Show less</button>
        <p class="wx-muted wx-small wx-center">${ATTRIBUTION}</p>
      </div>`;
  }

  function safePaint() {
    try {
      paint();
    } catch (err) {
      host.innerHTML = '<p class="notice">The weather could not be shown. Tap Refresh to try again.</p>' +
        '<button type="button" class="btn-quiet" data-act="refresh">Refresh</button>';
      ctx.summary("Weather needs a refresh");
    }
  }

  async function refresh(force) {
    if (state.busy) return;
    state.busy = true;
    const btn = host.querySelector(".wx-refresh");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Refreshing...";
    }
    // Sea and tides ride along, hourly; a failed or inland answer never fails the card.
    const seaStale = force || !data || !data.sea || !isFresh(data.sea.fetchedAt, SEA_FRESH_MS);
    const seaCall = seaStale ? fetchMarine(place, force).catch(() => null) : Promise.resolve(null);
    try {
      const r = await loadWeather(place, data, force);
      const sea = await seaCall;
      if (r.changed || !data || sea) {
        data = { key, rec: r.rec, air: r.air, source: state.source, sea: sea || (data && data.sea) || null };
        await save();
      }
      notice = "";
    } catch (err) {
      const sea = await seaCall;
      if (data && ((err.air && err.air !== data.air) || sea)) {
        if (err.air) data.air = err.air;
        if (sea) data.sea = sea;
        await save();
      }
      notice = `${data ? "Could not refresh. Showing the last reading." : "Could not load the forecast."} ${t(weatherWhy(err.code))}`;
    } finally {
      state.busy = false;
    }
    if (host.isConnected) safePaint();
  }

  // ---- Events (delegated, one set per body) ----
  host.addEventListener("click", (e) => {
    const t = e.target;
    const metric = t.closest("[data-metric]");
    if (metric) {
      state.metric = metric.dataset.metric;
      const v = views();
      const el = v && slot("viz", viz(v));
      const again = el && el.querySelector(`[data-metric="${state.metric}"]`);
      if (again) again.focus();
      return;
    }
    const wedge = t.closest("[data-i]");
    if (wedge) {
      const i = Number(wedge.getAttribute("data-i"));
      state.sel = state.sel === i ? null : i;
      const v = views();
      if (v) slot("viz", viz(v));
      return;
    }
    const source = t.closest("[data-source]");
    if (source) {
      state.source = source.dataset.source;
      if (data) {
        data.source = state.source;
        save();
      }
      const v = views();
      if (v) {
        slot("viz", viz(v));
        const el = slot("days", daysSection(v.daily, v.hourly, state, fmt, v.view.utcOffset, place));
        const again = el && el.querySelector(`[data-source="${state.source}"]`);
        if (again) again.focus();
      }
      return;
    }
    const day = t.closest("[data-day]");
    if (day) {
      const date = day.dataset.day;
      const detail = day.nextElementSibling;
      const open = !state.open.has(date);
      if (open) state.open.add(date);
      else state.open.delete(date);
      day.setAttribute("aria-expanded", String(open));
      if (detail) detail.hidden = !open;
      return;
    }
    if (t.closest('[data-act="more"]')) {
      state.full = !state.full;
      safePaint();
      const again = host.querySelector('[data-act="more"]');
      if (again) again.focus({ preventScroll: !state.full });
      return;
    }
    if (t.closest('[data-act="refresh"]')) refresh(true);
  }, { signal: ac.signal });
  host.addEventListener("toggle", (e) => {
    const cl = e.target.classList;
    if (!cl) return;
    if (cl.contains("wx-cal-fold")) state.calOpen = e.target.open;
    if (cl.contains("wx-hint")) state.hintOpen = e.target.open;
    if (cl.contains("wx-ringbox")) state.ringOpen = e.target.open;
  }, { capture: true, signal: ac.signal });

  // A tap on a unit is handled once for the whole stack (lib/cards.js); this card repaints on "zim:units".
  window.addEventListener("zim:units", () => {
    if (!host.isConnected) {
      ac.abort();
      return;
    }
    fmt = makeFmt(unitsNow());
    safePaint();
  }, { signal: ac.signal });

  // Today is drawn again on return; on a card's own page, and on reconnect, the card asks for itself.
  // Only stale parts are fetched (lib/fresh.js).
  const onBack = () => {
    if (!host.isConnected) { ac.abort(); return; }
    if (document.visibilityState === "visible") refresh(false);
  };
  document.addEventListener("visibilitychange", onBack, { signal: ac.signal });
  window.addEventListener("online", onBack, { signal: ac.signal });

  // The first refresh runs in the background so a slow network never holds the card.
  safePaint();
  refresh(false);
}
