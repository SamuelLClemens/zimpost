// Today (ZP-TODAY-B, mock-up B of 2026-12-16): the date, then one thing for Now, two for Next, the rest of the week
// folded under Later, and every card as a tile. The ranking rule is in lib/today-rank.js; what it reads and writes is
// in lib/today-plan.js. The tiles are the real cards: a tap opens one at full width (cards.js, opts.tiles). The
// order of the tiles follows the person's own order once they have moved a card (layout.ordered).
// Calm rules: no streak, no loss counter, no red "missed" state; nothing fades or slides with reduced motion.
import { renderStack } from "../lib/cards.js";
import { plan } from "../lib/today-rank.js";
import * as tp from "../lib/today-plan.js";
import * as log from "../lib/cal-log.js";
import { line } from "../lib/line-icons.js";
import { bind as bindStocks, hasCard as hasStocks } from "../lib/today-stocks.js";
import { esc } from "../lib/dom.js";
import { t, d } from "../lib/i18n.js";
import { timeText, prefs } from "../lib/fmt-tap.js";

const ORDER = ["weather", "todo", "calendar", "mycal", "shopping", "notes", "stocks", "budget", "news", "tools", "calm", "glance"];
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
  const tomorrow = log.addDays(today, 1);
  const day = !it.date ? "" : it.date === today ? t("today.dayToday") : it.date === tomorrow ? t("today.dayTomorrow") : d(log.dateOf(it.date), { weekday: "short" });
  const time = it.time ? timeText(+it.time.slice(0, 2), +it.time.slice(3, 5), prefs().clock) : "";
  return [day, time].filter(Boolean).join(" ") || (it.kind === "task" ? t("today.noDate") : "");
}

function row(it, today) {
  const task = it.kind === "task";
  const lead = task
    ? `<button class="tick" type="button" data-act="done" data-id="${esc(it.id)}" data-pid="${esc(it.pid)}" aria-label="${esc(t("today.markDone", { title: it.title }))}">${line("check")}</button>`
    : `<span class="row-ic">${line("calendar")}</span>`;
  return `<li class="trow">${lead}<span class="trow-t"><b>${esc(it.title)}</b></span><span class="trow-m">${esc(when(it, today))}</span></li>`;
}

