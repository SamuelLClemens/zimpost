// The ring: the top of Today as one 24 hour dial, noon at the top (the design is ring K of the 2026-12-25 mock-ups).
// The band has the colours of the sky at each hour, the timed plans of today are pieces of it, a hand shows the time,
// and the sun, the moon, the temperature and the rain stand around and inside it. The middle says what is next, over a
// picture that fits the light. Under it every plan stands in words: nothing is left out, however many there are.
// It reads what the Line reads (lib/day-source.js): no network call of its own but the app's own pictures, no location
// request, nothing stored but those pictures (lib/sky-photo.js). Times follow this phone's clock.
// If anything here fails, mount() rejects or calls onFail, and Today shows the Line (screens/today.js, which also loads
// css/ring.css: mount() is called once the styles are in).
import * as pieces from "./pieces.js";
import * as units from "./units.js";
import { esc } from "./dom.js";
import { t, d } from "./i18n.js";
import { ymd } from "./cal-log.js";
import { timeText, prefs } from "./fmt-tap.js";
import { moonOn } from "./lunar.js";
import { weatherKey, sourceHour, asOfNow, describe } from "./weather.js";
import { makeFmt } from "./wx-ui.js";
import { dayItems, toMin } from "./dayline-calc.js";
import { line } from "./line-icons.js";
import { savedPlace, weatherPid, weatherHref, skyIcon, readingOf, clockWords, duration, zoneGap, own, calendarOf } from "./day-source.js";
import { DAY, minuteAt, skyMarks, skyBand, skyColour, hoursOf, values, cover, between, nextRain, plansOnRing, isOver, rainHours, rainDuring } from "./ring-calc.js";
import { sunAlt, moonAlt } from "./moon-calc.js";
import { instantOf, dayStart, shiftDate } from "./places-time.js";
import { lightAt, addressOf, keepPictures } from "./sky-photo.js";
import * as art from "./ring-draw.js";

const MIN = 60 * 1000;
const EM = 16;
const NARROW = 256; // under this the words do not fit in the middle and stand above the ring
const startOf = (p) => p.from ?? p.start; // what began before today stands from midnight, and is named by its real time
const finite = (x) => typeof x === "number" && Number.isFinite(x);
// The sheet's groups, in the order they stand: the pill's words and icon. A plan is in the part it starts in.
const PARTS = [["morning", "today.partMorning", "sun"], ["afternoon", "today.partAfternoon", "sun"], ["evening", "today.partEvening", "moon"], ["earlier", "ring.earlier", "clock"]];
const partOf = (start) => (start < 12 * 60 ? "morning" : start < 18 * 60 ? "afternoon" : "evening");

let live = 0; // rings drawn and not yet gone; the browser test reads it to prove no timer is left behind
export const active = () => live;

// The unseen heading is the first of the page: the shell sends the focus there when a kept Today is shown again.
const markup = () => `<div class="rg-line"><p></p><span></span></div><section class="rg-stage" aria-labelledby="rg-h">
    <h2 class="sr-only" id="rg-h" tabindex="-1">${esc(t("ring.label"))}</h2>
    <a class="rg-c rg-c1" href="#/calendar" data-grow></a>
    <div class="rg-c rg-c2" hidden><a class="rg-wx"></a><button class="rg-unit" type="button"></button><span></span></div>
    <p class="sr-only rg-say"></p><p class="sr-only rg-picked" role="status"></p>
    <div class="rg-ring" dir="ltr" aria-hidden="true"><svg class="rg-under" focusable="false"></svg><div class="rg-band"></div><div class="rg-pic" hidden></div><svg class="rg-over" focusable="false"></svg></div>
    <div class="rg-centre"></div>
    <p class="rg-c rg-c3" hidden></p><p class="rg-c rg-c4" hidden></p>
  </section><section class="rg-rows" aria-label="${esc(t("ring.plans"))}" hidden></section>`;

