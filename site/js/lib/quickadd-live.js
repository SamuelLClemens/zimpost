// The working part of the quick add bar (ZP-QUICKADD-1 and 2): the live preview of what was read, the date, time and
// list fields, the dragged hour and saving. lib/quickadd.js draws the bar with the app; this file comes with the first
// touch of the bar, with a kept draft, or when the page is idle (ENG-1, boot budget). It adds one of five kinds
// (MP-5a, lib/add-kinds.js) to that card's own piece; it stores nothing else and sends nothing anywhere.
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import * as kinds from "./add-kinds.js";
import * as money from "./money.js";
import * as snack from "./snack.js";
import { onChange as onSaveState } from "./save-state.js";
import { lookup } from "./budget-data.js";
import { leadLabel } from "./reminders.js";
import * as log from "./cal-log.js";
import { t, d } from "./i18n.js";
import { esc } from "./dom.js";
import { line } from "./line-icons.js";
import { timeText, prefs } from "./fmt-tap.js";
import { chip, MAX, DRAFT } from "./quickadd.js";
import { ruleFor } from "./repeat.js";

// The reader of typed words loads with this file, not with the app (boot budget). Until it is here, and if it
// cannot load, the line is taken as typed: a title with no day and no time, never a guess.
let parser = null;
const asTyped = (text) => ({ title: String(text || "").replace(/\s+/g, " ").trim(), date: "", time: "", found: [], unsure: [] });
const parse = (text, now) => (parser ? parser(text, now) : asTyped(text));
const loadParser = () => import("./quickadd-parse.js").then((m) => { parser = m.parse; }, () => {});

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

const KIND = "draft.quickKind";       // the tapped kind, kept with the typed line
const WHO = "draft.quickWho";         // the name a task is promised to (MP-5b), kept the same way
const WHO_MAX = 60;

// The last add that reached memory only: a retry of the same words uses its id, and changed words replace it. It is
// held by the module, not by one drawing of the bar, and it lasts as long as the piece store's own memory does. It is
// dropped as soon as the piece is saved (the Retry button, the retry timer) or the line is emptied, so a saved item
// is never purged and the same words can be added again.
let pending = null;
let landed = () => {}; // the bar on screen says that a waiting add is saved now
let watching = false;
function settled() {
  if (!pending || pieces.isUnsaved(pending.pid)) return;
  const done = pending;
  pending = null;
  if (store.get(DRAFT) === done.typed) { store.set(DRAFT, ""); store.set(KIND, ""); if (done.who) store.set(WHO, ""); }
  landed(done);
}

const warn = (text) => `<span class="qa-warn">${line("help")}<span>${esc(text)}</span></span>`;
const repeatWords = (rule) => (rule.every === "day" ? t("td.everyDay") : t("td.everyWeek", { day: d(new Date(2027, 0, 3 + rule.day), { weekday: "long" }) }));
const errorText = (p) => (p.error ? t(`quickadd.err.${p.error}`, { cur: p.cur }) : "");

// What was read, before saving: the title, then a chip each for the kind and for everything that will be saved,
// also what nobody typed (the day, the reminder, the currency, the category "Other"). A part that was not read
// gets its own line, so a wrong guess is never saved quietly.
function previewHtml(p, listName, today) {
  const day = p.due ? chip("calendar", dayWords(p.due, today), " is-set") : chip("calendar", t("quickadd.noDay"));
  const time = p.time ? chip("clock", p.end ? t("cal.timeRange", { from: clockWords(p.time), to: clockWords(p.end) }) : clockWords(p.time), " is-set") : "";
  const again = p.repeat && p.kind === "task" && p.due ? chip("clock", repeatWords(ruleFor(p.repeat, p.due)), " is-set") : "";
  const who = p.who ? chip("check", t("td.promised", { who: p.who }), " is-set") : "";
  const parts = {
    task: () => [day, time, again, who, chip("list", listName)],
    event: () => [day, time, chip("clock", t("quickadd.remind", { lead: leadLabel(p.lead) }))],
    spending: () => [day, p.minor ? chip("coin", money.format(p.minor, p.cur), " is-set") : chip("coin", p.cur), chip("list", p.catName)],
    shopping: () => [],
    note: () => [],
  }[p.kind]();
  const chips = [chip(kinds.ICON[p.kind], t(`quickadd.kind.${p.kind}`), " qa-kindchip"), ...parts].join("");
  const unsure = p.unsure.length ? warn(t("quickadd.unsure", { part: quoted(p.unsure) })) : "";
  return `<span class="qa-title" dir="auto">${esc(p.title)}</span><span class="qa-chips">${chips}</span>${p.error ? warn(errorText(p)) : ""}${unsure}`;
}

