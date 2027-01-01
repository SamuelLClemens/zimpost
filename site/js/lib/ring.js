// The ring: the top of Today as one 24 hour dial, noon at the top (the design is ring K of the 2026-12-25 mock-ups).
// The band has the colours of the sky at each hour, the timed plans of today are pieces of it, a hand shows the time,
// and the sun, the moon, the temperature and the rain stand around and inside it. The middle says what is next, over a
// picture that fits the light. Under it every plan stands in words: nothing is left out, however many there are.
// A tap anywhere on the circle shows everything about that hour in a sheet over the page.
// It reads what the Line reads (lib/day-source.js): no location request, no network call of its own but the app's own
// pictures and the weather of the other places (lib/ring-places.js), nothing stored but those. Times follow this phone's clock.
// If anything here fails, mount() rejects or calls onFail, and Today shows the Line (screens/today.js, which also loads
// css/ring.css: mount() is called once the styles are in).
import * as pieces from "./pieces.js";
import * as units from "./units.js";
import { esc } from "./dom.js";
import { t, d } from "./i18n.js";
import { ymd } from "./cal-log.js";
import { timeText, prefs } from "./fmt-tap.js";
import { moonOn } from "./lunar.js";
import { shown } from "./calendar-sources.js";
import { weatherKey, sourceHour, asOfNow, describe } from "./weather.js";
import { makeFmt, compass } from "./wx-ui.js";
import { dayItems, toMin } from "./dayline-calc.js";
import { line } from "./line-icons.js";
import { savedPlace, weatherPid, weatherHref, readingOf, clockWords, duration, zoneGap, own, calendarOf, gapFor, gapHtml, openSection } from "./day-source.js";
import { DAY, minuteAt, skyMarks, skyBand, skyColour, hoursOf, values, cover, between, nextRain, plansOnRing, isOver, rainHours, rainDuring, fallToday, skyShown, centreWords } from "./ring-calc.js";
import { sunAlt, moonAlt } from "./moon-calc.js";
import { instantOf, dayStart, shiftDate } from "./places-time.js";
import { lightAt, addressOf, keepPictures } from "./sky-photo.js";
import * as art from "./ring-draw.js";
import { on } from "./ring-switches.js";
import { mountPlaces } from "./ring-places.js";
import * as skin from "./ring-skin.js";

const MIN = 60 * 1000;
const EM = 16;
const NARROW = 256; // under this the words do not fit in the middle and stand above the ring
const startOf = (p) => p.from ?? p.start; // what began before today stands from midnight, and is named by its real time
const finite = (x) => typeof x === "number" && Number.isFinite(x);
// The sheet's groups, in the order they stand: the pill's words and icon. A plan is in the part it starts in.
const PARTS = [["morning", "today.partMorning", "sun"], ["afternoon", "today.partAfternoon", "sun"], ["evening", "today.partEvening", "moon"], ["earlier", "ring.earlier", "clock"]];
const partOf = (start) => (start < 12 * 60 ? "morning" : start < 18 * 60 ? "afternoon" : "evening");

let serial = 0; // makes the ids in a ring its own
let live = 0; // rings drawn and not yet gone; the browser test reads it to prove no timer is left behind
export const active = () => live;

const body = (n, i) => `<div class="rg-c rg-c${i}" hidden><button class="rg-body" type="button" aria-expanded="false" aria-controls="rg-${n}-times"></button><p class="rg-times sr-only" id="rg-${n}-times"></p></div>`;
const SKY = { sun: "ring.clear", moon: "ring.clear", partly: "ring.someCloud", cloud: "ring.cloudy", fog: "ring.fog", rain: "daywx.rain", snow: "daywx.snow", storm: "ring.storm" };
const isSnow = (mm, cm) => cm > 0 && (!finite(mm) || (cm * 10) / 7 >= mm / 2); // the rule of lib/daywx-calc.js

// The unseen heading is the first of the page: the shell sends the focus there when a kept Today is shown again.
const markup = () => `<div class="rg-now"><p></p><span></span></div><p class="rg-gap" role="status" hidden></p><section class="rg-stage" aria-labelledby="rg-h">
    <h2 class="sr-only" id="rg-h" tabindex="-1">${esc(t("ring.label"))}</h2>
    <div class="rg-left"><a class="rg-c rg-c1" href="#/calendar" data-grow></a><button class="rg-line rg-fall" type="button" hidden></button></div>
    <div class="rg-c rg-c2" hidden><a class="rg-wx"><i></i></a><button class="rg-unit" type="button"></button></div>
    <p class="sr-only rg-say"></p><p class="sr-only rg-chances"></p><p class="sr-only rg-picked" role="status"></p>
    <div class="rg-ring" dir="ltr" aria-hidden="true">${skin.under()}<svg class="rg-under" focusable="false"></svg><div class="rg-band"></div><div class="rg-pic" hidden></div>${skin.over()}<svg class="rg-over" focusable="false"></svg></div>
    <div class="rg-centre"></div>
    <div class="rg-bodies">${body("sun", 3)}${body("moon", 4)}<div class="rg-mid"><button class="rg-line rg-wind" type="button" hidden></button><button class="rg-open" type="button" aria-haspopup="dialog">${esc(t("ring.infoOpen"))}</button></div></div>
    <div class="rg-info" role="dialog" aria-labelledby="rg-info-h" hidden></div>
  </section><section class="rg-rows" aria-label="${esc(t("ring.plans"))}" hidden></section><ul class="rg-places" aria-label="${esc(t("ring.places"))}" hidden></ul>`;

// "2:05 PM" in two sizes, "14:05" in one.
// The weather speaks of whole hours: "4 PM" on a 12 hour clock.
const hourWords = (min) => clockWords(min).replace(":00 ", "\u00a0");
const clockHtml = (min) => esc(clockWords(min)).replace(/\s([AP]M)$/, "<small> $1</small>");

// The heights of the sun and the moon through the day, every 15 minutes, by the wall clock of this phone.
function heights(date, place, alt) {
  const list = [];
  for (let m = 0; m < DAY; m += 15) {
    const ms = instantOf(date, m) ?? instantOf(date, m + 60); // a clock change jumps over the minute: the next hour's
    list.push(ms === null ? 0 : alt(ms, place.lat, place.lon));
  }
  list.push(alt(dayStart(shiftDate(date, 1)), place.lat, place.lon));
  return (m) => { const i = Math.min(95, Math.floor(m / 15)); return list[i] + (list[i + 1] - list[i]) * (m / 15 - i); };
}

