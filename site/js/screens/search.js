// App search (ZP-SEARCH1): one box over notes, events, tasks, shopping items, cards and settings.
// Local only: the words typed are matched on this phone against what is stored here (lib/search-index.js),
// nothing is sent and the query is kept nowhere but the field (it marks the page as holding unsaved
// text, so an update waits). Taken from the leaders: Google Calendar's search lists events by date with
// the upcoming ones first; Apple Notes marks the matching words in a short snippet under each title and
// keeps one box with a Clear button. Each result opens its card's own page at the thing itself (FIND-1).
import { collect } from "../lib/search-index.js";
import { open as openItem } from "../lib/open-item.js";
import { rank, words, snippet } from "../lib/search-match.js";
import { dateOf } from "../lib/cal-log.js";
import { esc } from "../lib/dom.js";
import { t, d, n } from "../lib/i18n.js";
import { timeText, prefs } from "../lib/fmt-tap.js";

const KINDS = ["note", "event", "task", "shopping", "card", "setting"];
const SHOWN = 6;

const marked = (segs) => segs.map((s) => (s.hit ? `<mark>${esc(s.text)}</mark>` : esc(s.text))).join("");

function subOf(it) {
  if (it.kind === "event") {
    const day = it.date ? d(dateOf(it.date), { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
    return [day, it.allDay || !it.time ? "" : it.time].filter(Boolean).join(" ");
  }
  if (it.kind === "task") {
    if (it.done) return t("search.done");
    if (!it.due) return "";
    const date = d(dateOf(it.due), { day: "numeric", month: "short" });
    const time = /^\d{2}:\d{2}$/.test(it.time || "") ? timeText(+it.time.slice(0, 2), +it.time.slice(3, 5), prefs().clock) : "";
    return time ? t("search.dueAt", { date, time }) : t("search.due", { date });
  }
  if (it.kind === "note") return it.when ? t("search.edited", { date: d(new Date(it.when), { day: "numeric", month: "short", year: "numeric" }) }) : "";
  return "";
}

function rowHtml(it, ws) {
  const sub = subOf(it);
  // A body hit shows its context; a note's title is its first line, so the snippet starts after it.
  const body = it.body && ws.length ? snippet(it.kind === "note" ? it.body.split("\n").slice(1).join(" ") || it.body : it.body, ws) : [];
  const href = it.cid ? `/c/${it.cid}` : it.page;
  const at = it.id ? ` data-cid="${esc(it.cid)}" data-id="${esc(it.id)}" data-card="${esc(it.card || "")}" data-date="${esc(it.date || "")}"` : "";
  return `<li><a class="sr-row" href="#${esc(href)}" data-kind="${esc(it.kind)}"${at}>
    <span class="sr-title" dir="auto">${marked(snippet(it.title, ws, 90))}</span>
    ${sub ? `<span class="sr-sub hint" dir="auto">${esc(sub)}</span>` : ""}
    ${body.length ? `<span class="sr-snip hint" dir="auto">${marked(body)}</span>` : ""}</a></li>`;
}

export function render(root) {
  root.dataset.screen = "search";
  root.innerHTML = `<h2 class="sr-h">${esc(t("shell.search"))}</h2>
    <div class="set-find" role="search">
      <label for="sr-q" class="sr-only">${esc(t("search.label"))}</label>
      <input id="sr-q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" maxlength="80" placeholder="${esc(t("search.hint"))}">
      <button type="button" class="btn-quiet set-clear" hidden>${esc(t("settings.clear"))}</button>
    </div>
    <p class="hint sr-note">${esc(t("search.local"))}</p>
    <p class="hint sr-status" role="status">${esc(t("search.loading"))}</p>
    <div class="sr-groups"></div>`;
  const box = root.querySelector("#sr-q");
  const clear = root.querySelector(".set-clear");
  const status = root.querySelector(".sr-status");
  const out = root.querySelector(".sr-groups");
  const find = root.querySelector(".set-find");
  const open = new Set();
  let items = null;
  let drawn = "";
  // Rows are replaced only when they differ, so a tap during the re-read on return is not lost.
  const draw = (html) => { if (html !== drawn) out.innerHTML = drawn = html; };

  const paint = () => {
    const q = box.value;
    const ws = words(q);
    clear.hidden = !box.value;
    if (box.value.trim()) find.dataset.dirty = "1"; else delete find.dataset.dirty;
    if (items === null) return;
    if (!ws.length) { draw(""); status.textContent = t("search.empty"); return; }
    const hits = rank(items, q);
    if (!hits.length) { draw(""); status.textContent = t("search.none"); return; }
    // Events keep the calendar's order (upcoming first); the other kinds keep the best match first.
    const html = KINDS.map((k) => {
      const all = hits.filter((x) => x.kind === k);
      if (k === "event") all.sort((a, b) => a.sort - b.sort);
      if (!all.length) return "";
      const more = all.length > SHOWN;
      const list = more && !open.has(k) ? all.slice(0, SHOWN) : all;
      return `<section class="sr-group" data-k="${k}"><h3 class="sr-gh">${esc(t(`search.g.${k}`))} <span class="hint">${esc(n(all.length))}</span></h3>
        <ul class="sr-list">${list.map((it) => rowHtml(it, ws)).join("")}</ul>
        ${more ? `<button type="button" class="btn-quiet sr-more" data-k="${k}">${esc(open.has(k) ? t("search.fewer") : t("search.all", { n: all.length }))}</button>` : ""}</section>`;
    }).join("");
    draw(html);
    status.textContent = t("search.count", { n: hits.length });
  };

  box.addEventListener("input", paint);
  box.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.value) { e.preventDefault(); box.value = ""; paint(); } });
  clear.addEventListener("click", () => { box.value = ""; paint(); box.focus(); });
  out.addEventListener("click", (e) => {
    const row = e.target.closest(".sr-row[data-id]");
    if (row) openItem({ ...row.dataset });
    const b = e.target.closest(".sr-more");
    if (!b) return;
    if (open.has(b.dataset.k)) open.delete(b.dataset.k); else open.add(b.dataset.k);
    paint();
    const again = out.querySelector(`.sr-more[data-k="${b.dataset.k}"]`);
    if (again) again.focus({ preventScroll: true });
  });
  const load = () => collect().then((all) => { items = all; paint(); }, () => { items = []; paint(); });
  // A page holding typed words is kept while another tab is open: read the phone again on the way back, so a
  // deleted or newly private thing is not listed from memory.
  const back = () => {
    if (!root.isConnected) removeEventListener("hashchange", back);
    else if (location.hash === "#/search") load();
  };
  addEventListener("hashchange", back);
  return load();
}
