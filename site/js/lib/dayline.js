// The Dayline (ZP-RD2-2): today as one line of time under the sky header. The timed things of the day sit on a rail,
// a dot on it can be dragged through the day, the words under it say what is on and how long is free, and with a saved
// place the sun or the moon rides an arc from sunrise to sunset (at night sunset to sunrise). It replaces the Sky line
// band; the sun and moon sums stay in lib/skyline-calc.js and the day sums in lib/dayline-calc.js. Everything is worked
// out on the phone: no network call, no location request, nothing stored. The rail and its times follow this phone's
// clock; sunrise and sunset are written in the saved place's zone. Calm rules: no streak, no alarm colour, still.
// Under it (ZP-MP-1b) the day's weather as a picture and a sentence, from the reading the place's weather card already
// holds (lib/daywx.js): no network call of its own.
import { moonIcon, line } from "./line-icons.js";
import * as places from "./places.js";
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";
import { ymd } from "./cal-log.js";
import { timeText, prefs } from "./fmt-tap.js";
import { model, words } from "./skyline-calc.js";
import { skymap, turns, W as MAP_W, H as MAP_H } from "./skymap.js";
import { skyAt } from "./sky-weather.js";
import { clock as placeClock } from "./sun.js";
import { sunTimes } from "./sun.js";
import { weatherKey, sourceHour } from "./weather.js";
import { makeFmt } from "./wx-ui.js";
import * as units from "./units.js";
import { appKey } from "./secrets.js";
import { dayWeather } from "./daywx-calc.js";
import { picture, sentence, readout, share, xPct } from "./daywx.js";
import { dayItems, firstMinute, at, toHm, STEP, LAST } from "./dayline-calc.js";

const MIN = 60 * 1000;
const finite = (x) => typeof x === "number" && Number.isFinite(x);

// The saved place is the first place the person typed in Settings (places.js). Its time zone is the one its weather card
// last read; without a reading the phone's own zone is used.
const savedPlace = () => places.list().find((x) => x && finite(x.lat) && finite(x.lon)) || null;
function weatherPid(place) {
  const card = layout.cards().find((c) => c && c.type === "weather" && !c.removed && c.config && c.config.placeId === place.id);
  return card ? card.pieceId || `p-${card.cid}` : null;
}
async function readingOf(pid) {
  try { return await pieces.handle(pid, "weather", "doc").read(); } catch (err) { return null; }
}

let live = 0; // lines drawn and not yet gone; the browser test reads it to prove no timer is left behind
export const active = () => live;
let kept = null; // { min, day }: a dragged dot outlives a redraw of Today, for that day only (memory only)

const clockWords = (min) => timeText(Math.floor(min / 60) % 24, min % 60, prefs().clock);
export function duration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return t("day.minutes", { m });
  return m ? t("day.hoursMinutes", { h, m }) : t("day.hours", { h });
}

// A title typed in a right-to-left language keeps its own direction inside the English words around it.
const own = (text) => String.fromCharCode(0x2068) + text + String.fromCharCode(0x2069);

// What the line says at one minute: { title, sub }.
export function say(timed, min) {
  const s = at(timed, min);
  if (s.on.length) {
    const name = s.on.length > 1 ? t("day.andMore", { title: own(s.on[0].title), n: s.on.length - 1 }) : own(s.on[0].title);
    const title = s.until === null || s.until - min >= 1440 ? name : t("day.until", { title: name, time: clockWords(s.until) });
    const sub = !s.next ? t("day.thenNothing") : s.free > 0 ? t("day.thenFree", { time: duration(s.free) }) : t("day.then", { title: own(s.next.title), time: clockWords(s.next.start) });
    return { title, sub };
  }
  if (s.next) return { title: t("day.free", { time: duration(s.free) }), sub: t("day.then", { title: own(s.next.title), time: clockWords(s.next.start) }) };
  return { title: t("day.nothing"), sub: "" };
}

