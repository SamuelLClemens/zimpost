// Zimpost router (at most 300 lines). Screens live in js/screens/, helpers in js/lib/.
import { initUpdates } from "./lib/update.js";
import { initSaveBar } from "./lib/save-bar.js";
import { isPending } from "./lib/save-state.js";
import { render as today } from "./screens/today.js";
import { render as settings } from "./screens/settings.js";
import { render as quiz } from "./screens/quiz.js";
import * as store from "./lib/store.js";
import { watchCss } from "./lib/dom.js";

export const APP_NAME = "Zimpost";
const routes = { "/": today, "/settings": settings, "/quiz": quiz };
const root = document.getElementById("screen");
watchCss(root);

function current() {
  const path = location.hash.replace(/^#/, "") || "/";
  return Object.hasOwn(routes, path) ? path : "/";
}

function route() {
  const path = current();
  // A fresh install runs the quiz once (store.quiz.state is "pending" until it is finished or skipped).
  if (path === "/" && (store.get("quiz") || {}).state === "pending") { location.hash = "#/quiz"; return; }
  // A screen that throws must not leave a blank page.
  const failed = () => {
    root.innerHTML = '<section class="card"><p class="wcard-note" role="alert">This page could not load.</p><button class="btn" type="button">Try again</button></section>';
    root.querySelector("button").addEventListener("click", () => location.reload());
  };
  try {
    const done = routes[path](root);
    if (done && typeof done.catch === "function") done.catch(failed);
  } catch (err) {
    failed();
  }
  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === path) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => {
  // Never re-render under unsaved input (an open note, a half-typed item).
  if (document.visibilityState === "visible" && current() === "/" && !isPending() && !document.querySelector("[data-dirty='1']")) route();
});
route();

initSaveBar();
const chip = document.getElementById("update-chip");
const versionLine = document.getElementById("version");
initUpdates({
  onVersion: (v) => { if (v) versionLine.textContent = `Version ${v}`; },
  onReady: (reload) => { chip.hidden = false; chip.onclick = reload; },
  isDirty: () => isPending() || document.querySelector("[data-dirty='1']") !== null,
});