// "2:05 PM" in two sizes, "14:05" in one.
// The weather speaks of whole hours: "4 PM" on a 12 hour clock.
const hourWords = (min) => clockWords(min).replace(":00 ", " ");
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
  let unwatch = null;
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
    return sky;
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
    if (!icon) {
      const c = between(cover(hours), now);
      icon = c === null ? describe(current?.code, current?.isDay !== false).icon : c >= 25 ? "cloud" : sunAlt(nowMs, place.lat, place.lon) > 0 ? "sun" : "moon";
    }
    return { rec, temps, wet: rainHours(hours), rain: mm, cloud: cover(hours), word, icon, temp: finite(current?.temp) ? current.temp : between(temps, now) };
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
    const day = d(date, { weekday: "long" });
    const month = d(date, { day: "numeric", month: "long" });
    put("c1", `<b>${esc(day)}</b><span>${esc(month)}</span>`, q(".rg-c1"));
    q(".rg-c1").setAttribute("aria-label", t("today.dateLink", { date: `${day} ${month}` }));
    q(".rg-c2").hidden = !wx?.temps;
    // The word in a cloud and drops under the figure, only while rain is still to come or falling.
    q(".rg-c2").toggleAttribute("data-rain", Boolean(wx?.wet?.some((w, h) => w && h * 60 + 60 > now)));
    if (wx?.temps) {
      const fmt = makeFmt(units.get());
      const btn = q(".rg-unit");
      put("c2", `${fmt.num(wx.temp)}<small>${esc(fmt.deg)}</small>`, btn);
      btn.setAttribute("aria-label", `${fmt.temp(wx.temp)}, ${t("ring.unit", { unit: fmt.imperial ? "°C" : "°F" })}`);
      q(".rg-c2 span").textContent = wx.word;
      const go = q(".rg-wx");
      put("wx", skyIcon(wx.icon), go);
      go.setAttribute("href", weatherHref(place));
      go.setAttribute("aria-label", wx.word ? t("today.weatherLink", { what: wx.word }) : t("today.openWeather"));
    }
    q(".rg-c3").hidden = q(".rg-c4").hidden = !hues;
    if (hues) drawSkyFacts(date, hues);
  };
  const drawSkyFacts = (date, hues) => {
    const lines = (body, up, down) => {
      const all = [...body.rises.map((m) => [m, up, "↑"]), ...body.sets.map((m) => [m, down, "↓"])].sort((a, b) => a[0] - b[0]);
      if (!all.length) return `<span>${esc(t(body.allUp ? "ring.upAllDay" : "ring.notUp"))}</span>`;
      return all.map(([m, name, arrow]) => `<span><span class="sr-only">${esc(name)} </span><span aria-hidden="true">${arrow} </span>${esc(clockWords(m))}</span>`).join("");
    };
    put("c3", `<svg viewBox="-10 -10 20 20" aria-hidden="true" focusable="false"><circle class="rg-sun" r="8.5"/></svg>${lines(hues.sun, t("ring.sunrise"), t("ring.sunset"))}`, q(".rg-c3"));
    put("c4", `<svg viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">${art.moonFace(8.5, phaseOf(date))}</svg>${lines(hues.moon, t("ring.moonrise"), t("ring.moonset"))}`, q(".rg-c4"));
  };
  // The corners keep clear of the ring: long words ask for more room above or below it, never a place on it.
  const clear = () => {
    stage.style.removeProperty("--rg-top");
    stage.style.removeProperty("--rg-foot");
    root.removeAttribute("data-tall");
    if (root.hasAttribute("data-flow")) return;
    // A day name wider than its corner (large text on a small phone): the right corner moves under the left one.
    const day = q(".rg-c1 b");
    if (day && day.scrollWidth > day.clientWidth + 1) {
      root.setAttribute("data-tall", "");
      stage.style.setProperty("--rg-head", `${q(".rg-c1").offsetTop + q(".rg-c1").offsetHeight}px`);
    }
    const m = ring.getBoundingClientRect();
    const [x, y] = [m.left + m.width / 2, m.top + m.height / 2];
    const reach = geo.R + (root.hasAttribute("data-plain") ? 8 * geo.k : geo.lift + geo.disc) + 2; // the hand, or the sun and the moon
    for (const [name, sel, above] of [["--rg-top", ".rg-c1 > *, .rg-c2 > *", true], ["--rg-foot", ".rg-c3 > *, .rg-c4 > *", false]]) {
      let short = 0;
      for (const el of root.querySelectorAll(sel)) {
        if (!el.offsetWidth) continue;
        const words = document.createRange();
        words.selectNodeContents(el);
        const b = el.matches("svg, [data-rain] > span") ? el.getBoundingClientRect() : words.getBoundingClientRect();
        const dx = Math.max(b.left - x, x - b.right, 0);
        if (dx < reach) short = Math.max(short, Math.sqrt(reach ** 2 - dx ** 2) - (above ? y - b.bottom : b.top - y));
      }
      if (short > 0) stage.style.setProperty(name, `${Math.ceil(short)}px`);
    }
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

  const drawCentre = (star, now, hues) => {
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
      parts = [p("rg-what", t(plans.length ? "ring.nothingMore" : data.failed ? "ring.notSeen" : all ? "ring.nothingTimed" : "ring.nothing"), true)];
      const s = hues && !plans.length ? art.upTimes(hues.sun).reduce((n, [a, b]) => n + b - a, 0) : 0;
      if (s) parts.push(p("rg-when", t("ring.light", { time: duration(s) })));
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
    const el = q(".rg-line");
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
    return t(some ? "ring.lineDone" : "ring.lineNone");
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
    let html = "";
    if (!all.length && !allDay.length && !data.loading && !data.failed) html += `<p class="rg-note">${esc(t("ring.hint"))}</p>`;
    html += PARTS.map(group).join("");
    if (allDay.length) note(t("day.allDay", { titles: allDay.map(own).join(", ") }));
    if (data.loading && plans.length) note(t("day.loading"));
    if (data.failed) note(t("day.failed"));
    const online = navigator.onLine !== false;
    if (place && !pid) note(t("daywx.noCard"));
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

    const band = q(".rg-band");
    band.toggleAttribute("data-plain", !hues);
    if (hues) band.style.setProperty("background-image", art.bandColours(skyBand({ lat: place.lat, lon: place.lon, date: today, cloud: wx?.cloud || null, step: 10 })));
    for (const name of ["mask-image", "-webkit-mask-image"]) band.style.setProperty(name, art.bandMask(geo));
    put("under", hues ? art.sky(geo, { sun: hues.sun, moon: hues.moon, now, phase: phaseOf(date) }) : "", q(".rg-under"));

    const mine = plans.find((p) => p.key === picked) || null;
    const star = mine || nextUp(now) || plans.find((p) => !p.over) || null;
    const clock = prefs().clock;
    // With a 12 hour clock 6 stands left and right; the 12 at the top and the bottom says which half is which.
    const hourText = (h) => (clock === "24" ? String(h) : h % 12 ? String(h % 12) : timeText(h, 0, clock).replace(":00", ""));
    const fmt = makeFmt(units.get());
    put("over", art.past(geo, now) + (hues ? art.horizons(geo, hues.sun) : "") + art.blocks(geo, plans, star, Boolean(mine), now)
      + art.inside(geo, { temps: wx?.temps || [], rain: wx?.rain || [], now, em: EM, large: flow, tempText: (c) => `${fmt.num(c)}°`, hourText }) + `<g class="rg-handg">${art.hand(geo, now)}</g>`, q(".rg-over"));

    drawFacts(date, wx, hues, now);
    clear();
    drawPicture(nowMs, wx, now);
    drawCentre(star, now, hues);
    drawRows(now, wx, nowMs, today, allDay);
    drawLine(now, today);
    sweep(now);
    const time = clockWords(now);
    q(".rg-say").textContent = !data.loaded || !ready ? "" : plans.length ? t("ring.say", { time, n: plans.length }) : t("ring.sayNone", { time });
  };

  // ---- Life ------------------------------------------------------------------------
  const end = () => {
    if (gone) return;
    gone = true; live -= 1;
    clearInterval(timer);
    unwatch?.();
    watch.disconnect();
    document.removeEventListener("visibilitychange", onShow);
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
  const WINDOW_EVENTS = ["online", "offline", "zim:units"];
  hello.replaceChildren(root);
  hello.style.removeProperty("min-height");
  live += 1;
  document.addEventListener("visibilitychange", onShow);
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
    if (moved) { const key = picked; picked = ""; pick(key, true); return; }
    const here = plansAt(e.clientX, e.clientY);
    const i = here.findIndex((p) => p.key === picked);
    pick(!here.length || (i === 0 && here.length === 1) ? "" : here[(i + 1) % here.length].key, true);
  });
  ring.addEventListener("pointercancel", (e) => { if (hold && e.pointerId === hold.id) { const { was } = hold; hold = null; pick(was, false); } });
  let last = null; // the last tick that counted
  root.addEventListener("click", (e) => {
    // A double tap: the rows are drawn anew between its two taps and another tick can be under the finger. A click that
    // soon at that place does nothing, and Today (which listens further out) never hears of it.
    if (last && e.timeStamp - last.timeStamp < (last.target.closest("button.rg-step") ? 1000 : 400) && Math.hypot(e.clientX - last.clientX, e.clientY - last.clientY) < 30) { e.stopPropagation(); return; }
    if (e.target.closest(".rg-tick, button.rg-step")) last = e;
    const tick = e.target.closest('.rg-tick[data-act="done"]');
    if (tick) ticked = tick.dataset.id; // the write itself is Today's (lib/today-day.js)
    const b = e.target.closest(".rg-row");
    if (b) pick(b.dataset.key === picked ? "" : b.dataset.key, false);
  });
  q(".rg-unit").addEventListener("click", () => { units.toggle("temp"); window.dispatchEvent(new CustomEvent("zim:units")); });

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
