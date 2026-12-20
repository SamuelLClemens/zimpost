// The visible "Not saved" bar. It shows while any write is queued and goes away when all saved.
// A retry button lets the person try at once; the app also retries by itself.
import { onChange, retryAll } from "./save-state.js";
import { t } from "./i18n.js";
import { claim, free } from "./bar-slot.js";

export function initSaveBar() {
  const bar = document.createElement("div");
  bar.className = "save-bar";
  bar.setAttribute("role", "alert");
  const text = document.createElement("span");
  text.className = "pm-t";
  const why = document.createElement("span");
  why.className = "bar-why";
  text.append(document.createTextNode(""), why);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-quiet";
  btn.onclick = () => retryAll();
  bar.append(text, btn);
  document.body.append(bar);
  bar.hidden = true;
  onChange((msg) => { text.firstChild.nodeValue = msg; why.textContent = t("shell.notSavedHint"); btn.textContent = t("shell.retryNow"); if (msg) claim("save", bar); else free("save", bar); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") retryAll(); });
  window.addEventListener("online", () => retryAll());
}
