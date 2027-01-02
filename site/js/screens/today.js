// Today (ZP-TODAY-B, mock-up B of 2026-12-16): the date, then one thing for Now, two for Next, the rest of the week
// folded under Later, and every card as a tile. The ranking rule is in lib/today-rank.js; what it reads and writes is
// in lib/today-plan.js. The tiles are the real cards: a tap opens one at full width (cards.js, opts.tiles). The
// order of the tiles follows the person's own order once they have moved a card (layout.ordered).
// Calm rules: no streak, no loss counter, no red "missed" state; nothing fades or slides with reduced motion.
import { renderStack } from "../lib/cards.js";
import * as places from "../lib/places.js";
import { plan, ahead as notYet, follows } from "../lib/today-rank.js";
import * as tp from "../lib/today-plan.js";
import * as log from "../lib/cal-log.js";
import * as store from "../lib/store.js";
import { line } from "../lib/line-icons.js";
import * as layout from "../lib/layout.js";
import { mount as mountQuickAdd } from "../lib/quickadd.js";
import { mount as mountNotSet } from "../lib/today-empty.js";
import { mount as mountMore } from "../lib/today-more.js";
import { mount as mountSkyHead } from "../lib/sky-head.js";
import * as shape from "../lib/today-shape.js";
import * as look from "../lib/look.js";
import { stamp as skyStamp } from "../lib/sky-choice.js";
import { esc } from "../lib/dom.js";
import { t, d } from "../lib/i18n.js";
import { whenText } from "../lib/when-text.js";

// Weather, then the cards that say something Now and Next do not; To-do and Calendar repeat them and come after.
const ORDER = ["weather", "news", "stocks", "budget", "people", "habits", "todo", "calendar", "mycal", "shopping", "notes", "tools", "calm", "glance"];
const RING_WAIT = 4000; // ms for the ring's code and styles, then the Line stands in
// All the ring needs, asked for in one go (test_ring.py keeps the list whole).
const RING_FILES = ["day-source.js", "dayline-calc.js", "fresh.js", "moon-calc.js", "place-cache.js", "places-time.js", "ring-calc.js", "ring-draw.js", "ring-places.js", "ring-skin.js", "ring-switches.js", "sky-photo.js", "weather.js", "wx-ui.js"];
let ringLoad = null; // resolves with lib/ring.js once its code and styles are in
function loadRing() {
  return (ringLoad ||= Promise.all([
    import("../lib/ring.js"),
    new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("../../css/ring.css", import.meta.url).href;
      // "Dark by the sun" rewrites the media rules of the styles that are in: these came after it ran.
      link.onload = () => { if (store.get("sunDark")) import("../lib/sun-dark.js").then((m) => m.apply(), () => {}); resolve(); };
      link.onerror = () => { link.remove(); reject(new Error("ring styles")); };
      document.head.appendChild(link);
    }),
    ...RING_FILES.map((file) => import(`../lib/${file}`)),
  ]).then((all) => all[0], (err) => { ringLoad = null; throw err; }));
}
// Code that Today draws without (the working part of quick add and its reader of words, long-press reorder, adding
// to the shopping list) comes with its first use. It is also asked for once the page has gone quiet, so that the
// first use does not wait (ENG-1; scripts/browser/test_start_room.py keeps the list).
const LATER_FILES = ["quickadd-live.js", "quickadd-parse.js", "add-kinds.js", "drag.js", "shopping-add.js", "repeat.js"];
const QUIET = 1500; // ms without a new file
let warmed = false;
function warm() {
  if (warmed) return;
  warmed = true;
  const files = () => performance.getEntriesByType("resource").length;
  const wait = (n) => setTimeout(() => { if (files() !== n) wait(files()); else { for (const file of LATER_FILES) import(`../lib/${file}`).catch(() => {}); places.sweep().catch(() => {}); } }, QUIET); // a reading written late, or left by an older version
  wait(files());
}
// The part of the day, a quiet word over the date (hours 5-10, 11-16, 17-22, else night).
const DAY_PARTS = ["today.partMorning", "today.partAfternoon", "today.partEvening", "today.partNight"];
const rank = (card) => { const i = ORDER.indexOf(card.type); return i < 0 ? ORDER.length : i; };

