// At a glance: one calm line that sums up the day, for example "14°C · Rain from 15:45 · Next: Dentist 16:00".
// Three parts, each switched on or off in "What to show" (and later in the edit sheet, slice 4, through
// configFields). Temperature and rain come from the same Open-Meteo call as the weather card (the first
// place, its own cached copy, refreshed at most every 15 minutes). The next event comes from the calendar
// capability. A part with no data is left out, never an empty box. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as cal from "../lib/cal-log.js";
import { loadWeather, weatherKey, asOfNow } from "../lib/weather.js";
import { rainOutlook } from "../lib/wx-rain.js";
import { sunTimes, clock, nearestMinute } from "../lib/sun.js";
import { loadDaily, safePicture, safeHistory } from "../lib/daily.js";

export const manifest = {
  id: "glance",
  title: "At a glance",
  icon: "sun",
  group: "today",
  sizes: ["compact"],
  defaults: { size: "compact", collapsed: false, config: {} },
  needs: ["calendar-sources"],
  configFields: [
    { key: "showTemp", label: "Temperature", type: "boolean" },
    { key: "showRain", label: "Rain soon", type: "boolean" },
    { key: "showNext", label: "Next event", type: "boolean" },
    { key: "showTasks", label: "Tasks due", type: "boolean" },
    { key: "showSun", label: "Sunrise and sunset", type: "boolean" },
    { key: "showPicture", label: "Picture of the day", type: "boolean" },
    { key: "showHistory", label: "On this day", type: "boolean" },
  ],
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "none",
};

const REFRESH_MS = 15 * 60 * 1000;
const TOGGLES = [
  { key: "showTemp", label: "Temperature" },
  { key: "showRain", label: "Rain soon" },
  { key: "showNext", label: "Next event" },
  { key: "showTasks", label: "Tasks due" },
  { key: "showSun", label: "Sunrise and sunset" },
  { key: "showPicture", label: "Picture of the day" },
  { key: "showHistory", label: "On this day" },
];

// The next thing in the diary: a timed event later today, else an all-day event today, else the first
// one tomorrow. null when there is none. events are { date, time, allDay, title } (calendar-sources).
function nextEvent(events, now) {
  const today = cal.ymd(now);
  const tomorrow = cal.addDays(today, 1);
  const hm = cal.hhmm(now);
  const list = (Array.isArray(events) ? events : []).filter((e) => e && typeof e.title === "string" && e.title);
  const timed = (day, from) => list
    .filter((e) => e.date === day && !e.allDay && e.time && (!from || e.time >= from))
    .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))[0];
  const allDay = (day) => list.find((e) => e.date === day && e.allDay);
  const a = timed(today, hm);
  if (a) return { lead: "Next", title: a.title, time: a.time };
  const b = allDay(today);
  if (b) return { lead: "Today", title: b.title, time: "" };
  const c = timed(tomorrow, "") || allDay(tomorrow);
  if (c) return { lead: "Tomorrow", title: c.title, time: c.allDay ? "" : c.time };
  return null;
}

// The parts that have something to say, in a fixed order. show holds the three switches.
export function glanceParts({ rec, fahrenheit, events, hasCalendars, show, now, tasksDue = 0, place = null, eventsLoaded = true }) {
  const parts = [];
  if (show.showTemp && rec) {
    const view = asOfNow(rec);
    const t = view && view.current && view.current.temp;
    if (Number.isFinite(t)) parts.push({ id: "temp", text: `${Math.round(fahrenheit ? t * 9 / 5 + 32 : t)}°${fahrenheit ? "F" : "C"}` });
  }
  if (show.showRain && rec) {
    let out = null;
    // The stamps are the town's wall clock; Today writes every time on this phone's.
    try { out = rainOutlook(rec, undefined, (wall) => clock(wall - (rec.utcOffset || 0) * 1000)); } catch (err) { out = null; }
    if (out) parts.push({ id: "rain", text: out.line });
  }
  if (show.showNext && hasCalendars && eventsLoaded) {
    const n = nextEvent(events, now);
    parts.push({ id: "next", text: n ? `${n.lead}: ${n.title}${n.time ? ` ${n.time}` : ""}` : "No more events today" });
  }
  if (show.showTasks && tasksDue > 0) parts.push({ id: "tasks", text: `${tasksDue} task${tasksDue === 1 ? "" : "s"} due` });
  if (show.showSun && place) {
    try {
      // The place's own day when the weather record knows its offset, else this device's; written on this device's clock.
      const off = rec && Number.isFinite(rec.utcOffset) ? rec.utcOffset : null;
      const day = off === null ? cal.ymd(now) : new Date(now.getTime() + off * 1000).toISOString().slice(0, 10);
      const t = sunTimes(day, place.lat, place.lon);
      if (t.sunrise !== null && t.sunset !== null) parts.push({ id: "sun", text: `Sunrise ${clock(nearestMinute(t.sunrise))} · Sunset ${clock(nearestMinute(t.sunset))}` });
    } catch (err) { /* no sun times for this place */ }
  }
  return parts;
}