// Draws the ring into `hello`, the top slot of Today. Resolves with { update(data), stop() }.
export async function mount(hello, { alive, onFail }) {
  if (!alive()) return { update() {}, stop() {} };
  const place = savedPlace();
  const pid = place ? weatherPid(place) : null;
  const root = document.createElement("div");
  root.className = "rg";
  root.setAttribute("data-no-units", ""); // the times are written the way the person chose; the temperature is its own switch
  root.innerHTML = markup();
  const undress = skin.dress(root);
  const face = (serial += 1);
  const q = (s) => root.querySelector(s);
  const stage = q(".rg-stage");
  const ring = q(".rg-ring");
  const box = q(".rg-centre");
  const pic = q(".rg-pic");
  const rows = q(".rg-rows");

  let data = { tasks: [], events: [], loaded: false, loading: false, failed: false };
  let stored = null;     // the weather card's last reading for this place
  let ready = !pid;
  let plans = [];
  let picked = "";       // the key of the plan the person touched, or ""
  let ticked = "";       // the task just ticked in the sheet: its row gets the small burst, once
  let sky = null;        // { key, sun, moon }: worked out once a day
  let geo = null;
  let gone = false;
  let view = null;       // what the last drawing was made from, for the hour's sheet
  let info = null;       // the hour the sheet shows, or null
  let unwatch = null;
  const towns = mountPlaces(place, () => draw());
  let saved = false;
  const drawn = {};      // what each part shows now: a part is written only when it changes
  const put = (name, html, el) => { if (drawn[name] === html) return false; drawn[name] = html; el.innerHTML = html; return true; };

  // ---- What there is to show -------------------------------------------------------
  const readSky = (date) => {
    if (!place) return null;
    if (sky?.key !== date) {
      const m = skyMarks({ lat: place.lat, lon: place.lon, date });
      sky = { key: date, sun: { ...m.sun, alt: heights(date, place, sunAlt) }, moon: { ...m.moon, alt: heights(date, place, moonAlt) } };
    }
    // Switched off (Settings; the moon also by the Calendar's Moon chip), a body has no path, face, times or button.
    const off = { rises: [], sets: [], allUp: false, off: true };
    return { ...sky, sun: on("ringSun") ? sky.sun : off, moon: on("ringMoon") && shown("moon") ? sky.moon : off };
  };
  const readWeather = (date, nowMs, now) => {
    const rec = stored && place && stored.key === weatherKey(place) ? stored.rec : null;
    if (!rec) return null;
    const hours = hoursOf({ hourly: (Array.isArray(rec.hourly) ? rec.hourly : []).map((h) => sourceHour(h, stored.source)), utcOffset: rec.utcOffset, date });
    const temps = values(hours, "temp");
    if (!temps.some(finite)) return { rec, none: true };
    const snow = values(hours, "snow");
    const mm = values(hours, "rain");
    const { run } = nextRain(hours, now);
    let word = "";
    let icon = "";
    if (run) {
      const wet = hours.map((h, i) => i).filter((i) => i * 60 >= run.from && i * 60 < run.to && mm[i] !== null);
      const white = wet.filter((i) => snow[i] > 0 && (snow[i] * 10) / 7 >= mm[i] / 2); // the rule of lib/daywx-calc.js
      if (run.from <= now) icon = !white.length ? "rain" : "snow";
      const what = t(!white.length ? "daywx.rain" : white.length === wet.length ? "daywx.snow" : "daywx.mix");
      word = run.from > now ? t("ring.wetAt", { what, time: hourWords(run.from) }) : t("ring.wetUntil", { what, time: run.to >= DAY ? t("daywx.midnight") : hourWords(run.to) });
    } else {
      const c = between(cover(hours), now);
      word = c === null ? "" : t(c < 25 ? "ring.clear" : c < 70 ? "ring.someCloud" : "ring.cloudy");
    }
    const current = asOfNow(rec)?.current;
    // The icon is what the sky does now, never what comes later: falling now, else this hour's cloud, else the source's code.
    const said = describe(current?.code, current?.isDay !== false).icon;
    if (!icon && (said === "fog" || said === "storm")) icon = said;
    if (!icon) {
      const c = between(cover(hours), now);
      const up = () => sunAlt(nowMs, place.lat, place.lon) > 0;
      icon = c === null ? said : c >= 70 ? "cloud" : c >= 25 ? (up() ? "partly" : "cloud") : up() ? "sun" : "moon";
    }
    // The chance is the source's own figure for that hour: never spread over minutes, never filled in.
    const chance = hours.map((h, i) => (finite(h.over?.pp) ? { p: Math.round(h.over.pp), snow: isSnow(mm[i], snow[i]) } : null));
    return { rec, hours, temps, chance, run: Boolean(run), wet: rainHours(hours), fall: fallToday(hours), blow: current, cloud: cover(hours), word, icon, temp: finite(current?.temp) ? current.temp : between(temps, now) };
  };
  const readPlans = (timed, now) => {
    const seen = new Map();
    let group = [];
    let end = -1;
    plans = plansOnRing(timed);
    for (const p of plans) {
      const id = JSON.stringify([p.start, p.end, p.title]);
      seen.set(id, (seen.get(id) || 0) + 1);
      p.key = `${id}#${seen.get(id)}`;
      p.over = isOver(p, now);
      Object.assign(p, calendarOf(p));
      if (p.a >= end) { group = []; end = -1; }
      p.group = group;
      group.push(p);
      end = Math.max(end, p.b);
    }
    if (!plans.some((p) => p.key === picked)) picked = "";
  };
  const nextUp = (now) => plans.find((p) => p.start > now) || null;
  const long = (p, now) => p.end !== null && p.end - now >= DAY; // ends on another day: a time alone would mislead

  // ---- The parts -------------------------------------------------------------------
  const drawFacts = (date, wx, hues, now) => {
    // No reading to show: the reason stands where the weather would, over the ring.
    const gap = wx?.temps || !ready ? null : gapFor(place);
    const why = q(".rg-gap");
    why.hidden = !gap;
    put("gap", gap ? gapHtml(gap) : "", why);
    const day = d(date, { weekday: "long" });
    const month = d(date, { day: "numeric", month: "long" });
    put("c1", `<b>${esc(day)}</b><span>${esc(month)}</span>`, q(".rg-c1"));
    q(".rg-c1").setAttribute("aria-label", t("today.dateLink", { date: `${day} ${month}` }));
    // With a weather card for the town, the shape holds its room (unseen) until the reading is in, so the ring does not move.
    const wait = !wx?.temps && !gap && Boolean(place && pid);
    q(".rg-c2").hidden = !wx?.temps && !wait;
    q(".rg-c2").toggleAttribute("data-wait", wait);
    if (wait) {
      put("c2", "0<small>°C</small>", q(".rg-unit"));
      put("wx", art.skyShape("cloud"), q(".rg-wx").firstChild);
    }
    drawLines(wx, wait);
    // Drops under the sky shape, only while rain is still to come or falling.
    const rain = Boolean(wx?.wet?.some((w, h) => w && h * 60 + 60 > now));
    q(".rg-c2").toggleAttribute("data-rain", rain);
    q(".rg-unit").hidden = !on("ringTemp");
    q(".rg-c2").toggleAttribute("data-clear", on("ringTemp") && Boolean(wx?.temps) && !skyShown(wx.icon, rain));
    if (wx?.temps) {
      const fmt = makeFmt(units.get());
      const btn = q(".rg-unit");
      put("c2", `${fmt.num(wx.temp)}<small>${esc(fmt.deg)}</small>`, btn);
      btn.setAttribute("aria-label", `${fmt.temp(wx.temp)}, ${t("ring.unit", { unit: fmt.imperial ? "°C" : "°F" })}`);
      const go = q(".rg-wx");
      put("wx", art.skyShape(wx.icon), go.firstChild);
      go.setAttribute("href", weatherHref(place));
      go.setAttribute("aria-label", wx.word ? t("today.weatherLink", { what: wx.word }) : t("today.openWeather"));
    }
    q(".rg-c3").hidden = !hues || Boolean(hues.sun.off);
    q(".rg-c4").hidden = !hues || Boolean(hues.moon.off);
    if (hues) drawSkyFacts(date, hues);
  };
  // Under the date: the sky in words with what falls today on one line, and the wind between the sun and the moon. Each
  // unit is its own switch. While the reading is on the way they hold their room unseen.
  const drawLines = (wx, wait) => {
    const fall = q(".rg-fall");
    const wind = q(".rg-wind");
    q(".rg-left").toggleAttribute("data-wait", wait);
    wind.toggleAttribute("data-wait", wait);
    const u = units.get();
    const fmt = makeFmt(u);
    // The number as written, its unit underlined like the temperature's.
    const unit = (value) => { const cut = value.lastIndexOf(" "); return `<span class="rg-qty">${esc(value.slice(0, cut))} <em>${esc(value.slice(cut + 1))}</em></span>`; };
    const words = (key, name, value) => esc(t(key, { [name]: "\u0001", from: "\u0002" })).replace("\u0001", unit(value));
    const set = (el, name, html, label) => {
      el.hidden = !html;
      put(name, html, el);
      if (label) el.setAttribute("aria-label", `${el.textContent}, ${t("ring.unit", { unit: label })}`);
      else el.removeAttribute("aria-label");
      el.disabled = !label;
    };
    const got = wx?.temps ? wx : null;
    const sky = wait ? "\u00a0" : got?.word || "";
    const { rain, snow } = got?.fall || {};
    // Where the words name the rain to come, the amount stands alone; beside "Cloudy" it says what it is.
    const falls = [
      rain ? (got.run ? unit(fmt.precip(rain)) : words("ring.rainToday", "amount", fmt.precip(rain))) : "",
      snow ? (got.run && !rain ? unit(fmt.snow(snow)) : words("ring.snowToday", "amount", fmt.snow(snow))) : "",
    ].filter(Boolean);
    // The dot holds the last sky word and the amount together: a long line breaks inside the words, never before the dot.
    const amounts = falls.map((x, i) => `${i ? " " : "\u00a0"}·\u00a0<span class="rg-amount">${x}</span>`).join("");
    const other = u.len === "imp" ? (rain ? "mm" : "cm") : "in";
    set(fall, "fall", sky ? `<span><span class="rg-word">${esc(sky)}</span>${amounts}</span>` : "", falls.length ? other : "");
    const speed = got?.blow?.wind;
    const from = finite(got?.blow?.windDir) ? compass(got.blow.windDir) : "";
    const blows = finite(speed) ? words("ring.wind", "speed", fmt.wind(speed)).replace("\u0002", esc(from)).trim() : "";
    set(wind, "wind", wait ? "<span>0</span>" : blows && `<span>${blows}</span>`, blows ? (u.wind === "mph" ? "km/h" : "mph") : "");
  };
  const drawSkyFacts = (date, hues) => {
    const times = (body, up, down) => {
      const all = [...body.rises.map((m) => [m, up]), ...body.sets.map((m) => [m, down])].sort((a, b) => a[0] - b[0]);
      if (!all.length) return `<span>${esc(t(body.allUp ? "ring.upAllDay" : "ring.notUp"))}</span>`;
      return all.map(([m, name]) => `<span>${esc(name)} ${esc(clockWords(m))}</span>`).join("");
    };
    const icon = (shape) => `<svg viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">${shape}</svg>`;
    const phase = phaseOf(date);
    const faces = skin.faces(`rg-moon-${face}`);
    put("sun", icon(art.sunDisc(0, 0, 8.5, faces, "")), q(".rg-c3 .rg-body"));
    put("moon", icon(art.moonFace(8.5, phase, faces)), q(".rg-c4 .rg-body"));
    put("c3", times(hues.sun, t("ring.sunrise"), t("ring.sunset")), q(".rg-c3 .rg-times"));
    put("c4", times(hues.moon, t("ring.moonrise"), t("ring.moonset")), q(".rg-c4 .rg-times"));
    q(".rg-c3 .rg-body").setAttribute("aria-label", t("ring.sunTimes"));
    q(".rg-c4 .rg-body").setAttribute("aria-label", t("ring.moonTimes", { pct: Math.round(phase.lit * 100) }));
  };
  // The ring starts right under the words and the weather, and keeps clear of them: it is as high as the circle's own
  // curve allows. The wind stands under it, and the sun and the moon move up into the empty corners.
  const clear = () => {
    for (const name of ["--rg-top", "--rg-tuck", "--rg-dip"]) stage.style.removeProperty(name);
    root.removeAttribute("data-tall");
    if (root.hasAttribute("data-flow")) return;
    // A day name wider than its corner (large text on a small phone): the right corner moves under the left one.
    const day = q(".rg-c1 b");
    if (day && day.scrollWidth > day.clientWidth + 1) {
      root.setAttribute("data-tall", "");
      stage.style.setProperty("--rg-head", `${q(".rg-left").offsetTop + q(".rg-left").offsetHeight}px`);
    }
    const middle = () => { const m = ring.getBoundingClientRect(); return [m.left + m.width / 2, m.top + m.height / 2, m.bottom]; };
    const reach = geo.R + (root.hasAttribute("data-plain") ? 8 * geo.k : geo.lift + geo.disc) + 2; // the hand, or the sun and the moon
    // How far the circle goes above or below its middle at the nearest side of a box.
    const arc = (b, x) => { const dx = Math.max(b.left - x, x - b.right, 0); return dx < reach ? Math.sqrt(reach ** 2 - dx ** 2) : 0; };
    const inked = (el) => { const words = document.createRange(); words.selectNodeContents(el); return words.getBoundingClientRect(); };
    stage.style.setProperty("--rg-top", "0px");
    let [x, y, low] = middle();
    let top = Math.max(0, reach - geo.C);
    // In the middle of the page the sky line stands over the top of the ring: its whole button, the empty part under the
    // words too, keeps clear of the band, so that a finger on the ring there does not land on it.
    const over = getComputedStyle(q(".rg-fall")).alignSelf === "center";
    for (const el of root.querySelectorAll(".rg-c1 > *, .rg-fall > *, .rg-c2 > *")) {
      if (!el.offsetWidth) continue;
      const b = inked(el);
      if (over && el.parentElement.matches(".rg-fall")) {
        const room = el.parentElement.getBoundingClientRect();
        const dx = Math.max(room.left - x, x - room.right, 0);
        const edge = (root.hasAttribute("data-pic") ? skin.rim(geo) : geo.R + 2) + 2; // the rim of the porcelain
        if (dx < edge) top = Math.max(top, Math.sqrt(edge ** 2 - dx ** 2) - (y - room.bottom));
      }
      // While the reading is on the way its words are not known: the ring holds the room of the longest.
      const up = el.closest("[data-wait] .rg-fall") ? reach : arc(b, x);
      if (up) top = Math.max(top, up - (y - b.bottom));
    }
    stage.style.setProperty("--rg-top", `${Math.ceil(top)}px`);
    [x, y, low] = middle();
    let tuck = Infinity;
    for (const el of root.querySelectorAll(".rg-body")) {
      if (el.offsetWidth) tuck = Math.min(tuck, low - (y + arc(el.getBoundingClientRect(), x) + 4));
    }
    if (tuck > 0 && tuck < Infinity) stage.style.setProperty("--rg-tuck", `${Math.floor(tuck)}px`);
    const wind = q(".rg-wind");
    if (wind.offsetWidth) stage.style.setProperty("--rg-dip", `${Math.ceil(y + reach - inked(wind.firstElementChild || wind).top)}px`);
  };
  const phaseOf = (date) => { const m = moonOn(ymd(date)); return { lit: m.lit, waxing: m.fraction < 0.5 }; };

  const drawPicture = (nowMs, wx, now) => {
    pic.hidden = !place;
    root.toggleAttribute("data-pic", Boolean(place));
    if (!place) return;
    const size = `${(geo.inner * 2).toFixed(1)}px`;
    pic.style.setProperty("width", size);
    pic.style.setProperty("height", size);
    // The colour of this hour's sky is the ground: it shows while a picture loads, and when there is none offline.
    pic.style.setProperty("background-color", `rgb(${skyColour(sunAlt(nowMs, place.lat, place.lon), wx?.cloud ? between(wx.cloud, now) : null).join(" ")})`);
    const light = lightAt(nowMs, place.lat, place.lon);
    if (pic.dataset.light === light) return;
    pic.dataset.light = light;
    const img = new Image();
    img.alt = "";
    img.decoding = "async";
    img.onload = () => { if (pic.dataset.light !== light) return; pic.replaceChildren(img); requestAnimationFrame(() => img.setAttribute("data-on", "")); };
    img.onerror = () => { if (pic.dataset.light === light) { pic.replaceChildren(); delete pic.dataset.light; } }; // tried again at the next minute
    img.src = addressOf(light);
  };

  const drawCentre = (star, now) => {
    const seen = data.loaded && ready;
    const p = (cls, text, big = false) => { const el = document.createElement("p"); el.className = cls; el.textContent = text; if (big) el.dataset.big = ""; return el; };
    let parts = [];
    if (!seen) parts = [];
    else if (star) {
      const next = star === nextUp(now);
      const lead = star.start > now ? t(next ? "ring.nextIn" : "ring.in", { time: duration(star.start - now) })
        : star.end === null || long(star, now) ? t(star.over ? "ring.earlier" : "ring.now")
        : t(star.end > now ? "ring.until" : "ring.doneAt", { time: clockWords(star.end) });
      const clock = p("rg-clock", "");
      clock.innerHTML = clockHtml(startOf(star));
      const name = p("rg-what", star.title);
      name.dir = "auto"; // a name a person typed reads its own way
      parts = [p("rg-when", lead), clock, name];
    } else if (data.loading) parts = [p("rg-when", t("day.loading"))];
    else {
      const all = dayItems({ tasks: data.tasks, events: data.events, today: ymd(new Date()) }).allDay.length;
      const key = centreWords(plans.length, data.failed, all);
      parts = key ? [p("rg-what", t(key), true)] : [];
    }
    const small = parts.some((x) => x.querySelector("small"));
    const key = JSON.stringify([parts.map((x) => x.textContent), stage.clientWidth, drawn.fonts]);
    if (drawn.centre === key) return;
    drawn.centre = key;
    box.replaceChildren(...parts);
    fit(small);
  };
  // The words get as large as the circle allows: first a narrower column, then a smaller name, then all of it smaller.
  // A name that is whole at some size is never cut; one that is too long for every size is cut at the largest that fits.
  const fit = (small) => {
    const flow = root.hasAttribute("data-flow");
    const set = (name, v) => box.style.setProperty(name, v);
    const full = flow ? 1 : Math.max(0.7, Math.min(geo.k, stage.clientWidth / EM / 23.4));
    set("--cs", String(full));
    set("--ts", "1");
    set("--ws", "1");
    set("--ks", small && !flow ? "0.8" : "1");
    if (flow) { // above the ring the words have the page's width: only a line that cannot wrap gets smaller
      for (const [sel, name] of [[".rg-clock", "--ks"], ["[data-big]", "--ts"]]) {
        const el = box.querySelector(sel);
        if (el && el.scrollWidth > el.clientWidth) set(name, String(Math.floor((el.clientWidth / el.scrollWidth) * 97) / 100));
      }
      return;
    }
    const room = geo.inner - 3 * geo.k;
    const mid = ring.getBoundingClientRect();
    const cy = mid.top + mid.height / 2;
    const fits = () => [...box.children].every((el) => { const b = el.getBoundingClientRect(); return el.scrollWidth <= el.clientWidth + 1 && [b.top, b.bottom].every((y) => Math.hypot(b.width / 2, y - cy) <= room); });
    const name = box.querySelector(".rg-what");
    const whole = () => !name || name.scrollHeight <= name.clientHeight + 1;
    const size = (all, ts, cw) => {
      set("--cs", String(full * all));
      set("--ws", String(Math.max(0.87, all))); // never under 13 px
      set("--ts", String(ts));
      set("--cw", `${(room * cw).toFixed(1)}px`);
    };
    let cut = null;
    for (const all of [1, 0.88, 0.76]) for (const ts of [1, 0.92, 0.84, 0.76, 0.7]) for (const cw of [1.8, 1.65, 1.5, 1.35]) {
      size(all, ts, cw);
      if (!fits()) continue;
      if (whole()) return;
      cut ??= [all, ts, cw];
    }
    if (cut) size(...cut);
  };

  // Now and next in words above the ring, with one button for the thing named first: a task is ticked, a plan opens.
  const drawLine = (now, today) => {
    if (!data.loaded || !ready) return;
    // What runs now: the one that ends soonest; one that lasts for days gives way to what happens inside it.
    const on = plans.filter((p) => p.start <= now && (p.end !== null ? p.end > now : !p.over))
      .sort((a, b) => long(a, now) - long(b, now) || (a.end ?? a.b) - (b.end ?? b.b))[0] || null;
    const next = nextUp(now);
    const at = (p) => clockWords(startOf(p));
    const words = [];
    if (on) words.push(t(on.end === null || long(on, now) ? "ring.lineAt" : "ring.lineNow", { title: on.title, time: clockWords(on.end) }));
    else if (next) words.push(t("ring.lineFree", { time: at(next) }));
    // "Free until" already says when the next plan starts, so the time is not said twice.
    if (next) words.push(t(on ? "ring.lineNext" : "ring.lineThen", { title: next.title, time: at(next) }));
    // Nothing runs and nothing follows: an unticked task whose time passed is still the thing to do.
    const late = !words.length ? plans.filter((p) => p.task && p.over).pop() : null;
    if (late) words.push(t("ring.lineOpen", { title: late.title }));
    if (!words.length) words.push(quiet(today));
    const text = words.join(" ");
    const x = on || next || late;
    const step = !x ? "" : x.task
      ? `<button type="button" class="rg-step" data-act="done" data-id="${esc(x.task.id)}" data-pid="${esc(x.task.pid)}" data-key="step">${line("check")}${esc(t("today.done"))}</button>`
      : `<a class="rg-step" href="#/calendar" data-key="step">${line("calendar")}${esc(t("today.openCalendar"))}</a>`;
    const el = q(".rg-now");
    if (drawn.say !== text) { drawn.say = text; el.firstChild.textContent = text; el.firstChild.dir = "auto"; }
    const held = el.lastChild.contains(document.activeElement);
    put("step", step, el.lastChild);
    const btn = el.querySelector("button.rg-step");
    if (btn) {
      btn.dataset.title = x.title;
      btn.setAttribute("aria-label", t("today.markDone", { title: x.title }));
    }
    if (held) el.querySelector(".rg-step")?.focus({ preventScroll: true });
  };

  // What the line says with no timed thing left. It must stay true with tasks that have no time, all-day plans and a
  // calendar that did not load.
  const quiet = (today) => {
    if (data.failed) return t("day.failed");
    const tasks = (Array.isArray(data.tasks) ? data.tasks : []).filter((x) => x && x.text && x.due);
    const loose = dayItems({ tasks: data.tasks, events: data.events, today }).allDay.length > 0
      || tasks.some((x) => !x.done && x.due <= today && toMin(x.time) === null);
    const some = plans.length > 0 || tasks.some((x) => x.done && x.due === today);
    if (loose) return t(some ? "ring.lineUntimedMore" : "ring.lineUntimed");
    return some ? t("ring.lineDone") : ""; // nothing planned: nothing is written
  };

  // A ticked task leaves the ring (dayItems skips it) and stays in the sheet, struck through.
  const doneToday = (today) => (Array.isArray(data.tasks) ? data.tasks : [])
    .filter((x) => x && x.done && x.due === today && typeof x.text === "string" && x.text && toMin(x.time) !== null)
    .map((x) => ({ task: x, title: x.text, start: toMin(x.time), done: true, ...calendarOf({ task: x }) }));

  const drawRows = (now, wx, nowMs, today, allDay) => {
    if (!data.loaded || !ready) return;
    rows.hidden = false;
    const up = nextUp(now);
    const done = doneToday(today);
    // What a person typed (a title) is never part of this markup: it goes in as text once the rows are there.
    const tick = (x) => `<button type="button" class="rg-tick" data-act="${x.done ? "reopen" : "done"}" data-id="${esc(x.task.id)}" data-pid="${esc(x.task.pid)}" data-key="tick:${esc(x.task.id)}"><span>${x.done ? line("check") : ""}</span></button>`;
    const chip = (x) => `<span class="rg-chip">${line(x.done ? "check" : x.task ? "list" : "calendar")}</span>`;
    // With a diary among them the rows say which calendar each is from; with none, the chip's sign tells a task from a plan.
    const named = plans.some((p) => p.source);
    const said = named ? `<span class="rg-cal" dir="auto"></span>` : "";
    const drop = (x) => (!x.over && wx?.wet && rainDuring(wx.wet, x.start, x.end) ? ` <i class="rg-drop" role="img" aria-label="${esc(t("ring.rainPlan"))}"></i>` : "");
    // The bar joins rows that stand next to each other in one group and are on the ring at the same time.
    const item = (x, i, list) => {
      const before = x.group && list[i - 1]?.group === x.group;
      const after = x.group && list[i + 1]?.group === x.group;
      const pair = before || after;
      const near = pair ? (!before ? ' data-at="first"' : !after ? ' data-at="last"' : "") : "";
      const open = `<li class="rg-item${pair ? " rg-pair" : ""}"${near} data-kind="${x.task ? "task" : "event"}" data-c="${x.colour}" data-s="${x.done ? "done" : x === up ? "next" : x.over ? "gone" : ""}">`;
      const time = `<time>${esc(clockWords(startOf(x)))}</time>`;
      if (x.done) return `${open}<div class="rg-done">${chip(x)}<span class="rg-tt" dir="auto"></span>${time}${said}</div>${tick(x)}</li>`;
      const until = x.end === null || long(x, now) ? "" : t(x.start <= now && !x.over ? "ring.nowTo" : "ring.to", { time: clockWords(x.end) });
      // No length for a task, a point, or what began on an earlier day: none would be true.
      const length = x.end !== null && x.from === undefined && x.end - x.start < DAY ? `<span class="rg-len">${esc(duration(x.end - x.start))}</span>` : "";
      return `${open}<button type="button" class="rg-row" data-n="${plans.indexOf(x)}" data-s="${x === up ? "next" : x.over ? "gone" : ""}" aria-pressed="false">${chip(x)}<span class="rg-tt" dir="auto"></span>${time}<small>${esc(until)}${drop(x)}</small>${said}</button>${x.task ? tick(x) : length}</li>`;
    };
    const all = [...plans, ...done];
    const shown = []; // the items in the order of their rows
    const group = ([part, words, icon]) => {
      // What began yesterday and still runs stands under the part of the day it is now.
      const list = all.filter((x) => (x.done || x.over ? "earlier" : partOf(x.from === undefined ? x.start : now)) === part).sort((a, b) => a.start - b.start);
      if (!list.length) return "";
      shown.push(...list);
      return `<h2 tabindex="-1" data-key="h:${part}"><span class="rg-pill" data-part="${part}">${line(icon)}${esc(t(words))}</span> <span class="rg-count">${esc(t("ring.count", { n: list.length }))}</span></h2><ul>${list.map(item).join("")}</ul>`;
    };
    const notes = [];
    const link = (text) => notes.push(`<p class="rg-note">${esc(t(text))} <a href="#/settings">${esc(t("daywx.choosePlace"))}</a></p>`);
    const note = (text) => notes.push(`<p class="rg-note">${esc(text)}</p>`);
    if (!place) link("ring.addTown");
    let html = PARTS.map(group).join("");
    if (allDay.length) note(t("day.allDay", { titles: allDay.map(own).join(", ") }));
    if (data.loading && plans.length) note(t("day.loading"));
    if (data.failed) note(t("day.failed"));
    const online = navigator.onLine !== false;
    if (place && !pid) note(t("daywx.noCard"));
    else if (place && !wx && gapFor(place)) { /* the line over the ring says why */ }
    else if (place && !wx) note(t(online ? "daywx.noReading" : "daywx.noReadingOffline"));
    else if (wx?.none) note(t("daywx.noToday"));
    else if (wx) {
      const age = Math.floor((nowMs - wx.rec.fetchedAt) / MIN);
      const gap = zoneGap(wx.rec.utcOffset, nowMs);
      const words = [];
      if (finite(age) && (!online || age >= 60)) words.push(t(online ? "daywx.old" : "daywx.offline", { ago: duration(Math.max(0, age)) }));
      if (gap) words.push(t(gap > 0 ? "daywx.ahead" : "daywx.behind", { time: duration(Math.abs(gap)) }));
      if (words.length) note(words.join(" "));
    }
    html += notes.join("");
    const key = JSON.stringify([html, shown.map((x) => [x.key ?? x.title, x.name])]);
    if (drawn.rows !== key) {
      const held = rows.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
      drawn.rows = key;
      rows.innerHTML = html;
      rows.querySelectorAll(".rg-item").forEach((li, i) => {
        const x = shown[i];
        li.querySelector(".rg-tt").textContent = x.title; // a name a person typed is text, never markup
        const cal = li.querySelector(".rg-cal");
        if (cal) cal.textContent = x.name; // a diary's name is typed too
        const row = li.querySelector(".rg-row");
        if (row) row.dataset.key = x.key;
        const box = li.querySelector(".rg-tick");
        if (!box) return;
        box.setAttribute("aria-label", t(x.done ? "ring.untick" : "ring.tick", { title: x.title }));
        if (x.done && x.task.id === ticked) { box.dataset.burst = ""; ticked = ""; }
      });
      // The keyboard stays on the same row or tick; when it went away, on the first group.
      if (held) ([...rows.querySelectorAll("[data-key]")].find((el) => el.dataset.key === held) || rows.querySelector("h2"))?.focus({ preventScroll: true });
    }
    for (const b of rows.querySelectorAll(".rg-row")) b.setAttribute("aria-pressed", String(b.dataset.key === picked));
  };

  // The hand runs from midnight to the hour once, as Today opens (css/ring.css; still under reduced motion).
  let swept = false;
  const sweep = (now) => {
    if (swept || !data.loaded || !ready) return;
    swept = true;
    const over = q(".rg-over");
    over.style.setProperty("--sweep", `${-now / 4}deg`);
    over.setAttribute("data-sweep", "");
    setTimeout(() => over.removeAttribute("data-sweep"), 500);
  };

  const redraw = () => {
    const width = ring.clientWidth;
    if (!width) return;
    const nowMs = Date.now();
    const date = new Date(nowMs);
    const today = ymd(date);
    const now = date.getHours() * 60 + date.getMinutes();
    const { timed, allDay } = dayItems({ tasks: data.tasks, events: data.events, today });
    readPlans(timed, now);
    const hues = readSky(today);
    const wx = readWeather(today, nowMs, now);
    const flow = stage.clientWidth < NARROW;
    root.toggleAttribute("data-flow", flow);
    root.toggleAttribute("data-plain", !hues);
    geo = art.geometry(ring.clientWidth, Boolean(hues), Boolean(place));

    skin.size(ring, geo);
    const band = q(".rg-band");
    band.toggleAttribute("data-plain", !hues);
    if (hues) band.style.setProperty("background-image", art.bandColours(skyBand({ lat: place.lat, lon: place.lon, date: today, cloud: wx?.cloud || null, step: 10 })));
    for (const name of ["mask-image", "-webkit-mask-image"]) band.style.setProperty(name, art.bandMask(geo));
    put("under", hues ? art.sky(geo, { sun: hues.sun, moon: hues.moon, now, phase: phaseOf(date), face: skin.faces(`rg-moon-${face}`) }) : "", q(".rg-under"));

    const mine = plans.find((p) => p.key === picked) || null;
    const star = mine || nextUp(now) || plans.find((p) => !p.over) || null;
    const clock = prefs().clock;
    // With a 12 hour clock 6 stands left and right; the 12 at the top and the bottom says which half is which.
    const hourText = (h) => (clock === "24" ? String(h) : h % 12 ? String(h % 12) : timeText(h, 0, clock).replace(":00", ""));
    const fmt = makeFmt(units.get());
    put("over", art.past(geo, now) + (hues ? art.horizons(geo, hues.sun) : "") + art.blocks(geo, plans, star, Boolean(mine), now)
      + art.inside(geo, { temps: (on("ringTemp") && wx?.temps) || [], wet: (wx?.chance || []).map((x) => x?.p > 0), now, em: EM, large: flow, tempText: (c) => `${fmt.num(c)}°`, hourText }) + art.chances(geo, wx?.chance || [], now) + `<g class="rg-handg">${art.hand(geo, now)}</g>`, q(".rg-over"));
    // The lines in words, for a screen reader: one entry for each hour that has a line.
    const likely = (wx?.chance || []).map((x, h) => (x?.p > 0 ? t(x.snow ? "ring.chanceSnow" : "ring.chanceRain", { time: clockWords(h * 60), pct: x.p }) : "")).filter(Boolean);
    q(".rg-chances").textContent = likely.length ? t("ring.chances", { list: likely.join(", ") }) : "";

    root.toggleAttribute("data-pic", Boolean(place));
    drawFacts(date, wx, hues, now);
    clear();
    drawPicture(nowMs, wx, now);
    drawCentre(star, now);
    const beside = q(".rg-places");
    if (on("ringPlaces")) towns.draw(beside, nowMs, today); else towns.none(beside);
    drawRows(now, wx, nowMs, today, allDay);
    view = { wx, hues, today, allDay, now, star };
    drawInfo();
    drawLine(now, today);
    sweep(now);
    const time = clockWords(now);
    q(".rg-say").textContent = !data.loaded || !ready ? "" : plans.length ? t("ring.say", { time, n: plans.length }) : t("ring.sayNone", { time });
  };

  // ---- The hour's sheet ------------------------------------------------------------
  // Everything known about one hour: what is unknown is left out, never shown as nothing.
  const sheet = q(".rg-info");
  const opener = q(".rg-open");
  const overlaps = (x, h) => x.start < h * 60 + 60 && Math.max(x.end ?? 0, x.start + 1) > h * 60;
  const drawInfo = () => {
    if (info === null || !view) return;
    const { wx, hues, today, allDay } = view;
    const h = info;
    const fmt = makeFmt(units.get());
    const at = wx?.hours?.[h]?.at;
    const over = wx?.hours?.[h]?.over;
    const facts = [];
    const add = (key, value) => { if (value) facts.push(`<div><dt>${esc(t(key))}</dt><dd>${esc(value)}</dd></div>`); };
    if (finite(at?.code)) add("ring.sky", t(SKY[describe(at.code, true).icon]));
    add("ring.temp", finite(at?.temp) ? fmt.temp(at.temp) : "");
    add("ring.feels", finite(at?.app) ? fmt.temp(at.app) : "");
    add("ring.chance", finite(over?.pp) ? `${Math.round(over.pp)}%` : "");
    const cm = finite(over?.snow) ? over.snow : 0;
    const mm = finite(over?.precip) ? Math.round(Math.max(0, over.precip - (cm * 10) / 7) * 10) / 10 : null;
    add("daywx.rain", mm > 0 || (mm === 0 && !cm) ? fmt.precip(mm) : "");
    add("daywx.snow", cm > 0 ? fmt.snow(cm) : "");
    add("ring.windSpeed", finite(at?.wind) ? `${fmt.wind(at.wind)}${finite(at.wdir) ? ` ${compass(at.wdir)}` : ""}` : "");
    add("ring.gusts", finite(at?.gust) ? fmt.wind(at.gust) : "");
    add("ring.humidity", finite(at?.hum) ? fmt.pct(at.hum) : "");
    add("ring.cover", finite(at?.cloud) ? fmt.pct(at.cloud) : "");
    add("ring.uv", finite(at?.uv) ? String(Math.round(at.uv)) : "");
    add("ring.visibility", finite(at?.vis) ? fmt.dist(at.vis) : "");
    for (const [sky, up, down] of hues ? [[hues.sun, "ring.sunrise", "ring.sunset"], [hues.moon, "ring.moonrise", "ring.moonset"]] : []) {
      for (const [list, key] of [[sky.rises, up], [sky.sets, down]]) for (const m of list) if (Math.floor(m / 60) === h) add(key, clockWords(m));
    }
    const there = data.loaded ? [...plans, ...doneToday(today)].filter((x) => overlaps(x, h)).sort((a, b) => a.start - b.start) : [];
    const whole = data.loaded ? allDay.map((title) => ({ title })) : [];
    const list = [...there, ...whole];
    const when = (x) => (x.start === undefined ? t("ring.allDay") : `${clockWords(startOf(x))}${x.end === null || x.done || long(x, view.now) ? "" : ` ${t("ring.to", { time: clockWords(x.end) })}`}`);
    const items = list.map((x) => `<li${x.done ? " data-done" : ""}><time>${esc(when(x))}</time> <span dir="auto"></span></li>`).join("");
    const step = (by, key, sign) => `<button type="button" data-step="${by}" aria-label="${esc(t(key))}"${h + by < 0 || h + by > 23 ? " disabled" : ""}>${sign}</button>`;
    const html = `<div class="rg-info-head">${step(-1, "ring.hourBefore", "‹")}<h2 id="rg-info-h" tabindex="-1">${esc(t("ring.hour", { from: clockWords(h * 60), to: clockWords(((h + 1) % 24) * 60) }))}</h2>${step(1, "ring.hourAfter", "›")}<button type="button" data-close aria-label="${esc(t("ring.close"))}">×</button></div>${facts.length ? `<dl>${facts.join("")}</dl>` : ""}${items ? `<ul>${items}</ul>` : data.loaded ? `<p>${esc(t("ring.noneThen"))}</p>` : ""}`;
    const key = JSON.stringify([html, list.map((x) => x.title)]);
    if (drawn.info === key) return;
    drawn.info = key;
    const held = sheet.contains(document.activeElement) ? document.activeElement.dataset.step ?? "h" : null;
    sheet.innerHTML = html;
    sheet.querySelectorAll("li span").forEach((el, i) => { el.textContent = list[i].title; }); // typed words are text
    if (held !== null) (sheet.querySelector(`[data-step="${held}"]:not([disabled])`) || sheet.querySelector("h2")).focus({ preventScroll: true });
  };
  let back = null; // where the focus was when the sheet opened
  const showInfo = (h) => {
    const opening = info === null;
    if (opening) back = document.activeElement;
    info = h;
    // Over the page, above the tab bar: the ring does not move.
    const bar = document.querySelector(".tabbar")?.getBoundingClientRect();
    sheet.style.setProperty("--rg-bar", `${bar && bar.top > window.innerHeight / 2 ? Math.round(window.innerHeight - bar.top) : 0}px`);
    sheet.hidden = false;
    drawInfo();
    if (opening || !sheet.contains(document.activeElement)) sheet.querySelector("h2").focus({ preventScroll: true }); // a step keeps the arrow
  };
  const hideInfo = () => {
    if (info === null) return;
    const inside = sheet.contains(document.activeElement);
    info = null;
    drawn.info = undefined;
    sheet.hidden = true;
    sheet.replaceChildren();
    if (inside && back?.isConnected) back.focus({ preventScroll: true });
  };
  sheet.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.step) showInfo(info + Number(b.dataset.step));
    else if (b) hideInfo();
  });
  opener.addEventListener("click", () => showInfo(Math.floor((view?.now ?? 0) / 60)));
  const onKey = (e) => { if (e.key === "Escape" && info !== null) { e.preventDefault(); hideInfo(); } };
  const onOutside = (e) => { if (info !== null && !sheet.contains(e.target) && !ring.contains(e.target)) hideInfo(); };

  // ---- Life ------------------------------------------------------------------------
  const end = () => {
    if (gone) return;
    gone = true; live -= 1;
    clearInterval(timer);
    unwatch?.();
    undress();
    watch.disconnect();
    document.removeEventListener("visibilitychange", onShow);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerdown", onOutside);
    window.removeEventListener("hashchange", hideInfo);
    for (const name of WINDOW_EVENTS) window.removeEventListener(name, draw);
  };
  // One way out: any fault takes the ring away whole and hands Today to the Line.
  const fail = (err) => { if (gone) return; end(); root.remove(); onFail(err); };
  const draw = () => {
    if (gone) return;
    if (!root.isConnected) { end(); return; }
    try { redraw(); } catch (err) { fail(err); }
  };
  const onShow = () => { if (document.visibilityState === "visible") draw(); };
  const WINDOW_EVENTS = ["online", "offline", "resize", "zim:units", "zim:weather"];
  hello.replaceChildren(root);
  hello.style.removeProperty("min-height");
  live += 1;
  document.addEventListener("visibilitychange", onShow);
  document.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", onOutside);
  window.addEventListener("hashchange", hideInfo);
  for (const name of WINDOW_EVENTS) window.addEventListener(name, draw);
  const timer = setInterval(draw, MIN);
  let width = "";
  const watch = new ResizeObserver(() => { const next = `${ring.clientWidth} ${q(".rg-c1").offsetHeight}`; if (next !== width) { width = next; draw(); } });
  watch.observe(ring);
  watch.observe(q(".rg-c1")); // its height follows the text size
  document.fonts?.ready.then(() => { drawn.fonts = 1; draw(); }, () => {});
  if (pid) {
    const reread = () => readingOf(pid).then((s) => { stored = s; ready = true; draw(); });
    unwatch = pieces.watch(pid, reread); // the weather card has a new reading
    reread();
  }

  // ---- Touch -----------------------------------------------------------------------
  const pick = (key, say) => {
    if (key === picked) return;
    picked = key;
    draw();
    const p = plans.find((x) => x.key === key);
    if (say) q(".rg-picked").textContent = p ? `${clockWords(startOf(p))}, ${own(p.title)}${p.source ? `, ${own(p.name)}` : ""}` : "";
  };
  // The plans at a point of the ring, the nearest first: those that hold the minute, else the nearest within a finger.
  const plansAt = (x, y) => {
    const b = ring.getBoundingClientRect();
    const dx = x - b.left - b.width / 2;
    const dy = y - b.top - b.height / 2;
    const far = Math.hypot(dx, dy);
    if (!geo || far < geo.inner || far > geo.R + geo.lift + geo.disc) return [];
    const min = minuteAt(dx, dy, 1);
    const across = (p) => { const [lo, hi] = art.laneOf(geo, p, false); return Math.max(0, lo - far, far - hi); };
    const on = plans.filter((p) => min >= p.a && min < p.b).sort((p, o) => across(p) - across(o));
    if (on.length) return on;
    const finger = (22 / geo.R) * (DAY / (2 * Math.PI));
    const away = (p) => (min < p.a ? p.a - min : min - p.b);
    return plans.filter((p) => away(p) <= finger).sort((p, o) => away(p) - away(o)).slice(0, 1);
  };
  // Where a point is on the circle: in the middle, on the band and its numbers (with the minute there), or outside.
  const spot = (x, y) => {
    const b = ring.getBoundingClientRect();
    const dx = x - b.left - b.width / 2;
    const dy = y - b.top - b.height / 2;
    const far = Math.hypot(dx, dy);
    if (!geo || far > geo.R + geo.lift + geo.disc) return null;
    return { centre: far < geo.inner, min: minuteAt(dx, dy, 1) };
  };
  // A tap anywhere on the circle shows that time; on the same time again, with nothing further to name there, it closes.
  const tapped = (x, y, key) => {
    const s = spot(x, y);
    if (!s) return hideInfo();
    const named = plans.find((p) => p.key === key);
    const star = view?.star;
    const h = s.centre ? Math.floor((star ? star.a : view?.now ?? 0) / 60)
      : named && !overlaps(named, Math.floor(s.min / 60)) ? Math.floor(named.a / 60) : Math.floor(s.min / 60);
    if (info === h && (s.centre || !key)) return hideInfo();
    showInfo(h);
  };
  // A tap names the plan under it, a second tap at the same place the next one there; a finger moved along the band names
  // each plan it meets. The browser keeps the up and down movement for the page: then it cancels this, and the pick goes back.
  let hold = null;
  ring.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button > 0) return;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, was: picked, moved: false };
  });
  ring.addEventListener("pointermove", (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 8) return;
    if (!hold.moved) { hold.moved = true; ring.setPointerCapture?.(e.pointerId); }
    const [p] = plansAt(e.clientX, e.clientY);
    if (p) pick(p.key, false);
  });
  ring.addEventListener("pointerup", (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const { moved } = hold;
    hold = null;
    if (moved) { const key = picked; picked = ""; pick(key, true); if (spot(e.clientX, e.clientY)) { showInfo(Math.floor(spot(e.clientX, e.clientY).min / 60)); } return; }
    if (spot(e.clientX, e.clientY)?.centre) return tapped(e.clientX, e.clientY, picked); // the words in the middle stay as they are
    const here = plansAt(e.clientX, e.clientY);
    const i = here.findIndex((p) => p.key === picked);
    const key = !here.length || (i === 0 && here.length === 1) ? "" : here[(i + 1) % here.length].key;
    pick(key, true);
    tapped(e.clientX, e.clientY, key);
  });
  ring.addEventListener("pointercancel", (e) => { if (hold && e.pointerId === hold.id) { const { was } = hold; hold = null; pick(was, false); } });
  let last = null; // the last tick that counted
  root.addEventListener("click", (e) => {
    // A double tap: the rows are drawn anew between its two taps and another tick can be under the finger. A click that
    // soon at that place does nothing, and Today (which listens further out) never hears of it.
    if (last && e.timeStamp - last.timeStamp < (last.target.closest("button.rg-step") ? 1000 : 400) && Math.hypot(e.clientX - last.clientX, e.clientY - last.clientY) < 30) { e.stopPropagation(); return; }
    if (e.target.closest(".rg-tick, button.rg-step")) last = e;
    const go = e.target.closest(".wx-gap-go");
    if (go) openSection(go.dataset.section);
    const tick = e.target.closest('.rg-tick[data-act="done"]');
    if (tick) ticked = tick.dataset.id; // the write itself is Today's (lib/today-day.js)
    const b = e.target.closest(".rg-row");
    if (b) pick(b.dataset.key === picked ? "" : b.dataset.key, false);
  });
  for (const [sel, fam] of [[".rg-unit", "temp"], [".rg-fall", "len"], [".rg-wind", "wind"]]) {
    q(sel).addEventListener("click", () => { units.toggle(fam); window.dispatchEvent(new CustomEvent("zim:units")); });
  }
  // A tap on the sun or the moon shows its times, another hides them. A screen reader has them either way.
  for (const b of root.querySelectorAll(".rg-body")) {
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(on));
      b.nextElementSibling.classList.toggle("sr-only", !on);
    });
  }

  // The pictures are saved for offline once the page is still: never while it opens, never on the way to being drawn.
  const keep = () => {
    if (saved || gone || !place || navigator.onLine === false) return;
    saved = true;
    keepPictures(navigator.connection?.saveData ? pic.dataset.light : "").catch(() => {});
  };
  if ("requestIdleCallback" in window) requestIdleCallback(keep, { timeout: 8000 }); else setTimeout(keep, 4000);

  try { redraw(); } catch (err) { end(); throw err; } // a fault in the first drawing: the caller shows the Line
  return { update(next) { data = next; draw(); }, stop: end };
}
