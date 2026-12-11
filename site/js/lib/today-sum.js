// The Today summary (ZP-UI3): one sentence built from counts, and the "Next up" tile. Reads the to-do piece
// and the calendar capability through the same core handles the cards use; it stores nothing.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";
import * as calendar from "./calendar-sources.js";
import { t } from "./i18n.js";
import { timeText, prefs } from "./fmt-tap.js";

// The next thing in the diary: a timed event later today, else an all-day event today. null when none.
// events are { date, time, allDay, title } (calendar-sources).
export function nextToday(events, now) {
  const today = log.ymd(now);
  const hm = log.hhmm(now);
  const list = (Array.isArray(events) ? events : []).filter((e) => e && typeof e.title === "string" && e.title && e.date === today);
  const timed = list.filter((e) => !e.allDay && e.time && e.time >= hm).sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))[0];
  if (timed) return { title: timed.title, time: timed.time };
  const all = list.find((e) => e.allDay);
  return all ? { title: all.title, time: "" } : null;
}

// Pure: the sentence from counts. open and due are numbers or null (null: no to-do card); next from nextToday.
export function sentence({ next, open, due }) {
  const parts = [];
  if (next) parts.push(t(next.time ? "today.next" : "today.nextAllDay", { title: next.title, time: next.time }));
  if (open) parts.push(due ? t("today.tasksDue", { n: open, due }) : t("today.tasksOpen", { n: open }));
  return parts.length ? parts.join(" ") : t("today.clear");
}

// Counts of open and due tasks over every live to-do card.
export async function taskCounts(now = new Date()) {
  const today = log.ymd(now);
  let open = 0, due = 0, any = false;
  for (const card of layout.cards()) {
    if (card.type !== "todo" || card.removed || card.hidden) continue;
    any = true;
    const pid = card.pieceId || `p-${card.cid}`;
    try {
      const items = log.fold((await pieces.handle(pid, "todo", "log").read()) || log.emptyLog()).filter((x) => !x.done);
      open += items.length;
      due += items.filter((x) => x.due && x.due <= today).length;
    } catch (err) { /* a damaged piece counts as no tasks here; the card shows its own message */ }
  }
  return { open: any ? open : null, due };
}

// Draws the sentence into `el` and the tile into `tile`, and repaints when a to-do piece or the diary changes.
// `alive` says whether the page is still on screen.
export function bind({ el, tile, alive }) {
  const st = { next: null, open: null, due: 0, loaded: false };
  const paint = () => {
    if (!alive()) return;
    el.textContent = sentence(st);
    if (!tile) return;
    const n = st.next;
    tile.hidden = !n;
    if (!n) return;
    const full = t("today.nextFull", { title: n.title, time: n.time || t("today.allDay") });
    tile.setAttribute("title", full);
    tile.setAttribute("aria-label", full);
    const shown = n.time ? timeText(+n.time.slice(0, 2), +n.time.slice(3, 5), prefs().clock) : t("today.allDay");
    tile.querySelector(".tile-num").textContent = shown;
    tile.querySelector(".tile-label").textContent = n.title;
  };
  const refresh = async () => {
    const c = await taskCounts();
    st.open = c.open; st.due = c.due;
    paint();
  };
  const stops = [];
  for (const card of layout.cards()) {
    if (card.type === "todo" && !card.removed) stops.push(pieces.watch(card.pieceId || `p-${card.cid}`, () => { if (alive()) refresh(); }));
  }
  const loadDiary = () => {
    if (!calendar.sources().length) return;
    const today = log.todayYmd();
    calendar.load(today, log.addDays(today, 1), (snap) => {
      st.next = nextToday(snap && snap.events, new Date());
      paint();
    }).catch(() => {});
  };
  paint();
  refresh();
  loadDiary();
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); stops.forEach((s) => s && s()); return; }
    if (document.visibilityState === "visible") { refresh(); loadDiary(); }
  };
  document.addEventListener("visibilitychange", onVisible);
}
