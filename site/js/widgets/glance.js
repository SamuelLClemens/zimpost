// At a glance: one calm line that sums up the day, for example "14°C · Rain from 15:45 · Next: Dentist 16:00".
// Three parts, each switched on or off in "What to show" (and later in the edit sheet, slice 4, through
// configFields). Temperature and rain come from the same Open-Meteo call as the weather card (the first
// place, its own cached copy, refreshed at most every 15 minutes). The next event comes from the calendar
// capability. A part with no data is left out, never an empty box. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as cal from "../lib/cal-log.js";
import { loadWeather, weatherKey, asOfNow } from "../lib/weather.js";
import { rainOutlook } from "../lib/wx-rain.js";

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
  ],
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "none",
};

const REFRESH_MS = 15 * 60 * 1000;
const MAX_TITLE = 28;
const TOGGLES = [
  { key: "showTemp", label: "Temperature" },
  { key: "showRain", label: "Rain soon" },
  { key: "showNext", label: "Next event" },
  { key: "showTasks", label: "Tasks due" },
];

const short = (s) => (s.length > MAX_TITLE ? `${s.slice(0, MAX_TITLE - 1).trimEnd()}...` : s);

// The next thing in the diary: a timed event later today, else an all-day event today, else the first
// one tomorrow. null when there is none. events are { date, time, allDay, title } (calendar-sources).
export function nextEvent(events, now) {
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
export function glanceParts({ rec, fahrenheit, events, hasCalendars, show, now, tasksDue = 0 }) {
  const parts = [];
  if (show.showTemp && rec) {
    const view = asOfNow(rec);
    const t = view && view.current && view.current.temp;
    if (Number.isFinite(t)) parts.push({ id: "temp", text: `${Math.round(fahrenheit ? t * 9 / 5 + 32 : t)}°${fahrenheit ? "F" : "C"}` });
  }
  if (show.showRain && rec) {
    let out = null;
    try { out = rainOutlook(rec); } catch (err) { out = null; }
    if (out) parts.push({ id: "rain", text: out.line });
  }
  if (show.showNext && hasCalendars) {
    const n = nextEvent(events, now);
    parts.push({ id: "next", text: n ? `${n.lead}: ${short(n.title)}${n.time ? ` ${n.time}` : ""}` : "No more events today" });
  }
  if (show.showTasks && tasksDue > 0) parts.push({ id: "tasks", text: `${tasksDue} task${tasksDue === 1 ? "" : "s"} due` });
  return parts;
}

export async function render(host, ctx) {
  if (host.glanceOff) host.glanceOff();
  const place = ctx.config.place && Number.isFinite(ctx.config.place.lat) && Number.isFinite(ctx.config.place.lon) ? ctx.config.place : null;
  const show = {};
  TOGGLES.forEach((t) => { show[t.key] = ctx.config[t.key] !== false; });
  const hasCalendars = () => Boolean(ctx.calendar) && ctx.calendar.sources().length > 0;
  const st = { rec: null, air: null, events: [], last: 0, tasksDue: 0 };
  const key = place ? weatherKey(place) : "";

  const stored = await ctx.piece.read();
  if (place && stored && stored.key === key && stored.rec && asOfNow(stored.rec)) {
    st.rec = stored.rec;
    st.air = stored.air || null;
  }

  host.innerHTML = `<div class="gl">
    <p class="gl-line" aria-live="polite"></p>
    <details class="gl-opt"><summary>What to show</summary>
      <div class="gl-toggles">${TOGGLES.map((t) => `<label class="gl-tg"><input type="checkbox" data-key="${t.key}"${show[t.key] ? " checked" : ""}> <span>${esc(t.label)}</span></label>`).join("")}</div>
    </details></div>`;
  const line = host.querySelector(".gl-line");

  function paint() {
    const parts = glanceParts({
      rec: st.rec, fahrenheit: ctx.units.get().temp === "f", events: st.events,
      hasCalendars: hasCalendars(), show, now: new Date(), tasksDue: st.tasksDue,
    });
    if (parts.length) {
      line.innerHTML = parts.map((p) => `<span class="gl-part gl-${p.id}">${esc(p.text)}</span>`).join("");
      ctx.summary(parts.map((p) => p.text).join(" · "));
    } else {
      const off = TOGGLES.every((t) => !show[t.key]);
      const msg = off ? "All parts are switched off. Open What to show." : "Nothing to show yet. Add a place or a calendar in Settings.";
      line.innerHTML = `<span class="gl-empty">${esc(msg)}</span>`;
      ctx.summary(msg);
    }
  }

  window.addEventListener("zim:units", () => {
    if (host.isConnected) paint();
  });

  async function refresh(force) {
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
        // Keep the last reading; the line simply stays as it was.
      }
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
        paint();
      }).catch(() => {});
    }
  }

  host.querySelector(".gl-toggles").addEventListener("change", (e) => {
    const box = e.target && e.target.closest("input[data-key]");
    if (!box) return;
    show[box.dataset.key] = box.checked;
    ctx.setConfig({ [box.dataset.key]: box.checked });
    paint();
    if (box.checked) refresh(false);
  });

  const onVisible = () => {
    if (document.visibilityState === "visible" && Date.now() - st.last >= REFRESH_MS) refresh(false);
  };
  document.addEventListener("visibilitychange", onVisible);
  host.glanceOff = () => document.removeEventListener("visibilitychange", onVisible);

  const tk = ctx.calendar && ctx.calendar.tasks;
  if (tk && tk.sources().length) {
    const stop = tk.onChange(() => { if (!host.isConnected) { stop(); return; } refresh(false); });
  }

  paint();
  refresh(false);
}
