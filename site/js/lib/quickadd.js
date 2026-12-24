// Quick add bar for Today (ZP-QUICKADD-1, mock-up C): one text line, a live preview of what was read, a round add
// button, and date, time and list fields as the manual fallback (ZP-QUICKADD-2: chips show what was read, and a part
// that was not read is named before anything is saved). It adds a task to a To-do card's own log piece
// through the same handle the card uses; it stores nothing else and sends nothing anywhere.
// mount(root, { alive }) puts the bar at the top of `root`. The bar is left out when there is no live To-do card.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import * as log from "./cal-log.js";
import { t, d } from "./i18n.js";
import { esc } from "./dom.js";
import { line } from "./line-icons.js";
import { timeText, prefs } from "./fmt-tap.js";

const MAX = 120;
const DRAFT = "draft.quick"; // the half-typed line, on this device only; gone once saved or emptied
// The reader of typed words loads with the first bar, not with the app (boot budget). Until it is here, and if it
// cannot load, the line is taken as typed: a title with no day and no time, never a guess.
let parser = null;
const asTyped = (text) => ({ title: String(text || "").replace(/\s+/g, " ").trim(), date: "", time: "", found: [], unsure: [] });
const parse = (text, now) => (parser ? parser(text, now) : asTyped(text));
const loadParser = () => import("./quickadd-parse.js").then((m) => { parser = m.parse; }, () => {});
let seq = 0;

