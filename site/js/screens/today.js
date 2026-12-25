// Today (ZP-TODAY-B, mock-up B of 2026-12-16): the date, then one thing for Now, two for Next, the rest of the week
// folded under Later, and every card as a tile. The ranking rule is in lib/today-rank.js; what it reads and writes is
// in lib/today-plan.js. The tiles are the real cards: a tap opens one at full width (cards.js, opts.tiles). The
// order of the tiles follows the person's own order once they have moved a card (layout.ordered).
// Calm rules: no streak, no loss counter, no red "missed" state; nothing fades or slides with reduced motion.
import { renderStack } from "../lib/cards.js";
import * as places from "../lib/places.js";
import { plan } from "../lib/today-rank.js";
import * as tp from "../lib/today-plan.js";
import * as log from "../lib/cal-log.js";
import { line } from "../lib/line-icons.js";
import { mount as mountQuickAdd } from "../lib/quickadd.js";
import { mount as mountNotSet } from "../lib/today-empty.js";
import { mount as mountMore } from "../lib/today-more.js";
import * as postmark from "../lib/postmark.js";
import { mount as mountSkyHead } from "../lib/sky-head.js";
import * as shape from "../lib/today-shape.js";
import { esc } from "../lib/dom.js";
import { t, d } from "../lib/i18n.js";
import { whenText } from "../lib/when-text.js";

// Weather, then the cards that say something Now and Next do not; To-do and Calendar repeat them and come after.
const ORDER = ["weather", "news", "stocks", "budget", "people", "habits", "todo", "calendar", "mycal", "shopping", "notes", "tools", "calm", "glance"];
// The part of the day, a quiet word over the date (hours 5-11, 12-16, 17-22, else night).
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

function row(it, today) {
  const task = it.kind === "task";
  const lead = task
    ? `<button class="tick" type="button" data-act="done" data-id="${esc(it.id)}" data-pid="${esc(it.pid)}" aria-label="${esc(t("today.markDone", { title: it.title }))}">${line("check")}</button>`
    : `<span class="row-ic">${line("calendar")}</span>`;
  return `<li class="trow">${lead}<span class="trow-t"><span class="trow-m">${esc(when(it, today))}</span><b>${esc(it.title)}</b></span></li>`;
}

