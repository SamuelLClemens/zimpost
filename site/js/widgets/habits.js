// Habits widget (slice E5). One tick per habit per day, a streak, and a seven day strip.
// Data lives in this card's `log` piece (append-only operations, lib/cal-log.js). A habit is an item
// { kind: "habit", text }. A tick is an item { kind: "tick", habit, date } whose id is derived from the
// habit and the date, so two tabs (later two phones) cannot create a second tick for the same day.
// Removing a tick or a habit is a tombstone operation; nothing is rewritten. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";

export const manifest = {
  id: "habits",
  title: "Habits",
  icon: "habit",
  group: "me",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: {} },
  configFields: [],
  data: "log",
  refresh: { visible: false },
  sharing: "shareable",
};

const MAX = 60;
const MAX_HABITS = 30;
const DAYS = 7;
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let seq = 0;

const tickId = (habit, date) => `tk-${habit}-${date}`;

// Splits folded items into habits (creation order) and a Set of "habit|date" ticks.
function split(items) {
  const habits = items.filter((i) => i.kind === "habit");
  const ids = new Set(habits.map((h) => h.id));
  const ticks = new Set(items.filter((i) => i.kind === "tick" && ids.has(i.habit)).map((i) => `${i.habit}|${i.date}`));
  return { habits, ticks };
}

// Days in a row up to today. A day not yet ticked today does not break a streak that ran to yesterday.
function streak(ticks, habit, today) {
  let day = ticks.has(`${habit}|${today}`) ? today : log.addDays(today, -1);
  let n = 0;
  while (ticks.has(`${habit}|${day}`)) { n += 1; day = log.addDays(day, -1); }
  return n;
}

function streakLabel(n) {
  return n === 0 ? "No streak yet" : `${n} day${n === 1 ? "" : "s"} in a row`;
}

export async function render(host, ctx) {
  const uid = `hb-${++seq}`;
  let items = [];
  let note = "";
  let confirming = null;
  let today = log.todayYmd();
  host.innerHTML = '<div class="hb"></div>';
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

  function strip(h, ticks) {
    const cells = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const date = log.addDays(today, -i);
      const on = ticks.has(`${h.id}|${date}`);
      const d = log.dateOf(date);
      const label = `${WEEKDAY[d.getDay()]} ${d.getDate()}`;
      cells.push(`<button type="button" class="hb-day${on ? " is-on" : ""}${i === 0 ? " is-today" : ""}" data-act="tick" data-h="${esc(h.id)}" data-d="${date}" aria-pressed="${on}" aria-label="${esc(h.text)}, ${label}${i === 0 ? ", today" : ""}">
        <span class="hb-dn">${WEEKDAY[d.getDay()].slice(0, 2)}</span><span class="hb-mark" aria-hidden="true">${on ? "&#10003;" : ""}</span></button>`);
    }
    return `<div class="hb-strip">${cells.join("")}</div>`;
  }

  function paint() {
    const field = root.querySelector("input[type='text']");
    const draft = field ? field.value : "";
    const hadFocus = field && document.activeElement === field;
    const { habits, ticks } = split(items);
    const rows = habits.map((h) => {
      const n = streak(ticks, h.id, today);
      const sure = confirming === h.id;
      return `<li class="hb-row">
        <div class="hb-head"><span class="hb-name">${esc(h.text)}</span>
        <span class="hb-streak${n ? " is-live" : ""}">${streakLabel(n)}</span></div>
        ${strip(h, ticks)}
        <button type="button" class="btn-quiet hb-x" data-act="del" data-h="${esc(h.id)}" aria-label="Remove ${esc(h.text)}">${sure ? "Tap again to remove" : "Remove"}</button></li>`;
    }).join("");
    const list = habits.length ? `<ul class="hb-list">${rows}</ul>`
      : '<p class="wcard-note">No habits yet. Type one, such as "Walk 20 minutes", and tap Add.</p>';
    root.innerHTML = `<form class="hb-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">New habit</label>
      <input id="${uid}" type="text" maxlength="${MAX}" placeholder="New habit" enterkeyhint="done">
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${list}`;
    const input = root.querySelector("input[type='text']");
    input.value = draft;
    mark(input);
    if (hadFocus) input.focus();
    const done = habits.filter((h) => ticks.has(`${h.id}|${today}`)).length;
    ctx.summary(habits.length ? `${done} of ${habits.length} today` : "No habits yet", false, !habits.length,
      habits.length ? { as: "marks", parts: [["span", `${done} of ${habits.length} today`]], marks: habits.map((h) => ticks.has(`${h.id}|${today}`)) } : null);
  }

  // A half-typed habit counts as unsaved input: an update waits instead of reloading.
  const mark = (input) => { if (input.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty; };
  root.addEventListener("input", (event) => { if (event.target.type === "text") mark(event.target); });

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = root.querySelector("input[type='text']");
    const text = input.value.trim().replace(/\s+/g, " ").slice(0, MAX);
    if (!text) { input.focus(); return; }
    let added = true;
    const ok = await change((cur) => {
      const habits = log.fold(cur).filter((i) => i.kind === "habit");
      if (habits.length >= MAX_HABITS || habits.some((h) => h.text.toLowerCase() === text.toLowerCase())) { added = false; return cur; }
      return log.append(cur, { op: "add", id: log.newId(), item: { kind: "habit", text, date: "0" } });
    });
    if (ok && !added) note = "That habit is already listed, or the list is full.";
    const live = root.querySelector("input[type='text']");
    if (ok && added && live && live.value.trim().replace(/\s+/g, " ").slice(0, MAX) === text) { live.value = ""; mark(live); }
    paint();
    root.querySelector("input[type='text']").focus();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    const h = btn.dataset.h;
    if (btn.dataset.act === "tick") {
      const date = btn.dataset.d;
      const id = tickId(h, date);
      await change((cur) => {
        const on = log.fold(cur).some((i) => i.id === id);
        return on ? log.append(cur, { op: "del", id })
          : log.append(cur, { op: "add", id, item: { kind: "tick", habit: h, date } });
      });
      confirming = null;
    } else if (btn.dataset.act === "del") {
      if (confirming !== h) { confirming = h; paint(); return; }
      confirming = null;
      await change((cur) => log.append(cur, { op: "del", id: h }));
    }
    paint();
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    await load();
    paint();
  });

  // A new day starts while the app is open or in the background: repaint so "today" moves on.
  document.addEventListener("visibilitychange", async () => {
    if (!root.isConnected || document.visibilityState !== "visible" || log.todayYmd() === today) return;
    today = log.todayYmd();
    await load();
    paint();
  });

  await load();
  paint();
}