// On the photo: the sun and moon on the day's own line of time, the rail, and the words.
function skyMarkup() {
  return `<p class="day-read"><span class="day-when"></span> <b class="day-title"></b> <span class="day-sub"></span></p>
    <div class="day-arc" dir="ltr" hidden><div class="day-sky" role="img"><svg viewBox="0 0 ${MAP_W} ${MAP_H}" preserveAspectRatio="none" focusable="false" aria-hidden="true"></svg><span class="day-orb day-sun" aria-hidden="true" hidden></span><span class="day-orb day-moon" aria-hidden="true" hidden></span></div></div>
    <div class="day-rail" dir="ltr"><svg class="day-marks" focusable="false" aria-hidden="true"></svg><input class="day-range" type="range" step="${STEP}" max="${LAST}" aria-label="${esc(t("day.slider"))}"><svg class="day-ticks" focusable="false" aria-hidden="true"></svg></div>
    <p class="day-legend" hidden><span class="day-rise"></span> <span class="day-set"></span></p>`;
}
// Under the photo: everything else.
function belowMarkup() {
  return `<p class="day-all" hidden></p><p class="day-fail" hidden>${esc(t("day.failed"))}</p>
    <div class="day-acts" hidden><button class="btn-quiet day-back" type="button">${esc(t("day.back"))}</button><button class="btn day-add" type="button" hidden>${line("plus")}<span></span></button></div>
    <div class="day-wx" role="group" aria-label="${esc(t("daywx.label"))}"><div class="day-wx-pic" dir="ltr" hidden></div><p class="day-wx-say"></p><p class="day-wx-note" hidden></p></div>`;
}

