// Quick add bar for Today (ZP-QUICKADD-1, mock-up C): one text line, a live preview of what was read, a round add
// button, and a date field and list select as the manual fallback. It adds a task to a To-do card's own log piece
// through the same handle the card uses; it stores nothing else and sends nothing anywhere.
// mount(root, { alive }) puts the bar at the top of `root`. The bar is left out when there is no live To-do card.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";
import { parse } from "./quickadd-parse.js";
import { t, d } from "./i18n.js";
import { esc } from "./dom.js";
import { line } from "./line-icons.js";

const MAX = 120;
let seq = 0;

// The live To-do cards as list choices: { pid, name }. Two cards are told apart by their number.
export function lists() {
  const cards = layout.cards().filter((c) => c.type === "todo" && !c.removed && !c.hidden);
  return cards.map((c, i) => ({ pid: c.pieceId || `p-${c.cid}`, name: cards.length > 1 ? t("quickadd.todoN", { n: i + 1 }) : t("quickadd.todo") }));
}

// Pure: the preview line text for a reading and a list name.
function previewText(p, listName, now = new Date()) {
  const parts = [p.title];
  if (p.date) {
    const dt = log.dateOf(p.date);
    parts.push(d(dt, { weekday: "short", day: "numeric", month: "short" }) + (p.time ? `, ${p.time}` : ""));
  } else if (p.time) parts.push(t("quickadd.at", { time: p.time }));
  parts.push(listName);
  return parts.join(" · ");
}

export function mount(root, { alive = () => true } = {}) {
  const choices = lists();
  if (!choices.length) return null;
  const uid = `qa-${++seq}`;
  const form = document.createElement("form");
  form.className = "qa";
  form.autocomplete = "off";
  form.innerHTML = `<div class="qa-row">
      <label class="qa-lab" for="${uid}">${esc(t("quickadd.label"))}</label>
      <input id="${uid}" class="f qa-text" type="text" maxlength="${MAX}" placeholder="${esc(t("quickadd.placeholder"))}" enterkeyhint="done">
      <button class="plus" type="submit" aria-label="${esc(t("quickadd.add"))}">${line("plus")}</button>
    </div>
    <p class="qa-preview" role="status" aria-live="polite">${esc(t("quickadd.hint"))}</p>
    <div class="qa-fields">
      <label class="dat"><span class="sr-only">${esc(t("quickadd.date"))}</span><input class="f qa-date" type="date">${line("calendar")}</label>
      <label class="sel"><span class="sr-only">${esc(t("quickadd.list"))}</span><select class="f qa-list">${choices.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label>
    </div>`;
  root.prepend(form);
  const text = form.querySelector(".qa-text");
  const date = form.querySelector(".qa-date");
  const pick = form.querySelector(".qa-list");
  const preview = form.querySelector(".qa-preview");
  let manual = false; // the person set the date field by hand: the typed words no longer change it
  let busy = false;
  const reading = () => {
    const p = parse(text.value, new Date());
    return { ...p, date: manual ? date.value : p.date };
  };
  const refresh = () => {
    const p = reading();
    if (text.value.trim()) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    if (!manual) date.value = p.date;
    preview.textContent = text.value.trim() ? previewText(p, choices[Number(pick.value)].name) : t("quickadd.hint");
    preview.classList.toggle("is-read", Boolean(text.value.trim()));
  };
  text.addEventListener("input", () => { form.classList.remove("is-done"); refresh(); });
  date.addEventListener("input", () => { manual = Boolean(date.value); refresh(); });
  pick.addEventListener("change", refresh);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    const typed = text.value;
    const p = reading();
    const title = p.title.slice(0, MAX);
    if (!title) { preview.textContent = t("quickadd.empty"); preview.classList.remove("is-read"); text.focus(); return; }
    const due = /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : (p.time ? log.todayYmd() : "");
    const item = { text: title, due, done: false };
    if (p.time) item.time = p.time;
    const target = choices[Number(pick.value)] || choices[0];
    busy = true;
    try {
      await pieces.handle(target.pid, "todo", "log").update((cur) => log.append(cur || log.emptyLog(), { op: "add", id: log.newId(), item }));
      pieces.notify(target.pid);   // the To-do card on this page redraws at once
    } catch (err) {
      preview.textContent = t("quickadd.notSaved");
      busy = false;
      return;
    }
    busy = false;
    if (!alive()) return;
    if (text.value === typed) { text.value = ""; manual = false; date.value = ""; form.classList.add("is-done"); }
    refresh();
    // Say where it went: the list and the due date (or that it has none), so the person sees it land.
    preview.textContent = due
      ? t("quickadd.addedTo", { title, list: target.name, day: d(log.dateOf(due), { weekday: "long", day: "numeric", month: "short" }) })
      : t("quickadd.addedNoDate", { title, list: target.name });
    text.focus();
  });
  return form;
}
