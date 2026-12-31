// Calendar widget: Mekonging's calendar, ported. A list of the next days or a month grid with
// coloured dots, a day panel, quick-add chips, one entry form and a "Coming up" list with
// reminders. Own events live in this card's `log` piece; the owner's other calendars (each with its own
// name and colour) come from the core through ctx.calendar (read only, cached on the device). Touches only host and ctx.
import { esc, applyCss } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";
import * as rem from "../lib/reminders.js";
import { openForm, blank, ICON } from "../lib/cal-form.js";
import { moonOn } from "../lib/lunar.js";
import { hebrewOn, hebrewSpan } from "../lib/hebrew-date.js";
import { localHolidays } from "../lib/holidays-local.js";
import * as hebcal from "../lib/hebcal.js";
import { sunTimes, clock } from "../lib/sun.js";
import { build as buildIcs } from "../lib/ics.js";
import { saveText, stamp } from "../lib/download.js";
import { timeGrid, toMin, ROW, nowSlot, startScroll, maxCols, clockText, shabbatTexts } from "../lib/cal-week.js";
import * as snack from "../lib/snack.js";
import { weekBars, daySegments, spans } from "../lib/cal-layout.js";
import { fillMonth, fitGrid, fillHeight, holdTyped, putTyped } from "../lib/cal-view.js";
import { wireDrag } from "../lib/cal-drag.js";
import { createPrivate } from "../lib/cal-private.js";
import { prefs as fmtPrefs } from "../lib/fmt-tap.js";
import { t as tr } from "../lib/i18n.js";
import { takeDay } from "../lib/open-item.js";

const DEFAULT_SETS = { usa: true, israel: true, jewish: true, christian: true, muslim: true, parsha: true, shabbat: true };

export const manifest = {
  id: "calendar",
  title: "Calendar",
  icon: "calendar",
  group: "today",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: { show: { mine: true }, days: 4, moon: true, hebrew: true, sets: DEFAULT_SETS } },
  configFields: [{ key: "days", label: "Days in the list", type: "number" }],
  data: "log",
  refresh: { visible: true, minutes: 15 },
  sharing: "shareable",
  needs: ["calendar-sources"],
};

const SET_LABEL = { usa: "USA", israel: "Israel", jewish: "Jewish", christian: "Christian", muslim: "Muslim (estimated)", parsha: "Parshat Hashavua", shabbat: "Shabbat times" };
const MINE = { id: "mine", label: "Mine", colour: "sun", url: "", open: "" };
const NOTICE = {
  no_key: "Add the app key in Settings.", unauthorized: "The app key was not accepted.", offline: "You are offline.",
  bad_link: "The link is not valid.", not_allowed: "The link host is not allowed.", fetch_failed: "The calendar did not answer.",
  too_big: "The calendar is too large.", parse_failed: "The calendar could not be read.", server: "The server did not answer.",
};

const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const PREV = { month: "cal.prevMonth", week: "cal.prevWeek", day: "cal.prevDay" };
const NEXT = { month: "cal.nextMonth", week: "cal.nextWeek", day: "cal.nextDay" };
const VIEWS = [["day", "cal.viewDay"], ["week", "cal.viewWeek"], ["month", "cal.viewMonth"], ["list", "cal.viewList"]];
const dayLabel = (s, opts) => log.dateOf(s).toLocaleDateString(undefined, opts);

