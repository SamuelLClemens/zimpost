// Quick add bar for Today (ZP-QUICKADD-1, mock-up C): one text line, a live preview of what was read, a round add
// button, and date, time and list fields as the manual fallback (ZP-QUICKADD-2: chips show what was read, and a part
// that was not read is named before anything is saved). It adds a task to a To-do card's own log piece
// through the same handle the card uses; it stores nothing else and sends nothing anywhere.
// mount(root, { alive }) puts the bar at the top of `root`. MP-5a: the same line also adds a shopping item, a note,
// spending or an event (lib/add-kinds.js); the bar is left out when none of those five cards is live.
// This file only draws the bar. What it does is in quickadd-live.js, which comes with the first touch of the bar, with a
// kept draft, or when the page is idle (ENG-1, boot budget): nothing of it is needed to draw Today.
import * as layout from "./layout.js";
import * as store from "./store.js";
import { t } from "./i18n.js";
import { esc } from "./dom.js";
import { line } from "./line-icons.js";

export const MAX = 120;
export const DRAFT = "draft.quick"; // the half-typed line, on this device only; gone once saved or emptied
let seq = 0;

// The live To-do cards as list choices: { pid, name }. Two cards are told apart by their number.
export function lists() {
  const cards = layout.cards().filter((c) => c.type === "todo" && !c.removed && !c.hidden);
  return cards.map((c, i) => ({ pid: c.pieceId || `p-${c.cid}`, name: cards.length > 1 ? t("quickadd.todoN", { n: i + 1 }) : t("quickadd.todo") }));
}

export const chip = (icon, text, cls = "") => `<span class="qa-chip${cls}">${line(icon)}<span>${esc(text)}</span></span>`;

export function mount(root, { alive = () => true } = {}) {
  const choices = lists();
  if (!layout.cards().some((c) => /^(todo|shopping|notes|budget|calendar)$/.test(c.type) && !c.removed && !c.hidden)) return null;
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
  const preview = form.querySelector(".qa-preview");
  const pick = form.querySelector(".qa-list");
  // Until the working part is here the line shows as it was typed, with no day and its list: never a guess.
  const typed = () => {
    const title = text.value.replace(/\s+/g, " ").trim();
    if (title) preview.innerHTML = `<span class="qa-title" dir="auto">${esc(title)}</span><span class="qa-chips">${chip("calendar", t("quickadd.noDay"))}${choices[0] ? chip("list", choices[Number(pick.value)].name) : ""}</span>`;
    else preview.textContent = t("quickadd.hint");
    preview.classList.toggle("is-read", Boolean(title));
  };
  text.value = String(store.get(DRAFT, "") || "");
  if (text.value) typed();
  let live = null;
  let wired = false;
  const load = () => (live ||= import("./quickadd-live.js").then((m) => { m.wire(form, choices, { alive }); wired = true; }, (err) => { live = null; throw err; }));
  const touch = () => load().catch(() => {});
  for (const type of ["focusin", "pointerdown"]) form.addEventListener(type, touch, { once: true });
  // Typed words are kept and count as unsaved at once, also in the moment before the working part is here.
  text.addEventListener("input", () => {
    if (wired) return;
    store.set(DRAFT, text.value.trim() ? text.value : "");
    if (text.value.trim()) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    typed();
    touch();
  });
  // An Add or a dragged hour that comes first waits for the working part, then goes to it. Nothing is ever sent as a page form.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!wired) load().then(() => form.dispatchEvent(new Event("submit", { cancelable: true })), () => { preview.textContent = t("quickadd.notSaved"); });
  });
  form.holdHour = (hm) => { load().then(() => form.holdHour(hm), () => {}); };
  if (text.value) touch();
  return form;
}