// The live To-do cards as list choices: { pid, name }. Two cards are told apart by their number.
export function lists() {
  const cards = layout.cards().filter((c) => c.type === "todo" && !c.removed && !c.hidden);
  return cards.map((c, i) => ({ pid: c.pieceId || `p-${c.cid}`, name: cards.length > 1 ? t("quickadd.todoN", { n: i + 1 }) : t("quickadd.todo") }));
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^\d{2}:\d{2}$/;

// The day a reading will be saved on: the day read or set, else today when only a time is known, else none.
const dueOf = (p, today) => (DAY.test(p.date || "") ? p.date : HM.test(p.time || "") ? today : "");

// Pure apart from the clock preference: the day and the time as the person will see them saved ("Today", "Thu 24 Dec", "7:00 PM").
function dayWords(date, today, long = false) {
  if (date === today) return t("today.dayToday");
  const opts = { weekday: long ? "long" : "short", day: "numeric", month: "short" };
  if (date.slice(0, 4) !== today.slice(0, 4)) opts.year = "numeric";
  return d(log.dateOf(date), opts);
}
const clockWords = (time) => (HM.test(time || "") ? timeText(+time.slice(0, 2), +time.slice(3, 5), prefs().clock) : "");
const quoted = (list) => list.map((u) => `"${u}"`).join(", ");

// What was read, before saving: the title, then a chip each for the day, the time and the list. A part that was
// not read gets its own line, so a wrong guess is never saved quietly.
function previewHtml(p, listName, today) {
  const due = dueOf(p, today);
  const chip = (icon, text, cls = "") => `<span class="qa-chip${cls}">${line(icon)}<span>${esc(text)}</span></span>`;
  const chips = [
    due ? chip("calendar", dayWords(due, today), " is-set") : chip("calendar", t("quickadd.noDay")),
    p.time ? chip("clock", clockWords(p.time), " is-set") : "",
    chip("list", listName),
  ].join("");
  const warn = p.unsure && p.unsure.length ? `<span class="qa-warn">${line("help")}<span>${esc(t("quickadd.unsure", { part: quoted(p.unsure) }))}</span></span>` : "";
  return `<span class="qa-title" dir="auto">${esc(p.title)}</span><span class="qa-chips">${chips}</span>${warn}`;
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
      <label class="dat"><span class="sr-only">${esc(t("quickadd.time"))}</span><input class="f qa-time" type="time">${line("clock")}</label>
      <label class="sel"><span class="sr-only">${esc(t("quickadd.list"))}</span><select class="f qa-list">${choices.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label>
    </div>`;
  root.prepend(form);
  const text = form.querySelector(".qa-text");
  const date = form.querySelector(".qa-date");
  const clock = form.querySelector(".qa-time");
  const pick = form.querySelector(".qa-list");
  const preview = form.querySelector(".qa-preview");
  let manual = false;     // the person set the date field by hand: the typed words no longer change it
  let manualTime = false; // the same for the time field
  let asked = "";         // the text whose unread part was already pointed out at Add: a second Add saves it as typed
  let busy = false;
  let held = "";          // the hour dragged to on the Dayline (ZP-RD2-2)
  let heldDay = "";       // and the day it was dragged to on
  let since = "";         // the clock when the typing began: an hour already past then is not used
  let touched = false;    // typed since this draw: an update waits (a restored draft is already on the device)
  const keep = () => store.set(DRAFT, text.value.trim() ? text.value : "");
  const reading = () => {
    const p = parse(text.value, new Date());
    // A field set by hand answers the doubt: the person has said which day or time they mean.
    const out = { ...p, date: manual ? date.value : p.date, time: manualTime ? clock.value : p.time, unsure: manual || manualTime ? [] : p.unsure };
    // The dragged hour fills in only a time nobody gave, for today, when it has not passed and nothing was left unread.
    const today = log.todayYmd();
    if (held && heldDay === today && !manualTime && !out.time && !out.unsure.length && (!out.date || out.date === today) && held >= (since || log.hhmm(new Date()))) out.time = held;
    return out;
  };
  const say = (msg) => { preview.textContent = msg; preview.classList.remove("is-read"); };
  const refresh = () => {
    const p = reading();
    const typed = Boolean(text.value.trim());
    if (typed && touched) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    // Nothing typed, nothing filled in: a filled field would count as unsaved and hold back an update.
    if (!manual) date.value = typed ? p.date : "";
    if (!manualTime) clock.value = typed ? p.time : "";
    if (typed) preview.innerHTML = previewHtml(p, choices[Number(pick.value)].name, log.todayYmd());
    else preview.textContent = t("quickadd.hint");
    preview.classList.toggle("is-read", typed);
    preview.classList.toggle("is-unsure", typed && p.unsure.length > 0);
  };
  text.addEventListener("input", () => { touched = true; keep(); since = text.value.trim() ? since || log.hhmm(new Date()) : ""; form.classList.remove("is-done", "is-asking"); refresh(); });
  date.addEventListener("input", () => { touched = true; manual = Boolean(date.value); refresh(); });
  // Emptying the time field also lets go of the dragged hour.
  clock.addEventListener("input", () => { touched = true; manualTime = Boolean(clock.value); if (!clock.value) held = ""; refresh(); });
  pick.addEventListener("change", refresh);
  text.value = String(store.get(DRAFT, "") || "");
  if (text.value) refresh();
  const ready = loadParser().then(() => { if (alive() && text.value.trim()) refresh(); });
  form.holdHour = (hm) => { held = HM.test(hm || "") && hm >= log.hhmm(new Date()) ? hm : ""; heldDay = log.todayYmd(); refresh(); };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    await ready;
    const typed = text.value;
    const p = reading();
    const title = p.title.slice(0, MAX);
    if (!title) { say(t("quickadd.empty")); text.focus(); return; }
    // A part that was not read stops the first Add: the person sets it below, rewords it, or taps Add again to keep it as typed.
    if (p.unsure.length && asked !== typed) {
      asked = typed;
      refresh();
      const warn = preview.querySelector(".qa-warn span:last-child");
      if (warn) warn.textContent = t("quickadd.unsureAsk", { part: quoted(p.unsure) });
      form.classList.add("is-asking");
      text.focus();
      return;
    }
    form.classList.remove("is-asking");
    const today = log.todayYmd();
    const due = dueOf(p, today);
    const item = { text: title, due, done: false };
    if (HM.test(p.time || "")) item.time = p.time;
    const target = choices[Number(pick.value)] || choices[0];
    busy = true;
    try {
      await pieces.handle(target.pid, "todo", "log").update((cur) => log.append(cur || log.emptyLog(), { op: "add", id: log.newId(), item }));
      pieces.notify(target.pid);   // the To-do card on this page redraws at once
    } catch (err) {
      say(t("quickadd.notSaved"));
      busy = false;
      return;
    }
    busy = false;
    if (!alive()) return;
    if (text.value === typed) { text.value = ""; manual = false; manualTime = false; since = ""; date.value = ""; clock.value = ""; asked = ""; keep(); form.classList.add("is-done"); }
    refresh();
    // Say where it went: the list, the day and the time (or that it has none), so the person sees it land.
    const when = due ? [dayWords(due, today, true), clockWords(item.time)].filter(Boolean).join(", ") : "";
    say(due ? t("quickadd.addedTo", { title, list: target.name, day: when }) : t("quickadd.addedNoDate", { title, list: target.name }));
    text.focus();
  });
  return form;
}
