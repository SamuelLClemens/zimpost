// One bar place (ZP-BAR1). Every bar that sits above the tab bar (Not saved, Save failed, the Postmark, Update ready,
// Due, Back up) claims this place with its own element. Only the bar of the highest rank is shown; the others wait, hidden, and
// follow when it leaves. The element keeps its own words and buttons; this file only decides which one is visible.
// A bar that is waiting gets a "bar:hold" event (stop its own timer) and gets "bar:show" when its turn comes.
const RANK = { save: 1, rolled: 1.5, fail: 2, done: 3, update: 4, due: 5, backup: 6 };
const bars = new Map(); // id -> element

function top() {
  let best = null;
  for (const id of bars.keys()) if (!best || RANK[id] < RANK[best]) best = id;
  return best;
}

// The page keeps room under its end as tall as the bar on show (app.css reads --bar-room), so the last
// things on every screen can still be scrolled clear of it.
let watched = null;
const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(() => room()) : null;

function room() {
  const style = typeof document === "object" && document.documentElement && document.documentElement.style;
  if (!style) return;
  const h = watched ? watched.offsetHeight : 0;
  if (h) style.setProperty("--bar-room", `calc(${h}px + var(--sp-3))`);
  else style.removeProperty("--bar-room");
}

function watch(el) {
  if (el !== watched && sizes) {
    sizes.disconnect();
    if (el) sizes.observe(el);
  }
  watched = el;
  room();
}

function sync() {
  const shown = top();
  for (const [id, el] of bars) {
    const hide = id !== shown;
    if (el.hidden === hide) continue;
    el.hidden = hide;
    el.dispatchEvent(new CustomEvent(hide ? "bar:hold" : "bar:show"));
  }
  watch(shown ? bars.get(shown) : null);
}

// Claims the place for `el` under `id` (one of save, rolled, fail, done, update, due, backup). A second claim under the same id
// replaces the first.
export function claim(id, el) {
  if (!(id in RANK)) throw new Error(`unknown bar: ${id}`);
  const old = bars.get(id);
  if (old && old !== el) old.classList.remove("bar-card");
  el.classList.add("bar-card");
  el.dataset.bar = id;
  bars.set(id, el);
  // A new element starts hidden when a higher bar is up; sync decides (hidden is forced first so it never flashes).
  el.hidden = true;
  sync();
  if (!el.hidden) el.dispatchEvent(new CustomEvent("bar:show"));
}

// Gives the place back (the bar left, or the thing it announced is over).
export function free(id, el) {
  if (el && bars.get(id) !== el) return;
  const gone = bars.get(id);
  bars.delete(id);
  if (gone) gone.hidden = true; // a bar that stays in the page (Not saved, Update ready) is put away
  sync();
}