// The date line stays on one line on every font and for every long date: the long form first, then a short weekday,
// then a short month too. It is checked when drawn, after the fonts load and when the window changes size.
const DATE_FORMS = [
  { weekday: "long", day: "numeric", month: "long" },
  { weekday: "short", day: "numeric", month: "long" },
  { weekday: "short", day: "numeric", month: "short" },
];
function fitDate(el, now, alive) {
  const fit = () => {
    if (!alive() || !el.isConnected) { window.removeEventListener("resize", fit); return; }
    for (const form of DATE_FORMS) {
      el.textContent = d(now, form);
      if (el.scrollWidth <= el.clientWidth) break;
    }
  };
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit, () => {});
  window.addEventListener("resize", fit);
}

// "Today", "Tomorrow", else a short weekday; with the time when there is one.
function when(it, today) {
  return whenText(it.date, it.time || it.at, today) || (it.kind === "task" ? t("today.noDate") : "");
}

// The nearest open task or event dated after today, whatever the distance; null when there is none.
function upcoming(data, today) {
  const ok = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && s > today;
  const all = [];
  for (const x of data.tasks || []) if (x && !x.done && x.text && ok(x.due)) all.push({ title: x.text, date: x.due, time: "" });
  for (const e of data.events || []) if (e && e.title && ok(e.date)) all.push({ title: e.title, date: e.date, time: e.allDay ? "" : e.time || "" });
  all.sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : a.date + a.time > b.date + b.time ? 1 : 0));
  return all[0] || null;
}

function row(it, today, more, brief) {
  const task = it.kind === "task";
  const lead = task
    ? `<button class="tick" type="button" data-act="done" data-id="${esc(it.id)}" data-pid="${esc(it.pid)}" aria-label="${esc(t("today.markDone", { title: it.title }))}">${line("check")}</button>`
    : `<span class="row-ic">${line("calendar")}</span>`;
  // The day and the clock each stay whole (today.css).
  const parts = [whenText(it.date, "", today, brief), whenText("", it.time || it.at, today)].filter(Boolean);
  const meta = parts.length ? parts.map((x) => `<span>${esc(x)}</span>`).join(" ") : esc(when(it, today));
  return `<li class="trow">${lead}<span class="trow-t"><span class="trow-m">${meta}</span><b>${esc(it.title)}</b></span>${more}</li>`;
}

