// Evening close (CLOSE-1): from 18:00 Today offers one "Close the day". Unfinished tasks move to tomorrow and the page
// becomes a still "day closed" picture with tomorrow's first plan, until midnight. Loads after the first paint (boot
// budget). The sums are in lib/close-plan.js. What moved, and from which day, is written on this phone before the first
// task moves (store key "device.dayClosed": day, task ids, days; no words), so Undo holds over a reload. A write that
// does not reach the device is taken back and said in words. Calm rules: nothing is counted up, nothing scolds.
import * as store from "./store.js";
import * as pieces from "./pieces.js";
import * as log from "./cal-log.js";
import * as postmark from "./postmark.js";
import { unfinished, merge, standing, moveLog, undoLog, firstOf } from "./close-plan.js";
import { whenText } from "./when-text.js";
import { addressOf } from "./sky-photo.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";

const KEY = "device.dayClosed";
const EVENING = 18; // the hour from which the day may be closed

// Today's record, or null: { day, open (the person looks at Today again), items: [{ id, pid, was, to }] }.
function record(today) {
  const v = store.get(KEY);
  return v && v.day === today && Array.isArray(v.items) ? v : null;
}

const change = async (pid, fn) => {
  await pieces.handle(pid, "todo", "log").update((cur) => fn(cur || log.emptyLog()));
  if (pieces.isUnsaved(pid)) throw new Error("not saved");
};
const byPid = (items) => [...new Set(items.map((x) => x.pid))].map((pid) => [pid, items.filter((x) => x.pid === pid)]);

export function mount({ root, host, alive, paint }) {
  let data = { tasks: [], events: [], loaded: false, failed: false };
  let panel = null;
  let note = "";  // one line under the button after an Undo
  let busy = false;

  const shut = () => {
    const today = log.todayYmd();
    const items = record(today)?.items || [];
    if (!panel) {
      panel = document.createElement("section");
      panel.className = "day-closed";
      panel.setAttribute("aria-labelledby", "dc-h");
      panel.setAttribute("data-no-units", "");
      panel.innerHTML = `<div class="dc-ring" aria-hidden="true"><img alt="" decoding="async" src="${esc(addressOf("night"))}"></div>
        <h2 id="dc-h" tabindex="-1">${esc(t("close.head"))}</h2><p class="dc-moved"></p>
        <p class="dc-lab">${esc(t("close.tomorrow"))}</p><p class="dc-next"><span class="dc-time"></span> <b dir="auto"></b></p><p class="dc-failed"></p>
        <div class="dc-acts"><button class="dc-btn" type="button" data-close="undo">${esc(t("postmark.undo"))}</button><button class="dc-btn" type="button" data-close="show">${esc(t("close.show"))}</button></div>`;
      panel.querySelector("img").addEventListener("error", (e) => e.target.remove()); // offline and not saved: the dark ring stays
      panel.addEventListener("click", tap);
      root.prepend(panel);
    }
    root.dataset.closed = "1";
    const q = (s) => panel.querySelector(s);
    const first = firstOf(data.tasks, data.events, log.addDays(today, 1));
    q(".dc-moved").textContent = items.length ? t("close.moved", { n: items.length }) : "";
    q(".dc-moved").hidden = !items.length;
    q("[data-close=undo]").hidden = !items.length;
    q(".dc-lab").hidden = !first;
    q(".dc-time").textContent = first ? whenText("", first.time, today) : "";
    // A title a person typed goes in as text, never as markup.
    q(".dc-next b").textContent = first ? first.title : data.loaded && !data.loading ? t("close.free") : "";
    q(".dc-failed").textContent = data.failed ? t("day.failed") : "";
  };

  const offer = () => {
    const today = log.todayYmd();
    const evening = new Date().getHours() >= EVENING;
    host.hidden = !evening;
    if (!evening || !data.loaded) return;
    const n = unfinished(data.tasks, today).length;
    const words = note || (n ? t("close.will", { n }) : t("close.none"));
    if (!host.firstChild) host.innerHTML = `<button class="btn" type="button" data-close="day">${esc(t("close.day"))}</button><p class="nx-hint" role="status"></p>`;
    const p = host.querySelector("p");
    if (p.textContent !== words) p.textContent = words;
  };

  function sync(next) {
    if (!alive()) return;
    if (next) data = next;
    const rec = record(log.todayYmd());
    if (rec && !rec.open) { shut(); return; }
    panel?.remove();
    panel = null;
    delete root.dataset.closed;
    offer();
  }

  async function close() {
    const today = log.todayYmd();
    if (new Date().getHours() < EVENING) { paint(); return; } // a page left open past midnight
    const to = log.addDays(today, 1);
    const items = unfinished(data.tasks, today).map((x) => ({ ...x, to }));
    const before = store.get(KEY);
    const earlier = standing(data.tasks, record(today)?.items || []);
    const done = [];
    const moved = [];
    try {
      if (!store.set(KEY, { day: today, open: true, items: merge(earlier, items) })) throw new Error("not saved");
      for (const [pid, mine] of byPid(items)) {
        done.push([pid, mine]);
        let ids = [];
        await change(pid, (cur) => {
          const next = moveLog(cur, mine, to);
          ids = next.ops.slice(cur.ops?.length || 0).map((op) => op.id); // a task changed since the page read it stays
          return next;
        });
        moved.push(...mine.filter((x) => ids.includes(x.id)));
      }
      if (!store.set(KEY, { day: today, open: false, items: merge(earlier, moved) })) throw new Error("not saved");
    } catch (err) {
      for (const [pid, mine] of done) {
        try { await change(pid, (cur) => undoLog(cur, mine).log); } catch (again) { /* kept in memory; the bar says it was not saved */ }
      }
      store.set(KEY, before || {});
      paint();
      postmark.fail(t("close.failed"));
      return;
    }
    note = "";
    paint();
    window.scrollTo(0, 0);
    panel?.querySelector("h2").focus({ preventScroll: true });
  }

  async function undo() {
    const today = log.todayYmd();
    let kept = 0;
    try {
      for (const [pid, mine] of byPid(record(today)?.items || [])) {
        let found = 0;
        await change(pid, (cur) => { const r = undoLog(cur, mine); found = r.kept; return r.log; });
        kept += found;
      }
      if (!store.set(KEY, {})) throw new Error("not saved");
    } catch (err) {
      postmark.fail(t("close.undoFailed"));
      return;
    }
    note = kept ? t("close.kept") : t("close.undone");
    paint();
    host.querySelector("button")?.focus({ preventScroll: true });
  }

  // Back to Today with the plans where the close put them. Closing again keeps the Undo.
  function show() {
    const today = log.todayYmd();
    const rec = record(today);
    if (rec) store.set(KEY, { ...rec, open: true });
    note = "";
    paint();
    host.querySelector("button")?.focus({ preventScroll: true });
  }

  async function tap(event) {
    const el = event.target.closest("button[data-close]");
    if (!el || busy) return;
    busy = true;
    try { await { day: close, undo, show }[el.dataset.close](); } finally { busy = false; }
  }
  host.addEventListener("click", tap);
  return { sync };
}
