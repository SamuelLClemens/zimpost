// Entry of the tales section: the empty shell. Name from brand.js, strings from js/i18n, its own
// update path. No recorder, no upload, no profile, no network call except its own files.
import { NAME } from "./brand.js";
import { initUpdates } from "./lib/update.js";
import { loadLang, pickLang, currentLang, t } from "./lib/i18n.js";
import * as store from "./lib/store.js";

const $ = (id) => document.getElementById(id);
let version = "";

function paint() {
  $("name").textContent = NAME;
  $("tagline").textContent = t("tagline");
  $("soon").textContent = t("soon");
  $("wish-label").textContent = t("wish_label");
  $("wish-note").textContent = t("wish_note");
  $("update-chip").textContent = t("update");
  const lang = $("lang");
  lang.textContent = t("lang_switch");
  lang.setAttribute("aria-label", t("lang_switch_label"));
  lang.lang = currentLang() === "he" ? "en" : "he";
  if (version) $("version").textContent = t("version", { v: version });
}

async function setLang(next) {
  await loadLang(next);
  paint();
}

$("lang").addEventListener("click", async () => {
  const next = currentLang() === "he" ? "en" : "he";
  store.set("lang", next);
  await setLang(next);
});

// Typed text is held in memory only and counts as unsaved input, so an update never reloads it away.
const wish = $("wish-input");
wish.addEventListener("input", () => {
  if (wish.value) wish.dataset.dirty = "1";
  else delete wish.dataset.dirty;
});
$("wish").addEventListener("submit", (e) => e.preventDefault());

setLang(pickLang()).catch(() => { $("name").textContent = NAME; });

const chip = $("update-chip");
initUpdates({
  onVersion: (v) => { if (v) { version = v; if ($("version")) $("version").textContent = t("version", { v }); } },
  onReady: (reload) => { chip.hidden = false; chip.onclick = reload; },
  isDirty: () => wish.dataset.dirty === "1",
});
