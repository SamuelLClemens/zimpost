// What Today ranks (ZP-TODAY-B): the open tasks of every to-do card and the events of the next 7 days (own events
// and the subscribed diaries), read through the same core handles the cards use. It writes only what the person
// does on Today: tick a task, add a task, move a task to tomorrow. Each write is the same operation the To-do card
// writes, so the card, the calendar and Today agree. Tonight is device state (store key "todaySnooze").
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import * as log from "./cal-log.js";
import * as calendar from "./calendar-sources.js";
import { HORIZON_DAYS } from "./today-rank.js";

const live = (type) => layout.cards().filter((c) => c.type === type && !c.removed && !c.hidden);
const pid = (card) => card.pieceId || `p-${card.cid}`;
const todoPiece = (id) => pieces.handle(id, "todo", "log");

// The to-do cards on this phone, as { pid, cid }.
export const todoCards = () => live("todo").map((c) => ({ pid: pid(c), cid: c.cid }));

async function readTasks() {
  const out = [];
  for (const c of live("todo")) {
    try {
      for (const t of log.fold((await todoPiece(pid(c)).read()) || log.emptyLog())) out.push({ id: t.id, pid: pid(c), text: t.text, due: t.due || "", time: t.time || "", done: Boolean(t.done) });
    } catch (err) { /* a damaged piece adds nothing here; the card shows its own message */ }
  }
  return out;
}

async function readOwnEvents() {
  const out = [];
  for (const c of live("calendar")) {
    try { out.push(...log.fold((await pieces.handle(pid(c), "calendar", "log").read()) || log.emptyLog())); }
    catch (err) { /* same */ }
  }
  return out;
}

// Calls paint({ tasks, events, failed, loading }) now and after every change of a to-do or calendar piece, a diary load and a return
// to the app. `alive` says whether Today is still on screen; the bind ends itself when it is not.
export function bind({ alive, paint }) {
  const st = { tasks: [], own: [], remote: [], failed: false, loading: calendar.sources().length > 0 };
  const out = () => { if (alive()) paint({ tasks: st.tasks, events: [...st.own, ...st.remote], failed: st.failed, loading: st.loading }); };
  const refresh = async () => { st.tasks = await readTasks(); st.own = await readOwnEvents(); out(); };
  const stops = [...live("todo"), ...live("calendar")].map((c) => pieces.watch(pid(c), () => { if (alive()) refresh(); }));
  const loadDiary = () => {
    if (!calendar.sources().length) return;
    const today = log.todayYmd();
    // From yesterday, so an event that runs past midnight still shows on the Dayline. A diary that did not load is said so.
    calendar.load(log.addDays(today, -1), log.addDays(today, HORIZON_DAYS), (snap) => { st.remote = Array.isArray(snap && snap.events) ? snap.events : []; st.failed = Boolean(snap && snap.notices && snap.notices.length); out(); }).catch(() => { st.failed = true; }).then(() => { st.loading = false; out(); });
  };
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); stops.forEach((s) => s && s()); return; }
    if (document.visibilityState === "visible") { refresh(); loadDiary(); }
  };
  document.addEventListener("visibilitychange", onVisible);
  refresh();
  loadDiary();
}

const change = (id, op) => todoPiece(id).update((cur) => log.append(cur || log.emptyLog(), op));
export const complete = (task) => change(task.pid, { op: "edit", id: task.id, patch: { done: true } });
// Undo of complete: the task is open again, as it was (the same edit, the other way).
export const reopen = (task) => change(task.pid, { op: "edit", id: task.id, patch: { done: false } });
export const isUnsaved = (task) => pieces.isUnsaved(task.pid);
export const moveTo = (task, due) => change(task.pid, { op: "edit", id: task.id, patch: { due } });

// Tonight: the task waits until 18:00 today. Old days are forgotten when a new one is saved.
export function snoozeMap() {
  const s = store.get("todaySnooze");
  return s && typeof s === "object" ? s : {};
}
export function snoozeTonight(task) {
  const today = log.todayYmd();
  const next = {};
  for (const [k, v] of Object.entries(snoozeMap())) if (v === today) next[k] = v;
  next[task.id] = today;
  store.set("todaySnooze", next);
}