export function render(root) {
  root.dataset.screen = "today";
  renderStack(root, null, { rank, tiles: true });
  const stack = root.querySelector(".stack");
  const alive = () => root.isConnected;
  const todos = tp.todoCards();
  const now0 = new Date();
  const top = document.createElement("div");
  top.className = "today-top";
  const lists = todos.length > 1
    ? `<label class="sel"><span class="sr-only">${esc(t("today.listLabel"))}</span><select class="f" name="list">${todos.map((c, i) => `<option value="${esc(c.pid)}">${esc(t("today.listN", { n: i + 1 }))}</option>`).join("")}</select></label>`
    : "";
  const form = todos.length
    ? `<form class="today-add" autocomplete="off">
        <div class="add-line"><input class="f" type="text" name="text" maxlength="120" placeholder="${esc(t("today.addPlaceholder"))}" aria-label="${esc(t("today.addTask"))}" enterkeyhint="done"><button class="plus" type="submit" aria-label="${esc(t("today.addButton"))}">${line("plus")}</button></div>
        <div class="add-opts${lists ? "" : " add-one"}">${lists}<label class="dat"><span class="sr-only">${esc(t("today.dueLabel"))}</span><input class="f" type="date" name="due">${line("calendar")}</label></div>
        <p class="hint" role="alert" hidden></p></form>`
    : "";
  top.innerHTML = `<div class="today-hello"><p class="today-date" data-no-units></p></div>
    <section class="now" aria-labelledby="now-t" data-state="loading"><h2 class="now-lab">${esc(t("today.now"))}</h2><h3 id="now-t" class="now-title" tabindex="-1"></h3><p class="now-sub"></p><div class="now-acts"></div></section>
    <section class="sec"><h2>${esc(t("today.nextHead"))}</h2><ul class="card nx"></ul>${form}</section>
    <section class="sec"><details class="later" data-empty="1"><summary><span class="later-n">${esc(t("today.later"))}</span><span class="later-cnt"></span>${line("chev", "later-chev")}</summary><ul class="card later-list"></ul></details></section>`;
  const cardsHead = document.createElement("h2");
  cardsHead.className = "cards-h";
  cardsHead.innerHTML = `${esc(t("today.cards"))} <small>${stack.children.length}</small>`;
  stack.before(top);
  stack.before(cardsHead);
  fitDate(top.querySelector(".today-date"), now0, alive);

  const nowEl = top.querySelector(".now");
  const nx = top.querySelector(".nx");
  const later = top.querySelector(".later");
  const laterList = top.querySelector(".later-list");
  let last = { tasks: [], events: [] };
  let refocus = false;

  const paint = (data) => {
    if (!alive()) return;
    if (data) last = data;
    const now = new Date();
    const today = log.ymd(now);
    const p = plan({ tasks: last.tasks, events: last.events, today, hm: log.hhmm(now), snooze: tp.snoozeMap() });
    const n = p.now;
    nowEl.dataset.state = n ? n.kind : "clear";
    nowEl.querySelector(".now-title").textContent = n ? n.title : t("today.clearNow");
    nowEl.querySelector(".now-sub").textContent = n ? when(n, today) || t("today.event") : t(todos.length ? "today.clearSub" : "today.clearSubNoTodo");
    const acts = nowEl.querySelector(".now-acts");
    if (!n) acts.innerHTML = "";
    else if (n.kind === "task") {
      const evening = log.hhmm(now) >= "18:00";
      acts.innerHTML = `<button class="btn go" type="button" data-act="done" data-id="${esc(n.id)}" data-pid="${esc(n.pid)}">${line("check")}${esc(t("today.done"))}</button><button class="btn" type="button" data-act="${evening ? "tomorrow" : "tonight"}" data-id="${esc(n.id)}" data-pid="${esc(n.pid)}">${line("clock")}${esc(t(evening ? "today.tomorrow" : "today.tonight"))}</button>`;
    } else acts.innerHTML = `<a class="btn" href="#/calendar">${line("calendar")}${esc(t("today.openCalendar"))}</a>`;
    nx.innerHTML = p.next.length ? p.next.map((it) => row(it, today)).join("") : `<li class="trow trow-empty"><span class="trow-t">${esc(t("today.nothingNext"))}</span></li>`;
    laterList.innerHTML = p.later.map((it) => row(it, today)).join("");
    later.dataset.empty = p.later.length ? "0" : "1";
    top.querySelector(".later-cnt").textContent = p.later.length ? t("today.laterCount", { n: p.later.length }) : t("today.laterNone");
    if (!p.later.length) later.open = false;
    if (refocus) { refocus = false; nowEl.querySelector(".now-title").focus({ preventScroll: true }); }
  };

  // A tick, Tonight or Tomorrow on Now, Next or Later. The write is the same one the To-do card makes; the piece
  // watch repaints. A failed write leaves the list as it was and says so in the add line's message.
  top.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !top.contains(btn)) return;
    const task = { id: btn.dataset.id, pid: btn.dataset.pid };
    const act = btn.dataset.act;
    btn.disabled = true;
    try {
      if (act === "done") await tp.complete(task);
      else if (act === "tomorrow") await tp.moveTo(task, log.addDays(log.todayYmd(), 1));
      else if (act === "tonight") { tp.snoozeTonight(task); paint(); }
      refocus = btn.closest(".now") !== null;
    } catch (err) { btn.disabled = false; }
  });
  later.querySelector("summary").addEventListener("click", (event) => { if (later.dataset.empty === "1") event.preventDefault(); });

  const addForm = top.querySelector(".today-add");
  if (addForm) {
    const text = addForm.elements.text;
    const note = addForm.querySelector(".hint");
    // Half-typed text counts as unsaved input: an update waits instead of reloading (as the To-do card does).
    const mark = () => { if (text.value.trim()) addForm.dataset.dirty = "1"; else delete addForm.dataset.dirty; };
    addForm.addEventListener("input", mark);
    addForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const value = text.value.trim().slice(0, 120);
      if (!value) { text.focus(); return; }
      const pid = addForm.elements.list ? addForm.elements.list.value : todos[0].pid;
      try {
        await tp.addTask(pid, value, addForm.elements.due.value);
        note.hidden = true;
        if (text.value.trim().slice(0, 120) === value) { text.value = ""; addForm.elements.due.value = ""; mark(); }
      } catch (err) {
        note.textContent = t("today.notSaved");
        note.hidden = false;
      }
      text.focus();
    });
  }

  paint();
  tp.bind({ alive, paint });
  // The Stocks line keeps its own wording ("Information only, may be delayed"); it shows only with a reading.
  if (hasStocks()) {
    const money = document.createElement("a");
    money.className = "tile tile-money";
    money.href = "#/more";
    money.hidden = true;
    money.innerHTML = `<span class="tile-head"><span class="wcard-icon tile-chip" aria-hidden="true"></span><span class="tile-name">${esc(t("today.stocksName"))}</span></span><span class="tile-num"></span><span class="tile-label"></span><span class="tile-fine">${esc(t("today.stocksFine"))}</span>`;
    cardsHead.before(money);
    bindStocks({ tile: money, alive });
  }
}
