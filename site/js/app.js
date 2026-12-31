// Zimpost router (at most 300 lines). Screens live in js/screens/, helpers in js/lib/.
import { initSaveBar } from "./lib/save-bar.js";
import { claim } from "./lib/bar-slot.js";
import { isPending, refresh as refreshSaveBar } from "./lib/save-state.js";
import { render as today } from "./screens/today.js";
import { calendar, lists, more } from "./screens/pages.js";
import * as nav from "./lib/nav.js";
import * as store from "./lib/store.js";
import * as secrets from "./lib/secrets.js";
import { watchCss, esc } from "./lib/dom.js";
import * as i18n from "./lib/i18n.js";
import { markWide } from "./lib/steady.js";

// Today and the three card pages are in the first load; every other screen is fetched when its route is first opened
// (the service worker holds all of them, so this also works offline). A failed fetch shows the same retry card as a failed render.
const lazy = (file) => (host) => import(file).then((m) => m.render(host));
const routes = { "/": today, "/settings": lazy("./screens/settings.js"), "/bin": lazy("./screens/bin.js"), "/privacy": lazy("./screens/privacy.js"), "/search": lazy("./screens/search.js"), "/quiz": lazy("./screens/quiz.js"), "/news": lazy("./screens/news.js"), "/games": lazy("./screens/games.js"), "/calendar": calendar, "/lists": lists, "/more": more, "/missing": lazy("./screens/not-found.js") };
const KNOWN = Object.keys(routes);
// "#/c/<card id>" is one card on its own page (ZP-RD1); the id is checked in nav.cardId and by the screen.
const screenFor = (path) => (nav.cardId(path) ? (host) => import("./screens/card-page.js").then((m) => m.render(host, path)) : routes[path]);
// Home returns to where it was left: its scroll position is kept while another page is open (ZP-RD1).
let homeY = 0;
let lastPath = "";
function restoreHome(y) {
  const t0 = Date.now();
  const step = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    if (room >= y || Date.now() - t0 > 1500) { scrollTo(0, Math.min(y, Math.max(0, room))); return; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const root = document.getElementById("screen");
watchCss(root);
// One validated language for the document (lang and dir); the strings start loading at once, in parallel with the secret store.
const lang = i18n.applyDocument(i18n.pickLang(store.get("lang")));
const versionLine = document.getElementById("version");
let shownVersion = "";
const stringsReady = i18n.load(lang).then((ok) => {
  // Only a real load rewrites the fixed words of index.html (they already hold the same English); a failed one leaves them alone.
  if (ok) {
    i18n.applyStatic(document);
    stampDate();
    if (shownVersion) versionLine.textContent = i18n.t("shell.version", { v: shownVersion });
  }
  refreshSaveBar();
  return ok;
});

// The Today tab is named by today's date (HEAD-1); its spoken name keeps the word.
const todayTab = document.querySelector('.tabbar .tab[data-nav="/"]');
const stampDate = () => {
  const date = i18n.d(new Date(), { month: "short", day: "numeric" });
  todayTab.querySelector(".tab-label").textContent = date;
  todayTab.setAttribute("aria-label", i18n.t("shell.todayTab", { date }));
};
setInterval(stampDate, 60000);

// An unknown or malformed hash is Today; the address bar is left as it is.
const current = () => nav.validPath(location.hash, KNOWN);

function route(moveFocus) {
  if (!repaired) return;   // MP-7: no screen, and so no write, while a restore is not put right
  stampDate();
  const path = current();
  // A fresh install runs the quiz once (store.quiz.state is "pending" until it is finished or skipped). Only the start
  // page sends a new install there: a link to another page opens that page, and a recorded skip is never overridden.
  if (path === "/" && (store.get("quiz") || {}).state === "pending") { location.hash = "#/quiz"; return; }
  // A screen that throws must not leave a blank page.
  // Each route draws into its own host; a page holding unsaved typed text is kept and shown as it was.
  markWide(path);
  if (lastPath === "/" && path !== "/") homeY = Math.round(scrollY);
  const comingHome = path === "/" && lastPath !== "/" && lastPath !== "" && homeY > 0;
  lastPath = path;
  const { host, fresh } = nav.enter(root, path);
  nav.mark(path, host, moveFocus === true);
  if (comingHome) restoreHome(homeY);
  if (!fresh) return;
  const failed = () => {
    host.innerHTML = `<section class="card"><p class="wcard-note" role="alert">${esc(i18n.t("shell.pageCouldNotLoad"))}</p><button class="btn" type="button">${esc(i18n.t("shell.tryAgain"))}</button></section>`;
    host.querySelector("button").addEventListener("click", () => location.reload());
  };
  try {
    const done = screenFor(path)(host);
    if (done && typeof done.catch === "function") done.catch(failed);
  } catch (err) {
    failed();
  }
}

const unsavedNow = () => isPending() || document.querySelector("[data-dirty='1']") !== null || nav.anyUnsaved();
const clean = () => !unsavedNow();
// A tap on a date on Today grows it into the Calendar: one View Transition (css/app.css names both ends), and a
// plain cut without the feature or when the phone asks for less motion.
let grow = false;
document.addEventListener("click", (e) => { grow = !(e.metaKey || e.ctrlKey || e.shiftKey) && !!e.target.closest("a[data-grow]"); }, true);
window.addEventListener("hashchange", () => {
  const tapped = grow;
  grow = false;
  if (!tapped || current() !== "/calendar" || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { route(true); return; }
  const html = document.documentElement;
  html.dataset.grow = "from";
  const vt = document.startViewTransition(() => { html.dataset.grow = "to"; route(true); });
  const done = () => { delete html.dataset.grow; };
  vt.ready.catch(() => {});
  vt.finished.then(done, done);
});
// On return or reconnect Today is drawn again, never under unsaved input or a field being typed in.
const back = () => {
  if (document.visibilityState !== "visible") return;
  stampDate();
  if (current() === "/" && clean() && !document.activeElement?.matches("textarea, select, input:not([type=checkbox], [type=radio], [type=range])")) route();
};
document.addEventListener("visibilitychange", back);
window.addEventListener("online", back);
// The first screen waits for the secret store (app key, calendar links) at most 1.5 s, and for the strings at
// most 4 s (a failed load answers at once, with readable words). A later answer from either draws the screen
// again, unless something is being typed.
let started = false;
// The update check is not needed to draw the first screen: it starts once that screen is in the page and the page
// has painted (ENG-1, boot budget). A hidden page gets no frame, so a timer stands in; a file that did not come is
// asked for again.
let updates = null;
const startUpdates = () => { updates ||= import("./lib/update.js").then((m) => m.initUpdates({
  onVersion: (v) => { if (v) { shownVersion = v; versionLine.textContent = i18n.t("shell.version", { v }); } },
  onReady: (reload) => { chip.hidden = false; chip.onclick = reload; claim("update", updateBar); },
  isDirty: unsavedNow,
  isHeld: () => document.body.dataset.hold === "1",
}), () => { updates = null; setTimeout(startUpdates, 30000); }); };
// The backup reminder and "Note a fault" (SAFE-0) also wait for the first paint.
let safety = null;
const startSafety = () => { safety ||= import("./lib/safety.js").then((m) => m.initSafety({ unsaved: unsavedNow, screen: current }), () => { safety = null; setTimeout(startSafety, 30000); }); };
// The safety copy of the day (MP-7) is made before anything is changed, and again when the app is opened on a new day.
let copies = null;
const startCopies = () => { (copies ||= import("./lib/safety-copy.js")).then((m) => { m.listen(unsavedNow); return m.ensureDaily(); }, () => { copies = null; }); };
document.addEventListener("visibilitychange", () => { if (copies && document.visibilityState === "visible") startCopies(); });
const startLate = () => { startUpdates(); startSafety(); startCopies(); };
const start = () => {
  if (started) return;
  started = true;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (performance.getEntriesByType("paint").length) startLate();
    else new PerformanceObserver(() => startLate()).observe({ type: "paint", buffered: true });
  }));
  setTimeout(startLate, 1000);
  route();
};
const got = { secrets: false, strings: false };
const capped = { secrets: false, strings: false };
// MP-7: a restore that did not finish is put right before anything is drawn or written.
let repaired = !store.get("restoring");
const maybe = () => { if (!started && repaired && (got.secrets || capped.secrets) && (got.strings || capped.strings)) start(); };
if (!repaired) {
  const mended = (res) => {
    if (res === true) {
      try { sessionStorage.removeItem("zpRepairTries"); } catch (err) { /* nothing was counted */ }
      repaired = true; maybe(); return;
    }
    startUpdates();   // a fixed version must reach a phone that is stuck here
    stringsReady.then(() => import("./lib/repair-page.js")).then((m) => m.show(root, res === "nocopy"));
  };
  import("./lib/safety-copy.js").then((m) => m.repair()).then(mended, () => mended(false));
}
setTimeout(() => { capped.secrets = true; maybe(); }, 1500);
setTimeout(() => { capped.strings = true; maybe(); }, 4000);
const arrive = (k) => { got[k] = true; if (started) { if (clean()) route(); } else maybe(); };
secrets.ready().then(() => arrive("secrets"), () => arrive("secrets"));
stringsReady.then(() => arrive("strings"));

initSaveBar();
if (store.get("sunDark")) import("./lib/sun-dark.js").then((m) => m.start(), () => {});
const chip = document.getElementById("update-chip");
const updateBar = chip.closest(".update-bar");
