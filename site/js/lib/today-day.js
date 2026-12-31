// The answers on a Today task (MP-3): Done, Today, Later, Drop. Loads after the first paint (boot budget). Every
// write goes to the To-do card's own log, so the card, the bin and Today agree. Each answer has Undo, taken from
// what the data held before; a write that did not reach the device is taken back and said in words. Skipping is
// always fine: nothing here counts, scolds or pops up.
import * as tp from "./today-plan.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import * as log from "./cal-log.js";
import * as postmark from "./postmark.js";
import * as snack from "./snack.js";
import { line } from "./line-icons.js";
import { esc } from "./dom.js";
import { t, d } from "./i18n.js";

const KEPT = "todayKept"; // { task id: day }: "Today" was tapped on that day
const EVENING = "18:00";

const piece = (pid) => pieces.handle(pid, "todo", "log");
const mapOf = (key) => { const v = store.get(key); return v && typeof v === "object" ? v : {}; };
// Sets or clears one day mark, dropping marks of earlier days. False when it did not reach the device.
function mark(key, id, day) {
  const today = log.todayYmd();
  const next = {};
  for (const [k, v] of Object.entries(mapOf(key))) if (v === today) next[k] = v;
  if (day) next[id] = day; else delete next[id];
  return store.set(key, next);
}

