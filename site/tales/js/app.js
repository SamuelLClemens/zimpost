// Entry of the tales section: the empty shell. Name from brand.js, strings from js/i18n, its own
// update path. No recorder, no upload, no profile, no network call except its own files.
import { NAME } from "./brand.js";
import { initUpdates } from "./lib/update.js";
import { loadLang, pickLang, currentLang, t } from "./lib/i18n.js";
import * as store from "./lib/store.js";
import { validId } from "./lib/story.js";
import { renderLibrary } from "./screens/library.js";
import { renderReader, leaveReader } from "./screens/reader.js";

const $ = (id) => document.getElementById(id);
let version = "";

function paint() {
  $("name").textContent = NAME;
  $("tagline").textContent = t("tagline");
  $("soon").textContent = t("soon");
  $("wish-label").textContent = t("wish_label");
  $("wish-note").textContent = t("wish_note");
  $("update-chip").textContent = t("update");
  $("privacy-link").textContent = t("priv_title");
  const lang = $("lang");
  lang.textContent = t("lang_switch");
  lang.setAttribute("aria-label", t("lang_switch_label"));
  lang.lang = currentLang() === "he" ? "en" : "he";
  if (version) $("version").textContent = t("version", { v: version });
}

// What this section stores and loads. Draft wording; every line is a fact about the code in this folder.
const PRIVACY = ["priv_draft", "priv_files", "priv_stored", "priv_typed", "priv_perm", "priv_host"];
function renderPrivacy(host) {
  const back = document.createElement("a");
  back.className = "chip back";
  back.href = "#/";
  back.textContent = t("back");
  const title = document.createElement("h2");
  title.textContent = t("priv_title");
  const lines = PRIVACY.map((key) => {
    const p = document.createElement("p");
    p.textContent = t(key);
    return p;
  });
  host.replaceChildren(back, title, ...lines);
}

// Routes: "#/" is the library, "#/read/<id>" the reader, "#/privacy" the privacy text. Any other hash (later: a link with a key
// in its fragment) shows the library and is left alone.
function route() {
  const m = /^#\/read\/([^/]+)$/.exec(location.hash);
  const id = m && validId(m[1]) ? m[1] : null;
  const privacy = location.hash === "#/privacy";
  $("screen").hidden = Boolean(id) || privacy;
  $("reader").hidden = !id;
  $("privacy").hidden = !privacy;
  if (privacy) renderPrivacy($("privacy"));
  if (id) renderReader($("reader"), id);
  else { leaveReader(); renderLibrary($("library")); }
}
window.addEventListener("hashchange", route);

async function setLang(next) {
  await loadLang(next);
  paint();
  route();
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
