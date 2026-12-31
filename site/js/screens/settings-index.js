// Settings overview (ZP-UI7): grouped rows in look D, each with its current value, and a search box that
// filters the rows (and the sections they open) by their visible label text. The search reads label text
// only (and the name of a switch inside a section): no stored value is ever matched, nothing is sent, nothing is written to storage, and the typed
// text goes nowhere but the field (it only marks the page as holding unsaved text, so an update waits).
// A row that belongs to a secret (the app key, a calendar link) shows only "Set" or "Not set".
import * as places from "../lib/places.js";
import * as layout from "../lib/layout.js";
import * as store from "../lib/store.js";
import * as cals from "../lib/cal-list.js";
import * as secrets from "../lib/secrets.js";
import { esc } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { t } from "../lib/i18n.js";
import { lookName } from "./settings-look.js";
import { skyName } from "./settings-sky.js";
import { watchKept } from "../lib/storage-card.js";

// id: the section the row opens. group picks the chip colour. value() is read at draw time.
const ROWS = [
  { id: "places", group: "home", icon: "partly", label: "settings.places", value: () => { const n = places.list().length; return n ? t("settings.vPlaces", { n }) : t("settings.vNone"); } },
  { id: "look", group: "home", icon: "glance", label: "settings.look", also: "settings.sunDark", value: lookName },
  { id: "skypic", group: "home", icon: "moon", label: "settings.sky", value: skyName },
  { id: "whatshows", group: "home", icon: "tasks", label: "settings.whatShows", value: () => { const all = layout.cards().filter((c) => !c.removed); return t("settings.vShown", { shown: all.filter((c) => !c.hidden).length, total: all.length }); } },
  { id: "quiz-card", group: "home", icon: "calm", label: "settings.quiz", value: () => { const s = (store.get("quiz") || {}).state; return t(s === "done" ? "settings.vDone" : s === "skipped" ? "settings.vSkipped" : "settings.vNotTaken"); } },
  { id: "calendars", group: "today", icon: "calendar", label: "settings.calendars", value: () => { const all = cals.list(); return all.length ? t("settings.vShown", { shown: all.filter((c) => c.enabled).length, total: all.length }) : t("settings.vNone"); } },
  { id: "calendars", group: "today", icon: "days", label: "settings.calLinks", secret: true, value: () => (cals.list().some((c) => c.kind !== "google" && secrets.link(c.id)) ? t("settings.vSet") : t("settings.vNotSet")) },
  { id: "backup", group: "money", icon: "note", label: "settings.backup", value: () => t("settings.vFile") },
  { id: "persist-card", group: "money", icon: "stocks", label: "settings.storage", value: () => t("settings.vChecking") },
  { id: "appkey", group: "world", icon: "tools", label: "settings.appKey", secret: true, value: () => (secrets.appKey() ? t("settings.vSet") : t("settings.vNotSet")) },
];
const GROUPS = [["home", "settings.gHome"], ["today", "settings.gCalendar"], ["money", "settings.gData"], ["world", "settings.gAccess"]];

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function rowHtml(r, i) {
  return `<li class="set-li" data-row="${i}"><button type="button" class="set-row" data-go="${esc(r.id)}" data-group="${esc(r.group)}">
    <span class="set-chip" aria-hidden="true">${icon(r.icon)}</span>
    <span class="set-label">${esc(t(r.label))}</span>
    <span class="set-value" dir="auto">${esc(r.value())}</span>
    <span class="set-chev" aria-hidden="true"></span></button></li>`;
}

// The words of every row, for app search (ZP-SEARCH1). Labels only: a value is never returned.
export function settingsRows() {
  return ROWS.map((r) => ({ id: r.id, label: t(r.label) }));
}

export function indexHtml() {
  const groups = GROUPS.map(([g, key]) => {
    const rows = ROWS.map((r, i) => [r, i]).filter(([r]) => r.group === g);
    return `<section class="set-group" data-g="${g}"><h2 class="set-gh">${esc(t(key))}</h2><ul class="set-list">${rows.map(([r, i]) => rowHtml(r, i)).join("")}</ul></section>`;
  }).join("");
  return `<div class="set-find" role="search">
      <label for="set-q" class="sr-only">${esc(t("settings.searchLabel"))}</label>
      <input id="set-q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" maxlength="40" placeholder="${esc(t("settings.searchHint"))}">
      <button type="button" class="btn-quiet set-clear" hidden>${esc(t("settings.clear"))}</button>
    </div>
    <p class="hint set-none" role="status" hidden>${esc(t("settings.noMatch"))}</p>
    <div class="set-groups">${groups}</div>`;
}

export function bindIndex(root) {
  const box = root.querySelector("#set-q");
  if (!box) return;
  const find = root.querySelector(".set-find");
  const clear = root.querySelector(".set-clear");
  const none = root.querySelector(".set-none");
  const items = [...root.querySelectorAll(".set-li")].map((li) => ({ li, row: ROWS[Number(li.dataset.row)] }));
  const cards = new Map();
  for (const r of ROWS) { const c = root.querySelector("#" + r.id); if (c) { c.dataset.find = "1"; cards.set(r.id, c); } }

  const apply = () => {
    const q = norm(box.value);
    const open = new Set();
    let seen = 0;
    for (const { li, row } of items) {
      const hit = !q || [row.label, row.also].some((k) => k && norm(t(k)).includes(q));
      li.hidden = !hit;
      if (hit) { open.add(row.id); seen++; }
    }
    for (const g of root.querySelectorAll(".set-group")) g.hidden = !g.querySelector(".set-li:not([hidden])");
    for (const [id, c] of cards) c.hidden = !open.has(id);
    none.hidden = seen > 0;
    clear.hidden = !box.value;
    if (box.value.trim()) find.dataset.dirty = "1"; else delete find.dataset.dirty;
  };
  box.addEventListener("input", apply);
  box.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.value) { e.preventDefault(); box.value = ""; apply(); } });
  clear.addEventListener("click", () => { box.value = ""; apply(); box.focus(); });

  root.querySelector(".set-groups").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    const card = b && cards.get(b.dataset.go);
    if (!card) return;
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    const head = card.querySelector("h2");
    if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
  });

  // Values are drawn again whenever a section changes (a place added, a card hidden, a key saved).
  let persisted = t("settings.vChecking");
  const paintAll = () => items.forEach(({ li, row }) => { li.querySelector(".set-value").textContent = row.id === "persist-card" ? persisted : row.value(); });
  let queued = 0;
  const later = () => { clearTimeout(queued); queued = setTimeout(paintAll, 0); };
  if (typeof MutationObserver === "function") {
    const watch = new MutationObserver(later);
    for (const c of cards.values()) if (c.id !== "persist-card") watch.observe(c, { childList: true, subtree: true, characterData: true });
  }
  try { secrets.ready().then(paintAll, () => {}); } catch (err) { /* the rows keep what they show */ }
  const known = (text) => { persisted = text; paintAll(); };
  const VALUES = { yes: "settings.vKept", no: "settings.vNotKept", unknown: "settings.vUnknown" };
  watchKept((a) => known(t(VALUES[a])));
}
