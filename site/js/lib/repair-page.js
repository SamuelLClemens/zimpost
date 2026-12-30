// The page shown instead of the app when an unfinished restore could not be put right at start (MP-7). The app does
// not start behind it, so nothing is written. "Try again" reloads; when the safety copy is gone, the person may
// also keep what is on the phone.
import * as safety from "./safety-copy.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";

export function show(root, noCopy) {
  root.innerHTML = `<section class="card" data-repair><h2 class="pl-h">${esc(t("repair.title"))}</h2>
    <p class="wcard-note" role="alert">${esc(t(noCopy ? "repair.noCopy" : "repair.failed"))}</p>
    <p class="cal-form-actions"><button class="btn" type="button" data-repair-again>${esc(t("repair.again"))}</button>
    ${noCopy ? `<button class="btn-quiet" type="button" data-repair-keep>${esc(t("repair.keep"))}</button>` : ""}</p></section>`;
  root.querySelector("[data-repair-again]").addEventListener("click", () => location.reload());
  const keep = root.querySelector("[data-repair-keep]");
  if (keep) keep.addEventListener("click", async () => { await safety.keepLive(); location.reload(); });
}