export function render(root) {
  root.dataset.screen = "today";
  const kept = store.get("device.dayClosed"); // a closed day stays closed: nothing shows first (lib/today-close.js)
  if (kept?.day === log.todayYmd() && !kept.open) root.dataset.closed = "1";
  if (look.get() === "ring") loadRing().catch(() => {}); // ahead of the cards' own files
  let touched = false; // a late ring takes the Line's place only on a page nobody has used
  for (const type of ["pointerdown", "keydown", "input", "click", "wheel"]) window.addEventListener(type, () => { touched = true; }, { once: true, capture: true, passive: true });
  renderStack(root, null, { rank, tiles: true });
  const stack = root.querySelector(".stack");
  const alive = () => root.isConnected;
  const todos = tp.todoCards();
  const now0 = new Date();
  const kick = DAY_PARTS[Math.min(3, Math.floor(((now0.getHours() + 19) % 24) / 6))];
  // The page: the date and the Sky line across the top, then two columns on a wide screen: the day as a timeline
  // (Now, Next, Later, then the add field) and the cards beside it. On a phone the same pieces run in one column.
  const hello = document.createElement("div");
  hello.className = "today-hello";
  const cols = document.createElement("div");
  cols.className = "today-cols";
  const cards = document.createElement("div");
  cards.className = "today-cards";
  const top = document.createElement("div");
  top.className = "today-top";
  top.innerHTML = `<div class="tl">
    <section class="now" aria-labelledby="now-t" data-state="loading"><div class="now-body"><h2 class="now-lab">${esc(t("today.now"))}</h2><h3 id="now-t" class="now-title" tabindex="-1"></h3><p class="now-sub"></p><div class="day-host"></div></div></section>
    <section class="sec"><h2 class="nx-head">${esc(t("today.nextHead"))}</h2><p class="nx-hint" hidden>${esc(t("today.tickHint"))}</p><ul class="card nx"></ul></section>
    <div class="day day-under" data-no-units></div>
    <div class="close-day"${now0.getHours() < 18 ? " hidden" : ""}></div>
    <section class="sec"><details class="later" data-empty="1"><summary><span class="later-n">${esc(t("today.later"))}</span><span class="later-cnt"></span>${line("chev", "later-chev")}</summary><ul class="card later-list"></ul></details></section>
    <section class="sec" hidden><details class="later eve"><summary><span class="later-n">${esc(t("today.tonight"))}</span><span class="later-cnt"></span>${line("chev", "later-chev")}</summary><ul class="card later-list"></ul></details></section></div>`;
  const cardsHead = document.createElement("h2");
  cardsHead.className = "cards-h";
  cardsHead.innerHTML = `${esc(t("today.cards"))} <small>${stack.children.length}</small>`;
  root.insertBefore(cards, stack);
  cards.append(cardsHead, stack);
  const was = shape.read();
  shape.mount(stack, alive);
  mountNotSet(stack, alive);
  mountMore(stack, alive);
  root.prepend(hello);
  hello.after(cols);
  cols.append(top, cards);
  const end = document.createElement("p"); // the page ends here, under both columns (MP-3)
  end.className = "nx-hint day-end";
  end.hidden = true;
  end.textContent = t("today.end");
  cols.after(end);
  // ZP-QUICKADD-1: the one add field (it replaces the add line of the Next section); above the timeline on a wide screen.
  const quick = mountQuickAdd(top, { alive });
  // On a phone it waits under Now and Next, so those are on the first screen (MP-3).
  if (quick) { if (window.innerWidth < 900) top.append(quick); else top.querySelector(".tl").before(quick); }
  // On a phone the weather picture waits under Next, so Now and Next are on the first screen (MP-3).
  const under = window.innerWidth < 900 ? top.querySelector(".day-under") : null;
  if (!under) top.querySelector(".day-under").remove();
  // The top slot: the ring or the line (lib/look.js). Each loads after the first paint (boot budget) into reserved room.
  // The slot is drawn anew when the look was changed while this page was kept (words typed in Add); each drawing has a
  // number, and an answer that comes after a later drawing is let go.
  let day = null;
  let drawing = 0;
  let shown = "";
  let pictures = ""; // the sky pictures chosen when the slot was drawn
  let waiting = false; // the ring came late: it is drawn on the next visit
  // `why` is the key of one line that says why the Line stands where the ring was chosen.
  const asLine = (why) => {
    if (!alive()) return;
    const mine = ++drawing;
    day?.stop?.(); // a ring goes at once; the Line sees by itself that it was taken away
    day = null;
    under?.replaceChildren();
    delete hello.dataset.look;
    hello.style.removeProperty("min-height");
    hello.innerHTML = `<div class="skyhead" data-skystate="wait"><div class="skyhead-pic" aria-hidden="true"></div><a class="today-when" href="#/calendar" data-grow><p class="today-kick">${esc(t(kick))}</p><p class="today-date" data-no-units></p><span class="sr-only">${esc(t("today.openCalendar"))}</span></a></div><div class="day" data-day${places.list().some((x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lon)) ? "" : " data-notown"}></div>${why ? `<p class="nx-hint rg-why" role="status">${esc(t(why))}</p>` : ""}`;
    fitDate(hello.querySelector(".today-date"), now0, alive);
    if (under && !under.isConnected) top.querySelector(".sec").after(under);
    // The photo follows the Dayline's own sky sums; with no saved place there are none and the phone's clock decides.
    const skyHead = mountSkyHead(hello.querySelector(".skyhead"));
    const slot = hello.querySelector("[data-day]");
    import("../lib/dayline.js").then((m) => {
      if (!alive() || mine !== drawing) return;
      day = m.mount(slot, {
        under,
        onModel: skyHead.onModel,
        onHold: quick ? (hm) => quick.holdHour(hm) : null,
        onAdd: quick ? () => quick.querySelector(".qa-text").focus() : null,
      });
      if (!day.placed) skyHead.byClock();
      day.update(last);
    }, () => { if (mine !== drawing) return; slot.hidden = true; under?.remove(); skyHead.byClock(); });
  };
  const asRing = () => {
    const mine = ++drawing;
    const wanted = () => alive() && mine === drawing;
    day?.stop?.(); // a ring drawn anew: the old one goes at once
    day = null;
    hello.replaceChildren();
    hello.dataset.look = "ring";
    under?.remove(); // the ring has the weather in it
    hello.style.setProperty("min-height", window.innerWidth >= 900 ? "min(100vh - 136px, 640px)" : window.innerHeight <= 700 ? "461px" : "calc(min(100vw, 560px) + 158px)");
    // Whatever goes wrong with the ring, now or later, the Line takes its place; the person's choice stays as it is.
    // When it does not come in time the Line stands in, and the ring follows without moving anything in use.
    const toLine = () => { if (wanted()) { asLine("ring.failed"); queueMicrotask(paint); } };
    const late = setTimeout(() => {
      if (!wanted()) return;
      asLine("ring.slow");
      queueMicrotask(paint);
      const standIn = drawing;
      loadRing().then(() => {
        if (!alive() || standIn !== drawing) return;
        if (touched || root.hidden || window.scrollY > 0) waiting = true;
        else drawTop();
      }, () => {});
    }, RING_WAIT);
    loadRing().then((m) => {
      clearTimeout(late);
      return wanted() && m.mount(hello, { alive: wanted, onFail: toLine }).then((ring) => { if (wanted()) { day = ring; day.update(last); } });
    }).catch(() => { clearTimeout(late); toLine(); });
  };
  const drawTop = () => { waiting = false; shown = look.get(); pictures = skyStamp(); if (shown === "ring") asRing(); else asLine(); queueMicrotask(() => paint()); };
  // Runs after the shell has shown or hidden this page for the new address.
  const onRoute = () => {
    if (!alive()) window.removeEventListener("hashchange", onRoute);
    else if (!root.hidden && (waiting || look.get() !== shown || skyStamp() !== pictures)) {
      drawTop();
      document.getElementById("page-title")?.focus({ preventScroll: true }); // as on a fresh visit: the slot took the heading with it
    }
  };
  window.addEventListener("hashchange", onRoute);
  drawTop();

  const nowEl = top.querySelector(".now");
  const nx = top.querySelector(".nx");
  const later = top.querySelector(".later");
  const laterList = top.querySelector(".later-list");
  let last = { tasks: [], events: [], loaded: false };
  const eve = top.querySelector(".eve");
  let acts = null; // the answers on a task (lib/today-day.js), loaded after the first paint
  let closer = null; // "Close the day" in the evening (lib/today-close.js), the same

  const paint = (data) => {
    if (!alive()) return;
    const held = top.contains(document.activeElement) ? document.activeElement.closest("button[data-act]") : null;
    const fold = held?.closest(".later-list");
    const acted = held ? `[data-act="${held.dataset.act}"]` : "";
    const nth = fold ? [...fold.querySelectorAll(acted)].indexOf(held) : -1;
    if (data) last = { ...data, loaded: true };
    closer?.sync(last);
    const now = new Date();
    const today = log.ymd(now);
    // Today's timed events stand in the ring's sheet: not said twice.
    const events = hello.dataset.look !== "ring" ? last.events : last.events.filter((e) => e.date !== today || e.allDay || !e.time);
    const p = plan({ tasks: last.tasks, events, today, hm: log.hhmm(now), snooze: tp.snoozeMap() });
    const n = p.now;
    // With nothing for Now, the Now card says it; the Dayline does not say it a second time.
    last.clear = !n;
    if (day) day.update(last);
    // Nothing for now: if something is dated later (even past the week Later holds), say so instead of "A clear day".
    const ahead = n ? null : upcoming(last, today);
    nowEl.dataset.state = n ? n.kind : "clear";
    // What has not started is not called "Now"; the list under it then is what follows.
    const soon = Boolean(n) && notYet(n, today, log.hhmm(now));
    nowEl.querySelector(".now-lab").textContent = t(soon ? "today.nextHead" : "today.now");
    top.querySelector(".nx-head").textContent = t(!soon ? "today.nextHead" : follows(p.next, n, today, log.hhmm(now)) ? "today.thenHead" : "today.alsoHead");
    nowEl.hidden = !n && events.length < last.events.length;
    const waits = !n && p.evening.length;
    // Under the ring, a day with nothing planned shows the picture and no sentence about it (OWNER-FIX-1230).
    const blank = hello.dataset.look === "ring" && !n && !waits && !ahead && !last.tasks.some((x) => x?.done && x.due === today);
    if (blank) nowEl.hidden = true;
    nowEl.querySelector(".now-title").textContent = n ? n.title : t(waits ? "today.allEvening" : ahead ? "today.nothingToday" : "today.clearNow");
    nowEl.querySelector(".now-sub").textContent = n ? when(n, today) || t("today.event")
      : waits ? t("today.eveCount", { n: waits })
      : ahead ? t("today.nextOn", { title: ahead.title, day: d(log.dateOf(ahead.date), { weekday: "long", day: "numeric", month: "short" }) })
      : t(todos.length ? "today.clearSub" : "today.clearSubNoTodo");
    const own = (it, where) => (acts && it.kind === "task" ? acts.acts(it, where, today) : "");
    const list = (items, where) => items.map((it) => row(it, today, own(it, where), where === "next")).join("");
    nowEl.querySelector(".day-host").innerHTML = !n ? "" : n.kind === "task" ? own(n, "now") : `<span class="now-acts"><a class="btn" href="#/calendar">${line("calendar")}${esc(t("today.openCalendar"))}</a></span>`;
    nx.innerHTML = p.next.length ? list(p.next, "next") : `<li class="trow trow-empty"><span class="trow-t">${esc(t("today.nothingNext"))}</span></li>`;
    top.querySelector(".nx-hint").hidden = !p.next.some((it) => it.kind === "task");
    laterList.innerHTML = list(p.later, "row");
    eve.querySelector(".later-list").innerHTML = list(p.evening, "eve");
    eve.querySelector(".later-cnt").textContent = t("today.eveCount", { n: p.evening.length });
    eve.parentNode.hidden = last.loaded ? !p.evening.length : !was?.eve;
    end.hidden = !last.loaded || blank;
    later.dataset.empty = p.later.length ? "0" : "1";
    // Once the first reading is in, a section with nothing to say steps aside (no "nothing yet" lines).
    // Before that, last time's answer holds their place (MP-1c).
    nx.closest("section").hidden = last.loaded ? !p.next.length : was?.nx === false;
    later.closest("section").hidden = last.loaded ? !p.later.length : was?.later === false;
    top.querySelector(".later-cnt").textContent = p.later.length ? t("today.laterCount", { n: p.later.length }) : t("today.laterNone");
    if (!p.later.length) later.open = false;
    // A repaint replaces the buttons: the keyboard stays on the same answer (the same task, else in a fold the row
    // that took its place), else on the Now title, never on the page.
    if (held && !held.isConnected) (top.querySelector(`${acted}[data-id="${CSS.escape(held.dataset.id || "")}"]`) || fold?.querySelectorAll(acted)[nth] || nowEl.querySelector(".now-title")).focus({ preventScroll: true });
    if (acts) acts.refocus();
    if (nowEl.hidden && nowEl.contains(document.activeElement)) hello.querySelector(".rg-rows h2")?.focus({ preventScroll: true });
  };

  // Done, Today, Later and Drop, on Now and on the rows (lib/today-day.js). The piece watch repaints.
  const ready = import("../lib/today-day.js").then((m) => {
    if (!alive()) return null;
    acts = m.mount({ top, hello, nowEl, paint, alive });
    paint();
    return acts;
  }, () => null);
  import("../lib/today-close.js").then((m) => {
    if (!alive()) return;
    closer = m.mount({ root, host: top.querySelector(".close-day"), alive, paint });
    closer.sync(last);
  }, () => { delete root.dataset.closed; });
  const tap = (event) => {
    const btn = event.target.closest("button[data-act]");
    if (btn) ready.then((m) => m && m.click(btn));
  };
  top.addEventListener("click", tap);
  hello.addEventListener("click", tap); // the sheet's ticks
  later.querySelector("summary").addEventListener("click", (event) => { if (later.dataset.empty === "1") event.preventDefault(); });

  paint();
  tp.bind({ alive, paint });
  // The Stocks line keeps its own wording ("Information only, may be delayed"); it shows only with a reading.
  if (layout.cards().some((c) => c.type === "stocks" && !c.removed && !c.hidden)) { // asked here: the tile's code comes late (boot budget)
    const money = document.createElement("a");
    money.className = "tile tile-money";
    money.href = "#/more";
    money.hidden = true;
    money.innerHTML = `<span class="tile-head"><span class="wcard-icon tile-chip" aria-hidden="true"></span><span class="tile-name">${esc(t("today.stocksName"))}</span></span><span class="tile-num"></span><span class="tile-label"></span><span class="tile-fine">${esc(t("today.stocksFine"))}</span>`;
    cards.insertBefore(money, cardsHead);
    import("../lib/today-stocks.js").then((m) => { if (alive()) m.bind({ tile: money, alive }); }, () => {});
  }
  warm();
}
