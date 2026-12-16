// The Today summary (ZP-UI3): one sentence built from counts, and the "Next up" tile. Reads the to-do piece
// and the calendar capability through the same core handles the cards use; it stores nothing.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";
import * as calendar from "./calendar-sources.js";
import * as rem from "./reminders.js";
import { t } from "./i18n.js";
import { timeText, prefs } from "./fmt-tap.js";

// The next thing in the diary: a timed event later today, else an all-day event today. null when none.
// events are { date, time, allDay, title } (calendar-sources).
function nextToday(events, now) {
  const today = log.ymd(now);
  const hm = log.hhmm(now);
  const list = (Array.isArray(events) ? events : []).filter((e) => e && typeof e.title === "string" && e.title && e.date === today);
  const timed = list.filter((e) => !e.allDay && e.time && e.time >= hm).sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))[0];
  if (timed) return { title: timed.title, time: timed.time };
  const all = list.find((e) => e.allDay);
  return all ? { title: all.title, time: "" } : null;
}

// Pure: the sentence from counts. open and due are numbers or null (null: no to-do card); next from nextToday;
// up is the "Coming up" count (own events with a reminder in the next 7 days, as the Calendar card lists them).
export function sentence({ next, open, due, up, weather }) {
  const parts = [];
  if (weather) parts.push(t("today.weather", { text: weather }));
  if (next) parts.push(t(next.time ? "today.next" : "today.nextAllDay", { title: next.title, time: next.time }));
  if (open) parts.push(due ? t("today.tasksDue", { n: open, due }) : t("today.tasksOpen", { n: open }));
  if (up) parts.push(t("today.comingUp", { n: up }));
  return parts.length ? parts.join(" ") : t("today.clear");
}

// Counts of open and due tasks over every live to-do card.
async function taskCounts(now = new Date()) {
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

// Own events of every live Calendar card (read only; the card keeps them in its own log piece).
async function ownEvents() {
  const out = [];
  for (const card of layout.cards()) {
    if (card.type !== "calendar" || card.removed || card.hidden) continue;
    try { out.push(...log.fold((await pieces.handle(card.pieceId || `p-${card.cid}`, "calendar", "log").read()) || log.emptyLog())); }
    catch (err) { /* a damaged piece adds nothing here; the card shows its own message */ }
  }
  return out;
}

// Draws the sentence into `el` and the tile into `tile`, and repaints when a to-do piece or the diary changes.
// `alive` says whether the page is still on screen.
// The ready line of a card's folded header (cards.js sets data-ready only on a real reading), or "".
const readLine = (stack, type) => {
  const el = stack && stack.querySelector(`.wcard[data-type="${type}"] .wcard-sum[data-ready]`);
  return el ? el.textContent.trim() : "";
};

export function bind({ el, tile, alive, stack }) {
  const st = { weather: "", next: null, open: null, due: 0, up: 0, own: [], remote: [], loaded: false };
  const pick = () => { st.weather = readLine(stack, "weather"); st.next = nextToday([...st.own, ...st.remote], new Date()); st.up = rem.upcoming(st.own, 7).length; };
  const paint = () => {
    if (!alive()) return;
    pick();
    el.textContent = sentence(st);
    delete el.dataset.wx;
    // The weather clause goes first to stay: when it would make the sentence a third line (a wide font, large
    // letters), it is left out, so the first to-do keeps its place above the fold.
    if (st.weather) {
      const line = parseFloat(getComputedStyle(el).lineHeight) || 0;
      if (line && el.getBoundingClientRect().height > line * 2.2) { el.textContent = sentence({ ...st, weather: "" }); el.dataset.wx = "dropped"; }
    }
    if (!tile) return;
    const fine = tile.querySelector(".tile-fine");
    if (fine) { fine.textContent = st.up ? t("today.comingUp", { n: st.up }) : ""; fine.hidden = !st.up; }
    const n = st.next;
    tile.hidden = !n && !st.up;
    if (!n) { // nothing more today, but reminders are coming: the tile still shows the count
      tile.querySelector(".tile-num").textContent = String(st.up);
      tile.querySelector(".tile-label").textContent = t("today.comingUp", { n: st.up });
      if (fine) fine.hidden = true;
      return;
    }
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
    st.own = await ownEvents();
    paint();
  };
  const stops = [];
  for (const card of layout.cards()) {
    if ((card.type === "todo" || card.type === "calendar") && !card.removed) stops.push(pieces.watch(card.pieceId || `p-${card.cid}`, () => { if (alive()) refresh(); }));
  }
  const loadDiary = () => {
    if (!calendar.sources().length) return;
    const today = log.todayYmd();
    calendar.load(today, log.addDays(today, 1), (snap) => {
      st.remote = Array.isArray(snap && snap.events) ? snap.events : [];
      paint();
    }).catch(() => {});
  };
  paint();
  refresh();
  loadDiary();
  if (stack && typeof MutationObserver === "function") {
    // A weather reading arrives after the page is drawn: say it in the sentence too.
    const mo = new MutationObserver(() => { if (!alive()) { mo.disconnect(); return; } if (st.weather !== readLine(stack, "weather")) paint(); });
    mo.observe(stack, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-ready"] });
  }
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); stops.forEach((s) => s && s()); return; }
    if (document.visibilityState === "visible") { refresh(); loadDiary(); }
  };
  document.addEventListener("visibilitychange", onVisible);
}
