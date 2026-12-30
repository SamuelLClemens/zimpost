// The page shown instead of the app when an unfinished restore could not be put right at start (MP-7). The app does
// not start behind it, so nothing is written. "Try again" reloads; when the safety copy is gone, or the second try
// failed too, the person may also keep what is on the phone. The copies stay either way.
import * as safety from "./safety-copy.js";
import { esc } from "./dom.js";
import { t } from "./i18n.js";

const TRIES = "zpRepairTries";   // how often this page has shown in this visit; app.js forgets it

function tries() {
  try {
    const n = Number(sessionStorage.getItem(TRIES) || 0) + 1;
    sessionStorage.setItem(TRIES, String(n));
    return n;
  } catch (err) { return 2; }   // no count can be kept: offer the way out
}

export function show(root, noCopy) {
  const again = tries() > 1;
  const offer = noCopy || again;
  root.innerHTML = `<section class="card" data-repair><h2 class="pl-h">${esc(t("repair.title"))}</h2>
    <p class="wcard-note" role="alert">${esc(t(noCopy ? "repair.noCopy" : "repair.failed"))}</p>
    ${offer && !noCopy ? `<p class="wcard-note" data-repair-warn>${esc(t("repair.keepWarn"))}</p>` : ""}
    <p class="cal-form-actions"><button class="btn" type="button" data-repair-again>${esc(t("repair.again"))}</button>
    ${offer ? `<button class="btn-quiet" type="button" data-repair-keep>${esc(t("repair.keep"))}</button>` : ""}</p></section>`;
  root.querySelector("[data-repair-again]").addEventListener("click", () => location.reload());
  const keep = root.querySelector("[data-repair-keep]");
  if (keep) keep.addEventListener("click", async () => { if (await safety.keepLive()) sessionStorage.removeItem(TRIES);
    location.reload(); });
}