export function mount({ top, hello, nowEl, paint, alive }) {
  let open = null; // { id, value }: the Later choices showing under one task (kept across repaints)
  let asked = "";  // the Next row whose answers are showing: they wait behind its button, so the day stays short
  let back = null; // after Undo: the item that came back, holding the keyboard while the list repaints
  const phase = () => `${log.todayYmd()}${log.hhmm(new Date()) >= EVENING}`;
  let seen = phase();
  // A page left open repaints at 18:00 and at midnight.
  const timer = setInterval(() => {
    if (!alive()) { clearInterval(timer); return; }
    if (phase() !== seen) { seen = phase(); paint(); }
  }, 20000);

  const btn = (it, act, label, icon = "", extra = "") => `<button class="btn" type="button" data-act="${act}" data-id="${esc(it.id)}" data-pid="${esc(it.pid)}"${extra}>${icon ? line(icon) : ""}${esc(label)}</button>`;

  // The buttons under a task. `where` is "now", "next", "row" (a fold) or "eve" (the evening fold). Today and Drop are for what is
  // due today or earlier, and for what waits in the evening; Later is on those and on Now.
  function acts(it, where, today) {
    const due = Boolean(it.date) && it.date <= today;
    const asks = due || where === "eve";
    if (where !== "now" && !asks) return "";
    const more = where !== "next" ? "" : `<button class="day-ask" type="button" data-act="ask" data-id="${esc(it.id)}" aria-expanded="${asked === it.id}" aria-label="${esc(t("today.answer", { title: it.title }))}">${line("chev")}</button>`;
    if (more && asked !== it.id) return more;
    const kept = mapOf(KEPT)[it.id] === today;
    const later = open && open.id === it.id;
    const done = where === "now" ? `<button class="btn go" type="button" data-act="done" data-id="${esc(it.id)}" data-pid="${esc(it.pid)}">${line("check")}${esc(t("today.done"))}</button>` : "";
    const keep = asks ? btn(it, "keep", t("today.dayToday"), kept ? "check" : "", ` aria-pressed="${kept}"`) : "";
    const put = btn(it, "later", t("today.put"), "", ` aria-expanded="${Boolean(later)}"`);
    const drop = asks ? btn(it, "drop", t("today.drop")) : "";
    const choose = !later ? "" : `<span class="now-acts day-choose">${btn(it, "tomorrow", t("today.tomorrow"))}${where !== "eve" && log.hhmm(new Date()) < EVENING ? btn(it, "tonight", t("today.tonight")) : ""}<input class="f day-date" type="date" min="${log.addDays(today, 1)}" value="${esc(open.value)}" aria-label="${esc(t("today.pickDay"))}">${btn(it, "move", t("today.move"))}</span>`;
    return `${more}<span class="now-acts">${done}${keep}${put}${drop}</span>${choose}`;
  }

  async function read(it) {
    return log.fold((await piece(it.pid).read()) || log.emptyLog()).find((x) => x.id === it.id);
  }
  const edit = async (it, fn) => {
    await piece(it.pid).update((cur) => fn(cur || log.emptyLog()));
    if (tp.isUnsaved(it)) throw new Error("not saved");
  };
  const setDue = (it, due) => edit(it, (cur) => log.append(cur, { op: "edit", id: it.id, patch: { due } }));
  const need = (ok) => { if (ok === false) throw new Error("not saved"); };

  // The keyboard goes to the item that came back: its same answer, else its first button, else the fold it is in.
  function refocus() {
    const at = document.activeElement;
    if (!back || (at && at !== document.body && at !== back.el && !at.closest(".snack, .pm"))) return;
    const id = `[data-id="${CSS.escape(back.id)}"]`;
    const scope = back.sheet ? hello : top; // the same task may stand in both: back to where the answer was given
    const el = scope.querySelector(`button[data-act="${back.act}"]${id}`) || scope.querySelector(`button[data-act]${id}`);
    if (!el) return;
    back.el = el.closest("details:not([open])")?.querySelector("summary") || el;
    back.el.focus({ preventScroll: true });
  }
  // The stored list is read again after the Undo, so this holds for a moment, over more than one repaint.
  function cameBack(it, act, sheet = false) {
    const mine = back = { id: it.id, sheet, act: ["tomorrow", "tonight", "move"].includes(act) ? "later" : act };
    setTimeout(() => { if (back === mine) back = null; }, 1500);
    paint();
  }

  // Runs one answer. `go` writes, `back` puts things as they were; `back` also runs when `go` fails half way.
  async function answer(go, undo, message, [title, it, act]) {
    try {
      await go();
    } catch (err) {
      try { await undo(); } catch (again) { /* still in memory; the bar says it was not saved */ }
      throw err;
    }
    postmark.hide("done"); // one Undo at a time, never one bar over another
    snack.show(message, async () => {
      try { await undo(); cameBack(it, act); } catch (err) { postmark.fail(t("postmark.saveFailed", { title }), { after: nowEl }); }
    }, { after: nowEl });
  }

  // Puts a task off to a day: the date changes and the evening mark goes.
  async function moveTo(it, due, title, act = "tomorrow") {
    const was = await read(it);
    const slept = tp.snoozeMap()[it.id];
    await answer(
      async () => { await setDue(it, due); need(mark("todaySnooze", it.id, "")); },
      async () => { await setDue(it, was.due || ""); mark("todaySnooze", it.id, slept); },
      t("today.movedMsg", { title, day: d(log.dateOf(due), { weekday: "long", day: "numeric", month: "short" }) }), [title, it, act]);
  }

  const run = {
    async done(it, title, sheet) {
      await tp.complete(it);
      if (tp.isUnsaved(it)) {
        try { await tp.reopen(it); } catch (err) { /* still open in the list the person sees below */ }
        throw new Error("not saved");
      }
      snack.hide();
      postmark.done({
        title, after: nowEl,
        undo: () => tp.reopen(it).then(() => { if (tp.isUnsaved(it)) throw new Error("not saved"); }),
        onUndone: () => cameBack(it, "done", sheet),
      });
    },
    // The struck through tick of the sheet: the task is open again. The tick is its own Undo.
    async reopen(it) {
      await tp.reopen(it);
      if (tp.isUnsaved(it)) {
        try { await tp.complete(it); } catch (err) { /* still done in the list the person sees */ }
        throw new Error("not saved");
      }
      postmark.hide("done");
    },
    async keep(it, title) {
      const today = log.todayYmd();
      const was = await read(it);
      const slept = tp.snoozeMap()[it.id];
      const kept = mapOf(KEPT)[it.id];
      if (kept === today && slept !== today) return;
      const old = Boolean(was.due) && was.due < today;
      await answer(
        async () => { if (old) await setDue(it, today); need(mark("todaySnooze", it.id, "")); need(mark(KEPT, it.id, today)); },
        async () => { if (old) await setDue(it, was.due); mark("todaySnooze", it.id, slept); mark(KEPT, it.id, kept); },
        t(was.due && was.due <= today ? "today.keptMsg" : "today.backMsg", { title }), [title, it, "keep"]);
    },
    async tonight(it, title) {
      const slept = tp.snoozeMap()[it.id];
      await answer(
        async () => need(mark("todaySnooze", it.id, log.todayYmd())),
        async () => { mark("todaySnooze", it.id, slept); },
        t("today.eveningMsg", { title }), [title, it, "tonight"]);
    },
    // Days are worked out at the tap, so a page open past midnight still means the right day.
    tomorrow: (it, title) => moveTo(it, log.addDays(log.todayYmd(), 1), title),
    async drop(it, title) {
      await answer(
        () => edit(it, (cur) => log.append(cur, { op: "del", id: it.id })),
        () => edit(it, (cur) => log.restore(cur, [it.id])),
        t("today.droppedMsg", { title }), [title, it, "drop"]);
    },
  };

  async function click(el) {
    const it = { id: el.dataset.id, pid: el.dataset.pid };
    const act = el.dataset.act;
    const host = el.closest(".trow, .now, .rg-item");
    const title = el.dataset.title ?? (host ? host.querySelector(".trow-t b, .now-title, .rg-tt").textContent : "");
    const sheet = el.classList.contains("rg-tick");
    // Where the keyboard goes after a tick of the sheet, worked out before the rows are drawn anew: the next open tick,
    // else the heading of this group. After a reopen it stays on the same task.
    let after = "";
    if (sheet) {
      const ticks = [...hello.querySelectorAll('.rg-tick[data-act="done"]')];
      after = act === "reopen" ? el.dataset.key : (ticks[ticks.indexOf(el) + 1] || el.closest("ul").previousElementSibling).dataset.key;
    }
    const at = `[data-act="${act}"]`;
    const list = el.closest(".later-list, .nx, .now");
    const index = list ? [...list.querySelectorAll(at)].indexOf(el) : 0;
    if (act === "ask") {
      asked = asked === it.id ? "" : it.id;
      open = null;
      paint();
      top.querySelector(`.day-ask[data-id="${CSS.escape(it.id)}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (act === "later") {
      open = open && open.id === it.id ? null : { id: it.id, value: "" };
      paint();
      const next = top.querySelector(open ? `.day-choose [data-id="${CSS.escape(it.id)}"]` : `${at}[data-id="${CSS.escape(it.id)}"]`);
      if (next) next.focus({ preventScroll: true });
      return;
    }
    let pick = "";
    if (act === "move") {
      const input = el.parentNode.querySelector(".day-date");
      pick = input.value;
      if (!pick || pick <= log.todayYmd()) { postmark.fail(t("today.dayPast"), { after: nowEl }); input.focus(); return; }
    }
    el.disabled = true;
    try {
      if (act === "move") await moveTo(it, pick, title, "move"); else await run[act](it, title, sheet);
      open = null;
      paint();
      if (sheet) {
        el.disabled = false; // until the rows are drawn anew this is still the button
        (hello.querySelector(`.rg-rows [data-key="${CSS.escape(after)}"]`) || hello.querySelector(".rg-rows h2"))?.focus({ preventScroll: true });
        return;
      }
      // The step above the ring stays the place: drawLine hands the focus to the next one when it draws it.
      if (el.classList.contains("rg-step")) { el.disabled = false; el.focus({ preventScroll: true }); return; }
      // In a fold the person stays on the same answer of the row that took this place; else the Now title, which
      // later repaints leave alone.
      const same = list && list.matches(".later-list") ? list.querySelectorAll(at)[index] : null;
      (same || nowEl.querySelector(".now-title")).focus({ preventScroll: true });
    } catch (err) {
      el.disabled = false;
      open = null;
      paint();
      snack.hide();
      postmark.fail(act === "reopen" ? t("postmark.undoFailed", { title }) : t("postmark.saveFailed", { title }), { after: nowEl });
      if (sheet) el.focus({ preventScroll: true });
    }
  }

  top.addEventListener("input", (e) => { if (open && e.target.classList.contains("day-date")) open.value = e.target.value; });
  return { acts, click, refocus };
}
