// SAFE-0 safety net, loaded after the first paint: the reminder to save a backup, and "Note a fault".
// Neither sends anything. The only stored value they use is the day of the last export (settings-backup.js
// writes it); this file writes nothing. "Not now" is held in memory, so the reminder shows once per opening.
import * as store from "./store.js";
import * as nav from "./nav.js";
import { claim, free } from "./bar-slot.js";
import { isDue } from "./export-due.js";
import { stamp } from "./download.js";
import { t } from "./i18n.js";

const due = () => isDue(store.get("lastExport"), stamp());

// A field with the keyboard in it counts as typing, whether or not anything is in it yet.
const inField = () => {
  const el = document.activeElement;
  return !!el && (el.isContentEditable || el.matches("textarea, select, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range])"));
};

// Builds the reminder if it is due. Returns false when it is not, so a later return to the app can ask again.
function reminder(unsaved) {
  if (!due()) return false;
  const bar = document.createElement("div");
  bar.className = "backup-bar";
  bar.setAttribute("role", "status");
  const words = document.createElement("span");
  words.textContent = t("backup.due");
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
  document.body.appendChild(bar);

  let claimed = false;
  let stopped = false;
  let timer = 0;
  const quiet = () => !unsaved() && !inField();
  const put = (on) => {
    if (on === claimed) return;
    claimed = on;
    if (on) claim("backup", bar); else free("backup", bar);
  };
  const stop = () => {
    stopped = true;
    clearInterval(timer);
    for (const type of EVENTS) document.removeEventListener(type, later, true);
    put(false);
    bar.remove();
  };
  // Put away while anything is typed and unsaved, and never left waiting behind another bar then.
  // A click queues a check before the button's own handler runs, so a stopped reminder must ignore it.
  const check = () => { if (stopped) return; if (!due()) stop(); else put(quiet()); };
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
  return true;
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

export function initSafety({ unsaved, screen }) {
  faultNote(screen);
  // An installed app can stay in memory past the day the backup falls due. One reminder per opening, at most.
  let made = reminder(unsaved);
  document.addEventListener("visibilitychange", () => { if (!made && document.visibilityState === "visible") made = reminder(unsaved); });
}