let styles = null; // css/addbox.css, asked for once
function loadStyles() {
  return (styles ||= new Promise((done) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("../../css/addbox.css", import.meta.url).href;
    link.onload = done;
    link.onerror = () => { link.remove(); styles = null; done(); };
    document.head.appendChild(link);
  }));
}

// wire(form, choices, { alive }) makes the bar that quickadd.js drew work. `choices` are its task lists: { pid, name }.
export function wire(form, choices, { alive = () => true } = {}) {
  const text = form.querySelector(".qa-text");
  const date = form.querySelector(".qa-date");
  const clock = form.querySelector(".qa-time");
  const pick = form.querySelector(".qa-list");
  const preview = form.querySelector(".qa-preview");
  const fields = form.querySelector(".qa-fields");
  const live = kinds.liveKinds();
  let tapped = store.get(KIND, "") || ""; // the kind the person tapped; "" lets the words say
  let cats = [];
  let manual = false;     // the person set the date field by hand: the typed words no longer change it
  let manualTime = false; // the same for the time field
  let asked = "";         // the text whose unread part was already pointed out at Add: a second Add saves it as typed
  let busy = false;
  let held = "";          // the hour dragged to on the Dayline (ZP-RD2-2)
  let heldDay = "";       // and the day it was dragged to on
  let since = "";         // the clock when the typing began: an hour already past then is not used
  let touched = false;    // typed since this draw: an update waits (a restored draft is already on the device)

  const row = document.createElement("div");
  row.className = "qa-kinds";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", t("quickadd.kinds"));
  row.hidden = true; // until its styles are in
  row.innerHTML = live.map((k) => `<button class="qa-kind" type="button" data-kind="${k}" aria-pressed="false" aria-label="${esc(t(`quickadd.kind.${k}`))}" title="${esc(t(`quickadd.kind.${k}`))}">${line(kinds.ICON[k])}</button>`).join("");
  fields.prepend(row);
  const catBox = document.createElement("label");
  catBox.className = "sel";
  catBox.hidden = true;
  catBox.innerHTML = `<span class="sr-only">${esc(t("quickadd.category"))}</span><select class="f qa-cat"></select>`;
  fields.append(catBox);
  const cat = catBox.querySelector("select");
  const whoBox = document.createElement("label");
  whoBox.className = "qa-who";
  whoBox.innerHTML = `<span class="sr-only">${esc(t("quickadd.who"))}</span><input class="f qa-promise" type="text" maxlength="${WHO_MAX}" placeholder="${esc(t("quickadd.who"))}" enterkeyhint="done" dir="auto">`;
  fields.append(whoBox);
  const who = whoBox.querySelector("input");
  who.value = String(store.get(WHO, "") || "");
  loadStyles().then(() => { row.hidden = false; });

  const keep = () => {
    const typed = text.value.trim();
    store.set(DRAFT, typed ? text.value : "");
    store.set(WHO, who.value.trim() ? who.value : "");
    store.set(KIND, typed ? tapped : "");
  };
  const reading = () => {
    const { kind, body, prefixed } = kinds.resolve(text.value, tapped, live);
    const today = log.todayYmd();
    const base = { kind, body: body.trim(), title: body.replace(/\s+/g, " ").trim(), date: "", time: "", end: "", due: "", unsure: [], error: "", repeat: null, who: "" };
    if (kind === "shopping" || kind === "note") return base;
    if (kind === "spending") {
      const p = kinds.readSpend(body, { home: kinds.homeCurrency(), prefixed });
      const day = manual ? date.value : p.date;
      const chosen = cats.length ? lookup(cats, cat.value) : null;
      const catName = chosen ? chosen.label : t("quickadd.other");
      const error = p.error === "future" && manual ? "" : p.error;
      return { ...base, ...p, error, date: day || today, due: day || today, catName, cat: chosen ? chosen.id : "other", title: p.note || catName, unsure: manual ? [] : p.unsure };
    }
    const p = parse(body, new Date());
    // A field set by hand answers the doubt: the person has said which day or time they mean.
    const out = { ...base, ...p, date: manual ? date.value : p.date, time: manualTime ? clock.value : p.time, unsure: manual || manualTime ? [] : p.unsure };
    // The dragged hour fills in only a time nobody gave, for today, when it has not passed and nothing was left unread.
    if (held && heldDay === today && !manualTime && !out.time && !out.unsure.length && (!out.date || out.date === today) && held >= (since || log.hhmm(new Date()))) {
      out.time = held;
      if (kind === "event") out.date = today;
    }
    if (kind === "task") return { ...out, due: dueOf(out, today), who: who.value.replace(/\s+/g, " ").trim() };
    // An event needs a day that was read or set; it is never assumed.
    const lead = kinds.reminderLead();
    const item = kinds.eventItem(out.title, out.date, out.time, lead);
    // Events do not repeat from this box yet: say so instead of saving one day only.
    return { ...out, due: DAY.test(out.date) ? out.date : "", end: item.end, lead, error: out.repeat ? "repeatEvent" : "" };
  };
  const say = (msg) => { preview.textContent = msg; preview.classList.remove("is-read"); };
  // Which fields and which length belong to the kind.
  const dress = (kind) => {
    for (const b of row.children) b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
    const dated = kind === "task" || kind === "event" || kind === "spending";
    date.parentNode.hidden = !dated;
    clock.parentNode.hidden = kind !== "task" && kind !== "event";
    pick.parentNode.hidden = kind !== "task";
    catBox.hidden = kind !== "spending";
    whoBox.hidden = kind !== "task";
    text.maxLength = kind === "note" ? kinds.NOTE_LINE : MAX;
  };
  const refresh = () => {
    const p = reading();
    const typed = Boolean(text.value.trim());
    dress(p.kind);
    if ((typed || who.value.trim()) && touched) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    // Nothing typed, nothing filled in: a filled field would count as unsaved and hold back an update.
    if (!manual) date.value = typed ? p.due || p.date : "";
    if (!manualTime) clock.value = typed ? p.time : "";
    if (typed) preview.innerHTML = previewHtml(p, (choices[Number(pick.value)] || {}).name || "", log.todayYmd());
    else preview.textContent = t("quickadd.hint");
    preview.classList.toggle("is-read", typed);
    preview.classList.toggle("is-unsure", typed && p.unsure.length > 0);
  };
  const fillCats = () => kinds.categories().then((list) => {
    cats = list;
    const now = cat.value || "other";
    cat.innerHTML = list.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join("");
    cat.value = list.some((c) => c.id === now) ? now : "other";
    if (text.value.trim()) refresh();
  });
  const onText = () => { if (!text.value.trim()) pending = null; touched = true; keep(); since = text.value.trim() ? since || log.hhmm(new Date()) : ""; form.classList.remove("is-done", "is-asking"); refresh(); };
  text.addEventListener("input", onText);
  date.addEventListener("input", () => { touched = true; manual = Boolean(date.value); refresh(); });
  // Emptying the time field also lets go of the dragged hour.
  clock.addEventListener("input", () => { touched = true; manualTime = Boolean(clock.value); if (!clock.value) held = ""; refresh(); });
  who.addEventListener("input", () => { touched = true; keep(); form.classList.remove("is-done", "is-asking"); refresh(); });
  pick.addEventListener("change", refresh);
  cat.addEventListener("change", refresh);
  // A press on a kind keeps the cursor in the line: on a phone the fields would close before the tap lands.
  row.addEventListener("mousedown", (event) => event.preventDefault());
  row.addEventListener("click", (event) => {
    const b = event.target.closest("button[data-kind]");
    if (!b) return;
    const kind = b.dataset.kind;
    // A longer line only fits a note. It is never cut: the kind stays and the words stay.
    if (kind !== "note" && kinds.resolve(text.value, kind, live).body.trim().length > MAX) { say(t("quickadd.tooLong", { n: MAX })); return; }
    tapped = kind;
    keep();
    form.classList.remove("is-done", "is-asking");
    asked = "";
    if (kind === "spending") fillCats();
    refresh();
  });
  // The bar restored the draft itself. Words typed, or a field set, before this file came are taken up now.
  if (date.value || clock.value) { touched = true; manual = Boolean(date.value); manualTime = Boolean(clock.value); }
  if (live.includes("spending")) fillCats();
  dress(kinds.resolve(text.value, tapped, live).kind);
  if (form.dataset.dirty) onText(); else if (text.value || who.value || manual || manualTime) refresh();
  const ready = loadParser().then(() => { if (alive() && text.value.trim()) refresh(); });
  form.holdHour = (hm) => {
    held = HM.test(hm || "") && hm >= log.hhmm(new Date()) ? hm : "";
    heldDay = log.todayYmd();
    if (held && tapped !== "event" && tapped) tapped = "";
    refresh();
  };

  const submit = async () => {
    await ready;
    const typed = text.value;
    const p = reading();
    if (!p.title || (p.kind !== "spending" && !p.body)) { say(t("quickadd.empty")); text.focus(); return; }
    if (p.kind !== "note" && p.body.length > MAX) { say(t("quickadd.tooLong", { n: MAX })); text.focus(); return; }
    if (p.error) { say(errorText(p)); text.focus(); return; }
    // A part that was not read stops the first Add: the person sets it below, rewords it, or taps Add again to keep it as typed.
    if (p.unsure.length && asked !== typed) {
      asked = typed;
      refresh();
      const note = preview.querySelector(".qa-warn span:last-child");
      if (note) note.textContent = t("quickadd.unsureAsk", { part: quoted(p.unsure) });
      form.classList.add("is-asking");
      text.focus();
      return;
    }
    form.classList.remove("is-asking");
    // An event needs a day, and so does a promise: it is never assumed.
    if ((p.kind === "event" || p.who) && !p.due) { say(t("quickadd.needDay")); form.classList.remove("is-done"); text.focus(); return; }
    const today = log.todayYmd();
    const title = p.title.slice(0, p.kind === "note" ? kinds.NOTE_LINE : MAX);
    let value = { text: p.kind === "note" ? p.body : title };
    if (p.kind === "task") { value = { text: title, due: p.due, done: false }; if (HM.test(p.time || "")) value.time = p.time; if (p.repeat && p.due) value.repeat = ruleFor(p.repeat, p.due); if (p.who) value.promise = { who: p.who }; }
    if (p.kind === "event") value = kinds.eventItem(title, p.due, p.time, p.lead);
    if (p.kind === "spending") value = { kind: "exp", date: p.date, minor: p.minor, cur: p.cur, cat: p.cat, note: p.note, monthly: false };
    const list = p.kind === "task" ? choices[Number(pick.value)] || choices[0] : null;
    const pid = list ? list.pid : kinds.pidOf(kinds.cardOf(p.kind));
    const sig = JSON.stringify([p.kind, pid, value]);
    const where = t(`quickadd.kind.${p.kind}`);
    // Say where it went: the list, the day and the time (or that it has none), so the person sees it land.
    const when = p.due ? [dayWords(p.due, today, true), clockWords(value.time)].filter(Boolean).join(", ") : "";
    let msg = t("quickadd.added", { title, where });
    if (p.kind === "task") msg = p.due ? t("quickadd.addedTo", { title, list: list.name, day: when }) : t("quickadd.addedNoDate", { title, list: list.name });
    if (p.kind === "event") msg = t("quickadd.addedEvent", { title, day: when });
    if (p.kind === "spending") msg = t("quickadd.addedSpend", { amount: money.format(p.minor, p.cur), cat: p.catName, day: when });
    const short = title.length > 30 ? `${title.slice(0, 30)}...` : title;
    const words = { sig, pid, typed, who: p.who, msg, note: t("quickadd.added", { title: short, where }) };
    // Taken out before saving, so that the save's own notice does not answer for it a second time.
    const prior = pending;
    pending = null;
    const same = Boolean(prior) && prior.sig === sig;
    let done;
    try {
      // A changed line replaces what never reached the device, so the old words do not arrive beside the new ones.
      // Only that: what has been saved since stays.
      if (prior && !same && pieces.isUnsaved(prior.pid)) await prior.retract();
      const id = same ? prior.id : kinds.newId(p.kind);
      done = { ...(await kinds.add(p.kind, pid, value, id)), ...words, id };
    } catch (err) {
      pending = prior;
      say(t("quickadd.notSaved"));
      return;
    }
    // The same add again changed nothing this time: what it made the first time is what Undo takes back.
    if (same) done = { ...done, already: prior.already, undo: prior.undo, retract: prior.retract };
    if (!done.saved) {
      pending = done;
      say(t("quickadd.notSaved"));
      return;
    }
    if (!alive()) return;
    if (done.already) { say(t("quickadd.already", { title })); return; } // nothing changed: the words stay
    finish(done);
    text.focus();
  };

  // Clears the line it came from (never words typed since), says where it went and offers Undo.
  function finish(done) {
    if (text.value === done.typed) { text.value = ""; tapped = ""; manual = false; manualTime = false; since = ""; date.value = ""; clock.value = ""; asked = ""; cat.value = "other"; if (done.who) who.value = ""; keep(); form.classList.add("is-done"); }
    refresh();
    say(done.msg);
    snack.show(done.note, done.undo, { after: form });
  }
  landed = (done) => { if (alive() && !done.already) finish(done); };
  if (!watching) { watching = true; onSaveState(settled); }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return; // set before the first wait: two fast Enters save once
    busy = true;
    try { await submit(); } finally { busy = false; }
  });
}