export function render(root) {
  root.dataset.screen = "today";
  renderStack(root, null, { rank, tiles: true });
  const stack = root.querySelector(".stack");
  const alive = () => root.isConnected;
  const todos = tp.todoCards();
  const now0 = new Date();
  const h = now0.getHours();
  const kick = DAY_PARTS[h < 5 || h >= 23 ? 3 : h < 12 ? 0 : h < 17 ? 1 : 2];
  // The page: the date and the Sky line across the top, then two columns on a wide screen: the day as a timeline
  // (Now, Next, Later, then the add field) and the cards beside it. On a phone the same pieces run in one column.
  const hello = document.createElement("div");
  hello.className = "today-hello";
  hello.innerHTML = `<div class="day" data-day${places.list().some((x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lon)) ? "" : " data-notown"}><div class="skyhead" data-skystate="wait"><div class="skyhead-pic" aria-hidden="true"></div><div class="sky-over" aria-hidden="true"></div><div class="today-when"><p class="today-kick">${esc(t(kick))}</p><p class="today-date" data-no-units></p><p class="sky-read" data-no-units hidden><b></b> <span></span> <small></small></p></div><div class="day-top" data-day-top></div></div></div>`;
  const cols = document.createElement("div");
  cols.className = "today-cols";
  const cards = document.createElement("div");
  cards.className = "today-cards";
  const top = document.createElement("div");
  top.className = "today-top";
  top.innerHTML = `<div class="tl">
    <section class="now" aria-labelledby="now-t" data-state="loading"><div class="now-body"><h2 class="now-lab">${esc(t("today.now"))}</h2><h3 id="now-t" class="now-title" tabindex="-1"></h3><p class="now-sub"></p><div class="now-acts"></div></div></section>
    <section class="sec"><h2>${esc(t("today.nextHead"))}</h2><p class="nx-hint" hidden>${esc(t("today.tickHint"))}</p><ul class="card nx"></ul></section>
    <section class="sec"><details class="later" data-empty="1"><summary><span class="later-n">${esc(t("today.later"))}</span><span class="later-cnt"></span>${line("chev", "later-chev")}</summary><ul class="card later-list"></ul></details></section></div>`;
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
  fitDate(hello.querySelector(".today-date"), now0, alive);
  // ZP-QUICKADD-1: the one add field (it replaces the add line of the Next section). ZP-START-1: Now comes first under the
  // sky so that the next item is on the first screen; the weather strip and this field follow it.
  const quick = mountQuickAdd(top, { alive });
  const wxSlot = document.createElement("div");
  // With a saved town the strip's room is held until the Dayline loads, so quick add does not jump under a finger.
  wxSlot.className = hello.querySelector("[data-notown]") ? "day-wxslot" : "day-wxslot day-wxslot-hold";
  wxSlot.setAttribute("data-no-units", "");
  top.querySelector(".now").after(wxSlot);
  if (quick) wxSlot.after(quick);
  // The photo follows the Dayline's own sky sums; with no saved place there are none and the phone's clock decides.
  // ZP-RD2-2: the Dayline loads after the first paint (boot budget); its room is reserved in dayline.css.
  const skyHead = mountSkyHead(hello.querySelector(".skyhead"));
  const slot = hello.querySelector("[data-day]");
  let day = null;
  import("../lib/dayline.js").then((m) => {
    if (!alive()) return;
    day = m.mount(slot, {
      wxHost: wxSlot,
      onModel: skyHead.onModel,
      onClock: skyHead.byClock,
      onHold: quick ? (hm) => quick.holdHour(hm) : null,
      onAdd: quick ? () => quick.querySelector(".qa-text").focus() : null,
    });
    if (!day.placed) skyHead.byClock();
    day.update(last);
  }, () => { skyHead.byClock(); });

  const nowEl = top.querySelector(".now");
  const nx = top.querySelector(".nx");
  const later = top.querySelector(".later");
  const laterList = top.querySelector(".later-list");
  let last = { tasks: [], events: [], loaded: false };
  let refocus = false;

  const paint = (data) => {
    if (!alive()) return;
    if (data) last = { ...data, loaded: true };
    const now = new Date();
    const today = log.ymd(now);
    const p = plan({ tasks: last.tasks, events: last.events, today, hm: log.hhmm(now), snooze: tp.snoozeMap() });
    const n = p.now;
    // With nothing for Now, the Now card says it; the Dayline does not say it a second time.
    last.clear = !n;
    if (day) day.update(last);
    // Nothing for now: if something is dated later (even past the week Later holds), say so instead of "A clear day".
    const ahead = n ? null : upcoming(last, today);
    nowEl.dataset.state = n ? n.kind : "clear";
    nowEl.querySelector(".now-title").textContent = n ? n.title : t(ahead ? "today.nothingToday" : "today.clearNow");
    nowEl.querySelector(".now-sub").textContent = n ? when(n, today) || t("today.event")
      : ahead ? t("today.nextOn", { title: ahead.title, day: d(log.dateOf(ahead.date), { weekday: "long", day: "numeric", month: "short" }) })
      : t(todos.length ? "today.clearSub" : "today.clearSubNoTodo");
    const acts = nowEl.querySelector(".now-acts");
    if (!n) acts.innerHTML = "";
    else if (n.kind === "task") {
      const evening = log.hhmm(now) >= "18:00";
      acts.innerHTML = `<button class="btn go" type="button" data-act="done" data-id="${esc(n.id)}" data-pid="${esc(n.pid)}">${line("check")}${esc(t("today.done"))}</button><button class="btn" type="button" data-act="${evening ? "tomorrow" : "tonight"}" data-id="${esc(n.id)}" data-pid="${esc(n.pid)}">${line("clock")}${esc(t(evening ? "today.tomorrow" : "today.tonight"))}</button>`;
    } else acts.innerHTML = `<a class="btn" href="#/calendar">${line("calendar")}${esc(t("today.openCalendar"))}</a>`;
    nx.innerHTML = p.next.length ? p.next.map((it) => row(it, today)).join("") : `<li class="trow trow-empty"><span class="trow-t">${esc(t("today.nothingNext"))}</span></li>`;
    top.querySelector(".nx-hint").hidden = !p.next.some((it) => it.kind === "task");
    laterList.innerHTML = p.later.map((it) => row(it, today)).join("");
    later.dataset.empty = p.later.length ? "0" : "1";
    // Once the first reading is in, a section with nothing to say steps aside (no "nothing yet" lines).
    // Before that, last time's answer holds their place (MP-1c).
    nx.closest("section").hidden = last.loaded ? !p.next.length : was?.nx === false;
    later.closest("section").hidden = last.loaded ? !p.later.length : was?.later === false;
    top.querySelector(".later-cnt").textContent = p.later.length ? t("today.laterCount", { n: p.later.length }) : t("today.laterNone");
    if (!p.later.length) later.open = false;
    if (refocus) { refocus = false; nowEl.querySelector(".now-title").focus({ preventScroll: true }); }
  };

  // A tick, Tonight or Tomorrow on Now, Next or Later. The write is the same one the To-do card makes; the piece
  // watch repaints. A tick shows the postmark with Undo (lib/postmark.js). A write that did not reach the device is
  // taken back, so the task stays open, and the bar says so in words (ZP-DONE-FEEL).
  const titleOf = (btn) => {
    const host = btn.closest(".trow, .now");
    const el = host && host.querySelector(".trow-t b, .now-title");
    return el ? el.textContent : "";
  };
  const tick = async (task, title) => {
    await tp.complete(task);
    if (tp.isUnsaved(task)) {
      try { await tp.reopen(task); } catch (err) { /* still open in the list the person sees below */ }
      throw new Error("not saved");
    }
    postmark.done({
      title, after: nowEl,
      undo: () => tp.reopen(task).then(() => { if (tp.isUnsaved(task)) throw new Error("not saved"); }),
      onUndone: () => { refocus = true; },
    });
  };
  top.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !top.contains(btn)) return;
    const task = { id: btn.dataset.id, pid: btn.dataset.pid };
    const act = btn.dataset.act;
    const title = titleOf(btn);
    btn.disabled = true;
    try {
      if (act === "done") await tick(task, title);
      else if (act === "tomorrow") await tp.moveTo(task, log.addDays(log.todayYmd(), 1));
      else if (act === "tonight") { tp.snoozeTonight(task); paint(); }
      refocus = btn.closest(".now") !== null;
    } catch (err) {
      btn.disabled = false;
      if (act === "done") postmark.fail(t("postmark.saveFailed", { title }), { after: nowEl });
    }
  });
  later.querySelector("summary").addEventListener("click", (event) => { if (later.dataset.empty === "1") event.preventDefault(); });

  paint();
  tp.bind({ alive, paint });
  // The Stocks line keeps its own wording ("Information only, may be delayed"); it shows only with a reading.
  // It loads after the first paint (boot budget).
  import("../lib/today-stocks.js").then(({ bind, hasCard }) => {
    if (!alive() || !hasCard()) return;
    const money = document.createElement("a");
    money.className = "tile tile-money";
    money.href = "#/more";
    money.hidden = true;
    money.innerHTML = `<span class="tile-head"><span class="wcard-icon tile-chip" aria-hidden="true"></span><span class="tile-name">${esc(t("today.stocksName"))}</span></span><span class="tile-num"></span><span class="tile-label"></span><span class="tile-fine">${esc(t("today.stocksFine"))}</span>`;
    cards.insertBefore(money, cardsHead);
    bind({ tile: money, alive });
  }, () => {});
}
