// My days (slice 14): a personal day log. Short notes, one mood word and habit ticks per day, on a
// month strip. Entries live in this card's `log` piece (lib/day-log.js) and show in the Calendar
// card as "My days". Every change is one atomic piece update. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as cal from "../lib/cal-log.js";
import * as dl from "../lib/day-log.js";
import { build } from "../lib/ics.js";
import { saveText, stamp } from "../lib/download.js";
import { takeDay } from "../lib/open-item.js";

export const manifest = {
  id: "mycal",
  title: "My days",
  icon: "days",
  group: "today",
  sizes: ["compact", "full"],
  defaults: { size: "full", collapsed: false, config: {} },
  configFields: [],
  data: "log",
  refresh: { visible: false },
  sharing: "shareable",
};

let seq = 0;
const label = (ds, opts) => cal.dateOf(ds).toLocaleDateString(undefined, opts);

export async function render(host, ctx) {
  const uid = `myc-${++seq}`;
  const today = cal.todayYmd();
  const saved = ctx.device.get("draft");
  const st = {
    log: cal.emptyLog(), data: dl.read(null),
    sel: today, y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1,
    draft: saved && typeof saved.text === "string" ? saved.text : "",
    editId: saved && saved.editId ? saved.editId : null, editText: saved && saved.editId ? saved.editText || "" : "",
    habit: "", confirm: null, note: "",
  };
  if (saved && saved.date) { st.sel = saved.date; st.y = Number(saved.date.slice(0, 4)); st.m = Number(saved.date.slice(5, 7)) - 1; }
  // A search result asked for a day (FIND-1). A half-typed note keeps its own day.
  const jump = takeDay("mycal");
  if (jump && !st.draft && !st.editId) { st.sel = jump; st.y = Number(jump.slice(0, 4)); st.m = Number(jump.slice(5, 7)) - 1; }

  host.innerHTML = '<div class="myc"></div>';
  const root = host.firstChild;

  async function load() {
    const raw = await ctx.piece.read();
    st.log = raw && Array.isArray(raw.ops) ? raw : cal.emptyLog();
    st.data = dl.read(st.log);
    // A note being edited that another tab deleted: its typed text moves to the new-note field.
    if (st.editId && !st.data.notes.some((n) => n.id === st.editId)) {
      st.draft = [st.draft.trim(), st.editText.trim()].filter(Boolean).join("\n");
      st.editId = null;
      st.editText = "";
    }
  }

  async function change(fn) {
    try {
      st.log = await ctx.piece.update((cur) => fn(cur && Array.isArray(cur.ops) ? cur : cal.emptyLog()));
      st.data = dl.read(st.log);
      st.note = "";
      return true;
    } catch (err) {
      st.note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  }

  // Typed text is unsaved input until it is in the piece: kept on the device and flagged for updates.
  function keepDraft() {
    const open = st.draft.trim() || st.editId;
    if (open) root.dataset.dirty = "1"; else delete root.dataset.dirty;
    ctx.device.set("draft", open ? { date: st.sel, text: st.draft, editId: st.editId, editText: st.editText } : null);
  }

  function strip() {
    const size = new Date(st.y, st.m + 1, 0).getDate();
    const logged = dl.loggedDays(st.data);
    const wd = new Intl.DateTimeFormat(undefined, { weekday: "short" });
    const cells = [];
    for (let d = 1; d <= size; d++) {
      const ds = cal.ymd(new Date(st.y, st.m, d));
      const on = logged.has(ds);
      cells.push(`<button class="myc-day${ds === today ? " is-today" : ""}" type="button" data-act="pick" data-day="${ds}" aria-pressed="${ds === st.sel}"
        aria-label="${esc(label(ds, { weekday: "long", day: "numeric", month: "long" }))}${on ? ", logged" : ""}"><span class="myc-wd">${esc(wd.format(cal.dateOf(ds)))}</span>
        <span class="myc-dn">${d}</span><span class="myc-dot${on ? " is-on" : ""}" aria-hidden="true"></span></button>`);
    }
    return `<div class="myc-strip" role="group" aria-label="Days of ${esc(new Date(st.y, st.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }))}">${cells.join("")}</div>`;
  }

  function moods() {
    const cur = st.data.moods[st.sel];
    return `<div class="myc-row" role="group" aria-label="Mood">${dl.MOODS.map(([n, word]) =>
      `<button class="myc-chip" type="button" data-act="mood" data-mood="${n}" aria-pressed="${Boolean(cur && cur.mood === n)}">${esc(word)}</button>`).join("")}</div>`;
  }

  function habits() {
    const done = new Set((st.data.ticks[st.sel] || []).map((t) => t.habit));
    const chips = st.data.habits.length
      ? `<div class="myc-row" role="group" aria-label="Habits">${st.data.habits.map((h) =>
        `<button class="myc-chip" type="button" data-act="tick" data-id="${esc(h.id)}" aria-pressed="${done.has(h.id)}"><span class="myc-box" aria-hidden="true"></span>${esc(h.name)}</button>`).join("")}</div>`
      : '<p class="hint">Add a habit below to tick it off each day.</p>';
    const list = st.data.habits.map((h) => `<li class="myc-hb"><span>${esc(h.name)}</span>${st.confirm === h.id
      ? `<button class="btn-quiet myc-del" type="button" data-act="hbdelok" data-id="${esc(h.id)}">Tap to remove</button><button class="btn-quiet" type="button" data-act="no">Keep</button>`
      : `<button class="btn-quiet" type="button" data-act="hbdel" data-id="${esc(h.id)}">Remove</button>`}</li>`).join("");
    const full = st.data.habits.length >= dl.MAX_HABITS;
    return `${chips}<details class="myc-fold"${st.confirm && st.data.habits.some((h) => h.id === st.confirm) ? " open" : ""}><summary>Change habits</summary>
      ${list ? `<ul class="myc-hbs">${list}</ul>` : ""}
      ${full ? `<p class="hint">Up to ${dl.MAX_HABITS} habits. Remove one to add another.</p>` : `<form class="myc-add-hb" data-form="habit" autocomplete="off">
      <label class="lst-sr" for="${uid}-hb">New habit</label><input id="${uid}-hb" type="text" maxlength="40" placeholder="Walk, read, water..." value="${esc(st.habit)}">
      <button class="btn" type="submit">Add</button></form>`}
      <p class="hint">Removing a habit keeps its past ticks on this phone; they just stop showing.</p></details>`;
  }

  function notes() {
    const list = st.data.notes.filter((n) => n.date === st.sel);
    const li = list.map((n) => {
      if (st.editId === n.id) {
        return `<li class="myc-note is-edit"><label class="lst-sr" for="${uid}-ed">Edit note</label>
          <textarea id="${uid}-ed" data-field="edit" maxlength="${dl.MAX_NOTE}" rows="3">${esc(st.editText)}</textarea>
          <div class="myc-acts"><button class="btn" type="button" data-act="editok" data-id="${esc(n.id)}">Save</button><button class="btn-quiet" type="button" data-act="editno">Cancel</button></div></li>`;
      }
      const acts = st.confirm === n.id
        ? `<button class="btn-quiet myc-del" type="button" data-act="delok" data-id="${esc(n.id)}">Tap to delete</button><button class="btn-quiet" type="button" data-act="no">Keep</button>`
        : `<button class="btn-quiet" type="button" data-act="edit" data-id="${esc(n.id)}">Edit</button><button class="btn-quiet" type="button" data-act="del" data-id="${esc(n.id)}">Delete</button>`;
      return `<li class="myc-note"><p>${esc(n.text)}</p><div class="myc-acts">${acts}</div></li>`;
    }).join("");
    return `${li ? `<ul class="myc-notes">${li}</ul>` : ""}<form class="myc-add" data-form="note" autocomplete="off">
      <label class="lst-sr" for="${uid}-nt">Note for this day</label>
      <textarea id="${uid}-nt" data-field="draft" maxlength="${dl.MAX_NOTE}" rows="2" placeholder="What happened today?">${esc(st.draft)}</textarea>
      <button class="btn" type="submit">Add note</button></form>`;
  }

  function paint() {
    const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : "";
    const scroller = root.querySelector(".myc-strip");
    const title = new Date(st.y, st.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    root.innerHTML = `<div class="myc-nav"><button class="btn-quiet" type="button" data-act="prev" aria-label="Previous month">&lsaquo;</button>
      <h3 class="myc-month">${esc(title)}</h3><button class="btn-quiet" type="button" data-act="next" aria-label="Next month">&rsaquo;</button>
      <button class="btn-quiet" type="button" data-act="today">Today</button></div>${strip()}
      <section class="myc-panel"><h3 class="myc-h">${esc(label(st.sel, { weekday: "long", day: "numeric", month: "long" }))}</h3>
      ${st.note ? `<p class="hint" role="alert">${esc(st.note)}</p>` : ""}
      <h3 class="myc-sub">Mood</h3>${moods()}<h3 class="myc-sub">Habits</h3>${habits()}<h3 class="myc-sub">Notes</h3>${notes()}</section>
      <div class="myc-tools"><button class="btn-quiet" type="button" data-act="ics">Export to a calendar file</button></div>
      <p class="hint">Kept on this phone. Shown in the Calendar card as My days.</p>`;
    const sel = root.querySelector(".myc-day[aria-pressed='true']");
    const box = root.querySelector(".myc-strip");
    if (sel && box) box.scrollLeft = scroller && !st.jump ? scroller.scrollLeft : Math.max(0, sel.offsetLeft - (box.clientWidth - sel.offsetWidth) / 2);
    st.jump = false;
    if (focus && document.getElementById(focus)) document.getElementById(focus).focus();
    keepDraft();
    const t = st.data;
    const logged = t.moods[today] || t.ticks[today] || t.notes.some((n) => n.date === today);
    // Set up means the log holds something on any day (or a habit); only a log with nothing at all is "not set up".
    const kept = dl.loggedDays(t), says = logged ? "Logged today" : "Nothing logged today";
    ctx.summary(says, false, !kept.size && !t.habits.length,
      { as: "marks", parts: [["span", says]], marks: Array.from({ length: 7 }, (x, i) => kept.has(cal.addDays(today, i - 6))) });
  }

  root.addEventListener("input", (event) => {
    const f = event.target.dataset.field;
    if (f === "draft") st.draft = event.target.value;
    else if (f === "edit") st.editText = event.target.value;
    else if (event.target.id === `${uid}-hb`) { st.habit = event.target.value; return; }
    else return;
    keepDraft();
  });

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target.dataset.form;
    if (form === "note") {
      const text = st.draft.trim();
      if (!text) { root.querySelector(`#${uid}-nt`).focus(); return; }
      if (text.length > dl.MAX_NOTE) { st.note = `A note holds up to ${dl.MAX_NOTE} characters.`; paint(); return; }
      if (await change((cur) => dl.addNote(cur, st.sel, text))) st.draft = "";
    } else if (form === "habit") {
      const name = st.habit.trim();
      if (!name) return;
      const before = st.data.habits.length;
      if (await change((cur) => dl.addHabit(cur, name))) {
        if (st.data.habits.length > before) st.habit = "";
        else st.note = "That habit is already on the list.";
      }
    }
    paint();
  });

  root.addEventListener("click", async (event) => {
    const el = event.target.closest("button[data-act]");
    if (!el || !root.contains(el)) return;
    const act = el.dataset.act;
    const id = el.dataset.id;
    if (act === "pick") { st.sel = el.dataset.day; st.confirm = null; }
    else if (act === "prev" || act === "next") {
      const d = new Date(st.y, st.m + (act === "next" ? 1 : -1), 1);
      st.y = d.getFullYear(); st.m = d.getMonth(); st.sel = cal.ymd(d); st.jump = true;
    } else if (act === "today") { st.y = Number(today.slice(0, 4)); st.m = Number(today.slice(5, 7)) - 1; st.sel = today; st.jump = true; }
    else if (act === "mood") await change((cur) => dl.setMood(cur, st.sel, Number(el.dataset.mood)));
    else if (act === "tick") await change((cur) => dl.toggleTick(cur, st.sel, id));
    else if (act === "del" || act === "hbdel") st.confirm = id;
    else if (act === "no") st.confirm = null;
    else if (act === "delok" || act === "hbdelok") { await change((cur) => dl.remove(cur, id)); st.confirm = null; }
    else if (act === "edit") { const n = st.data.notes.find((x) => x.id === id); if (n) { st.editId = id; st.editText = n.text; } }
    else if (act === "editno") { st.editId = null; st.editText = ""; }
    else if (act === "editok") {
      const text = st.editText.trim();
      if (!text) { st.note = "A note cannot be empty. Use Delete to remove it."; }
      else if (await change((cur) => dl.editNote(cur, id, text))) { st.editId = null; st.editText = ""; }
    } else if (act === "ics") {
      await saveText(`zimpost-my-days-${stamp()}.ics`, build(dl.icsEvents(st.log), "My days"), "text/calendar");
      return;
    } else return;
    paint();
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    await load();
    paint();
  });

  await load();
  st.jump = true;
  paint();
}
