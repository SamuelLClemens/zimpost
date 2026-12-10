// The visible "Not saved" bar. It shows while any write is queued and goes away when all saved.
// A retry button lets the person try at once; the app also retries by itself.
import { onChange, retryAll } from "./save-state.js";
import { t } from "./i18n.js";

export function initSaveBar() {
  const bar = document.createElement("div");
  bar.className = "save-bar";
  bar.setAttribute("role", "alert");
  bar.hidden = true;
  const text = document.createElement("span");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-quiet";
  btn.onclick = () => retryAll();
  bar.append(text, btn);
  document.body.append(bar);
  onChange((msg) => { text.textContent = msg; btn.textContent = t("shell.retryNow"); bar.hidden = !msg; });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") retryAll(); });
  window.addEventListener("online", () => retryAll());
}
