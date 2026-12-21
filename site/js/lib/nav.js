// Shell navigation (ZP-UI2): the five tabs, the route check, and one page host per route.
// A page that holds unsaved typed text is kept (hidden) when the person switches tab and shown again
// as it was; a clean page is drawn fresh on each visit. Nothing here touches storage.
import { t } from "./i18n.js";

export const TABS = ["/", "/news", "/calendar", "/lists", "/more"];
// Settings is reached from More, so More stays marked there.
const TAB_OF = { "/settings": "/more", "/bin": "/more" };
const TITLES = { "/": "shell.today", "/news": "shell.news", "/calendar": "shell.calendar", "/lists": "shell.lists",
  "/more": "shell.more", "/settings": "shell.settings", "/bin": "shell.bin", "/search": "shell.search", "/quiz": "shell.today",
  "/missing": "shell.notFoundTitle" };

// A card page is "#/c/<card id>"; ids are made by the layout (c-weather, c-todo-2) and nothing else is accepted.
export const cardId = (path) => { const m = /^\/c\/([A-Za-z0-9_-]{1,40})$/.exec(String(path)); return m ? m[1] : null; };

// The hash is outside input: an empty hash or "/" is Today, a short "/word" that is a known route or a card page
// "/c/<id>" is used, and anything else is "/missing", which says so in words (ZP-RD1).
export function validPath(hash, known) {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw || raw === "/") return "/";
  if (raw.length <= 48 && cardId(raw)) return raw;
  return raw.length <= 24 && /^\/[a-z]*$/.test(raw) && known.includes(raw) ? raw : "/missing";
}

const FIELDS = "input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=button]):not([type=submit]), textarea";
export function unsaved(host) {
  if (host.dataset.dirty === "1" || host.querySelector("[data-dirty='1']")) return true;
  return [...host.querySelectorAll(FIELDS)].some((el) => el.value !== "" && el.value !== el.defaultValue);
}

const hosts = new Map();
export const anyUnsaved = () => [...hosts.values()].some(unsaved);

// Shows the host of `path`. A page with unsaved text is kept as it is (fresh: false); otherwise a new host is
// made and the caller draws into it (fresh: true). Other pages are hidden, or dropped when they are clean.
export function enter(root, path) {
  for (const [p, h] of [...hosts]) {
    if (p === path) continue;
    if (unsaved(h)) h.hidden = true; else { h.remove(); hosts.delete(p); }
  }
  const old = hosts.get(path);
  if (old && unsaved(old)) { old.hidden = false; return { host: old, fresh: false }; }
  if (old) old.remove();
  const host = document.createElement("div");
  host.className = "page";
  host.dataset.path = path;
  root.appendChild(host);
  hosts.set(path, host);
  return { host, fresh: true };
}

// Marks the open tab (aria-current) and the page title for screen readers; `move` sends focus to the heading.
export function mark(path, host, move) {
  const open = TAB_OF[path] || (cardId(path) ? "/" : path);
  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === open || a.dataset.nav === path) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.body.dataset.route = path;
  const title = document.getElementById("page-title");
  if (title) title.textContent = t(TITLES[path] || (cardId(path) ? "shell.cardPage" : "shell.today"));
  if (!move) return;
  const target = (host && host.querySelector("h1, h2")) || title;
  if (target) { if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: false }); }
}
