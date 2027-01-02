// To-do widget (slice C1). Tasks live in this card's `log` piece, like the shopping list, so two tabs
// merge without losing one. A task has text and an optional due date; open tasks with a due date show
// in the calendar and in the glance line. Reminders are in-app only. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";
import { notifySupported, notifyGranted, requestNotify, fire } from "../lib/reminders.js";
import * as tt from "../lib/todo-toast.js";
import * as snack from "../lib/snack.js";
import { listHtml, escapeMenu } from "../lib/list-row.js";
import { whenText } from "../lib/when-text.js";
import { t, d } from "../lib/i18n.js";
import { swipe, unsaved } from "../lib/row-swipe.js";

export const manifest = {
  id: "todo",
  title: "To-do",
  icon: "tasks",
  group: "today",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: {} },
  configFields: [],
  data: "log",
  refresh: { visible: false },
  sharing: "shareable",
};

const MAX = 120;
let seq = 0;
const today = () => log.todayYmd();
const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;

// The repeat rule and the promise of an open task, in words ("" when it has neither).
function marks(task) {
  const r = task.repeat;
  const again = !r ? "" : r.every === "day" ? t("td.everyDay") : r.every === "week" ? t("td.everyWeek", { day: d(new Date(2027, 0, 3 + r.day), { weekday: "long" }) }) : "";
  const who = task.promise && task.promise.who ? t("td.promised", { who: task.promise.who }) : "";
  return [again, who].filter(Boolean).join(" · ");
}

// Open tasks: overdue first, then by date, then undated; done tasks last.
export function order(items) {
  const open = items.filter((t) => !t.done).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  return [...open, ...items.filter((t) => t.done)];
}

// "Fri 9:00", "Today", "Tomorrow", or a short date (never an ISO string). A past day is shown as its plain date: no shame marks.
function dueLabel(task, now) {
  return task.due ? whenText(task.due, task.time, now) : "";
}