export async function render(host, ctx) {
  const cfg = ctx.config || {};
  const today = log.todayYmd();
  const days = Math.min(14, Math.max(1, Number(cfg.days) || 4));
  const st = {
    view: ["day", "week", "month", "list"].includes(cfg.view) ? cfg.view : "month", // month first; the owner can pick any
    weekBelow: cfg.weekBelow === true, scroll: null,
    show: { mine: true, ...(cfg.show || {}) },
    groups: Array.isArray(cfg.groups) ? cfg.groups : [], saved: Array.isArray(cfg.saved) ? cfg.saved : [],
    moon: cfg.moon !== false, hebrew: cfg.hebrew !== false, holidays: cfg.holidays !== false,
    sets: { ...DEFAULT_SETS, ...(cfg.sets || {}) },
    il: typeof cfg.il === "boolean" ? cfg.il : /israel/i.test((cfg.place && cfg.place.country) || ""),
    heb: {}, hebError: "",
    sel: today, y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1,
    log: null, own: [], remote: [], days: [], notices: [], token: 0, dayToken: 0,
  };
  // A search result asked for a day (FIND-1): shown for this visit only, the saved view is not changed.
  const jump = takeDay("calendar");
  if (jump) { st.sel = jump; st.y = Number(jump.slice(0, 4)); st.m = Number(jump.slice(5, 7)) - 1; if (st.view === "list") st.view = "month"; }
  const sources = ctx.calendar ? ctx.calendar.sources() : [];
  // My days entries (slice 14), read only, when a My days card is on this device.
  const daysApi = ctx.calendar && ctx.calendar.days ? ctx.calendar.days : null;
  // To-do tasks with a due date (slice C1) come the same way, as one more local source.
  const tasksApi = ctx.calendar && ctx.calendar.tasks ? ctx.calendar.tasks : null;
  const localApis = [daysApi, tasksApi].filter((a) => a && a.sources().length);
  const local = localApis.flatMap((a) => a.sources());
  const known = [MINE, ...sources, ...local];
  const meta = (id) => known.find((s) => s.id === id) || MINE;
  const active = sources;

  host.innerHTML = '<div class="cal"><div data-zone="main"></div><div data-zone="form" hidden></div></div>';
  const root = host.firstChild;
  const main = root.querySelector("[data-zone='main']");
  const formZone = root.querySelector("[data-zone='form']");
  // Private layers (slice D): encrypted on this device, never in a piece. Nothing shows until unlocked.
  const pv = createPrivate({ alive: () => root.isConnected, repaint: () => { if (formZone.hidden && !typing()) paint(); }, sel: () => st.sel });
  pv.watchInput(root);
  // Group and set names count as unsaved input for the update check (the typing() guard only stops repaints).
  root.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.matches || !t.matches("input[type=text][data-lin]")) return;
    if (t.value.trim()) t.dataset.dirty = "1"; else delete t.dataset.dirty;
  });
  // Text typed in the layers boxes is carried over a repaint; a late refresh still waits while one has the cursor.
  const held = {};
  const typing = () => pv.dirty(root) || [...root.querySelectorAll("input[type=text][data-lin]")].some((i) => i.value && i === document.activeElement);

  // Today and its ring read the same choice (lib/calendar-sources.js shown).
  const saveLayers = (patch) => { ctx.setConfig(patch); window.dispatchEvent(new Event("zim:layers")); };

  async function reload() {
    const data = await ctx.piece.read();
    st.log = data && Array.isArray(data.ops) ? data : log.emptyLog();
    st.own = log.fold(st.log);
    rem.tick(st.own, ctx.device);
  }

  function items() {
    const own = st.own.map((o) => ({ ...o, source: "mine", own: true }));
    return [...own, ...st.remote, ...st.days].filter((it) => st.show[it.source] !== false).sort(log.compare);
  }

  // `nowAt`: minutes since midnight when this list is today's (a "Now" line goes between the events), else null.
  function rows(list, nowAt = null) {
    const out = list.map((it) => {
      const src = meta(it.source);
      const when = it.allDay ? "All day" : it.time ? (it.end && it.end !== it.time ? `${fullTime(it.time)} to ${fullTime(it.end)}` : fullTime(it.time)) : "";
      const sub = [it.place, src.label].filter(Boolean).join(", ");
      let actions;
      if (it.own) {
        actions = `<button class="btn-quiet" type="button" data-act="edit" data-id="${esc(it.id)}">Edit</button><button class="btn-quiet" type="button" data-act="del" data-id="${esc(it.id)}">Delete</button>`;
      } else {
        actions = src.url ? `<a class="cal-open" href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.open)}</a>` : "";
      }
      return `<li class="cal-item"><span class="cal-mark cal-c-${esc(src.colour)}" aria-hidden="true"></span>
        <div class="cal-body"><strong class="cal-t">${when ? `<span class="cal-when">${esc(when)}</span> ` : ""}${it.own ? `${ICON[it.type] || ICON.event} ` : ""}${esc(it.title)}</strong>
        <span class="cal-sub">${esc(sub)}</span></div><div class="cal-actions">${actions}</div></li>`;
    });
    const at = nowAt == null ? -1 : nowSlot(list, nowAt);
    if (at >= 0) out.splice(at, 0, `<li class="cal-now"><span class="cal-now-t">Now ${esc(fullTime(log.hhmm(new Date())))}</span></li>`);
    return out.join("");
  }

  const quick = () => `<div class="cal-quick" role="group" aria-label="${esc(tr("cal.addTo", { day: dayLabel(st.sel, { day: "numeric", month: "long" }) }))}">
    <button class="btn-quiet" type="button" data-act="add" data-type="event">+ Event</button>
    <button class="btn-quiet" type="button" data-act="add" data-type="appointment">Appointment</button>
    <button class="btn-quiet" type="button" data-act="add" data-type="reminder">Reminder</button></div>`;

  // One day cell. `extras` is filled by later slices: { badge (html, top right, e.g. moon),
  // sub (text under the number, e.g. Hebrew date), marks (array of { text, cls } such as holidays) }.
  const pvDots = (ids) => (ids && ids.length ? `<span class="cal-pvs" aria-hidden="true">${ids.map(() => '<span class="cal-pv"></span>').join("")}<span class="cal-pv-t">${esc(pv.names(ids).join(", "))}</span></span>` : "");
  // ZP-CAL3: one dot per event in its calendar's colour, at most 3, then "+N" for the rest (the week strip).
  const dotsHtml = (day) => `<span class="cal-dots">${day.slice(0, 3).map((it) => `<span class="cal-dot cal-c-${esc(meta(it.source).colour)}"></span>`).join("")}${day.length > 3 ? `<span class="cal-dots-n" aria-hidden="true">+${day.length - 3}</span>` : ""}</span>`;
  // Everything on one day, also a timed event that began on an earlier day and still runs.
  const onDay = (ds, byDate, all) => [...spans(all.filter((it) => !it.allDay && it.time)).filter((x) => x.first < ds && x.last >= ds).map((x) => x.it), ...(byDate[ds] || [])];

  // A month cell holds the number and the marks; lib/cal-view.js draws the plans into .cal-stack. The label names
  // every plan in full, so nothing depends on what fits the box.
  function cellHtml(ds, day, extras, out) {
    const ex = extras || {};
    const label = dayLabel(ds, { weekday: "long", day: "numeric", month: "long" });
    const marks = (ex.marks || []).slice(0, 2).map((m) => `<span class="cal-mk ${esc(m.cls || "")}"><span class="cal-mk-t">${esc(m.text)}</span></span>`).join("");
    const count = day.length ? `, ${tr("cal.entries", { n: day.length })}: ${day.map((it) => it.title).join(", ")}` : "";
    const hidden = (ex.priv || []).length ? `, ${tr("cal.privateEntries")}` : "";
    return `<div role="gridcell" class="cal-gc"><button class="cal-cell${ds === today ? " cal-today" : ""}${ds === st.sel ? " cal-sel" : ""}${out ? " cal-out" : ""}" type="button" data-act="pick" data-day="${ds}" tabindex="${ds === rover ? 0 : -1}" aria-label="${esc(label)}${esc(count)}${esc(hidden)}"${ds === today ? ' aria-current="date"' : ""}${ds === st.sel ? ' aria-pressed="true"' : ""}>
      <span class="cal-head"><span class="cal-day">${Number(ds.slice(8))}</span>${marks}${pvDots(ex.priv)}</span><span class="cal-stack" aria-hidden="true"></span></button></div>`;
  }

  const place = cfg.place && Number.isFinite(cfg.place.lat) && Number.isFinite(cfg.place.lon) ? cfg.place : null;
  const hebOn = () => st.holidays && (st.sets.jewish || st.sets.israel || st.sets.parsha);

  // Holiday entries of the switched-on sets for one day, major first.
  function entriesOn(ds) {
    if (!st.holidays) return []; // the Holidays chip hides every set and keeps the choice of sets
    const y = Number(ds.slice(0, 4));
    const seen = new Set();
    const out = [];
    const add = (e) => { if (!st.sets[e.set] || seen.has(e.short)) return; seen.add(e.short); out.push(e); };
    (localHolidays(y)[ds] || []).forEach(add);
    ((st.heb[y] || {})[ds] || []).forEach(add);
    return out.sort((a, b) => Number(Boolean(a.minor)) - Number(Boolean(b.minor)));
  }

  // Candle lighting on Friday or the eve of a Yom Tov, Havdalah on Saturday night or when one ends.
  function shabbatOn(ds) {
    if (!st.holidays || !st.sets.shabbat || !place) return null;
    const yom = (d) => (((st.heb[Number(d.slice(0, 4))] || {})[d]) || []).some((e) => e.yomtov);
    const wd = log.dateOf(ds).getDay();
    const next = log.addDays(ds, 1);
    const t = sunTimes(ds, place.lat, place.lon, 18);
    const out = {};
    if (t.candle !== null && (wd === 5 || (yom(next) && !yom(ds)))) out.candle = clock(t.candle);
    if (t.nightfall !== null && (wd === 6 || (yom(ds) && !yom(next)))) out.havdalah = clock(t.nightfall);
    return out.candle || out.havdalah ? out : null;
  }

  // Moon and Hebrew date for a day, for the cell hooks. The Hebrew date shows the month name on the 1st.
  function dayExtras(ds) {
    const ex = {};
    const marks = entriesOn(ds).map((e) => ({ text: e.short, cls: `set-${e.set}` }));
    const sh = shabbatOn(ds);
    for (const m of shabbatTexts(sh, clockPref())) marks.splice(Math.min(1, marks.length), 0, { text: m.head, cls: "set-shabbat" });
    ex.marks = marks;
    ex.priv = pv.marks(ds);
    if (st.moon) ex.badge = moonOn(ds).glyph;
    if (st.hebrew) { const h = hebrewOn(ds); ex.sub = h.day === 1 ? `1 ${h.month.slice(0, 3)}` : String(h.day); }
    return ex;
  }

  function holidayList(ds) {
    const li = entriesOn(ds).map((e) => `<li class="cal-hol"><span class="cal-mk-sw set-${esc(e.set)}" aria-hidden="true"></span><span><strong>${esc(e.text)}</strong>${e.hebrew ? ` <bdi lang="he" class="cal-he">${esc(e.hebrew)}</bdi>` : ""}
      <span class="cal-sub">${esc(e.set === "parsha" ? "Torah portion" : SET_LABEL[e.set] || "")}${e.est ? ", ESTIMATED: the moon sighting can move it a day or two" : ""}</span></span></li>`);
    const sh = shabbatOn(ds);
    if (sh && sh.candle) li.push(`<li class="cal-hol"><span class="cal-mk-sw set-shabbat" aria-hidden="true"></span><span><strong>Candle lighting ${esc(fullTime(sh.candle))}</strong><span class="cal-sub">18 minutes before sunset in ${esc(place.name)}</span></span></li>`);
    if (sh && sh.havdalah) li.push(`<li class="cal-hol"><span class="cal-mk-sw set-shabbat" aria-hidden="true"></span><span><strong>Havdalah ${esc(fullTime(sh.havdalah))}</strong><span class="cal-sub">Nightfall, sun 8.5 degrees below the horizon, in ${esc(place.name)}</span></span></li>`);
    return li.length ? `<ul class="cal-hols">${li.join("")}</ul>` : "";
  }

  function astroLine(ds) {
    const bits = [];
    if (st.hebrew) { const h = hebrewOn(ds); bits.push(`<span>${esc(h.text)} (<bdi lang="he">${esc(h.hebrew)}</bdi>)</span>`); }
    if (st.moon) { const m = moonOn(ds); bits.push(`<span><span aria-hidden="true">${m.glyph}</span> ${esc(m.name)}, about ${Math.round(m.lit * 100)}% lit</span>`); }
    return bits.length ? `<p class="cal-astro">${bits.join("")}</p>` : "";
  }

  // The whole weeks that show the month, Monday first: [first, last].
  function monthSpan() {
    const first = new Date(st.y, st.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const last = new Date(st.y, st.m + 1, 0);
    return [log.ymd(new Date(st.y, st.m, 1 - lead)), log.ymd(new Date(st.y, st.m, last.getDate() + 6 - ((last.getDay() + 6) % 7)))];
  }
  const inMonth = (ds) => Number(ds.slice(5, 7)) === st.m + 1;

  let rover = "";
  let monthRows = []; // what lib/cal-view.js draws into the cells, one entry per week
  function grid(byDate, all) {
    const [from, to] = monthSpan();
    rover = st.sel >= from && st.sel <= to && inMonth(st.sel) ? st.sel : log.ymd(new Date(st.y, st.m, 1)); // roving tabindex: the month is one tab stop
    const fmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });
    const heads = Array.from({ length: 7 }, (_, i) => `<div class="cal-wk" role="columnheader">${esc(fmt.format(new Date(2024, 0, 1 + i)))}</div>`);
    const rowsHtml = [`<div class="cal-wrow-h" role="row">${heads.join("")}</div>`];
    monthRows = [];
    const now = nowMin();
    for (let start = from; start <= to; start = log.addDays(start, 7)) {
      const week = Array.from({ length: 7 }, (_, i) => log.addDays(start, i));
      const bars = weekBars(all, week);
      const cells = [];
      const data = week.map((ds) => {
        const whole = (byDate[ds] || []).filter((it) => it.allDay || !it.time);
        const inBar = (it) => bars.some((b) => b.it.id === it.id && b.it.source === it.source);
        const list = [...whole.filter((it) => !inBar(it)), ...daySegments(all, ds).sort(log.compare)];
        cells.push(cellHtml(ds, onDay(ds, byDate, all), dayExtras(ds), !inMonth(ds)));
        // Today leads with what is still to come; what ended is only counted.
        return { list, oldDay: ds < today, past: ds === today ? (it) => Boolean(it.time) && !it.allDay && toMin(it.end || it.time) <= now : undefined };
      });
      monthRows.push({ bars, days: data });
      rowsHtml.push(`<div class="cal-wrow" role="row">${cells.join("")}</div>`);
    }
    return `<div class="cal-grid" role="grid" aria-label="${esc(new Date(st.y, st.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }))}">${rowsHtml.join("")}</div>`;
  }

  // The sheet under the grid: the picked day, its plans and the add button. Moon and Hebrew dates fold under More.
  const onPage = () => document.body.dataset.route === "/calendar";
  const addButton = () => `<button class="cal-add" type="button" data-act="add" data-type="event" aria-label="${esc(tr("cal.addEvent"))}"><span aria-hidden="true">+</span></button>`;
  function dayPanel(byDate, all, span) {
    const day = onDay(st.sel, byDate, all);
    const now = nowMin();
    const toCome = st.sel === today ? day.filter((it) => !it.allDay && it.time && toMin(it.end || it.time) > now).length : 0;
    const count = day.length ? `${tr("cal.entries", { n: day.length })}${toCome ? `, ${tr("cal.toCome", { n: toCome })}` : ""}` : "";
    const timed = day.filter((it) => !it.allDay);
    // A plan that began on an earlier day does not move the "Now" line.
    const list = timed.length ? `<ul class="cal-list">${rows(timed, st.sel === today ? now : null)}</ul>` : "";
    const astro = `${astroLine(st.sel)}${st.hebrew ? `<p class="cal-astro cal-month-he">${esc(hebrewSpan(...span))}</p>` : ""}`;
    const more = astro ? `<details class="cal-day-more"${st.moreOpen ? " open" : ""}><summary>${esc(tr("cal.more"))}</summary>${astro}</details>` : "";
    return `<section class="cal-day-panel cal-sheet"><div class="cal-sheet-head"><div class="cal-sheet-t"><h3 class="cal-h">${esc(dayLabel(st.sel, { weekday: "long", day: "numeric", month: "long" }))}</h3>
      ${count ? `<p class="cal-sub">${esc(count)}</p>` : ""}</div>${onPage() ? addButton() : ""}</div>
      ${holidayList(st.sel)}${allDayStrip(day)}${day.length ? list : '<p class="cal-empty-line">Nothing planned.</p>'}${more}${quick()}</section>${pv.dayHtml(st.sel)}`;
  }

  // Week strip (ZP-UI4): the seven days (Monday first) around the picked day, each with a dot per calendar that has
  // something on it. Tapping a day picks it and the agenda below follows. Phones only for Week; Day keeps it.
  function weekStrip(byDate) {
    const [wa, wb] = st.view === "week" && !wide() ? spanDays() : [st.sel, st.sel];
    const start = log.addDays(st.sel, -((log.dateOf(st.sel).getDay() + 6) % 7));
    const fmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });
    const cells = Array.from({ length: 7 }, (_, i) => {
      const ds = log.addDays(start, i);
      const day = byDate[ds] || [];
      const label = dayLabel(ds, { weekday: "long", day: "numeric", month: "long" });
      return `<button class="cal-sd${ds >= wa && ds <= wb ? " cal-win" : ""}${ds === today ? " cal-today" : ""}${ds === st.sel ? " cal-sel" : ""}" type="button" data-act="pick" data-day="${ds}" aria-label="${esc(label)}${day.length ? esc(`, ${tr("cal.entries", { n: day.length })}`) : ""}"${ds === today ? ' aria-current="date"' : ""}${ds === st.sel ? ' aria-pressed="true"' : ""}>
        <span class="cal-sd-w">${esc(fmt.format(log.dateOf(ds)))}</span><span class="cal-day">${Number(ds.slice(8))}</span>
        ${dotsHtml(day)}</button>`;
    });
    return `<div class="cal-strip cal-strip-${st.view}" role="group" aria-label="${esc(tr("cal.thisWeek"))}">${cells.join("")}</div>`;
  }

  // The days the time grid shows: 1 for Day, 7 (Monday first) when the card is wide, else 3 from the selected day.
  const wide = () => root.clientWidth >= 440;
  function spanDays() {
    if (st.view === "day") return [st.sel, st.sel];
    if (wide()) {
      const start = log.addDays(st.sel, -((log.dateOf(st.sel).getDay() + 6) % 7));
      return [start, log.addDays(start, 6)];
    }
    return [st.sel, log.addDays(st.sel, 2)];
  }
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const shabbatMarks = (ds) => shabbatTexts(shabbatOn(ds), clockPref());
  // Overlap columns that fit now; a hidden card is taken to be as wide as the window less the page edges.
  const fitCols = (n) => maxCols(root.clientWidth || window.innerWidth - 32, n);
  let cols = null; // what the grid was last drawn with
  function hourGrid(days, all) {
    cols = { n: days.length, max: fitCols(days.length) };
    const dn = new Intl.DateTimeFormat(undefined, { weekday: "short" });
    return timeGrid({ days, items: all, today, sel: st.sel, nowMin: nowMin(), clock: clockPref(), maxCols: cols.max, dayExtras, shabbat: shabbatMarks, meta,
      dayLabel: (ds) => dayLabel(ds, { weekday: "long", day: "numeric", month: "long" }), dayName: (ds) => dn.format(log.dateOf(ds)) });
  }
  function weekGrid(all) {
    const [a, b] = spanDays();
    const days = [];
    for (let d = a; d <= b; d = log.addDays(d, 1)) days.push(d);
    return hourGrid(days, all);
  }

  // The tapped day of the month, as its own hour and half-hour rows under the sheet (slice B1).
  const dayGrid = (all) => hourGrid([st.sel], all);

  function allDayStrip(day) {
    const all = day.filter((it) => it.allDay);
    if (!all.length) return "";
    return `<ul class="cal-allday" aria-label="${esc(tr("cal.allDay"))}">${all.map((it) => {
      const src = meta(it.source);
      const open = it.own || !src.url ? "" : ` <a class="cal-open" href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.open)}</a>`;
      const edit = !it.own ? "" : ` <button class="btn-quiet" type="button" data-act="edit" data-id="${esc(it.id)}">Edit</button> <button class="btn-quiet" type="button" data-act="del" data-id="${esc(it.id)}">Delete</button>`;
      return `<li class="cal-pill"><span class="cal-dot cal-c-${esc(src.colour)}" aria-hidden="true"></span><strong>${esc(it.title)}</strong><span class="cal-sub">${esc(src.label)}</span>${open}${edit}</li>`;
    }).join("")}</ul>`;
  }

  function comingUp() {
    const list = rem.upcoming(st.own, 7);
    const ask = rem.notifySupported() && !rem.notifyGranted() ? '<button class="btn-quiet" type="button" data-act="notify">Turn on alerts</button>' : "";
    if (!list.length && !ask) return "";
    const li = list.map((u) => `<li class="cal-item"><span class="cal-mark cal-c-sun" aria-hidden="true"></span><div class="cal-body">
      <strong class="cal-t">${esc(u.item.title)}</strong><span class="cal-sub">${esc(dayLabel(u.item.date, { weekday: "short", day: "numeric", month: "short" }))}${u.item.time ? ` ${esc(fullTime(u.item.time))}` : ""}, ${esc(rem.leadLabel(u.item.remind))}</span></div></li>`).join("");
    return `<section class="cal-up"><h3 class="cal-h">Coming up</h3>${li ? `<ul class="cal-list">${li}</ul>` : '<p class="hint">No reminders in the next 7 days.</p>'}${ask}
      <p class="hint">Alerts need notifications allowed and the app open. This list is the reliable one.</p></section>`;
  }

  // Layers (slice B3): groups of calendars that fold, saved sets of what is visible, and the private switch.
  // A layer chip: a tick box in the calendar's colour. On has its tint, off has a border; a name is never struck out.
  const layerChip = (x) => `<button class="cal-chip cal-lc cw-e-${esc(x.colour)}" type="button" data-act="src" data-id="${esc(x.id)}" aria-pressed="${st.show[x.id] !== false}"><span class="cal-box" aria-hidden="true"></span>${esc(x.label)}</button>`;

  function layersHtml() {
    const shown = [MINE, ...active, ...local];
    const byId = Object.fromEntries(shown.map((x) => [x.id, x]));
    const groups = st.groups.map((g) => {
      const members = g.ids.map((i) => byId[i]).filter(Boolean);
      return `<details class="cal-grp" data-gid="${esc(g.id)}"${g.closed ? "" : " open"}><summary>${esc(g.name)}</summary>
        <div class="cal-chips" role="group" aria-label="${esc(g.name)}">${members.map(layerChip).join("") || '<span class="hint">No calendars left in this group.</span>'}</div>
        <div class="cal-chips"><button class="cal-chip" type="button" data-act="grp-on" data-gid="${esc(g.id)}">All on</button><button class="cal-chip" type="button" data-act="grp-off" data-gid="${esc(g.id)}">All off</button><button class="cal-chip" type="button" data-act="grp-del" data-gid="${esc(g.id)}">Delete group</button></div></details>`;
    }).join("");
    const boxes = shown.map((x) => `<label class="cal-lbox"><input type="checkbox" data-lin="1" data-member="${esc(x.id)}"> <span>${esc(x.label)}</span></label>`).join("");
    const sets = st.saved.length ? `<div class="cal-chips" role="group" aria-label="${esc(tr("cal.savedSets"))}">${st.saved.map((x) => `<button class="cal-chip" type="button" data-act="set-apply" data-sid="${esc(x.id)}">${esc(x.name)}</button><button class="cal-chip" type="button" data-act="set-del" data-sid="${esc(x.id)}" aria-label="Delete set ${esc(x.name)}">x</button>`).join("")}</div>` : '<p class="hint">No saved sets yet.</p>';
    const priv = pv.open()
      ? `<button class="cal-chip" type="button" data-act="pv-hide" aria-pressed="${pv.hidden()}">Hide private</button>`
      : '<span class="hint">Private layers are locked, so they are not shown.</span>';
    return `<details class="cal-layers"${st.layersOpen ? " open" : ""}><summary>Layers</summary>
      <h3 class="cal-h">Groups</h3>${groups || '<p class="hint">No groups yet.</p>'}
      <div class="cal-lform"><label for="cal-gname">New group name</label><input id="cal-gname" data-lin="1" type="text" maxlength="30" autocomplete="off"><div class="cal-lboxes">${boxes}</div>
      <button class="btn-quiet" type="button" data-act="grp-add">Make group</button><p class="notice" data-lmsg role="status">${esc(st.lmsg || "")}</p></div>
      <h3 class="cal-h">Saved sets</h3>${sets}
      <div class="cal-lform"><label for="cal-sname">Save what is shown now as a set</label><input id="cal-sname" data-lin="1" type="text" maxlength="30" autocomplete="off"><button class="btn-quiet" type="button" data-act="set-save">Save set</button></div>
      <h3 class="cal-h">Private</h3><div class="cal-chips">${priv}</div></details>`;
  }

  function chips() {
    const shown = [MINE, ...active, ...local];
    const src = shown.length > 1 ? `<div class="cal-chips" role="group" aria-label="${esc(tr("cal.showOn"))}">${shown.map(layerChip).join("")}</div>` : "";
    // LAYER-1: one row above the grid switches every calendar, the holidays and the moon; it scrolls sideways.
    const opt = (k, colour, label) => `<button class="cal-chip cal-lc cw-e-${colour}" type="button" data-act="opt" data-opt="${k}" aria-pressed="${st[k]}"><span class="cal-box" aria-hidden="true"></span>${label}</button>`;
    const row = `<div class="cal-chips cal-onerow" role="group" aria-label="${esc(tr("cal.showOn"))}">${shown.map(layerChip).join("")}${pv.rowChip()}${opt("holidays", "purple", "Holidays")}${opt("moon", "slate", "Moon")}</div>`;
    const show = `<div class="cal-chips" role="group" aria-label="${esc(tr("cal.alsoShow"))}">
      <button class="cal-chip" type="button" data-act="opt" data-opt="hebrew" aria-pressed="${st.hebrew}"><span aria-hidden="true">\u05D0</span>Hebrew dates</button></div>`;
    const sets = `<details class="cal-sets"><summary>${esc(tr("cal.holidaysMore"))}</summary><div class="cal-chips" role="group" aria-label="${esc(tr("cal.holidaysMore"))}">${Object.keys(SET_LABEL).map((k) =>
      `<button class="cal-chip" type="button" data-act="set" data-set="${k}" aria-pressed="${st.sets[k]}"><span class="cal-mk-sw set-${k}" aria-hidden="true"></span>${esc(SET_LABEL[k])}</button>`).join("")}
      <button class="cal-chip" type="button" data-act="il" aria-pressed="${st.il}">Israel schedule</button></div>
      <p class="hint">Jewish days and Torah portions by <a href="https://www.hebcal.com/" target="_blank" rel="noopener noreferrer">Hebcal.com</a>. Muslim dates are ESTIMATED (moon sighting). Shabbat times are worked out on this phone for ${place ? esc(place.name) : "your city (set it in Settings)"}; ask your community for its custom.</p></details>`;
    // The add button sits in the day sheet; the list view has no sheet, so it stays in the top row there.
    const addBtn = onPage() && st.view === "list" ? addButton() : "";
    const top = `<div class="cal-top"><div class="cal-seg" role="group" aria-label="${esc(tr("cal.view"))}">
      ${VIEWS.map(([v, k]) => `<button type="button" data-act="view" data-view="${v}" aria-pressed="${st.view === v}">${esc(tr(k))}</button>`).join("")}</div>${addBtn}</div>${row}`;
    // Google Calendar keeps calendars and options in a side drawer so the grid comes first. Here they fold into one panel under the grid.
    const opts = `<details class="cal-opts"${st.optsOpen ? " open" : ""}><summary>Calendars and options</summary>${st.view === "month" ? `<div class="cal-chips"><button class="cal-chip" type="button" data-act="wb" aria-pressed="${st.weekBelow}">Week under month</button></div>` : ""}${src}${show}${sets}${layersHtml()}</details>`;
    return [top, opts];
  }

  function range() {
    if (st.view === "month") {
      const [a, b] = monthSpan();
      if (!st.weekBelow) return [a, b];
      const [wa, wb] = spanDays();
      return [wa < a ? wa : a, wb > b ? wb : b];
    }
    if (st.view === "week" || st.view === "day") return spanDays();
    return [today, log.addDays(today, days - 1)];
  }

  function summarise() {
    const now = hhmm(Date.now());
    const todays = items().filter((it) => it.date === today && it.source !== "days");
    const week = Array.from({ length: 7 }, (x, i) => log.addDays(today, i)).map((day) => items().filter((it) => it.date === day && it.source !== "days").length);
    const inWeek = week.reduce((a, b) => a + b, 0);
    const next = todays.find((it) => it.allDay || !it.time || it.time >= now);
    const later = items().filter((it) => it.date > today && it.source !== "days").sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")))[0];
    const upcoming = later ? `${later.date === log.addDays(today, 1) ? "Tomorrow" : log.dateOf(later.date).toLocaleDateString(undefined, { weekday: "short" })}${later.time ? ` ${fullTime(later.time)}` : ""} ${later.title}` : "";
    ctx.summary(next ? `${next.time ? `${fullTime(next.time)} ` : ""}${next.title}` : todays.length ? "Done for today" : upcoming || "Nothing today", false, false,
      { as: "week", parts: [["span", inWeek ? `${inWeek} in the next 7 days` : "Next 7 days"]], marks: week.map((n, i) => [n, log.dateOf(log.addDays(today, i)).toLocaleDateString(undefined, { weekday: "narrow" })]) });
  }

  // What needs a measured box is drawn after the HTML, in the same task, and again when the width or height changes.
  let drawn = "";
  const clockPref = () => fmtPrefs().clock;
  const fullTime = (v) => clockText(v, clockPref());
  // Only a place the person scrolled to is kept; else the grid opens about now, for the height the box has.
  const keepScroll = (box) => { if (box && box.clientHeight && box.zpSet != null && box.scrollTop !== box.zpSet) st.scroll = box.scrollTop; };
  function placeGrid() {
    const box = main.querySelector("[data-scroll='grid']");
    if (!box || !box.clientHeight) return;
    keepScroll(box);
    box.scrollTop = st.scroll == null ? startScroll(nowMin(), box.clientHeight) : st.scroll;
    box.zpSet = box.scrollTop;
  }
  function fit() {
    drawn = ""; // a folded or hidden card is drawn when it gets a size again
    if (main.hidden || !root.clientWidth) return;
    const h = fillHeight(main, onPage());
    const month = main.querySelector(".cal-grid");
    if (month) fillMonth(month, monthRows, { colour: (it) => meta(it.source).colour, clock: clockPref() });
    fitGrid(main, { clock: clockPref(), range: (a, b) => (b ? tr("cal.timeRange", { from: fullTime(a), to: fullTime(b) }) : fullTime(a)) });
    placeGrid(); // the box's height is final only now
    drawn = `${root.clientWidth}|${window.innerHeight}|${h}`;
  }
  let frame = 0;
  const refit = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!root.isConnected) { watch.disconnect(); window.removeEventListener("resize", refit); return; }
      if (drawn.startsWith(`${root.clientWidth}|${window.innerHeight}|`)) return;
      // A new width that changes the overlap columns needs the grid made again, not only measured. Not while
      // a control has the focus: a new grid would take it away.
      if (cols && root.clientWidth && !main.hidden && !typing() && !main.contains(document.activeElement) && fitCols(cols.n) !== cols.max) paint();
      else fit();
    });
  };
  const watch = new ResizeObserver(refit);
  watch.observe(root);
  window.addEventListener("resize", refit);
  // A tapped time or date: headers, blocks and the hour column are not switches, so the card is drawn again.
  const onFmt = () => {
    if (!root.isConnected) { window.removeEventListener("zim:fmt", onFmt); return; }
    if (formZone.hidden && !typing()) paint();
  };
  window.addEventListener("zim:fmt", onFmt);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root.isConnected) fit(); });

  function paint() {
    cols = null;
    const all = items();
    const byDate = {};
    all.forEach((it) => { (byDate[it.date] = byDate[it.date] || []).push(it); });
    let body;
    if (st.view === "month") {
      const title = new Date(st.y, st.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
      body = `<div class="cal-nav"><button class="btn-quiet" type="button" data-act="prev" aria-label="${esc(tr(PREV.month))}">&lsaquo;</button>
        <h3 class="cal-month">${esc(title)}</h3><button class="btn-quiet" type="button" data-act="next" aria-label="${esc(tr(NEXT.month))}">&rsaquo;</button>
        <button class="btn-quiet" type="button" data-act="today">${esc(tr("cal.today"))}</button></div>${grid(byDate, all)}
        ${dayPanel(byDate, all, [log.ymd(new Date(st.y, st.m, 1)), log.ymd(new Date(st.y, st.m + 1, 0))])}${st.weekBelow ? weekGrid(all) : dayGrid(all)}`;
    } else if (st.view === "week" || st.view === "day") {
      const [a, b] = spanDays();
      const title = a === b ? dayLabel(a, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : `${dayLabel(a, { day: "numeric", month: "short" })} to ${dayLabel(b, { day: "numeric", month: "short", year: "numeric" })}`;
      body = `<div class="cal-nav"><button class="btn-quiet" type="button" data-act="prev" aria-label="${esc(tr(PREV[st.view]))}">&lsaquo;</button>
        <h3 class="cal-month">${esc(title)}</h3><button class="btn-quiet" type="button" data-act="next" aria-label="${esc(tr(NEXT[st.view]))}">&rsaquo;</button>
        <button class="btn-quiet" type="button" data-act="today">${esc(tr("cal.today"))}</button></div>${weekStrip(byDate)}<div class="cal-time cal-time-${st.view}">${weekGrid(all)}</div>${dayPanel(byDate, all, [a, b])}`;
    } else {
      const parts = [];
      for (let i = 0; i < days; i++) {
        const ds = log.addDays(today, i);
        const day = byDate[ds] || [];
        if (i > 0 && !day.length) continue;
        const name = i === 0 ? "Today" : i === 1 ? "Tomorrow" : dayLabel(ds, { weekday: "long", day: "numeric", month: "short" });
        parts.push(`<section class="cal-daysec"><h3 class="cal-h">${esc(name)}</h3>${day.length ? `<ul class="cal-list">${rows(day, i === 0 ? nowMin() : null)}</ul>` : '<p class="cal-empty-line">Nothing planned.</p>'}</section>`);
      }
      st.sel = st.sel < today ? today : st.sel;
      body = `${parts.join("")}${quick()}`;
    }
    const hebNote = hebOn() && st.hebError && !st.heb[Number(range()[0].slice(0, 4))] ? `<p class="notice">Jewish holidays could not load. ${esc(NOTICE[st.hebError] || NOTICE.server)}</p>` : "";
    const notes = hebNote + st.notices.map((n) => `<p class="notice">${esc(n.label)} could not load. ${esc(NOTICE[n.error] || NOTICE.server)}${n.at ? ` Last updated ${esc(fullTime(hhmm(n.at)))}.` : ""}</p>`).join("");
    const setup = !active.length ? '<p class="hint">To see Gmail, Outlook or family calendars here, add them in <a href="#/settings">Settings</a>.</p>' : '<p class="hint">Shared links can be a few hours behind.</p>';
    const seen = `<p class="hint">${esc(tr("cal.serverSees"))} <a href="#/privacy">${esc(tr("cal.privacyLink"))}</a></p>`;
    const exp = '<div class="cal-export"><button class="btn-quiet" type="button" data-act="ics">Export to a calendar file</button></div>';
    // A repaint under a focused day cell puts focus back on the same day (keys, a pick, or a late refresh).
    const act = document.activeElement;
    const focusDay = st.focusDay || (act && main.contains(act) && act.closest(".cal-grid") && act.dataset ? act.dataset.day : "");
    st.focusDay = "";
    keepScroll(main.querySelector("[data-scroll='grid']"));
    const page = window.scrollY;
    const [top, opts] = chips();
    const oldRow = main.querySelector(".cal-onerow");
    const rowAt = oldRow ? oldRow.scrollLeft : 0;
    const chipAt = oldRow ? [...oldRow.children].indexOf(document.activeElement) : -1;
    holdTyped(main, held);
    main.innerHTML = `${top}${body}${notes}${comingUp()}${opts}${exp}${pv.chip()}${setup}${seen}`;
    putTyped(main, held);
    const newRow = main.querySelector(".cal-onerow");
    if (chipAt >= 0 && newRow.children[chipAt]) newRow.children[chipAt].focus({ preventScroll: true });
    newRow.scrollLeft = rowAt;
    if (focusDay) { const b = [...main.querySelectorAll(".cal-grid [data-day]")].find((x) => x.dataset.day === focusDay); if (b) b.focus({ preventScroll: true }); }
    applyCss(main); // the grid height comes from --row, so it is set before the scroll position
    fit();
    placeGrid(); // also where fit() leaves early
    if (Math.abs(window.scrollY - page) > 1) window.scrollTo(0, page);
    summarise();
  }

  // Jewish days come from the server once per year and schedule; kept on the device after that.
  function refreshHeb() {
    if (!hebOn()) return;
    const [from, to] = range();
    for (const y of new Set([Number(from.slice(0, 4)), Number(to.slice(0, 4))])) {
      if (st.heb[y]) continue;
      const have = hebcal.cached(y, st.il);
      if (have) { st.heb[y] = have.days; if (have.fresh) continue; }
      hebcal.load(y, st.il).then((r) => { st.heb[y] = r.days; st.hebError = ""; if (formZone.hidden && !typing()) paint(); })
        .catch((err) => { st.hebError = (err && err.code) || "server"; if (formZone.hidden && !typing()) paint(); });
    }
  }

  // Day entries come from the My days card on this phone; asked again when the view moves or it changes.
  function refreshDays() {
    if (!localApis.length) return;
    const [from, to] = range();
    const token = ++st.dayToken;
    Promise.all(localApis.map((a) => Promise.resolve(a.load(from, to)).catch(() => []))).then((lists) => {
      if (token !== st.dayToken) return;
      st.days = lists.flat();
      if (formZone.hidden && !typing()) paint();
    }, () => {});
  }

  // Own events and My days entries as one .ics file, made on this phone.
  async function exportIcs() {
    const own = st.own.map((o) => ({ uid: o.id, date: o.date, allDay: Boolean(o.allDay) || !o.time, time: o.time || "", end: o.end || "",
      title: o.title, place: o.place || "", note: o.note || "", remind: o.remind }));
    const mine = daysApi && local.length ? await daysApi.ics() : [];
    await saveText(`zimpost-calendar-${stamp()}.ics`, buildIcs([...own, ...mine], "Zimpost"), "text/calendar");
  }

  function refreshRemote() {
    refreshDays();
    if (!ctx.calendar || !active.length) return;
    const [from, to] = range();
    const token = ++st.token;
    ctx.calendar.load(from, to, (r) => {
      if (token !== st.token) return;
      st.remote = r.events;
      st.notices = r.notices;
      if (formZone.hidden && !typing()) paint(); // never repaint under an open form
    });
  }

  function closeForm() {
    formZone.hidden = true;
    formZone.innerHTML = "";
    main.hidden = false;
    paint();
    // Focus goes back to the add button (the round one on the Calendar page, else the first add control).
    const back = main.querySelector(".cal-add") || main.querySelector("[data-act='add']");
    if (back) back.focus({ preventScroll: true });
  }

  function showForm(start) {
    main.hidden = true;
    openForm(formZone, start, {
      onDraft: (d) => ctx.device.set("draft", d),
      onCancel: (typed) => {
        closeForm();
        if (typed) snack.show("Draft discarded", async () => { showForm({ fields: typed, restored: true }); }, { after: host.closest(".wcard") || host });
      },
      onSave: async (fields, editId) => {
        const fresh = await ctx.piece.read();
        const base = fresh && Array.isArray(fresh.ops) ? fresh : log.emptyLog();
        const newId = editId ? null : log.newId();
        const next = editId ? log.append(base, { op: "edit", id: editId, patch: fields }) : log.append(base, { op: "add", id: newId, item: fields });
        await ctx.piece.write(next);
        await reload();
        st.sel = fields.date;
        closeForm();
        if (newId) { // like Google Calendar's "Event saved": say so and offer Undo (the event goes to the bin, nothing is erased)
          const t = fields.title.length > 30 ? fields.title.slice(0, 30) + "..." : fields.title;
          snack.show(`Saved "${t}"`, async () => {
            const cur = await ctx.piece.read();
            await ctx.piece.write(log.append(cur && Array.isArray(cur.ops) ? cur : log.emptyLog(), { op: "del", id: newId }));
            await reload();
            paint();
          }, { after: host.closest(".wcard") || host });
        }
      },
    });
  }

  // Open and closed state of the Layers panel and of each group survives a repaint (groups also a reload).
  root.addEventListener("toggle", (event) => {
    const d = event.target;
    if (!d.classList) return;
    if (d.classList.contains("cal-layers")) st.layersOpen = d.open;
    else if (d.classList.contains("cal-opts")) st.optsOpen = d.open;
    else if (d.classList.contains("cal-day-more")) st.moreOpen = d.open;
    else if (d.classList.contains("cal-grp")) {
      const g = st.groups.find((x) => x.id === d.dataset.gid);
      if (g && Boolean(g.closed) === d.open) { g.closed = !d.open; ctx.setConfig({ groups: st.groups }); }
    }
  }, { capture: true });

  // Month grid keys (ARIA grid pattern): arrows move a day or a week, Home and End the week, Page keys the month,
  // Ctrl+Home and Ctrl+End the month. The month is one tab stop (roving tabindex); Enter and Space pick the day.
  root.addEventListener("keydown", (event) => {
    const cell = event.target.closest ? event.target.closest(".cal-grid [data-day]") : null;
    if (!cell || event.altKey || event.metaKey) return;
    const cur = cell.dataset.day;
    const rtl = getComputedStyle(root).direction === "rtl";
    const wd = (log.dateOf(cur).getDay() + 6) % 7;
    const d = log.dateOf(cur);
    const shift = (n) => { const first = new Date(d.getFullYear(), d.getMonth() + n, 1); return log.ymd(new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()))); };
    let next = "";
    switch (event.key) {
      case "ArrowLeft": next = log.addDays(cur, rtl ? 1 : -1); break;
      case "ArrowRight": next = log.addDays(cur, rtl ? -1 : 1); break;
      case "ArrowUp": next = log.addDays(cur, -7); break;
      case "ArrowDown": next = log.addDays(cur, 7); break;
      case "Home": next = event.ctrlKey ? log.ymd(new Date(d.getFullYear(), d.getMonth(), 1)) : log.addDays(cur, -wd); break;
      case "End": next = event.ctrlKey ? log.ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)) : log.addDays(cur, 6 - wd); break;
      case "PageUp": next = shift(-1); break;
      case "PageDown": next = shift(1); break;
      default: return;
    }
    event.preventDefault();
    const target = [...root.querySelectorAll(".cal-grid [data-day]")].find((b) => b.dataset.day === next);
    if (target && !target.classList.contains("cal-out")) {
      root.querySelectorAll(".cal-grid [data-day][tabindex='0']").forEach((b) => { b.tabIndex = -1; });
      target.tabIndex = 0;
      target.focus();
      return;
    }
    st.y = Number(next.slice(0, 4)); st.m = Number(next.slice(5, 7)) - 1; st.sel = next; st.focusDay = next;
    st.remote = []; paint(); refreshRemote(); refreshHeb();
  });

  root.addEventListener("submit", (event) => {
    if (event.target.dataset && event.target.dataset.pv) { event.preventDefault(); pv.submit(event.target); }
  });
  root.addEventListener("click", async (event) => {
    let el = event.target.closest("[data-act]");
    if (!el && event.target.classList && event.target.classList.contains("cw-col")) el = event.target;
    if (!el || !root.contains(el)) return;
    if (el.classList.contains("cw-col")) el.dataset.act = "slot";
    const act = el.dataset.act;
    if (act.startsWith("pv-")) { await pv.act(el); return; }
    if (act === "view") { st.view = el.dataset.view; ctx.setConfig({ view: st.view }); paint(); refreshRemote(); }
    else if (act === "src") { st.show[el.dataset.id] = st.show[el.dataset.id] === false; saveLayers({ show: st.show }); paint(); }
    else if (act === "grp-add") {
      const name = String((root.querySelector("#cal-gname") || {}).value || "").trim().slice(0, 30);
      const ids = [...root.querySelectorAll("[data-member]:checked")].map((b) => b.dataset.member);
      if (!name || !ids.length) { st.lmsg = !name ? "Give the group a name." : "Tick at least one calendar."; paint(); return; }
      if (st.groups.length >= 12) { st.lmsg = "That is the most groups (12)."; paint(); return; }
      st.lmsg = "";
      root.querySelector("#cal-gname").value = ""; // saved: the boxes start empty again
      root.querySelectorAll("[data-member]").forEach((b) => { b.checked = false; });
      st.groups = [...st.groups, { id: log.newId(), name, ids }];
      ctx.setConfig({ groups: st.groups }); paint();
    }
    else if (act === "grp-del") { st.groups = st.groups.filter((g) => g.id !== el.dataset.gid); ctx.setConfig({ groups: st.groups }); paint(); }
    else if (act === "grp-on" || act === "grp-off") {
      const g = st.groups.find((x) => x.id === el.dataset.gid);
      if (g) { g.ids.forEach((i) => { st.show[i] = act === "grp-on"; }); saveLayers({ show: st.show }); paint(); }
    }
    else if (act === "set-save") {
      const name = String((root.querySelector("#cal-sname") || {}).value || "").trim().slice(0, 30);
      if (!name || st.saved.length >= 12) return;
      root.querySelector("#cal-sname").value = "";
      st.saved = [...st.saved, { id: log.newId(), name, show: { ...st.show } }];
      ctx.setConfig({ saved: st.saved }); paint();
    }
    else if (act === "set-apply") {
      const x = st.saved.find((y) => y.id === el.dataset.sid);
      if (x) { st.show = { mine: true, ...x.show }; saveLayers({ show: st.show }); paint(); }
    }
    else if (act === "set-del") { st.saved = st.saved.filter((y) => y.id !== el.dataset.sid); ctx.setConfig({ saved: st.saved }); paint(); }
    else if (act === "opt") { const k = el.dataset.opt; st[k] = !st[k]; saveLayers({ [k]: st[k] }); paint(); if (k === "holidays") refreshHeb(); }
    else if (act === "set") { const k = el.dataset.set; st.sets[k] = !st.sets[k]; ctx.setConfig({ sets: st.sets }); paint(); refreshHeb(); }
    else if (act === "il") { st.il = !st.il; ctx.setConfig({ il: st.il }); st.heb = {}; paint(); refreshHeb(); }
    else if (act === "wb") { st.weekBelow = !st.weekBelow; ctx.setConfig({ weekBelow: st.weekBelow }); paint(); refreshRemote(); }
    else if (act === "pick") {
      st.sel = el.dataset.day;
      // A day of the month before or after, tapped in the grid, turns to that month.
      if (el.classList.contains("cal-out")) { st.y = Number(st.sel.slice(0, 4)); st.m = Number(st.sel.slice(5, 7)) - 1; st.focusDay = st.sel; paint(); refreshRemote(); refreshHeb(); } else paint();
    }
    else if (act === "prev" || act === "next") {
      const dir = act === "next" ? 1 : -1;
      if (st.view === "month") {
        const d = new Date(st.y, st.m + dir, 1);
        st.y = d.getFullYear(); st.m = d.getMonth(); st.sel = log.ymd(d);
      } else {
        const step = st.view === "day" ? 1 : wide() ? 7 : 3;
        st.sel = log.addDays(st.sel, dir * step);
        st.y = Number(st.sel.slice(0, 4)); st.m = Number(st.sel.slice(5, 7)) - 1;
      }
      st.remote = []; paint(); refreshRemote(); refreshHeb();
    } else if (act === "today") { st.y = Number(today.slice(0, 4)); st.m = Number(today.slice(5, 7)) - 1; st.sel = today; st.remote = []; st.scroll = null; paint(); refreshRemote(); refreshHeb(); }
    else if (act === "slot") {
      const r = el.getBoundingClientRect();
      // Half-hour rows: a tap lands on the half hour it is in; the event runs one hour from there.
      const slot = Math.min(47, Math.max(0, Math.floor(((event.clientY - r.top) / ROW) * 2)));
      const p = (n) => String(n).padStart(2, "0");
      const t = (min) => `${p(Math.floor(min / 60))}:${p(min % 60)}`;
      const start = slot * 30;
      st.sel = el.dataset.day;
      showForm({ fields: { ...blank(st.sel, "event", ctx.device.get("defaultLead")), time: t(start), end: start + 60 >= 1440 ? "23:59" : t(start + 60) } });
    }
    else if (act === "add") showForm({ fields: blank(st.sel, el.dataset.type, ctx.device.get("defaultLead")) });
    else if (act === "edit") {
      const it = st.own.find((o) => o.id === el.dataset.id);
      if (it) showForm({ editId: it.id, fields: { date: it.date, allDay: Boolean(it.allDay), time: it.time || "", end: it.end || "", type: it.type || "event", title: it.title || "", place: it.place || "", note: it.note || "", remind: it.remind == null ? -1 : it.remind } });
    } else if (act === "del") {
      // Delete at once, with an Undo bar for 10 seconds; the event stays in the stored log and in the bin screen.
      const it = st.own.find((o) => o.id === el.dataset.id);
      if (!it) return;
      const fresh = await ctx.piece.read();
      await ctx.piece.write(log.append(fresh && Array.isArray(fresh.ops) ? fresh : log.emptyLog(), { op: "del", id: it.id }));
      await reload();
      paint();
      snack.show(`Deleted "${it.title.length > 30 ? it.title.slice(0, 30) + "..." : it.title}"`, async () => {
        const cur = await ctx.piece.read();
        await ctx.piece.write(log.restore(cur, [it.id]));
        await reload();
        paint();
      }, { after: host.closest(".wcard") || host });
      const quickAdd = main.querySelector(".cal-quick [data-act=add]") || main.querySelector("[data-act=add]"); // focus stays on the card, a few Tabs from Undo
      if (quickAdd) quickAdd.focus();
    } else if (act === "ics") { await exportIcs(); }
    else if (act === "notify") { await rem.requestNotify(); rem.tick(st.own, ctx.device); paint(); }
  });

  // Drag to move and stretch own events (slice B2): one edit op per drop.
  const dragAbort = new AbortController();
  wireDrag(main, (id) => st.own.find((o) => o.id === id) || null, async (id, patch) => {
    const fresh = await ctx.piece.read();
    const base = fresh && Array.isArray(fresh.ops) ? fresh : log.emptyLog();
    await ctx.piece.write(log.append(base, { op: "edit", id, patch }));
    await reload();
    paint();
  }, dragAbort.signal);

  await reload();
  paint();
  // A draft that was open when the page reloaded comes back as it was typed.
  const draft = ctx.device.get("draft");
  if (draft && draft.fields) { st.sel = draft.fields.date || st.sel; showForm({ editId: draft.editId || undefined, fields: draft.fields, restored: true }); }
  refreshHeb();
  refreshRemote();
  localApis.forEach((a) => {
    const stop = a.onChange(() => { if (!root.isConnected) { stop(); return; } refreshDays(); });
  });
}
