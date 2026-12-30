// SAFE-0 safety net, loaded after the first paint: the reminder to save a backup, and "Note a fault".
// Neither sends anything. The reminder reads the day of the last export (settings-backup.js writes it) and,
// when there is none, whether the person has saved items; this file writes only to drop the rolled-back notice. "Not now" is held in memory, so the reminder shows once per opening.
import * as store from "./store.js";
import * as nav from "./nav.js";
import * as pieces from "./pieces.js";
import { claim, free } from "./bar-slot.js";
import { isDay, isDue } from "./export-due.js";
import { hasSaved } from "./saved-items.js";
import { stamp } from "./download.js";
import { t } from "./i18n.js";

// Recorded and still fresh: the reminder has nothing left to say.
const backedUp = () => isDay(store.get("lastExport")) && !isDue(store.get("lastExport"), stamp());

async function due() {
  const last = store.get("lastExport");
  if (isDay(last)) return isDue(last, stamp());
  return isDue(last, stamp(), hasSaved(await pieces.allRecords(), store.get("places"), store.get("calendars")));
}

// A field with the keyboard in it counts as typing, whether or not anything is in it yet.
const inField = () => {
  const el = document.activeElement;
  return !!el && (el.isContentEditable || el.matches("textarea, select, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range])"));
};

// Builds the reminder. The caller has found it due.
function reminder(unsaved) {
  const bar = document.createElement("div");
  bar.className = "backup-bar";
  bar.setAttribute("role", "status");
  const words = document.createElement("span");
  words.textContent = t(isDay(store.get("lastExport")) ? "backup.due" : "backup.dueNever");
  const button = (key, attr) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-quiet";
    b.setAttribute(attr, "");
    b.textContent = t(key);
    return b;
  };
  const acts = document.createElement("span");
  acts.className = "backup-acts";
  const go = button("backup.dueGo", "data-due-go");
  const no = button("backup.dueNo", "data-due-no");
  acts.append(go, no);
  bar.append(words, acts);
  bar.hidden = true;
  // Before the page's content, so Tab reaches its buttons right after the header and not behind the whole page.
  document.getElementById("screen").before(bar);

  let claimed = false;
  let stopped = false;
  let timer = 0;
  const quiet = () => !unsaved() && !inField();
  const put = (on) => {
    if (on === claimed) return;
    claimed = on;
    if (on) claim("backup", bar); else free("backup", bar);
  };
  // Keyboard focus that was on the reminder goes back where it came from, else to the page's title.
  let from = null;
  bar.addEventListener("focusin", (e) => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) from = e.relatedTarget; });
  const giveBack = () => {
    if (!bar.contains(document.activeElement)) return;
    if (from && from.isConnected && from.getClientRects().length) from.focus();
    else document.getElementById("page-title").focus({ preventScroll: true });
  };
  bar.addEventListener("bar:hold", giveBack);
  const stop = () => {
    giveBack();
    stopped = true;
    clearInterval(timer);
    for (const type of EVENTS) document.removeEventListener(type, later, true);
    put(false);
    bar.remove();
  };
  // Put away while anything is typed and unsaved, and never left waiting behind another bar then.
  // A click queues a check before the button's own handler runs, so a stopped reminder must ignore it.
  const check = () => { if (stopped) return; if (backedUp()) stop(); else put(quiet()); };
  const later = () => setTimeout(check, 0);
  const EVENTS = ["input", "focusin", "focusout", "click", "keyup"];
  bar.addEventListener("bar:show", () => { if (!quiet()) later(); });
  no.addEventListener("click", stop);
  go.addEventListener("click", () => {
    stop();
    const show = () => {
      const card = document.getElementById("backup");
      if (!card) return false;
      card.scrollIntoView({ block: "start" });
      const head = card.querySelector("h2");
      head.tabIndex = -1;
      head.focus({ preventScroll: true });
      return true;
    };
    location.hash = "#/settings";
    let tries = 0;
    const wait = () => { if (!show() && ++tries < 40) setTimeout(wait, 100); };
    setTimeout(wait, 0);
  });
  for (const type of EVENTS) document.addEventListener(type, later, true);
  timer = setInterval(check, 1000);   // a save that ends without an event
  check();
}

const SCREENS = { "/": "shell.today", "/news": "shell.news", "/calendar": "shell.calendar", "/lists": "shell.lists", "/more": "shell.more", "/settings": "shell.settings", "/bin": "shell.bin", "/privacy": "shell.privacy", "/search": "shell.search", "/quiz": "settings.quiz" };

// The screen's general name only: never a card's title, id or address, which can hold personal words.
const screenName = (path) => t(nav.cardId(path) ? "shell.cardPage" : SCREENS[path] || "shell.notFoundTitle");

function faultNote(screen) {
  const button = document.getElementById("fault-btn");
  const status = document.getElementById("fault-status");
  const box = document.getElementById("fault-text");
  if (!button) return;
  button.addEventListener("click", async () => {
    const shown = document.getElementById("version").textContent;
    const version = shown.includes("...") ? t("fault.noVersion") : shown;
    const text = t("fault.text", { screen: screenName(screen()), version });
    box.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = t("fault.copied");
    } catch (err) {
      box.value = text;
      box.hidden = false;
      box.focus();
      box.select();
      status.textContent = t("fault.copyByHand");
    }
  });
  addEventListener("hashchange", () => { status.textContent = ""; box.hidden = true; });
}

// The last start put an unfinished restore back (MP-7): say so until the person has seen it.
function rolledBack() {
  if (!store.get("rolledBack")) return;
  const bar = document.createElement("div");
  bar.className = "backup-bar";
  bar.setAttribute("role", "status");
  bar.setAttribute("data-rolled", "");
  const words = document.createElement("span");
  words.textContent = t("backup.rolledBack");
  const seen = document.createElement("button");
  seen.type = "button";
  seen.className = "btn-quiet";
  seen.textContent = t("backup.rolledBackOk");
  const acts = document.createElement("span");
  acts.className = "backup-acts";
  acts.append(seen);
  bar.append(words, acts);
  bar.hidden = true;
  document.getElementById("screen").before(bar);
  seen.addEventListener("click", () => { store.remove("rolledBack"); free("rolled", bar); bar.remove(); document.getElementById("page-title").focus({ preventScroll: true }); });
  claim("rolled", bar);
}

export function initSafety({ unsaved, screen }) {
  rolledBack();
  faultNote(screen);
  // An installed app can stay in memory past the day the backup falls due. One reminder per opening, at most.
  let made = false;
  let asking = false;
  const consider = async () => {
    if (made || asking) return;
    asking = true;
    try {
      if (await due()) { made = true; reminder(unsaved); }
    } finally {
      asking = false;
    }
  };
  consider();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") consider(); });
}