export async function render(host, ctx) {
  const uid = `td-${++seq}`;
  let items = [];
  let note = "";
  let openId = null; // the row whose "..." menu is open
  let foldOpen = false; // the "N done" fold
  let fresh = false; // a task was just added: the date line stays folded until the next keystroke
  let touched = false; // typed since this draw: an update waits (a restored draft is already on the device)
  host.innerHTML = '<div class="td"></div>';
  const root = host.firstChild;

  async function load() {
    items = log.fold((await ctx.piece.read()) || log.emptyLog());
  }

  const change = async (fn) => {
    try {
      items = log.fold(await ctx.piece.update((cur) => fn(cur || log.emptyLog())));
      note = unsaved(host) ? t("list.unsaved") : ""; // kept in memory only: never called saved
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  // Every tick goes through lib/repeat.js, which loads on the first one (not with Today).
  const tick = async (id, done, made = []) => {
    let repeat;
    try { repeat = await import("../lib/repeat.js"); } catch (err) { note = "Not saved. Check the phone's storage and try again."; return false; }
    return change((cur) => { const next = repeat.tickLog(cur, id, done); made.push(...next.ops.slice(cur.ops.length)); return next; });
  };

  function paint() {
    const text = root.querySelector("input[type='text']");
    const date = root.querySelector("input[type='date']");
    const kept = ctx.device.get("draft") || {}; // half-typed text survives closing the app
    const draft = text ? { text: text.value, due: date.value } : { text: kept.text || "", due: kept.due || "" };
    const hadFocus = text && document.activeElement === text;
    const now = today();
    const list = order(items);
    const open = items.filter((t) => !t.done);
    const dueNow = open.filter((t) => t.due && t.due <= now).length;
    const extra = (x) => {
      const words = x.done ? "" : [dueLabel(x, now), marks(x)].filter(Boolean).join(" · ");
      return words ? `<span class="td-due" dir="auto">${esc(words)}</span>` : "";
    };
    const empty = !items.length ? "No tasks yet. Type one and tap Add." : open.length ? "" : "All done. Type a new task and tap Add.";
    const body = (empty ? `<p class="wcard-note">${empty}</p>` : "") + listHtml("td", list, extra, openId, foldOpen);
    const done = items.filter((t) => t.done).length;
    const bell = notifySupported() ? `<label class="td-bell"><input type="checkbox" data-act="bell"${ctx.device.get("notify") && notifyGranted() ? " checked" : ""}> <span>Notify me when tasks are due</span></label>` : "";
    root.innerHTML = `<form class="td-add${fresh ? " is-fresh" : ""}" autocomplete="off">
      <label class="lst-sr" for="${uid}">Task</label>
      <input id="${uid}" type="text" maxlength="${MAX}" placeholder="Call the dentist..." enterkeyhint="done"${note ? ` aria-invalid="true" aria-describedby="${uid}-err"` : ""}>
      <label class="lst-sr" for="${uid}-d">Due date (optional)</label>
      <input id="${uid}-d" type="date">
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint td-note" id="${uid}-err" role="alert">${esc(note)}</p>` : ""}${body}
      ${done ? `<div class="td-tools"><button class="btn-quiet" type="button" data-act="clear">Clear done (${done})</button></div>` : ""}${bell}`;
    // One phone notification a day at most, only when the person turned it on and allowed it.
    if (dueNow > 0 && ctx.device.get("notify") && notifyGranted() && ctx.device.get("notified") !== now) {
      ctx.device.set("notified", now);
      fire("Tasks due", `${dueNow} task${dueNow === 1 ? " is" : "s are"} due.`, "zimpost-tasks");
    }
    const t2 = root.querySelector("input[type='text']");
    const d2 = root.querySelector("input[type='date']");
    t2.value = draft.text;
    d2.value = draft.due;
    mark();
    if (hadFocus) t2.focus();
    const lead = open.find((t) => t.due && t.due <= now) || open[0];
    const first = lead ? lead.text : "";
    // Today's tile counts what is due today and what of it is done: "2 of 5 today", five marks. Never a streak.
    const todays = items.filter((t) => t.due === now);
    const ticked = todays.filter((t) => t.done).length;
    const total = todays.length;
    ctx.summary(dueNow ? `${dueNow} due: ${first}` : open.length ? `${open.length} open: ${first}` : items.length ? "All done" : "No tasks", false, !items.length,
      total ? { as: "checks", parts: [["b", String(ticked)], ["span", `of ${total} today`]], marks: Array.from({ length: Math.min(total, 6) }, (_, i) => (i < ticked ? 1 : 0)) }
        : open.length ? { as: "checks", parts: [["span", `${open.length} open`]], marks: Array.from({ length: Math.min(open.length, 6) }, () => 0) } : null);
    announce();
  }

  // In-app reminder: once per task per day, while the app is open.
  function announce() {
    // Today lists these tasks itself, so no bar covers it there (MP-3).
    if (!root.isConnected || root.closest('[data-screen="today"]')) return;
    const shown = ctx.device.get("toasted", {});
    const now = today();
    const due = tt.pending(items, now, shown);
    if (!due.length) return;
    tt.show(tt.message(due), () => {});
    ctx.device.set("toasted", tt.markShown(due, now, shown));
  }
  const onVisible = () => {
    if (!root.isConnected) { document.removeEventListener("visibilitychange", onVisible); return; }
    if (document.visibilityState === "visible") announce();
  };
  document.addEventListener("visibilitychange", onVisible);

  // Half-typed text counts as unsaved input: an update waits instead of reloading.
  const mark = () => {
    const t = root.querySelector("input[type='text']");
    if (touched && t && t.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty;
    const dd = root.querySelector("input[type='date']");
    const form = root.querySelector(".td-add");
    if (form && dd) form.classList.toggle("has-due", Boolean(dd.value));
  };
  const keep = () => {
    const text = root.querySelector("input[type='text']").value;
    const due = root.querySelector("input[type='date']").value;
    ctx.device.set("draft", text.trim() || due ? { text, due } : null);
  };
  root.addEventListener("input", (event) => {
    if (event.target.type === "text" || event.target.type === "date") { touched = true; keep(); }
    if (fresh) { fresh = false; const f = root.querySelector(".td-add"); if (f) f.classList.remove("is-fresh"); }
    if (note) { note = ""; const n = root.querySelector(".td-note"); if (n) n.remove(); const f = root.querySelector("input[type='text']"); if (f) { f.removeAttribute("aria-invalid"); f.removeAttribute("aria-describedby"); } }
    mark();
  });

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const field = root.querySelector("input[type='text']");
    const dateField = root.querySelector("input[type='date']");
    const text = field.value.trim().slice(0, MAX);
    if (!text) { note = t("td.empty"); paint(); root.querySelector("input[type='text']").focus(); return; }
    const due = DATE_OK.test(dateField.value) ? dateField.value : "";
    const ok = await change((cur) => log.append(cur, { op: "add", id: log.newId(), item: { text, due, done: false } }));
    const live = root.querySelector("input[type='text']");
    if (ok && live && live.value.trim().slice(0, MAX) === text) { live.value = ""; root.querySelector("input[type='date']").value = ""; fresh = true; keep(); mark(); }
    paint();
    root.querySelector("input[type='text']").focus();
  });

  root.addEventListener("change", async (event) => {
    const box = event.target;
    if (box.dataset.act === "bell") {
      const ok = box.checked ? await requestNotify() : false;
      ctx.device.set("notify", ok ? true : null);
      paint();
      return;
    }
    if (box.dataset.act !== "tick") return;
    await tick(box.dataset.id, box.checked);
    paint();
  });

  // Remove and Undo: the removed items stay in the log (the bin screen lists them); Undo restores them by id.
  async function removeItems(gone, text) {
    if (!gone.length) return;
    const ok = await change((cur) => gone.reduce((acc, t) => log.append(acc, { op: "del", id: t.id }), cur));
    if (!ok) return;
    // Undo is a restore: the item comes back whole and in its first position (lib/cal-log.js).
    offerUndo(text, (cur) => log.restore(cur, gone.map((x) => x.id)));
  }
  // The Undo bar; after a save that reached memory only it says so instead of what was done.
  function offerUndo(text, back) {
    snack.show(note || text, async () => {
      await change(back);
      paint();
    }, { after: host.closest(".wcard") || host });
  }
  const short = (text) => (text.length > 30 ? text.slice(0, 30) + "..." : text);

  swipe(root, async (what, id) => {
    const task = items.find((x) => x.id === id);
    if (!task) return;
    openId = null;
    if (what === "del") await removeItems([task], `Removed "${short(task.text)}"`);
    else {
      const made = [];
      const { undoTick: undo } = await import("../lib/repeat.js").catch(() => ({})); // tick() says so if it cannot load
      if (await tick(id, !task.done, made) && made.length) offerUndo(t(task.done ? "list.isNotDone" : "list.isDone", { text: short(task.text) }), (cur) => undo(cur, id, made));
    }
    paint();
  });
  // After a remove the focus goes to the next row's "..." button, else to the add line, so Undo is a few Tabs away.
  const refocus = () => { const t = root.querySelector(".lr-more") || root.querySelector("input[type='text']"); if (t) t.focus(); };

  root.addEventListener("toggle", (event) => { if (event.target.classList && event.target.classList.contains("lr-fold")) foldOpen = event.target.open; }, true);
  root.addEventListener("keydown", (event) => { if (escapeMenu(event, root, () => { openId = null; paint(); })) event.preventDefault(); });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    const id = btn.dataset.id;
    if (btn.dataset.act === "menu") {
      openId = openId === id ? null : id;
      paint();
      const nowBtn = [...root.querySelectorAll(".lr-more")].find((b) => b.dataset.id === id);
      const first = root.querySelector(".lr-menu .lr-act");
      if (openId && first) first.focus(); else if (nowBtn) nowBtn.focus();
      return;
    }
    if (btn.dataset.act === "toggle") {
      const t = items.find((x) => x.id === id);
      openId = null;
      if (t) await tick(id, !t.done);
    } else if (btn.dataset.act === "del") {
      const t = items.find((x) => x.id === id);
      openId = null;
      if (t) await removeItems([t], `Removed "${short(t.text)}"`);
      paint();
      refocus();
      return;
    } else if (btn.dataset.act === "clear") {
      const gone = items.filter((t) => t.done);
      await removeItems(gone, `Cleared ${gone.length} done`);
      paint();
      refocus();
      return;
    }
    paint();
  });

  await load();
  paint();
  const stop = ctx.piece.onChange ? ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop && stop(); return; }
    if (root.dataset.dirty) return;
    await load();
    paint();
  }) : null;
}