// The day as a few spoken sentences. Pure: the same parts always give the same text.
function briefText(parts) {
  if (!parts.length) return "There is nothing to report yet.";
  return `Your day at a glance. ${parts.map((p) => p.text.replace(/\s*·\s*/g, ", ").replace(/°C/g, " degrees Celsius").replace(/°F/g, " degrees Fahrenheit")).join(". ")}.`;
}

export async function render(host, ctx) {
  if (host.glanceOff) host.glanceOff();
  const place = ctx.config.place && Number.isFinite(ctx.config.place.lat) && Number.isFinite(ctx.config.place.lon) ? ctx.config.place : null;
  const show = {};
  TOGGLES.forEach((t) => { show[t.key] = ctx.config[t.key] !== false; });
  // A layer switched off on the Calendar is left out here too.
  const on = (id) => ctx.calendar.shown(id);
  const hasCalendars = () => Boolean(ctx.calendar) && ctx.calendar.sources().some((s) => on(s.id));
  const events = () => st.events.filter((e) => on(e.source));
  const facts = () => ({ rec: st.rec, fahrenheit: ctx.units.get().temp === "f", events: events(), hasCalendars: hasCalendars(), show, now: new Date(), tasksDue: ctx.calendar && on("tasks") ? st.tasksDue : 0, place, eventsLoaded: st.loaded });
  const st = { rec: null, air: null, events: [], loaded: false, last: 0, tasksDue: 0 };
  const key = place ? weatherKey(place) : "";

  const stored = await ctx.piece.read();
  if (place && stored && stored.key === key && stored.rec && asOfNow(stored.rec)) {
    st.rec = stored.rec;
    st.air = stored.air || null;
  }

  host.innerHTML = `<div class="gl">
    <p class="gl-line" aria-live="polite"></p>
<button class="btn-quiet gl-say" type="button" hidden>Read my day</button>
    <div class="gl-extra"></div></div>`;
  const line = host.querySelector(".gl-line");

  function paint() {
    const parts = glanceParts(facts());
    if (parts.length) {
      line.innerHTML = parts.map((p) => `<span class="gl-part gl-${p.id}">${esc(p.text)}</span>`).join("");
      // A Today tile leaves out what Next and the day line already say (MP-1c): a count, not the event again.
      const today = cal.ymd(new Date());
      const n = events().filter((e) => e.date === today).length;
      const rest = parts.filter((p) => p.id !== "next" && p.id !== "sun").map((p) => p.text);
      if (show.showNext && n) rest.push(`${n} event${n === 1 ? "" : "s"} today`);
      ctx.summary(parts.map((p) => p.text).join(" · "), false, false, { as: "line", parts: [["span", rest.join(" · ") || "Your day, read aloud"]] });
    } else {
      const off = TOGGLES.every((t) => !show[t.key]);
      const msg = off ? "All parts are switched off. Turn them on under Settings, What shows on Home, Edit." : "Nothing to show yet. Add a place or a calendar in Settings.";
      line.innerHTML = `<span class="gl-empty">${esc(msg)}</span>`;
      ctx.summary(msg, false, !off);
    }
  }

  // Picture of the day and "on this day" (Wikimedia, via /api/daily). Absent when the key is missing.
  const extra = host.querySelector(".gl-extra");
  async function paintExtra() {
    if (!show.showPicture && !show.showHistory) { extra.innerHTML = ""; return; }
    const data = await loadDaily(ctx.api, cal.todayYmd());
    if (!data || !extra.isConnected) return;
    const pic = show.showPicture ? safePicture(data.picture) : null;
    const hist = show.showHistory ? safeHistory(data.history) : [];
    const credit = pic ? [pic.artist, pic.licence].filter(Boolean).join(", ") : "";
    extra.innerHTML = (pic ? `<figure class="gl-pic"><img src="${esc(pic.image)}" alt="${esc(pic.description)}" loading="lazy"><figcaption>${esc(pic.description)}<span class="gl-credit">Picture of the day${credit ? `, ${esc(credit)}` : ""}${pic.page ? ` · <a href="${esc(pic.page)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>` : ""}</span></figcaption></figure>` : "") +
      (hist.length ? `<details class="gl-hist"><summary>On this day</summary><ul>${hist.map((e) => `<li><b>${e.year}</b> ${esc(e.text)}</li>`).join("")}</ul><p class="gl-credit">From Wikipedia</p></details>` : "");
  }

  // Every window and document listener goes when the card leaves the page or is drawn again.
  const off = () => {
    ["zim:units", "zim:layers"].forEach((e) => window.removeEventListener(e, onRepaint));
    window.removeEventListener("online", onBack);
    document.removeEventListener("visibilitychange", onBack);
  };
  const onRepaint = () => {
    if (!host.isConnected) { off(); return; }
    paint();
  };
  ["zim:units", "zim:layers"].forEach((e) => window.addEventListener(e, onRepaint));

  async function refresh(force) {
    st.missed = false;
    st.last = Date.now();
    if (place && (show.showTemp || show.showRain)) {
      try {
        const r = await loadWeather(place, { rec: st.rec, air: st.air }, Boolean(force));
        if (r.changed) {
          st.rec = r.rec;
          st.air = r.air;
          ctx.piece.write({ key, rec: r.rec, air: r.air }).catch(() => {});
        }
      } catch (err) {
        st.missed = true;   // Keep the last reading; the line stays as it was, and reconnect asks again.
      }
      if (!host.isConnected) return;
      paint();
    }
    const tk = ctx.calendar && ctx.calendar.tasks;
    if (tk && show.showTasks && tk.sources().length) {
      const today = cal.todayYmd();
      tk.load("0000-01-01", today).then((list) => { st.tasksDue = list.length; paint(); }, () => {});
    }
    if (ctx.calendar && show.showNext) {
      const today = cal.todayYmd();
      ctx.calendar.load(today, cal.addDays(today, 1), (snap) => {
        st.events = Array.isArray(snap && snap.events) ? snap.events : [];
        st.loaded = true;
        paint();
      }).catch(() => {});
    }
  }

  // Spoken brief: needs a tap (phone browsers block speech without one). Hidden where speech is missing.
  const say = host.querySelector(".gl-say");
  const synth = typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined" ? window.speechSynthesis : null;
  if (synth) {
    say.hidden = false;
    say.addEventListener("click", () => {
      if (synth.speaking) { synth.cancel(); say.textContent = "Read my day"; return; }
      const parts = glanceParts(facts());
      const u = new SpeechSynthesisUtterance(briefText(parts));
      u.onend = u.onerror = () => { say.textContent = "Read my day"; };
      say.textContent = "Stop reading";
      synth.speak(u);
    });
  }

  function onBack() {
    if (!host.isConnected) { off(); return; }
    if (document.visibilityState === "visible" && (st.missed || Date.now() - st.last >= REFRESH_MS)) refresh(false);
  }
  document.addEventListener("visibilitychange", onBack);
  window.addEventListener("online", onBack);
  host.glanceOff = off;

  const tk = ctx.calendar && ctx.calendar.tasks;
  if (tk && tk.sources().length) {
    const stop = tk.onChange(() => { if (!host.isConnected) { stop(); return; } refresh(false); });
  }

  paint();
  refresh(false);
  paintExtra();
}