// Draws the line into `host` (an empty element) and returns { placed, update(data) }. `placed` is false without a saved
// place: then there is no arc and the caller's sky header goes by the clock. onModel(model) gets the sky sums for the
// real time only, so dragging never changes the header's photo. onHold("HH:MM" or "") tells quick add the dragged hour;
// onAdd() is the "Add at" button (null when there is no quick add). wxHost, when given, takes the weather strip.
export function mount(host, { now = () => Date.now(), onModel = null, onClock = null, onHold = null, onAdd = null, wxHost = null } = {}) {
  const place = savedPlace();
  host.className = "day";
  host.hidden = false;
  host.setAttribute("role", "group");
  host.setAttribute("aria-label", t("day.group"));
  host.setAttribute("data-no-units", ""); // the times are already written the way the person chose
  // The Today screen gives a sky panel inside the host (today.js); the words and the line go on it.
  const panel = host.querySelector("[data-day-top]");
  const top = panel || host.appendChild(document.createElement("div"));
  top.innerHTML = skyMarkup();
  host.insertAdjacentHTML("beforeend", belowMarkup());
  const wxBox = host.querySelector(".day-wx");
  if (wxHost) wxHost.append(wxBox);
  const q = (s) => host.querySelector(s) || wxBox.querySelector(s);
  const over = host.querySelector(".sky-over");
  const nowWx = host.querySelector(".sky-read");
  const range = q(".day-range");
  const arc = q(".day-arc");
  if (place) { arc.hidden = false; q(".day-legend").hidden = false; arc.dataset.kind = "wait"; }
  let data = { tasks: [], events: [], loaded: false, loading: false, failed: false };
  let held = null;       // the dragged minute, or null while the line follows the clock
  let heldDay = "";
  let off = null;
  let stored = null;     // the weather card's last reading for this place
  let wxHtml = "";       // the picture is redrawn only when it changes
  let wx = null;         // the model behind the picture, or null
  let ready = !place || !weatherPid(place);
  let gone = false;
  let unwatch = null;
  let drawn = "";        // the marks are redrawn only when they change
  let map = null;        // the sky map of the day, redrawn when the day or the first minute changes
  let mapKey = "";
  live += 1;

  const minuteNow = (d) => d.getHours() * 60 + d.getMinutes();
  const svgMarks = (timed, lo) => {
    const x = (min) => `${(((min - lo) / (LAST - lo)) * 100).toFixed(2)}%`;
    const bars = timed.map((it) => (it.end === null ? `<circle class="day-point" cx="${x(Math.min(it.start, LAST))}" cy="50%" r="5"/>`
      : `<rect class="day-span" x="${x(it.start)}" y="36%" height="28%" width="${x(lo + Math.max(10, Math.min(it.end, LAST) - it.start))}" rx="3"/>`)).join("");
    q(".day-marks").innerHTML = `<line class="day-base" x1="0" x2="100%" y1="50%" y2="50%"/>${bars}`;
    q(".day-ticks").innerHTML = [6, 12, 18].filter((h) => h * 60 >= lo).map((h) => `<text x="${x(h * 60)}" y="75%" text-anchor="${h * 60 === lo ? "start" : "middle"}">${esc(timeText(h, 0, prefs().clock).replace(":00", ""))}</text>`).join("");
  };

  // The sun, the moon and the header photo follow the same minute as the dot.
  const drawSky = (date, lo, min) => {
    if (!place) { if (onClock) onClock(held === null ? new Date(now()).getHours() : Math.floor(held / 60)); return; }
    if (!ready) return;
    const day0 = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const at = held === null ? now() : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, held).getTime();
    const m = model({ lat: place.lat, lon: place.lon, utcOffset: off, now: at });
    if (onModel) onModel(m);
    const svg = q(".day-sky svg");
    const key = `${day0}|${lo}`;
    if (key !== mapKey) {
      mapKey = key;
      map = skymap(place.lat, place.lon, day0, lo);
      svg.innerHTML = `<path class="sky-case" d="${map.sunPath}${map.moonPath}"/><path class="sky-moonway" d="${map.moonPath}"/><path class="sky-sunway" d="${map.sunPath}"/><line class="sky-ground" x1="0" x2="${MAP_W}" y1="${MAP_H}" y2="${MAP_H}"/><line class="sky-now" y1="0" y2="${MAP_H}"/>`;
    }
    const mark = svg.querySelector(".sky-now");
    mark.setAttribute("x1", (map.xAt(min) * MAP_W).toFixed(1));
    mark.setAttribute("x2", (map.xAt(min) * MAP_W).toFixed(1));
    const orb = (sel, spot, icon) => {
      const el = q(sel);
      el.hidden = !spot;
      if (!spot) return;
      el.style.setProperty("--x", spot.x.toFixed(4));
      el.style.setProperty("--y", spot.y.toFixed(4));
      if (el.dataset.icon !== icon) { el.dataset.icon = icon; el.innerHTML = icon ? moonIcon(Number(icon)) : ""; }
    };
    orb(".day-sun", map.sunAt(min), "");
    if (!q(".day-sun").firstChild) q(".day-sun").innerHTML = line("sun");
    orb(".day-moon", map.moonAt(min), String(m.moon.index));
    // Both show the same minute, so at a like height they would cover each other: the moon steps aside.
    const s = map.sunAt(min);
    const mn = map.moonAt(min);
    if (s && mn && Math.abs(s.y - mn.y) < 0.34) q(".day-moon").dataset.beside = s.y < 0.55 ? "below" : "above";
    else delete q(".day-moon").dataset.beside;
    arc.dataset.kind = m.kind;
    // The phone's clock, like the line itself; a town in another zone gets its own note under the sky.
    const time = (ms) => { const d = new Date(ms); return timeText(d.getHours(), d.getMinutes(), prefs().clock); };
    const list = (b) => turns(b).map((x) => t(x.kind === "rise" ? "sky.rises" : "sky.sets", { time: time(x.ms) })).join(", ");
    const sunWords = map.sun.allUp ? t("sky.sunAllDay") : map.sun.neverUp ? t("sky.sunNever") : t("sky.sunLine", { list: list(map.sun) });
    const moonWords = map.moon.allUp ? t("sky.moonAllDay") : map.moon.neverUp ? t("sky.moonNever") : t("sky.moonLine", { list: list(map.moon) });
    q(".day-rise").textContent = sunWords;
    q(".day-set").textContent = moonWords;
    const w = words(m, (h, mi) => timeText(h, mi, prefs().clock));
    const sky = nowWx && !nowWx.hidden ? [...nowWx.children].map((c) => c.textContent).filter(Boolean).join(" ") : "";
    const shown = new Date(at);
    q(".day-sky").setAttribute("aria-label", t("sky.aria", { time: timeText(shown.getHours(), shown.getMinutes(), prefs().clock), sun: sunWords, moon: moonWords, phase: m.moon.name.toLocaleLowerCase(), sky: sky || t("sky.noReading") }));
  };

  // The weather outside at the dot's minute: a still layer over the photo and a short reading by the date.
  const drawOver = (date) => {
    const reading = stored && place && stored.key === weatherKey(place) && stored.rec ? stored.rec : null;
    const at = held === null ? now() : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, held).getTime();
    const s = reading && Array.isArray(reading.hourly) ? skyAt(reading.hourly.map((h) => sourceHour(h, stored.source)), reading.utcOffset, at) : null;
    if (over) {
      for (const k of ["cloud", "fall", "fog"]) delete over.dataset[k];
      if (s) {
        over.dataset.cloud = s.kind;
        if (s.fall) over.dataset.fall = s.fall;
        if (s.fog) over.dataset.fog = "1";
      }
    }
    if (nowWx) {
      nowWx.hidden = !s;
      if (s) {
        const what = s.storm ? "storm" : s.fall || (s.fog ? "fog" : s.kind);
        nowWx.querySelector("b").textContent = s.temp === null ? "" : makeFmt(units.get()).temp(s.temp);
        nowWx.querySelector("span").textContent = t(`sky.is.${what}`);
        nowWx.querySelector("small").textContent = t("sky.cloudPct", { n: s.pct });
      }
    }
  };

  // The picture and its sentence, or the plain words why there is none.
  const drawWx = (today, nowMs, lo, min) => {
    const pic = q(".day-wx-pic");
    const line_ = q(".day-wx-say");
    const note = q(".day-wx-note");
    const online = navigator.onLine !== false;
    const reading = stored && place && stored.key === weatherKey(place) && stored.rec ? stored.rec : null;
    // Keeps the room until the reading is here (stored, or on its way for a new town): the page does not jump.
    wxBox.toggleAttribute("data-wait", !ready || (online && !reading && !!appKey() && !!place && !!weatherPid(place)));
    wx = null;
    let text = "";
    let link = false;
    const notes = [];
    if (!place) { text = t("daywx.noPlace"); link = true; }
    else if (!weatherPid(place)) text = t("daywx.noCard");
    else if (!ready) text = "";
    else if (!reading) text = t(online ? "daywx.noReading" : "daywx.noReadingOffline");
    else {
      const [y, mo, d] = today.split("-").map(Number);
      const days = [-1, 0, 1].map((k) => sunTimes(ymd(new Date(y, mo - 1, d + k)), place.lat, place.lon));
      const kind = model({ lat: place.lat, lon: place.lon, utcOffset: off, now: nowMs }).kind;
      const m = dayWeather({
        hourly: (Array.isArray(reading.hourly) ? reading.hourly : []).map((h) => sourceHour(h, stored.source)),
        utcOffset: reading.utcOffset, today, lo, now: nowMs,
        sun: kind.startsWith("polar") ? { polar: kind.slice(6) } : { rises: days.map((x) => x.sunrise), sets: days.map((x) => x.sunset) },
      });
      const age = Math.floor((nowMs - reading.fetchedAt) / MIN);
      if (finite(age) && (!online || age >= 60)) notes.push(t(online ? "daywx.old" : "daywx.offline", { ago: duration(Math.max(0, age)) }));
      if (!m.known) text = t("daywx.noToday");
      else {
        wx = m;
        const fmt = { temp: makeFmt(units.get()).temp, clock: clockWords };
        text = sentence(m, fmt);
        const html = picture(m, fmt);
        if (html !== wxHtml) { wxHtml = html; pic.innerHTML = html; }
        const gap = finite(reading.utcOffset) ? Math.round((reading.utcOffset + new Date(nowMs).getTimezoneOffset() * 60) / 60) : 0;
        if (gap) notes.push(t(gap > 0 ? "daywx.ahead" : "daywx.behind", { time: duration(Math.abs(gap)) }));
        const mark = pic.querySelector(".wx-mark");
        mark.setAttribute("x1", xPct(m, min));
        mark.setAttribute("x2", xPct(m, min));
      }
    }
    pic.hidden = !wx;
    if (line_.dataset.text !== text) {
      line_.dataset.text = text;
      line_.innerHTML = `${esc(text)}${link ? ` <a href="#/settings">${esc(t("daywx.choosePlace"))}</a>` : ""}`;
    }
    note.hidden = !notes.length;
    note.textContent = notes.join(" ");
    return wx && share(wx, min) >= 0 ? readout(wx, min, { temp: makeFmt(units.get()).temp }) : "";
  };

  const draw = () => {
    if (gone) return;
    const date = new Date(now());
    const today = ymd(date);
    if (held !== null && heldDay !== today) release();
    const nowMin = minuteNow(date);
    const { timed, allDay } = dayItems({ tasks: data.tasks, events: data.events, today });
    const lo = firstMinute(timed, held === null ? nowMin : Math.min(nowMin, held));
    const key = JSON.stringify([lo, timed, prefs().clock]);
    if (key !== drawn) { drawn = key; svgMarks(timed, lo); }
    range.min = String(lo);
    const min = held === null ? nowMin : held;
    // The dot follows the clock only while the person has not moved it.
    if (held === null) range.value = String(Math.min(LAST, Math.floor(min / STEP) * STEP));
    let words_ = data.loaded ? say(timed, min) : { title: "", sub: "" };
    if (data.clear && held === null && words_.title === t("day.nothing")) words_ = { title: "", sub: "" };
    // While a calendar is still loading, "nothing more" or "free" without a next thing would be a guess.
    const s = at(timed, min);
    if (data.loading && !s.next) words_ = s.on.length ? { title: words_.title, sub: "" } : { title: t("day.loading"), sub: "" };
    const atWx = drawWx(today, date.getTime(), lo, min);
    const when = held === null ? t("day.now", { time: clockWords(min) }) : t("day.at", { time: clockWords(min) });
    q(".day-when").textContent = held !== null && atWx ? `${when}: ${atWx}.` : when;
    q(".day-title").textContent = words_.title;
    q(".day-sub").textContent = words_.sub;
    range.setAttribute("aria-valuetext", [when, atWx, words_.title, words_.sub].filter(Boolean).join(". "));
    const all = q(".day-all");
    all.hidden = !allDay.length;
    all.textContent = allDay.length ? t("day.allDay", { titles: allDay.map(own).join(", ") }) : "";
    q(".day-fail").hidden = !data.failed;
    q(".day-acts").hidden = held === null;
    const add = q(".day-add");
    add.hidden = !(onAdd && held !== null && held >= nowMin);
    if (!add.hidden) add.querySelector("span").textContent = t("day.addAt", { time: clockWords(held) });
    drawOver(date);
    drawSky(date, lo, min);
  };

  function release() {
    held = null;
    heldDay = "";
    kept = null;
    if (onHold) onHold("");
  }
  range.addEventListener("input", () => {
    held = Math.min(LAST, Number(range.value));
    heldDay = ymd(new Date(now()));
    kept = { min: held, day: heldDay };
    if (onHold) onHold(toHm(held));
    draw();
  });
  // A tap on the picture moves the same dot: one control, two places to touch it.
  q(".day-wx-pic").addEventListener("click", (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    const lo = Number(range.min);
    const part = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    range.value = String(Math.round((lo + part * (LAST - lo)) / STEP) * STEP);
    range.dispatchEvent(new Event("input"));
  });
  q(".day-back").addEventListener("click", () => { release(); draw(); range.focus({ preventScroll: true }); });
  q(".day-add").addEventListener("click", () => { if (onAdd) { if (onHold && held !== null) onHold(toHm(held)); onAdd(); } });

  const end = () => {
    if (gone) return;
    gone = true; live -= 1;
    clearInterval(timer);
    if (unwatch) unwatch();
    document.removeEventListener("visibilitychange", onShow);
    for (const name of WINDOW_EVENTS) window.removeEventListener(name, onWindow);
  };
  const onShow = () => {
    if (!host.isConnected) { end(); return; }
    if (document.visibilityState === "visible") draw();
  };
  document.addEventListener("visibilitychange", onShow);
  const WINDOW_EVENTS = ["online", "offline", "zim:units"];
  const onWindow = () => { if (!host.isConnected) end(); else draw(); };
  for (const name of WINDOW_EVENTS) window.addEventListener(name, onWindow);
  const timer = setInterval(() => { if (!host.isConnected) end(); else draw(); }, MIN);
  const pid = place ? weatherPid(place) : null;
  if (pid) {
    const reread = () => readingOf(pid).then((s) => {
      if (gone) return;
      stored = s;
      const o = s && s.rec && s.rec.utcOffset;
      off = finite(o) ? o : null;
      ready = true;
      draw();
    });
    unwatch = pieces.watch(pid, reread);   // the weather card has a new reading: redraw
    reread();
  }
  if (kept && kept.day === ymd(new Date(now()))) {
    held = kept.min;
    heldDay = kept.day;
    if (onHold) onHold(toHm(held));
  }
  draw();
  if (held !== null) range.value = String(held);
  return { placed: Boolean(place), update(next) { data = next; draw(); } };
}
