// Settings > Storage on this phone (SAFE-0): asks the browser to keep Zimpost's data, says its answer
// in plain words and shows the used space. Nothing is stored or sent by this file.
import { requestPersistence } from "./persist-request.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";

export function persistCardHtml() {
  return `<div class="card" id="persist-card"><h2 class="pl-h">${esc(t("settings.storage"))}</h2>
    <p class="hint" id="persist-text" role="status">${esc(t("settings.vChecking"))}</p>
    <p class="hint" id="persist-space"></p></div>`;
}

async function answer() {
  try {
    const s = navigator.storage;
    if (s && typeof s.persisted === "function") return (await s.persisted()) ? "yes" : "no";
  } catch (err) {
    // Falls through to "unknown".
  }
  return "unknown";
}

// Calls `say` with "yes", "no" or "unknown": what holds now, and again after the browser was asked
// (a browser that shows its own question can take long to answer).
export async function watchKept(say) {
  say(await answer());
  await requestPersistence();
  say(await answer());
}

function sizeText(bytes) {
  if (bytes < 1024 * 1024) return t("storage.kb", { n: Math.max(1, Math.round(bytes / 1024)) });
  return t("storage.mb", { n: (bytes / (1024 * 1024)).toFixed(1) });
}

async function space() {
  try {
    const { usage } = await navigator.storage.estimate();
    if (Number.isFinite(usage)) return t("storage.used", { size: sizeText(usage) });
  } catch (err) {
    // Falls through: the browser cannot say.
  }
  return t("storage.usedUnknown");
}

const WORDS = { yes: "storage.kept", no: "storage.notKept", unknown: "storage.unknown" };

export function showPersist(root) {
  const el = root.querySelector("#persist-text");
  if (!el) return;
  watchKept((a) => { el.textContent = t(WORDS[a]); });
  space().then((text) => { root.querySelector("#persist-space").textContent = text; });
}
