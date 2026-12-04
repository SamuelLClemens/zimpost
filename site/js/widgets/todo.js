// To-do widget (slice C1). Tasks live in this card's `log` piece, like the shopping list, so two tabs
// merge without losing one. A task has text and an optional due date; open tasks with a due date show
// in the calendar and in the glance line. Reminders are in-app only. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";
import { notifySupported, notifyGranted, requestNotify, fire } from "../lib/reminders.js";
import * as tt from "../lib/todo-toast.js";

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

// Open tasks: overdue first, then by date, then undated; done tasks last.
export function order(items) {
  const open = items.filter((t) => !t.done).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  return [...open, ...items.filter((t) => t.done)];
}

export function dueLabel(due, now) {
  if (!due) return "";
  if (due < now) return "Overdue";
  if (due === now) return "Due today";
  return `Due ${due}`;
}

export async function render(host, ctx) {
  const uid = `td-${++seq}`;
  let items = [];
  let note = "";
  host.innerHTML = '<div class="td"></div>';
  const root = host.firstChild;

  async function load() {
    items = log.fold((await ctx.piece.read()) || log.emptyLog());
  }

  const change = async (fn) => {
    try {
      items = log.fold(await ctx.piece.update((cur) => fn(cur || log.emptyLog())));
      note = "";
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  function paint() {
    const text = root.querySelector("input[type='text']");
    const date = root.querySelector("input[type='date']");
    const draft = { text: text ? text.value : "", due: date ? date.value : "" };
    const hadFocus = text && document.activeElement === text;
    const now = today();
    const list = order(items);
    const open = items.filter((t) => !t.done);
    const dueNow = open.filter((t) => t.due && t.due <= now).length;
    const row = (t) => `<li class="td-row${t.done ? " is-done" : ""}">
      <label class="td-tick"><input type="checkbox" data-act="tick" data-id="${esc(t.id)}"${t.done ? " checked" : ""}>
      <span class="td-t">${esc(t.text)}${t.due && !t.done ? `<span class="td-due${t.due < now ? " is-over" : ""}">${esc(dueLabel(t.due, now))}</span>` : ""}</span></label>
      <button class="btn-quiet td-x" type="button" data-act="del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.text)}">Remove</button></li>`;
    const body = items.length ? `<ul class="td-list">${list.map(row).join("")}</ul>` : '<p class="wcard-note">No tasks yet. Type one and tap Add.</p>';
    const done = items.filter((t) => t.done).length;
    const showBanner = dueNow > 0 && ctx.device.get("seen") !== now;
    const bell = notifySupported() ? `<label class="td-bell"><input type="checkbox" data-act="bell"${ctx.device.get("notify") && notifyGranted() ? " checked" : ""}> <span>Notify me when tasks are due</span></label>` : "";
    root.innerHTML = `${showBanner ? `<div class="td-remind" role="status"><span>${dueNow} task${dueNow === 1 ? " is" : "s are"} due or overdue.</span><button class="btn-quiet" type="button" data-act="seen">Got it</button></div>` : ""}<form class="td-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">Task</label>
      <input id="${uid}" type="text" maxlength="${MAX}" placeholder="Call the dentist..." enterkeyhint="done">
      <label class="lst-sr" for="${uid}-d">Due date (optional)</label>
      <input id="${uid}-d" type="date">
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${body}
      ${done ? `<div class="td-tools"><button class="btn-quiet" type="button" data-act="clear">Clear done (${done})</button></div>` : ""}${bell}`;
    // One phone notification a day at most, only when the person turned it on and allowed it.
    if (dueNow > 0 && ctx.device.get("notify") && notifyGranted() && ctx.device.get("notified") !== now) {
      ctx.device.set("notified", now);
      fire("Tasks due", `${dueNow} task${dueNow === 1 ? " is" : "s are"} due or overdue.`, "zimpost-tasks");
    }
    const t2 = root.querySelector("input[type='text']");
    const d2 = root.querySelector("input[type='date']");
    t2.value = draft.text;
    d2.value = draft.due;
    mark();
    if (hadFocus) t2.focus();
    ctx.summary(dueNow ? `${dueNow} due` : open.length ? `${open.length} open` : items.length ? "All done" : "No tasks");
    announce();
  }

  // In-app reminder: once per task per day, while the app is open.
  function announce() {
    if (!root.isConnected) return;
    const shown = ctx.device.get("toasted", {});
    const now = today();
    const due = tt.pending(items, now, shown);
    if (!due.length) return;
    tt.show(tt.message(due), () => {});
    ctx.device.set("toasted", tt.markShown(due, now, shown));
  }
  const onVisible = () => { if (document.visibilityState === "visible" && root.isConnected) announce(); };
  document.addEventListener("visibilitychange", onVisible);

  // Half-typed text counts as unsaved input: an update waits instead of reloading.
  const mark = () => {
    const t = root.querySelector("input[type='text']");
    if (t && t.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  };
  root.addEventListener("input", mark);

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const t = root.querySelector("input[type='text']");
    const d = root.querySelector("input[type='date']");
    const text = t.value.trim().slice(0, MAX);
    if (!text) { t.focus(); return; }
    const due = DATE_OK.test(d.value) ? d.value : "";
    const ok = await change((cur) => log.append(cur, { op: "add", id: log.newId(), item: { text, due, done: false } }));
    const live = root.querySelector("input[type='text']");
    if (ok && live && live.value.trim().slice(0, MAX) === text) { live.value = ""; root.querySelector("input[type='date']").value = ""; mark(); }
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
    await change((cur) => log.append(cur, { op: "edit", id: box.dataset.id, patch: { done: box.checked } }));
    paint();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.act === "seen") ctx.device.set("seen", today());
    else if (btn.dataset.act === "del") await change((cur) => log.append(cur, { op: "del", id: btn.dataset.id }));
    else if (btn.dataset.act === "clear") {
      await change((cur) => log.fold(cur).filter((t) => t.done).reduce((acc, t) => log.append(acc, { op: "del", id: t.id }), cur));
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
